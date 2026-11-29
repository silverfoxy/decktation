import asyncio
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock

import pytest

import decktation_backend as backend


@pytest.fixture
def runtime(monkeypatch, tmp_path):
    plugin = backend.Plugin
    for name in ("CONFIG_DIR", "plugin_path"):
        monkeypatch.setattr(backend, name, str(tmp_path))
    for name in ("BUTTON_CONFIG_FILE", "YDOTOOL_SOCKET", "PID_FILE", "STATE_FILE",
                 "PREVIEW_FILE", "CONTROLLER_TYPE_FILE", "HAPTIC_SOURCE_FILE",
                 "RECENT_SOURCE_FILE", "CONTROLLER_STATUS_FILE"):
        monkeypatch.setattr(backend, name, str(tmp_path / name))
    bin_dir = tmp_path / "bin"
    bin_dir.mkdir()
    for name in ("ydotoold", "controller_listener.py"):
        (bin_dir / name).touch()
    for name in ("listener_process", "ydotoold_process", "voice_service", "recording_overlay",
                 "recording_volume", "haptic_feedback", "controller_debug", "binding_session",
                 "poll_thread"):
        monkeypatch.setattr(plugin, name, None)
    for name in ("controller_enabled", "ydotoold_ready", "poll_running"):
        monkeypatch.setattr(plugin, name, False)
    monkeypatch.setattr(plugin, "enable_transition_lock", asyncio.Lock())
    monkeypatch.setattr(backend, "_game_presets", {})
    monkeypatch.setattr(backend, "cleanup_stale", Mock())
    monkeypatch.setattr(backend, "WoWVoiceChat", Mock())
    monkeypatch.setattr(plugin, "poll_button_state", Mock())
    monkeypatch.setattr(backend, "time", SimpleNamespace(
        sleep=Mock(), time=backend.time.time, monotonic=backend.time.monotonic))

    def spawn(args, **_kwargs):
        if args[0] == str(bin_dir / "ydotoold"):
            Path(backend.YDOTOOL_SOCKET).touch()
        process = Mock(stdout=(), pid=1234)
        process.poll.return_value = None
        return process

    popen = Mock(side_effect=spawn)
    monkeypatch.setattr(backend, "subprocess", SimpleNamespace(
        Popen=popen, PIPE=backend.subprocess.PIPE, STDOUT=backend.subprocess.STDOUT))
    return plugin(), popen


@pytest.mark.parametrize("saved_enabled", [None, False, True])
@pytest.mark.parametrize("keyboard_backend", ["xtest", "ydotool"])
def test_reload_respects_saved_enable_setting(runtime, saved_enabled, keyboard_backend):
    plugin, popen = runtime
    config = {"keyboardBackend": keyboard_backend}
    if saved_enabled is not None:
        config["enabled"] = saved_enabled
    backend._write_button_config(config)
    asyncio.run(plugin._main())

    assert plugin.voice_service is not None
    assert plugin.controller_enabled is bool(saved_enabled)
    assert popen.call_count == (1 + (keyboard_backend == "ydotool") if saved_enabled else 0)


def test_toggle_releases_and_restarts_both_input_processes(runtime):
    plugin, popen = runtime
    backend._write_button_config({"keyboardBackend": "ydotool"})

    async def toggle():
        assert (await plugin.set_enabled(True))["success"]
        listener, keyboard = plugin.listener_process, plugin.ydotoold_process
        assert (await plugin.set_enabled(True))["success"]
        assert popen.call_count == 2
        binding = await plugin.start_binding_capture()
        assert binding["success"]
        Path(backend.CONTROLLER_STATUS_FILE).touch()

        assert (await plugin.set_enabled(False))["success"]
        assert backend._read_button_config()["enabled"] is False
        assert plugin.listener_process is plugin.ydotoold_process is None
        assert not Path(backend.YDOTOOL_SOCKET).exists()
        assert not Path(backend.CONTROLLER_STATUS_FILE).exists()
        assert not (await plugin.get_binding_capture(binding["session"]))["success"]
        listener.kill.assert_called_once()
        listener.wait.assert_called_once()
        keyboard.terminate.assert_called_once()
        keyboard.wait.assert_called_once()

        assert not (await plugin.start_binding_capture())["success"]
        assert not (await plugin.start_controller_debug())["success"]
        assert (await plugin.set_button_config(["L4"]))["success"]
        assert (await plugin.set_exact_binding(True))["success"]
        assert (await plugin.set_controller_backend("sdl"))["success"]
        assert popen.call_count == 2

        assert (await plugin.set_enabled(True))["success"]
        assert backend._read_button_config()["enabled"] is True
        assert plugin.listener_process is not listener and plugin.ydotoold_process is not keyboard
        assert popen.call_count == 4
        assert popen.call_args.kwargs["env"]["DECKTATION_CONTROLLER_BACKEND"] == "sdl"

    asyncio.run(toggle())


def test_listener_start_failure_stops_keyboard_and_allows_retry(runtime):
    plugin, popen = runtime
    backend._write_button_config({"keyboardBackend": "ydotool"})
    listener_script = Path(backend.plugin_path) / "bin" / "controller_listener.py"
    listener_script.unlink()

    result = asyncio.run(plugin.set_enabled(True))
    assert not result["success"]
    assert not plugin.controller_enabled
    assert not backend._read_button_config()["enabled"]
    assert plugin.ydotoold_process is None
    assert not Path(backend.YDOTOOL_SOCKET).exists()
    assert popen.call_count == 1

    listener_script.touch()
    assert asyncio.run(plugin.set_enabled(True))["success"]
    assert popen.call_count == 3
