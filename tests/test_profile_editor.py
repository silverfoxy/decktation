import asyncio
import json
from unittest.mock import MagicMock

import pytest
import decktation_backend as backend
from wow_voice_chat import WoWVoiceChat


@pytest.fixture
def editor(tmp_path, monkeypatch):
    monkeypatch.setattr(backend, "CONFIG_DIR", str(tmp_path))
    monkeypatch.setattr(backend.Plugin, "voice_service", None)
    return backend.Plugin()


def profile():
    return {"hotwords": ["Azeroth"], "channels": {"party": "/p ", "type": ""},
            "channel_triggers": {"team": "party"}, "default_channel": "party"}


@pytest.mark.parametrize("key", ["enter", "ctrl_enter", "shift_enter", "ctrl_shift_enter", None])
def test_channel_open_key_round_trips_without_changing_commands(editor, key):
    settings = {**profile(), "channel_open_keys": {"party": key}}
    assert asyncio.run(editor.save_profile_editor("wow", settings))["success"]
    loaded = asyncio.run(editor.get_profile_editor("wow"))["profile"]
    assert loaded["channel_open_keys"] == {"party": key}
    assert loaded["channels"]["party"] == settings["channels"]["party"]
    assert asyncio.run(editor.save_profile_editor("wow", profile()))["success"]
    assert asyncio.run(editor.get_profile_editor("wow"))["profile"]["channel_open_keys"] == {"party": key}


@pytest.mark.parametrize("keys", [{"missing": "enter"}, {"party": "alt_enter"},
                                    {"party": 1}, {"party": []}, []])
def test_channel_open_key_rejects_invalid_values(editor, tmp_path, keys):
    assert not asyncio.run(editor.save_profile_editor("wow", {**profile(), "channel_open_keys": keys}))["success"]
    assert not (tmp_path / "profiles.json").exists()


def test_editor_persists_and_preserves_other_settings(editor, tmp_path):
    (tmp_path / "custom_presets.json").write_text(json.dumps({
        "wow": {"casual_case": False}, "generic": {"hotwords": ["Other"]}}))
    assert asyncio.run(editor.save_profile_editor("wow", profile()))["success"]
    loaded = asyncio.run(editor.get_profile_editor("wow"))["profile"]
    assert loaded["hotwords"] == ["Azeroth"]
    assert loaded["channel_triggers"] == {"team": "party"}
    presets = backend._load_game_presets()
    assert presets["wow"]["casual_case"] is False
    assert presets["generic"]["hotwords"] == ["Other"]


@pytest.mark.parametrize("field, value", [
    ("channels", {"party": "/p\n/quit"}),
    ("hotwords", ["bad\tword"]),
    ("channel_triggers", {"team": "missing"}),
    ("channel_trigger_language", "unsupported"),
    ("default_channel", "missing"),
])
def test_editor_rejects_invalid_settings_without_writing(editor, tmp_path, field, value):
    settings = profile()
    settings[field] = value
    assert not asyncio.run(editor.save_profile_editor("wow", settings))["success"]
    assert not (tmp_path / "profiles.json").exists()


def test_custom_trigger_and_vocabulary_apply_after_switching_profiles():
    voice = WoWVoiceChat(lazy_load=True, preset=profile(), review_mode=True)
    assert voice._parse_channel_and_text("team hello")[:2] == ("party", "hello")
    assert voice.build_prompt_from_context()[1] == "Azeroth"
    voice.set_preset({"channels": {"type": ""}, "default_channel": "type"})
    assert voice._parse_channel_and_text("team hello")[:2] == ("type", "team hello")


def test_spoken_channel_language_is_saved_per_profile(editor):
    assert asyncio.run(editor.save_profile_editor("wow", {**profile(), "channel_trigger_language": "ru"}))["success"]
    assert asyncio.run(editor.get_profile_editor("wow"))["profile"]["channel_trigger_language"] == "ru"
    assert asyncio.run(editor.get_profile_editor("generic"))["profile"]["channel_trigger_language"] == "auto"
    assert asyncio.run(editor.save_profile_editor("wow", profile()))["success"]
    assert asyncio.run(editor.get_profile_editor("wow"))["profile"]["channel_trigger_language"] == "ru"


def test_save_applies_to_running_service_and_blocks_pending_drafts(editor, monkeypatch):
    voice = WoWVoiceChat(lazy_load=True, preset=profile(), review_mode=True)
    monkeypatch.setattr(backend.Plugin, "voice_service", voice)
    monkeypatch.setattr(backend.Plugin, "active_preset", "wow")
    voice.set_preset = MagicMock(wraps=voice.set_preset)
    assert asyncio.run(editor.save_profile_editor("wow", profile()))["success"]
    voice.set_preset.assert_called_once()
    voice.queue_transcription("team hello")
    assert not asyncio.run(editor.save_profile_editor("wow", profile()))["success"]
    assert voice.pending_snapshot()["text"] == "hello"


def test_create_profile_preserves_overrides_and_can_be_edited_and_activated(editor, tmp_path):
    (tmp_path / "custom_presets.json").write_text(json.dumps({"wow": {"casual_case": False}}))
    created = asyncio.run(editor.create_profile("My Game"))
    assert created == {"success": True, "id": "my_game", "name": "My Game"}
    assert backend._load_game_presets()["wow"]["casual_case"] is False
    assert asyncio.run(editor.get_profile_editor("my_game"))["profile"]["channels"] == {"type": ""}
    assert asyncio.run(editor.save_profile_editor("my_game", profile()))["success"]
    assert asyncio.run(editor.set_active_preset("my_game"))["success"]
    assert asyncio.run(editor.get_active_preset())["game"] == "my_game"
    assert asyncio.run(editor.get_presets())["presets"][-1] == {"id": "my_game", "name": "My Game"}


@pytest.mark.parametrize("name", ["", "   ", "wow", "World\nGame", "a" * 61, "../"])
def test_create_rejects_invalid_or_existing_names(editor, tmp_path, name):
    assert not asyncio.run(editor.create_profile(name))["success"]
    assert not (tmp_path / "profiles.json").exists()


def test_delete_user_profile_preserves_builtins_and_other_overrides(editor, tmp_path):
    (tmp_path / "custom_presets.json").write_text(json.dumps({
        "wow": {"casual_case": False}, "old_game": {"name": "Old Game", "channels": {"type": ""}}}))
    assert not asyncio.run(editor.get_profile_editor("wow"))["can_delete"]
    assert asyncio.run(editor.get_profile_editor("old_game"))["can_delete"]
    assert not asyncio.run(editor.delete_profile("wow"))["success"]
    assert asyncio.run(editor.delete_profile("old_game"))["success"]
    assert "old_game" not in backend._load_game_presets()
    assert backend._load_game_presets()["wow"]["casual_case"] is False
    assert not asyncio.run(editor.delete_profile("old_game"))["success"]


def test_delete_active_profile_is_rejected_without_writing(editor, tmp_path):
    assert asyncio.run(editor.create_profile("Active Game"))["success"]
    assert asyncio.run(editor.set_active_preset("active_game"))["success"]
    before = (tmp_path / "profiles.json").read_text()
    result = asyncio.run(editor.delete_profile("active_game"))
    assert not result["success"]
    assert "Switch to another" in result["error"]
    assert (tmp_path / "profiles.json").read_text() == before


@pytest.mark.parametrize("send_key", ["enter", "controller_a", None])
def test_editor_round_trips_submission_input(editor, send_key):
    settings = {**profile(), "chat_send_key": send_key}
    assert asyncio.run(editor.save_profile_editor("wow", settings))["success"]
    assert asyncio.run(editor.get_profile_editor("wow"))["profile"]["chat_send_key"] == send_key


def test_editor_rejects_unknown_submission_input(editor, tmp_path):
    assert not asyncio.run(editor.save_profile_editor(
        "wow", {**profile(), "chat_send_key": "a"}))["success"]
    assert not (tmp_path / "profiles.json").exists()


def test_legacy_editor_save_preserves_forever_submission(editor):
    assert asyncio.run(editor.save_profile_editor(
        "wow_forever", {**profile(), "chat_send_key": "controller_a"}))["success"]
    assert asyncio.run(editor.save_profile_editor("wow_forever", profile()))["success"]
    presets = backend._load_game_presets()
    assert presets["wow_forever"]["chat_send_key"] == "controller_a"
    assert presets["wow"]["chat_send_key"] == "enter"


@pytest.mark.parametrize("enabled", [False, True])
def test_casual_formatting_save_applies_to_review_and_round_trips(editor, monkeypatch, enabled):
    voice = WoWVoiceChat(lazy_load=True, preset=backend._load_game_presets()["wow"], review_mode=True)
    monkeypatch.setattr(backend.Plugin, "voice_service", voice)
    monkeypatch.setattr(backend.Plugin, "active_preset", "wow")
    assert asyncio.run(editor.save_profile_editor("wow", {**profile(), "casual_case": enabled}))["success"]
    assert asyncio.run(editor.get_profile_editor("wow"))["profile"]["casual_case"] is enabled
    voice.queue_transcription("Nice day for fishing.")
    assert voice.pending_snapshot()["text"] == ("nice day for fishing" if enabled else "Nice day for fishing.")
    assert asyncio.run(editor.get_profile_editor("generic"))["profile"]["casual_case"] is False


@pytest.mark.parametrize("value", ["false", 0, None])
def test_casual_formatting_rejects_non_boolean(editor, tmp_path, value):
    assert not asyncio.run(editor.save_profile_editor("wow", {**profile(), "casual_case": value}))["success"]
    assert not (tmp_path / "profiles.json").exists()
