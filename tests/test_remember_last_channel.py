"""Tests for the opt-in remembered chat channel behavior."""

import json
from pathlib import Path
from contextlib import contextmanager
from unittest.mock import Mock

import pytest

from decktation_backend import SUPPORTED_WHISPER_LANGUAGES
from wow_voice_chat import WoWVoiceChat


PRESET = {
    "default_channel": "say",
    "channels": {"say": "/s ", "party": "/p ", "raid": "/raid ", "type": ""},
}


def test_unprefixed_text_uses_last_channel_when_enabled():
    service = WoWVoiceChat(preset=PRESET, lazy_load=True, remember_last_channel=True,
                           last_channel="party")
    assert service.parse_channel_and_text("let's go") == ("party", "let's go")


def test_spoken_channel_replaces_remembered_channel():
    remembered = []
    service = WoWVoiceChat(preset=PRESET, lazy_load=True, remember_last_channel=True,
                           last_channel="party", channel_rememberer=remembered.append)
    service.send_to_wow_chat("raid stack on me")
    assert service.last_channel == "raid"
    assert remembered == ["raid"]


def test_remembered_channel_is_not_used_when_disabled():
    service = WoWVoiceChat(preset=PRESET, lazy_load=True, remember_last_channel=False,
                           last_channel="party")
    assert service.parse_channel_and_text("hello") == ("say", "hello")


def test_bundled_vocabulary_routes_every_supported_language():
    root = Path(__file__).resolve().parents[1]
    vocabulary = json.loads((root / "defaults/channel_languages.json").read_text())["localized_channels"]
    presets = json.loads((root / "defaults/game_presets.json").read_text())
    channels = {**presets["wow"]["channels"], **presets["guildwars2"]["channels"]}
    parakeet_languages = set("bg hr cs da nl en et fi fr de el hu it lv lt mt pl pt ro ru sk sl es sv uk".split())
    assert vocabulary.keys() == SUPPORTED_WHISPER_LANGUAGES
    assert parakeet_languages <= vocabulary.keys()
    assert vocabulary.keys() == json.loads((root / "src/locales/language-names.json").read_text()).keys()
    for language, entries in vocabulary.items():
        assert {"party", "raid", "guild", "say", "channel_1"} <= entries.keys(), language
        service = WoWVoiceChat(preset={"channel_trigger_language": language, "channels": channels}, lazy_load=True)
        for channel, phrases in entries.items():
            assert channel in channels and phrases, (language, channel)
            for phrase in phrases:
                assert service._parse_channel_and_text(f"{phrase}: Message") == (channel, "Message", True), (language, phrase)


@pytest.mark.parametrize("model, transcription, trigger_language", [
    ("base", "ru", "auto"), ("base", None, "ru"),
    ("parakeet-v3", None, "ru"), ("parakeet-ultra", None, "ru"),
])
def test_russian_guild_is_remembered_for_the_next_dictation(monkeypatch, model, transcription, trigger_language):
    sent = []
    remembered = []

    @contextmanager
    def clipboard(message, _directory):
        sent.append(message)
        yield

    monkeypatch.setattr("wow_voice_chat.temporary_clipboard", clipboard)
    monkeypatch.setattr("wow_voice_chat.shutil.which", Mock(return_value="/mock/ydotool"))
    monkeypatch.setattr("wow_voice_chat.subprocess.run", Mock(return_value=Mock(returncode=0)))
    service = WoWVoiceChat(
        preset={**PRESET, "channels": {**PRESET["channels"], "guild": "/g "},
                "channel_trigger_language": trigger_language},
        lazy_load=True, model_size=model, transcription_language=transcription,
        remember_last_channel=True, channel_rememberer=remembered.append,
    )
    assert service.send_to_wow_chat("Гильдия, всем привет")
    assert service.send_to_wow_chat("Как дела")
    assert sent == ["/g всем привет", "/g Как дела"]
    assert remembered == ["guild"]


def test_auto_without_a_language_preserves_legacy_triggers():
    service = WoWVoiceChat(preset=PRESET, lazy_load=True)
    assert service._parse_channel_and_text("группа, привет") == ("say", "группа, привет", False)
    assert service._parse_channel_and_text("groupe, salut") == ("party", "salut", True)


def test_localized_separator_and_custom_override():
    service = WoWVoiceChat(
        preset={**PRESET, "channel_trigger_language": "zh", "channel_triggers": {"小队": "raid"}},
        lazy_load=True,
    )
    assert service._parse_channel_and_text("小队，准备好了") == ("raid", "准备好了", True)
    assert service._parse_channel_and_text("小队准备好了") == ("say", "小队准备好了", False)


def test_numbered_channel_accepts_local_digits():
    service = WoWVoiceChat(
        preset={**PRESET, "channels": {**PRESET["channels"], "channel_2": "/2 "},
                "channel_trigger_language": "ar"},
        lazy_load=True,
    )
    assert service._parse_channel_and_text("قناة الدردشة ٢، أهلاً") == ("channel_2", "أهلاً", True)
