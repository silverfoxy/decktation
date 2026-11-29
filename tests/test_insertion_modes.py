"""Input mode selection and disabled Gamescope boundaries."""
import asyncio
import json
import shutil
import pytest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import decktation_backend as backend
from wow_voice_chat import WoWVoiceChat
from xtest_keyboard import XTestKeyboardError


GENERIC = {"chat_open_key": None, "chat_send_key": None, "default_channel": "type", "channels": {"type": ""}}
CHAT = {"chat_open_key": "enter", "chat_send_key": "enter", "default_channel": "say", "channels": {"say": "/s "}}


@pytest.fixture(autouse=True)
def bundled_ydotool(monkeypatch):
    monkeypatch.setattr(shutil, "which", lambda name: "/bin/true" if name == "ydotool" else None)


def test_modes_default_and_legacy_migration(tmp_path, monkeypatch):
    config = tmp_path / "button_config.json"
    monkeypatch.setattr(backend, "BUTTON_CONFIG_FILE", str(config))
    assert backend._read_button_config()["textInsertionMode"] == "paste"
    config.write_text(json.dumps({"typeAsKeys": True, "manualSend": True}))
    assert backend._read_button_config()["textInsertionMode"] == "ydotool"
    config.write_text(json.dumps({"textInsertionMode": ["gamescope"], "typeAsKeys": True, "manualSend": True}))
    assert backend._read_button_config()["textInsertionMode"] == "paste"
    assert backend._read_button_config()["typeAsKeys"] is False
    assert backend._read_button_config()["manualSend"] is True


def test_disabled_gamescope_resets_to_paste(tmp_path, monkeypatch):
    config = tmp_path / "button_config.json"
    monkeypatch.setattr(backend, "BUTTON_CONFIG_FILE", str(config))
    config.write_text(json.dumps({"textInsertionMode": "gamescope", "typeAsKeys": True}))
    saved = backend._read_button_config()
    assert saved["textInsertionMode"] == "paste"
    assert saved["typeAsKeys"] is False


def test_typing_persists_and_gamescope_is_rejected(tmp_path, monkeypatch):
    config = tmp_path / "button_config.json"
    monkeypatch.setattr(backend, "BUTTON_CONFIG_FILE", str(config))
    service = SimpleNamespace(text_insertion_mode="paste", cancel_pending=lambda: None)
    monkeypatch.setattr(backend.Plugin, "voice_service", service)
    plugin = backend.Plugin()
    assert asyncio.run(plugin.set_text_insertion_mode("ydotool"))["success"]
    assert service.text_insertion_mode == "ydotool"
    for mode in ("gamescope", "other"):
        assert not asyncio.run(plugin.set_text_insertion_mode(mode))["success"]
        assert backend._read_button_config()["textInsertionMode"] == "ydotool"
    with pytest.raises(ValueError):
        backend._write_button_config({"textInsertionMode": "gamescope"})


@patch("subprocess.run")
def test_disabled_gamescope_never_opens_chat_or_injects(mock_run):
    svc = WoWVoiceChat(preset=CHAT, lazy_load=True, text_insertion_mode="gamescope")
    assert not svc.send_to_wow_chat("hello", channel="say")
    mock_run.assert_not_called()


def test_keyboard_backend_switch_preserves_type_setting(tmp_path, monkeypatch):
    monkeypatch.setattr(backend, "BUTTON_CONFIG_FILE", str(tmp_path / "button_config.json"))
    service = WoWVoiceChat(preset=CHAT, lazy_load=True, keyboard_backend="xtest")
    monkeypatch.setattr(backend.Plugin, "voice_service", service)
    monkeypatch.setattr(backend.Plugin, "controller_enabled", True)
    monkeypatch.setattr(backend.Plugin, "ydotoold_ready", False)
    start = MagicMock(return_value=False)
    monkeypatch.setattr(backend.Plugin, "start_ydotoold", start)
    plugin = backend.Plugin()
    assert asyncio.run(plugin.set_text_insertion_mode("ydotool"))["success"]
    assert not asyncio.run(plugin.set_keyboard_backend("ydotool"))["success"]
    assert backend._read_button_config()["keyboardBackend"] == service.keyboard_backend == "xtest"
    start.return_value = True
    assert asyncio.run(plugin.set_keyboard_backend("ydotool"))["success"]
    saved = backend._read_button_config()
    assert saved["keyboardBackend"] == service.keyboard_backend == "ydotool"
    assert saved["textInsertionMode"] == service.text_insertion_mode == "ydotool"
    assert asyncio.run(plugin.set_keyboard_backend("xtest"))["success"]
    assert service.keyboard_backend == "xtest"


@pytest.mark.parametrize("mode", ["paste", "ydotool"])
def test_xtest_opens_inserts_and_submits_without_ydotool(mode, monkeypatch):
    from contextlib import nullcontext
    from unittest.mock import call

    keyboard = MagicMock()
    prepare = MagicMock(return_value=keyboard)
    clipboard = MagicMock(return_value=nullcontext())
    monkeypatch.setattr("wow_voice_chat.prepare_xtest_keyboard", prepare)
    monkeypatch.setattr("wow_voice_chat.temporary_clipboard", clipboard)
    monkeypatch.setattr("wow_voice_chat._prepare_ydotool_keyboard", MagicMock(side_effect=AssertionError))
    svc = WoWVoiceChat(preset=CHAT, lazy_load=True, text_insertion_mode=mode, keyboard_backend="xtest")
    assert svc.send_to_wow_chat("hello", controller_output={"status": "ambiguous"})
    if mode == "paste":
        prepare.assert_called_once_with(None)
        assert clipboard.call_args.args[0] == "/s hello"
        insert = call("paste")
    else:
        prepare.assert_called_once_with("/s hello")
        clipboard.assert_not_called()
        insert = call("type", "/s hello", 1, 0)
    assert keyboard.call_args_list == [call("enter"), insert, call("enter")]


def test_xtest_preflight_failure_preserves_draft_without_opening_chat(monkeypatch):
    prepare = MagicMock(side_effect=XTestKeyboardError("XTEST keyboard unavailable."))
    monkeypatch.setattr("wow_voice_chat.prepare_xtest_keyboard", prepare)
    clipboard = MagicMock()
    monkeypatch.setattr("wow_voice_chat.temporary_clipboard", clipboard)
    svc = WoWVoiceChat(preset=CHAT, lazy_load=True, keyboard_backend="xtest")
    svc.queue_transcription("hello")
    clipboard.assert_not_called()
    assert svc.pending_snapshot()["mode"] == "review"
    assert "XTEST keyboard unavailable" in svc.pending_snapshot()["error"]
