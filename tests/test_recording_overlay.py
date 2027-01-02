import asyncio
import threading
from types import SimpleNamespace
from unittest.mock import MagicMock
import json

import pytest

import decktation_backend
import recording_overlay_manager
from recording_overlay_manager import RecordingOverlay


@pytest.mark.parametrize("outcome", [
    "review", "countdown", "fallback", "empty", "stale", "no_send", "error", "non_live", "preview_reset",
])
def test_stop_rpc_keeps_live_card_until_finalization_finishes(tmp_path, monkeypatch, outcome):
    import wow_voice_chat

    plugin = decktation_backend.Plugin
    overlay = RecordingOverlay("/plugin", MagicMock(), enabled=False)
    overlay.enabled = True
    overlay.display = ":1"
    overlay.directory = tmp_path
    overlay.process = MagicMock()
    overlay.process.poll.return_value = None
    process = overlay.process
    monkeypatch.setattr(plugin, "recording_overlay", overlay)
    monkeypatch.setattr(plugin, "review_armed_id", None)
    monkeypatch.setattr(decktation_backend, "_read_button_config", lambda: {
        "recordingIndicator": "overlay", "buttons": ["L1", "R1"],
    })
    service = wow_voice_chat.WoWVoiceChat(
        lazy_load=True, review_mode=outcome != "countdown",
        confirm_delay=outcome == "countdown", pending_callback=plugin._pending_changed,
    )
    monkeypatch.setattr(plugin, "voice_service", service)
    monkeypatch.setattr(service, "send_to_wow_chat", MagicMock())
    service.is_recording = True
    service.audio_queue.put(object())
    overlay.show("compact")
    if outcome != "non_live":
        overlay.set_live_preview("live", "guess")
    if outcome == "preview_reset":
        overlay.set_live_preview("", "")
    state_file = tmp_path / "state"
    live = json.loads(state_file.read_text())
    if outcome == "preview_reset":
        assert live["live_preview"] == ["", ""]
    finalizing = threading.Event()
    release = threading.Event()

    def finish():
        finalizing.set()
        assert release.wait(5), "test did not release finalizer"
        if outcome == "error":
            raise RuntimeError("decoder error")
        return "" if outcome == "empty" else "final text"

    if outcome == "fallback":
        monkeypatch.setattr(service, "_finish_live_preview", lambda: None)
        monkeypatch.setattr(wow_voice_chat, "np", SimpleNamespace(concatenate=lambda blocks, axis: blocks))
        monkeypatch.setattr(service, "transcribe_audio", lambda _audio: finish())
    else:
        monkeypatch.setattr(service, "_finish_live_preview", finish)

    async def stop():
        task = asyncio.create_task(plugin.stop_recording(None, send=outcome != "no_send"))
        try:
            assert await asyncio.to_thread(finalizing.wait, 5)
            if outcome == "non_live":
                assert json.loads(state_file.read_text()) == {"mode": "transcribing"}
            else:
                frozen = dict(live, mode="transcribing")
                assert json.loads(state_file.read_text()) == frozen
                overlay.set_live_preview("", "")
                overlay.set_live_preview("late", "partial")
                assert json.loads(state_file.read_text()) == frozen
            assert service.pending_snapshot() is None
            assert service._pending_timer is None
            assert not overlay.preview_ready("old-draft")
            if outcome == "stale":
                assert not service.cancel_pending()
        finally:
            release.set()
            result = await task
        assert result["success"] == (outcome != "error")

    try:
        asyncio.run(stop())
        state = json.loads(state_file.read_text())
        assert overlay.process is process
        if outcome in {"review", "countdown", "fallback", "non_live", "preview_reset"}:
            draft = service.pending_snapshot()
            assert state["id"] == draft["id"]
            assert state["mode"] == ("countdown" if outcome == "countdown" else "review")
            assert state["text"] == "final text"
            assert "live_preview" not in state
            assert state.get("live_card", False) == (outcome != "non_live")
            plugin._pending_changed(draft)
            assert json.loads(state_file.read_text()).get("live_card", False) == (outcome != "non_live")
            assert bool(state["deadline"]) == (outcome == "countdown")
            assert service.cancel_pending(draft["id"])
            assert json.loads(state_file.read_text()) == {"mode": "hidden"}
        else:
            assert service.pending_snapshot() is None
            assert state == {"mode": "hidden"}
        service.send_to_wow_chat.assert_not_called()
    finally:
        service.cancel_pending()


def test_resolves_decky_user_home_owner_without_assuming_account_name(monkeypatch):
    user = SimpleNamespace(
        pw_uid=2345,
        pw_gid=2345,
        pw_dir="/home/gamer",
        pw_name="gamer",
    )
    monkeypatch.setattr(recording_overlay_manager.os, "stat", lambda _path: SimpleNamespace(st_uid=2345))
    monkeypatch.setattr(recording_overlay_manager.pwd, "getpwuid", lambda uid: user if uid == 2345 else None)

    overlay = RecordingOverlay("/plugin", MagicMock(), "/home/gamer", enabled=False)

    assert overlay.session_user is user
    assert overlay._env(":1")["XDG_RUNTIME_DIR"] == "/run/user/2345"


def test_show_schedules_discovery_without_running_probe_inline(monkeypatch):
    overlay = RecordingOverlay("/plugin", MagicMock(), enabled=False)
    overlay.enabled = True
    overlay.session_user = SimpleNamespace(pw_uid=1000, pw_gid=1000)
    scheduled = MagicMock()
    monkeypatch.setattr(overlay, "_start_display_discovery", scheduled)
    monkeypatch.setattr(overlay, "_find_display", MagicMock(side_effect=AssertionError("inline probe")))

    overlay.show("compact")

    scheduled.assert_called_once_with()
    assert overlay.desired_state == "compact"


@pytest.mark.parametrize('uid, credentials', [
    (0, {'user': 1000, 'group': 1000, 'extra_groups': []}),
    (1000, {}),
])
def test_display_probe_uses_existing_identity_when_rootless(monkeypatch, uid, credentials):
    overlay = RecordingOverlay('/plugin', MagicMock(), enabled=False)
    overlay.session_user = SimpleNamespace(pw_uid=1000, pw_gid=1000, pw_dir='/home/deck', pw_name='deck')
    monkeypatch.setattr(recording_overlay_manager.os, 'geteuid', lambda: uid)
    monkeypatch.setattr(overlay, '_display_candidates', lambda: [':0'])
    run = MagicMock(return_value=SimpleNamespace(returncode=0, stdout='GAMESCOPE_XWAYLAND_SERVER_ID = 0'))
    monkeypatch.setattr(recording_overlay_manager.subprocess, 'run', run)

    assert overlay._find_display() == ':0'
    assert {key: value for key, value in run.call_args.kwargs.items()
            if key in {'user', 'group', 'extra_groups'}} == credentials


def test_discovery_uses_latest_visible_state(monkeypatch):
    overlay = RecordingOverlay("/plugin", MagicMock(), enabled=False)
    overlay.enabled = True
    overlay.session_user = SimpleNamespace(pw_uid=1000, pw_gid=1000)
    overlay.desired_state = "transcribing"
    monkeypatch.setattr(overlay, "_find_display", lambda: ":1")
    show_ready = MagicMock()
    monkeypatch.setattr(overlay, "_show_ready", show_ready)

    overlay._discover_display()

    assert overlay.display == ":1"
    show_ready.assert_called_once_with("transcribing")


def test_hide_prevents_late_discovery_from_showing_stale_state(monkeypatch):
    overlay = RecordingOverlay("/plugin", MagicMock(), enabled=False)
    overlay.enabled = True
    overlay.session_user = SimpleNamespace(pw_uid=1000, pw_gid=1000)
    overlay.desired_state = "hidden"
    monkeypatch.setattr(overlay, "_find_display", lambda: ":1")
    show_ready = MagicMock()
    monkeypatch.setattr(overlay, "_show_ready", show_ready)

    overlay._discover_display()

    assert overlay.display == ":1"
    show_ready.assert_not_called()


def test_legacy_notification_setting_migrates_to_recording_cue(tmp_path, monkeypatch):
    config_file = tmp_path / "button_config.json"
    config_file.write_text(json.dumps({"showNotifications": False}))
    monkeypatch.setattr(decktation_backend, "BUTTON_CONFIG_FILE", str(config_file))

    config = decktation_backend._read_button_config()

    assert config["recordingIndicator"] == "none"


def test_overlay_mode_keeps_legacy_notifications_flag_compatible(tmp_path, monkeypatch):
    config_file = tmp_path / "button_config.json"
    monkeypatch.setattr(decktation_backend, "BUTTON_CONFIG_FILE", str(config_file))

    written = decktation_backend._write_button_config({"recordingIndicator": "overlay"})

    assert written["recordingIndicator"] == "overlay"
    assert written["showNotifications"] is True

def test_toast_recording_cue_migrates_to_overlay(tmp_path, monkeypatch):
    config_file = tmp_path / "button_config.json"
    config_file.write_text(json.dumps({"recordingIndicator": "toast", "showNotifications": True}))
    monkeypatch.setattr(decktation_backend, "BUTTON_CONFIG_FILE", str(config_file))

    assert decktation_backend.DEFAULT_BUTTON_CONFIG["recordingIndicator"] == "overlay"
    assert decktation_backend._read_button_config()["recordingIndicator"] == "overlay"
    assert decktation_backend._write_button_config({"recordingIndicator": "overlay"})["recordingIndicator"] == "overlay"

def test_old_toast_overrides_legacy_disabled_flag_and_persists_overlay(tmp_path, monkeypatch):
    config_file = tmp_path / "button_config.json"
    config_file.write_text(json.dumps({"recordingIndicator": "toast", "showNotifications": False}))
    monkeypatch.setattr(decktation_backend, "BUTTON_CONFIG_FILE", str(config_file))

    config = decktation_backend._read_button_config()
    assert config["recordingIndicator"] == "overlay"
    decktation_backend._write_button_config(config)
    saved = json.loads(config_file.read_text())
    assert saved["recordingIndicator"] == "overlay"
    assert saved["showNotifications"] is True

def test_legacy_enabled_notifications_migrate_to_overlay(tmp_path, monkeypatch):
    config_file = tmp_path / "button_config.json"
    config_file.write_text(json.dumps({"showNotifications": True}))
    monkeypatch.setattr(decktation_backend, "BUTTON_CONFIG_FILE", str(config_file))

    assert decktation_backend._read_button_config()["recordingIndicator"] == "overlay"

def test_explicit_none_remains_none(tmp_path, monkeypatch):
    config_file = tmp_path / "button_config.json"
    config_file.write_text(json.dumps({"recordingIndicator": "none", "showNotifications": True}))
    monkeypatch.setattr(decktation_backend, "BUTTON_CONFIG_FILE", str(config_file))

    assert decktation_backend._read_button_config()["recordingIndicator"] == "none"

def test_toast_recording_cue_is_rejected_by_rpc(tmp_path, monkeypatch):
    config_file = tmp_path / "button_config.json"
    monkeypatch.setattr(decktation_backend, "BUTTON_CONFIG_FILE", str(config_file))

    result = asyncio.run(decktation_backend.Plugin().set_recording_indicator("toast"))
    assert result["success"] is False
    assert "Unsupported recording indicator" in result["error"]


def test_model_size_rpc_reports_resident_vulkan_reload(tmp_path, monkeypatch):
    config_file = tmp_path / "button_config.json"
    monkeypatch.setattr(decktation_backend, "BUTTON_CONFIG_FILE", str(config_file))

    async def run_inline(function, *args):
        return function(*args)

    monkeypatch.setattr(decktation_backend.asyncio, "to_thread", run_inline)
    service = MagicMock()
    service.is_model_ready.return_value = True
    service.set_model_size.return_value = True
    monkeypatch.setattr(decktation_backend.Plugin, "voice_service", service)

    result = asyncio.run(decktation_backend.Plugin().set_model_size("small"))

    assert result == {"success": True, "modelSize": "small", "reloaded": True}
    service.set_model_size.assert_called_once_with("small")


def test_status_reports_active_whisper_cpp_device(monkeypatch):
    service = MagicMock()
    service.is_model_ready.return_value = True
    service.model_loading = False
    service.inference_device = "cpu"
    service.is_recording = False
    service.pending_text = None
    service.confirm_delay = 0
    monkeypatch.setattr(decktation_backend.Plugin, "voice_service", service)
    monkeypatch.setattr(decktation_backend.Plugin, "listener_process", None)

    result = asyncio.run(decktation_backend.Plugin().get_status())

    assert result["success"] is True, result
    assert result["model_ready"] is True
    assert result["inference_device"] == "cpu"


def test_status_detail_is_published_with_the_recording_state(tmp_path, monkeypatch):
    overlay = RecordingOverlay("/plugin", MagicMock(), enabled=False)
    overlay.enabled = True
    overlay.directory = tmp_path
    overlay.desired_state = "transcribing"
    monkeypatch.setattr(overlay, "_write_label", lambda: None)

    overlay.set_status("fr · 42%")
    assert json.loads((tmp_path / "state").read_text()) == {"mode": "transcribing", "status": "fr · 42%"}

    overlay.set_status("  ")
    assert json.loads((tmp_path / "state").read_text()) == {"mode": "transcribing"}


def test_status_detail_is_not_written_while_hidden(tmp_path):
    overlay = RecordingOverlay("/plugin", MagicMock(), enabled=False)
    overlay.directory = tmp_path
    overlay.desired_state = "hidden"

    overlay.set_status("fr")

    assert overlay.status == "fr"  # kept for the next recording
    assert not (tmp_path / "state").exists()
