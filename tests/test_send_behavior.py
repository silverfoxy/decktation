"""Preset-specific chat keys, clipboard payloads, and send timing behavior."""

import json
import os
from contextlib import contextmanager
from pathlib import Path

import pytest
from unittest.mock import MagicMock, call, patch

from wow_voice_chat import WoWVoiceChat


ENTER = ["key", "28:1", "28:0"]
PASTE = ["key", "29:1", "47:1", "47:0", "29:0"]
REAL_EXISTS = os.path.exists
PASTED_TEXT = []


@contextmanager
def _capture_clipboard(text, _plugin_dir):
    PASTED_TEXT.append(text)
    yield {}


def _mock_path_exists(path):
    if "ydotool" in str(path):
        return True
    return REAL_EXISTS(path)


@pytest.fixture(autouse=True)
def clipboard_and_ydotool(monkeypatch):
    PASTED_TEXT.clear()
    monkeypatch.setattr("wow_voice_chat.temporary_clipboard", _capture_clipboard)
    monkeypatch.setattr(os.path, "exists", _mock_path_exists)


WOW_PRESET = {
    "name": "World of Warcraft",
    "chat_open_key": "enter",
    "chat_send_key": "enter",
    "default_channel": "say",
    "channels": {"say": "/s ", "party": "/p ", "whisper": "/w ", "reply": "/r ", "type": ""},
    "whisper_prompt": "World of Warcraft gameplay.",
}

GENERIC_PRESET = {
    "name": "Generic",
    "chat_open_key": None,
    "chat_send_key": None,
    "default_channel": "type",
    "channels": {"type": ""},
    "whisper_prompt": "",
}

GUILDWARS2_PRESET = {
    "name": "Guild Wars 2",
    "chat_open_key": "enter",
    "chat_send_key": "enter",
    "default_channel": "say",
    "channels": {
        "say": "/s ",
        "map": "/m ",
        "party": "/p ",
        "squad": "/d ",
        "team": "/t ",
        "guild": "/g ",
        "guild_one": "/g1 ",
        "whisper": "/w ",
        "type": "",
    },
}


def make_service(preset):
    return WoWVoiceChat(preset=preset, lazy_load=True)


def commands(mock_run):
    return [entry.args[0][1:] for entry in mock_run.call_args_list]


@pytest.mark.parametrize("key, expected", [
    ("enter", ENTER), ("ctrl_enter", ["key", "29:1", "28:1", "28:0", "29:0"]),
    ("shift_enter", ["key", "42:1", "28:1", "28:0", "42:0"]),
    ("ctrl_shift_enter", ["key", "29:1", "42:1", "28:1", "28:0", "42:0", "29:0"]),
    (None, None),
])
@patch("subprocess.run")
def test_channel_open_key_ydotool_preserves_command_and_submit(mock_run, key, expected):
    mock_run.return_value = MagicMock(returncode=0)
    preset = {**WOW_PRESET, "channel_open_keys": {"party": key}}
    assert make_service(preset).send_to_wow_chat("hello", channel="party")
    assert commands(mock_run) == ([expected] if expected else []) + [PASTE, ENTER]
    assert PASTED_TEXT == ["/p hello"]


@pytest.mark.parametrize("key, action", [("ctrl_enter", "ctrl_enter"),
                                             ("shift_enter", "shift_enter"),
                                             ("ctrl_shift_enter", "ctrl_shift_enter"), (None, None)])
def test_channel_open_key_xtest_uses_selected_shortcut(monkeypatch, key, action):
    keyboard = MagicMock()
    monkeypatch.setattr("wow_voice_chat.prepare_xtest_keyboard", MagicMock(return_value=keyboard))
    preset = {**WOW_PRESET, "channel_open_keys": {"party": key}}
    assert WoWVoiceChat(preset=preset, lazy_load=True, keyboard_backend="xtest").send_to_wow_chat("hello", channel="party")
    assert keyboard.call_args_list == ([call(action)] if action else []) + [call("paste"), call("enter")]


@pytest.mark.parametrize("transcript, shortcut, payload", [
    ("Hello there!", "enter", "Hello there!"),
    ("Local chat, Hello there!", "enter", "Hello there!"),
    ("Global chat, Hello there!", "shift_enter", "Hello there!"),
    ("Party, Hello there!", "ctrl_shift_enter", "Hello there!"),
    ("Trade chat, Selling an orb.", "enter", "$Selling an orb."),
    ("Guild, Hello there!", "enter", "&Hello there!"),
    ("Whisper ExileName Hello there!", "enter", "@ExileName Hello there!"),
    ("Reply, Hello there!", "ctrl_enter", "Hello there!"),
    ("Command hideout.", "enter", "/hideout"),
    ("Command guild hideout.", "enter", "/guild"),
    ("Command slash item level!", "enter", "/itemlevel"),
    ("Command reset XP.", "enter", "/reset_xp"),
    ("Command global 820.", "enter", "/global 820"),
    ("I should check the item level.", "enter", "I should check the item level."),
])
def test_poe2_preset_routes_spoken_chat(monkeypatch, transcript, shortcut, payload):
    preset_path = Path(__file__).resolve().parents[1] / "defaults" / "game_presets.json"
    preset = json.loads(preset_path.read_text())["poe2"]
    keyboard = MagicMock()
    monkeypatch.setattr("wow_voice_chat.prepare_xtest_keyboard", MagicMock(return_value=keyboard))
    service = WoWVoiceChat(preset=preset, lazy_load=True, keyboard_backend="xtest")

    assert service.send_to_wow_chat(transcript)
    assert keyboard.call_args_list == [call(shortcut), call("paste"), call("enter")]
    assert PASTED_TEXT == [payload]


class TestWoWSendBehavior:
    @patch("subprocess.run")
    def test_say_opens_pastes_and_sends(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(WOW_PRESET).send_to_wow_chat("hello world", channel="say")
        assert commands(mock_run) == [ENTER, PASTE, ENTER]
        assert PASTED_TEXT == ["/s hello world"]

    @patch("subprocess.run")
    def test_party_channel_prefix_is_pasted_literally(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(WOW_PRESET).send_to_wow_chat("incoming", channel="party")
        assert PASTED_TEXT == ["/p incoming"]
        assert commands(mock_run) == [ENTER, PASTE, ENTER]

    @patch("subprocess.run")
    def test_message_is_never_sent_through_direct_type_command(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(WOW_PRESET).send_to_wow_chat("hello", channel="say")
        assert all(command[0] != "type" for command in commands(mock_run))


class TestKeyboardInjection:
    @patch("subprocess.run")
    def test_opt_in_types_full_message_without_touching_clipboard(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        svc = WoWVoiceChat(preset=WOW_PRESET, lazy_load=True, type_as_keys=True)
        assert svc.send_to_wow_chat("hello world", channel="party")
        assert commands(mock_run) == [ENTER, ["type", "-d", "1", "-H", "0", "-f", "-"], ENTER]
        assert mock_run.call_args_list[1].kwargs["input"] == "/p hello world"
        assert PASTED_TEXT == []

    @patch("subprocess.run")
    def test_typing_failure_does_not_submit_or_fall_back_to_paste(self, mock_run):
        mock_run.side_effect = [MagicMock(returncode=0), MagicMock(returncode=1)]
        svc = WoWVoiceChat(preset=WOW_PRESET, lazy_load=True, type_as_keys=True)
        assert not svc.send_to_wow_chat("hello", channel="say")
        assert commands(mock_run) == [ENTER, ["type", "-d", "1", "-H", "0", "-f", "-"]]
        assert PASTED_TEXT == []

    @patch("subprocess.run")
    def test_unsupported_unicode_fails_closed_before_opening_chat(self, mock_run):
        svc = WoWVoiceChat(preset=WOW_PRESET, lazy_load=True, type_as_keys=True)
        assert not svc.send_to_wow_chat("Mañana 中文", channel="say")
        mock_run.assert_not_called()
        assert PASTED_TEXT == []

    @patch("subprocess.run")
    def test_mode_change_during_chat_open_uses_validated_paste_mode(self, mock_run):
        svc = WoWVoiceChat(preset=WOW_PRESET, lazy_load=True, type_as_keys=False)
        def run(*args, **kwargs):
            if len(mock_run.call_args_list) == 1:
                svc.type_as_keys = True
            return MagicMock(returncode=0)
        mock_run.side_effect = run
        assert svc.send_to_wow_chat("Mañana 中文", channel="say")
        assert commands(mock_run) == [ENTER, PASTE, ENTER]
        assert PASTED_TEXT == ["/s Mañana 中文"]

    @patch("subprocess.run")
    def test_mode_change_during_chat_open_keeps_validated_keystroke_mode(self, mock_run):
        svc = WoWVoiceChat(preset=WOW_PRESET, lazy_load=True, type_as_keys=True)
        def run(*args, **kwargs):
            if len(mock_run.call_args_list) == 1:
                svc.type_as_keys = False
            return MagicMock(returncode=0)
        mock_run.side_effect = run
        assert svc.send_to_wow_chat("hello", channel="say")
        assert commands(mock_run) == [ENTER, ["type", "-d", "1", "-H", "0", "-f", "-"], ENTER]
        assert PASTED_TEXT == []

    @patch("subprocess.run")
    def test_generic_preset_keystrokes_into_focused_field_without_enter(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        svc = WoWVoiceChat(preset=GENERIC_PRESET, lazy_load=True, type_as_keys=True)
        assert svc.send_to_wow_chat("hello world")
        assert commands(mock_run) == [["type", "-d", "1", "-H", "0", "-f", "-"]]
        assert mock_run.call_args.kwargs["input"] == "hello world"
        assert PASTED_TEXT == []

    @patch("subprocess.run")
    def test_typing_uses_preset_key_timing_when_configured(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        svc = WoWVoiceChat(preset={**GENERIC_PRESET, "key_delay": 5, "key_hold": 2},
                           lazy_load=True, type_as_keys=True)
        assert svc.send_to_wow_chat("ready")
        assert commands(mock_run) == [["type", "-d", "5", "-H", "2", "-f", "-"]]

    @pytest.mark.parametrize("timing", [
        {"key_delay": -1}, {"key_hold": 1000000},
        {"key_delay": -0.5}, {"key_hold": 100.9},
        {"key_delay": True}, {"key_hold": "5"},
    ])
    @patch("subprocess.run")
    def test_invalid_preset_timing_does_not_open_chat_type_or_submit(self, mock_run, timing):
        mock_run.return_value = MagicMock(returncode=0)
        svc = WoWVoiceChat(preset={**WOW_PRESET, **timing}, lazy_load=True, type_as_keys=True)
        assert not svc.send_to_wow_chat("ready", channel="say")
        mock_run.assert_not_called()
        assert PASTED_TEXT == []

    @pytest.mark.parametrize("timing", [{"key_delay": 0, "key_hold": 100},
                                        {"key_delay": 100, "key_hold": 0}])
    @patch("subprocess.run")
    def test_boundary_preset_timing_is_accepted(self, mock_run, timing):
        mock_run.return_value = MagicMock(returncode=0)
        svc = WoWVoiceChat(preset={**GENERIC_PRESET, **timing}, lazy_load=True, type_as_keys=True)
        assert svc.send_to_wow_chat("ready")
        assert commands(mock_run) == [["type", "-d", str(timing["key_delay"]),
                                       "-H", str(timing["key_hold"]), "-f", "-"]]

    @patch("subprocess.run")
    def test_manual_send_and_raw_text_still_skip_enter(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        svc = WoWVoiceChat(preset=WOW_PRESET, lazy_load=True, type_as_keys=True, manual_send=True)
        assert svc.send_to_wow_chat("hello", channel="say")
        assert svc.send_to_wow_chat("-help", channel="type")
        assert commands(mock_run) == [ENTER, ["type", "-d", "1", "-H", "0", "-f", "-"], ["type", "-d", "1", "-H", "0", "-f", "-"]]
        assert [c.kwargs["input"] for c in mock_run.call_args_list if c.args[0][1] == "type"] == ["/s hello", "-help"]
        assert PASTED_TEXT == []


class TestReplyChannel:
    @patch("subprocess.run")
    def test_reply_pastes_reply_command_without_player_name(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(WOW_PRESET).send_to_wow_chat("on my way", channel="reply")
        assert PASTED_TEXT == ["/r on my way"]
        assert commands(mock_run) == [ENTER, PASTE, ENTER]

    @patch("subprocess.run")
    def test_spoken_reply_prefix_needs_no_target_name(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(WOW_PRESET).send_to_wow_chat("reply, thanks for the invite")
        assert PASTED_TEXT == ["/r thanks for the invite"]

    @patch("subprocess.run")
    def test_reply_is_distinct_from_whisper_command(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(WOW_PRESET).send_to_wow_chat("whisper Thrall hi there")
        assert PASTED_TEXT == ["/w Thrall hi there"]


class TestChatTiming:
    @patch("time.sleep")
    @patch("subprocess.run")
    def test_chat_open_and_send_delays_are_preserved(self, mock_run, mock_sleep):
        mock_run.return_value = MagicMock(returncode=0)
        preset = {
            **WOW_PRESET,
            "chat_open_delay": 0.25,
            "chat_send_delay": 0.5,
        }
        make_service(preset).send_to_wow_chat("hello", channel="say")
        assert PASTED_TEXT == ["/s hello"]
        assert mock_sleep.call_args_list == [call(0.25), call(0.5)]


class TestGuildWars2SendBehavior:
    @pytest.mark.parametrize(
        ("channel", "command"),
        [
            ("say", "/s "),
            ("map", "/m "),
            ("party", "/p "),
            ("squad", "/d "),
            ("team", "/t "),
            ("guild", "/g "),
            ("guild_one", "/g1 "),
            ("whisper", "/w "),
        ],
    )
    @patch("subprocess.run")
    def test_channel_prefix_is_pasted_and_chat_keys_are_preserved(
        self, mock_run, channel, command
    ):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(GUILDWARS2_PRESET).send_to_wow_chat("hello", channel=channel)
        assert PASTED_TEXT == [f"{command}hello"]
        assert commands(mock_run) == [ENTER, PASTE, ENTER]

    @patch("subprocess.run")
    def test_spoken_squad_prefix_uses_squad_chat(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(GUILDWARS2_PRESET).send_to_wow_chat("squad stack on tag")
        assert PASTED_TEXT == ["/d stack on tag"]

    @patch("subprocess.run")
    def test_long_guild_number_prefix_wins_over_guild(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(GUILDWARS2_PRESET).send_to_wow_chat("guild one hello everyone")
        assert PASTED_TEXT == ["/g1 hello everyone"]


class TestRawTextChannel:
    @patch("subprocess.run")
    def test_type_channel_skips_open_and_send_enter(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(WOW_PRESET).send_to_wow_chat("hello", channel="type")
        assert PASTED_TEXT == ["hello"]
        assert commands(mock_run) == [PASTE]

    @patch("subprocess.run")
    def test_type_channel_preserves_trailing_punctuation(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(WOW_PRESET).send_to_wow_chat("hello world.", channel="type")
        assert PASTED_TEXT == ["hello world."]


class TestGenericPreset:
    @patch("subprocess.run")
    def test_generic_never_presses_enter(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(GENERIC_PRESET).send_to_wow_chat(
            "search for something", channel="type"
        )
        assert commands(mock_run) == [PASTE]
        assert PASTED_TEXT == ["search for something"]

    @patch("subprocess.run")
    def test_generic_default_channel_pastes_without_prefix(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(GENERIC_PRESET).send_to_wow_chat("hello world")
        assert commands(mock_run) == [PASTE]
        assert PASTED_TEXT == ["hello world"]


class TestEmptyText:
    @patch("subprocess.run")
    def test_empty_text_does_not_open_chat(self, mock_run):
        make_service(WOW_PRESET).send_to_wow_chat("")
        mock_run.assert_not_called()
        assert PASTED_TEXT == []

    @patch("subprocess.run")
    def test_spoken_channel_is_parsed_before_paste(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        make_service(WOW_PRESET).send_to_wow_chat("party let's go")
        assert PASTED_TEXT == ["/p let's go"]


class TestManualSendMode:
    @patch("subprocess.run")
    def test_manual_send_opens_and_pastes_without_submit(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        svc = make_service(WOW_PRESET)
        svc.manual_send = True
        svc.send_to_wow_chat("hello world", channel="say")
        assert commands(mock_run) == [ENTER, PASTE]
        assert PASTED_TEXT == ["/s hello world"]

    @pytest.mark.parametrize("channel", ["say", "party"])
    @patch("subprocess.run")
    def test_manual_send_preserves_channel_prefix(self, mock_run, channel):
        mock_run.return_value = MagicMock(returncode=0)
        svc = make_service(WOW_PRESET)
        svc.manual_send = True
        svc.send_to_wow_chat("incoming", channel=channel)
        expected = "/p incoming" if channel == "party" else "/s incoming"
        assert PASTED_TEXT == [expected]
        assert commands(mock_run) == [ENTER, PASTE]

    @patch("subprocess.run")
    def test_manual_send_type_channel_does_not_press_enter(self, mock_run):
        mock_run.return_value = MagicMock(returncode=0)
        svc = make_service(WOW_PRESET)
        svc.manual_send = True
        svc.send_to_wow_chat("hello", channel="type")
        assert commands(mock_run) == [PASTE]


@pytest.mark.parametrize("preset", [WOW_PRESET, GUILDWARS2_PRESET, GENERIC_PRESET])
@pytest.mark.parametrize("manual", [False, True])
@pytest.mark.parametrize("mode", ["immediate", "review", "countdown"])
@pytest.mark.parametrize("prefix", ["command", "command slash"])
@patch("subprocess.run")
def test_explicit_slash_commands_bypass_channels_and_respect_send_mode(
    mock_run, preset, manual, mode, prefix, monkeypatch
):
    mock_run.return_value = MagicMock(returncode=0)
    remembered = MagicMock()
    svc = WoWVoiceChat(preset={**preset, "casual_case": True}, lazy_load=True,
                       manual_send=manual, review_mode=mode == "review",
                       confirm_delay=3 if mode == "countdown" else 0,
                       remember_last_channel=True, last_channel="party",
                       channel_rememberer=remembered)
    previous = svc.last_channel
    monkeypatch.setattr("wow_voice_chat.threading.Timer", MagicMock())
    svc.queue_transcription(f"{prefix} ready.")
    if mode != "immediate":
        draft = svc.pending_snapshot()
        assert draft["text"] == "/ready"
        assert draft["channel"] == "command"
        assert draft["destination"] == "Command"
        assert not draft["explicit_channel"]
        assert draft["action"] == (
            "Type into chat" if manual or preset["chat_send_key"] is None else "Send"
        )
        assert draft["mode"] == mode
        assert PASTED_TEXT == []
        assert svc.confirm_pending(draft["id"], countdown=mode == "countdown")
    expected_keys = ([ENTER] if preset["chat_open_key"] == "enter" else [])
    expected_keys += [PASTE]
    if preset["chat_send_key"] == "enter" and not manual:
        expected_keys += [ENTER]
    assert commands(mock_run) == expected_keys
    assert PASTED_TEXT == ["/ready"]
    assert svc.last_channel == previous
    remembered.assert_not_called()


@patch("subprocess.run")
def test_command_preserves_argument_case_and_bypasses_remembered_party(mock_run):
    mock_run.return_value = MagicMock(returncode=0)
    svc = WoWVoiceChat(preset={**WOW_PRESET, "casual_case": True}, lazy_load=True,
                       remember_last_channel=True, last_channel="party")
    assert svc.send_to_wow_chat("command slash whisper Thrall Hello there.")
    assert PASTED_TEXT == ["/whisper Thrall Hello there"]
    assert svc.last_channel == "party"


@pytest.mark.parametrize("mode", ["paste", "ydotool"])
@patch("subprocess.run")
def test_controller_a_submits_after_text_insertion(mock_run, mode, monkeypatch, caplog):
    caplog.set_level("INFO")
    @contextmanager
    def verified(_resolution):
        yield 42
    monkeypatch.setattr('wow_voice_chat.open_output', verified)
    observed = []
    pressed = MagicMock(side_effect=lambda fd: observed.append(len(commands(mock_run))))
    monkeypatch.setattr('wow_voice_chat.press_a', pressed)
    closed = MagicMock(side_effect=lambda fd: observed.append(('B', fd, len(commands(mock_run)))))
    monkeypatch.setattr('wow_voice_chat.press_b', closed)
    monkeypatch.setattr('wow_voice_chat.time.sleep', lambda seconds: observed.append(('wait', seconds)))
    mock_run.return_value = MagicMock(returncode=0)
    svc = make_service({**WOW_PRESET, "chat_send_key": "controller_a"})
    svc.text_insertion_mode = mode
    assert svc.send_to_wow_chat("hello", channel="party")
    sent = commands(mock_run)
    assert sent[0] == ENTER
    assert sent[1][0] == ("key" if mode == "paste" else "type")
    assert len(sent) == 2
    pressed.assert_called_once_with(42)
    closed.assert_called_once_with(42)
    assert observed[-3:] == [2, ('wait', 0.15), ('B', 42, 2)]
    assert f'insertion={mode} manual_send=False channel=party open=enter submit=controller_a_then_b' in caplog.text
    assert 'Chat submission input completed: input=controller_a' in caplog.text
    assert 'Chat close input completed: input=controller_b' in caplog.text
    assert 'hello' not in caplog.text


@pytest.mark.parametrize("manual,channel", [(True, "say"), (False, "type")])
@patch("subprocess.run")
def test_controller_a_respects_manual_and_type_modes(mock_run, manual, channel, monkeypatch, caplog):
    caplog.set_level("INFO")
    pressed, closed = MagicMock(), MagicMock()
    monkeypatch.setattr('wow_voice_chat.press_a', pressed)
    monkeypatch.setattr('wow_voice_chat.press_b', closed)
    mock_run.return_value = MagicMock(returncode=0)
    svc = make_service({**WOW_PRESET, "chat_send_key": "controller_a"})
    svc.manual_send = manual
    assert svc.send_to_wow_chat("hello", channel=channel)
    assert commands(mock_run) == ([ENTER, PASTE] if manual else [PASTE])
    pressed.assert_not_called()
    closed.assert_not_called()
    reason = 'manual_send' if manual else 'type_channel'
    assert f'Chat submission skipped: reason={reason}' in caplog.text
    assert 'Chat submission attempted' not in caplog.text


@pytest.mark.parametrize("failure", [1, 2])
@patch("subprocess.run")
def test_controller_a_reports_insertion_and_submission_failures(mock_run, failure, monkeypatch, caplog):
    @contextmanager
    def verified(_resolution):
        yield 42
    monkeypatch.setattr('wow_voice_chat.open_output', verified)
    pressed = MagicMock(side_effect=RuntimeError('submission failed') if failure == 2 else None)
    monkeypatch.setattr('wow_voice_chat.press_a', pressed)
    closed = MagicMock()
    monkeypatch.setattr('wow_voice_chat.press_b', closed)
    mock_run.side_effect = [MagicMock(returncode=1 if index == failure else 0)
                            for index in range(3)]
    svc = make_service({**WOW_PRESET, "chat_send_key": "controller_a"})
    assert not svc.send_to_wow_chat("hello", channel="say")
    assert len(commands(mock_run)) == 2
    assert pressed.call_count == (1 if failure == 2 else 0)
    closed.assert_not_called()
    stage = 'insert_text' if failure == 1 else 'submit_a'
    assert f'Text injection failed: stage={stage}' in caplog.text
    assert 'Chat submission input completed' not in caplog.text


@patch('subprocess.run')
def test_ambiguous_controller_preserves_draft_without_typing(mock_run):
    svc = make_service({**WOW_PRESET, 'chat_send_key': 'controller_a'})
    svc.queue_transcription('hello', controller_output={'status': 'ambiguous', 'target': None})
    mock_run.assert_not_called()
    assert svc.pending_snapshot()['mode'] == 'review'
    assert 'ambiguous' in svc.pending_snapshot()['error']


def test_controller_destination_stays_with_review_draft(monkeypatch):
    svc = make_service({**WOW_PRESET, 'chat_send_key': 'controller_a'})
    svc.review_mode = True
    destination = {'status': 'single_candidate', 'target': {'path': 'original'}}
    svc.queue_transcription('hello', controller_output=destination)
    destination['target']['path'] = 'another'
    send = MagicMock(return_value=True)
    monkeypatch.setattr(svc, 'send_to_wow_chat', send)
    assert svc.confirm_pending(svc.pending_snapshot()['id'])
    assert send.call_args.kwargs['controller_output']['target']['path'] == 'original'


def test_recording_freezes_controller_snapshot(monkeypatch):
    svc = make_service({**WOW_PRESET, 'chat_send_key': 'controller_a'})
    svc.test_mode = True
    source = {'output_controller': {'status': 'single_candidate', 'target': {'path': 'first'}}}
    monkeypatch.setattr('wow_voice_chat.ensure_audio_environment', lambda *args: None)
    svc.start_recording(controller_source=source)
    source['output_controller']['target']['path'] = 'second'
    assert svc._recording_controller_output['target']['path'] == 'first'
    svc.start_recording(controller_source=source)
    assert svc._recording_controller_output['target']['path'] == 'first'
    svc.is_recording = False
    svc.start_recording()
    assert svc._recording_controller_output['status'] == 'missing_source'


def test_no_submission_profile_labels_review_as_typing():
    svc = make_service({**WOW_PRESET, "chat_send_key": None})
    svc.review_mode = True
    svc.queue_transcription("party hello")
    assert svc.pending_snapshot()["action"] == "Type into chat"


@patch('subprocess.run')
def test_b_failure_after_a_does_not_queue_already_submitted_message(mock_run, monkeypatch, caplog):
    @contextmanager
    def verified(_resolution):
        yield 42
    monkeypatch.setattr('wow_voice_chat.open_output', verified)
    pressed = MagicMock()
    monkeypatch.setattr('wow_voice_chat.press_a', pressed)
    monkeypatch.setattr('wow_voice_chat.press_b', MagicMock(side_effect=OSError('disconnected')))
    monkeypatch.setattr('wow_voice_chat.time.sleep', lambda seconds: None)
    mock_run.return_value = MagicMock(returncode=0)
    svc = make_service({**WOW_PRESET, 'chat_send_key': 'controller_a'})
    svc.queue_transcription('hello', controller_output={'status': 'single_candidate', 'target': {}})
    pressed.assert_called_once_with(42)
    assert svc.pending_snapshot() is None
    assert 'controller B failed to close chat' in caplog.text
