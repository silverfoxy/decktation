import os
import sys
import json
import pwd
import re
import uuid
import asyncio
import traceback
import threading
import subprocess
import tempfile
import time
import shutil
from pathlib import Path

# Decky API v1 uses ``decky``. Keep the old module name as a compatibility
# fallback for stable loader versions that predate the rename.
try:
    import decky
except ImportError:  # pragma: no cover - depends on the installed Decky version
    import decky_plugin as decky

# Keep Decky's configured handlers, log destination, and logging level.
logger = decky.logger

plugin_path = os.environ["DECKY_PLUGIN_DIR"]

# Add bundled dependencies to Python path
dependency_paths = [
    os.path.join(plugin_path, "lib"),  # Legacy GitHub release layout
    # Insert the marketplace runtime last so it takes precedence over stale
    # legacy packages when an existing installation is replaced in place.
    os.path.join(plugin_path, "bin", "python"),
]
for dependency_path in dependency_paths:
    if os.path.exists(dependency_path):
        sys.path.insert(0, dependency_path)
        logger.info(f"Added dependency path: {dependency_path}")

from audio_runtime import ensure_audio_environment, setup_audio_environment
from haptic_feedback import HapticFeedback
from recording_volume import RecordingVolume
from status_hook import StatusHook
from recording_overlay_manager import RecordingOverlay
from binding_capture import read_json, write_json
from controller_debug_report import collect_runtime_metadata
from controller_debug_session import ControllerDebugSession, ACTIVE
from review_gesture import ReviewGesture
from plugin_update import PluginUpdater, cleanup_stale
from tinyasr_languages import effective_language, TINYASR_MODEL_ID

# Decky plugins run outside the desktop user's login environment.  Configure
# the PipeWire runtime before sounddevice is imported by wow_voice_chat.
setup_audio_environment(getattr(decky, "DECKY_USER_HOME", None), logger)

# sounddevice normally searches only system library paths on Linux. Store
# builds bundle PortAudio in bin/lib so the plugin works on clean SteamOS
# installations without modifying the read-only operating system.
bundled_portaudio = os.path.join(plugin_path, "bin", "lib", "libportaudio.so.2")
if os.path.isfile(bundled_portaudio):
    import ctypes.util

    system_find_library = ctypes.util.find_library

    def find_bundled_library(name):
        if name == "portaudio":
            return bundled_portaudio
        return system_find_library(name)

    ctypes.util.find_library = find_bundled_library
    logger.info(f"Using bundled PortAudio: {bundled_portaudio}")

# Add our service to Python path
sys.path.insert(0, plugin_path)

# Import diagnostics support without connecting to Sentry. Collection is
# opt-in and is initialized only after the persisted user preference is read.
telemetry_available = False
telemetry_upload_controller_report = None
plugin_version = "unknown"
rootless_package = False
try:
    with open(os.path.join(plugin_path, "plugin.json")) as version_file:
        manifest = json.load(version_file)
        plugin_version = manifest.get("version", "unknown")
        flags = manifest.get("flags")
        rootless_package = isinstance(flags, list) and "root" not in flags
except (OSError, ValueError, AttributeError):
    logger.warning("updater: installed version unavailable")
try:
    from telemetry import (
        upload_controller_report as telemetry_upload_controller_report,
        breadcrumb as telemetry_breadcrumb,
        capture_error as telemetry_capture_error,
        controller_event as telemetry_controller_event,
        clear_controller_context as telemetry_clear_controller_context,
        count_metric as telemetry_count_metric,
        distribution_metric as telemetry_distribution_metric,
        flush as telemetry_flush,
        finish_dictation_trace as telemetry_finish_dictation,
        is_enabled as telemetry_is_enabled,
        set_enabled as telemetry_set_enabled,
        start_dictation_trace as telemetry_start_dictation,
    )

    telemetry_available = True
except Exception as e:
    telemetry_is_enabled = lambda: False
    logger.error(f"Failed to import diagnostics: {e}")

def report_telemetry_metric(name, value=1, unit=None, **attributes):
    if not telemetry_available or not telemetry_is_enabled():
        return
    if unit is None:
        telemetry_count_metric(name, value, **attributes)
    else:
        telemetry_distribution_metric(name, value, unit, **attributes)


# Read consent before importing optional voice dependencies so startup import
# failures can be captured for users who have opted in.
decky_user_home = getattr(decky, "DECKY_USER_HOME", "/home/deck")
CONFIG_DIR = getattr(
    decky,
    "DECKY_SETTINGS_DIR",
    os.path.join(decky_user_home, "homebrew", "settings", "decktation"),
)
os.makedirs(CONFIG_DIR, exist_ok=True)
BUTTON_CONFIG_FILE = os.path.join(CONFIG_DIR, "button_config.json")

if telemetry_available:
    try:
        if os.path.exists(BUTTON_CONFIG_FILE):
            with open(BUTTON_CONFIG_FILE, "r") as diagnostics_config_file:
                diagnostics_config = json.load(diagnostics_config_file)
            diagnostics_enabled = bool(diagnostics_config.get("shareDiagnostics", False))
        else:
            diagnostics_enabled = False
        telemetry_set_enabled(diagnostics_enabled, plugin_version)
        if telemetry_is_enabled():
            telemetry_breadcrumb("plugin.initializing")
    except Exception as e:
        logger.error(f"Failed to initialize diagnostics: {e}")

# Debug: Log Python environment
logger.info(f"Python executable: {sys.executable}")
logger.info(f"Python version: {sys.version}")
logger.info(f"sys.path (first 5): {sys.path[:5]}")
logger.info(f"Current working directory: {os.getcwd()}")

# Import our voice chat service
WoWVoiceChat = None
try:
    import wow_voice_chat
    wow_voice_chat.logger = logger
    from wow_voice_chat import WoWVoiceChat
    logger.info("Voice service source: %s", wow_voice_chat.__file__)
    logger.info("Successfully imported WoWVoiceChat")
except ImportError as e:
    logger.error(f"Failed to import WoWVoiceChat: {e}")
    logger.error(f"Traceback: {traceback.format_exc()}")
    if telemetry_is_enabled():
        telemetry_capture_error("voice_service.import_failed", e)

# Keep rootless controller IPC separate from files left by a root-run install.
_controller_ipc = tempfile.TemporaryDirectory(prefix="decktation-controller-") if os.geteuid() else None
CONTROLLER_IPC_DIR = _controller_ipc.name if _controller_ipc else "/tmp"
STATE_FILE = os.path.join(CONTROLLER_IPC_DIR, "decktation_l5")
PREVIEW_FILE = os.path.join(CONTROLLER_IPC_DIR, "decktation_button_preview")
PID_FILE = os.path.join(CONTROLLER_IPC_DIR, "decktation_listener.pid")
CONTROLLER_TYPE_FILE = os.path.join(CONTROLLER_IPC_DIR, "decktation_controller_type")
HAPTIC_SOURCE_FILE = os.path.join(CONTROLLER_IPC_DIR, "decktation_haptic_source.json")
RECENT_SOURCE_FILE = os.path.join(CONTROLLER_IPC_DIR, "decktation_recent_controller.json")
CONTROLLER_STATUS_FILE = os.path.join(CONTROLLER_IPC_DIR, "decktation_controller_status")
# Decktation owns this socket and never modifies a system ydotool service.
YDOTOOL_SOCKET = "/tmp/decktation-ydotool.sock"

PRESETS_FILE = os.path.join(plugin_path, "game_presets.json")
if not os.path.exists(PRESETS_FILE):
    # Decky's builder installs the contents of defaults/ at the plugin root.
    # Keep source-tree execution useful for tests and local development.
    PRESETS_FILE = os.path.join(plugin_path, "defaults", "game_presets.json")

DEFAULT_BUTTON_CONFIG = {
    "controllerBackend": "legacy",
    "controllerBackendOptIn": False,
    "buttons": ["L1", "R1"],
    "exactBindingMs": 0,
    "showNotifications": True,
    "hapticFeedback": False,
    "recordingVolume": "off",
    "recordingIndicator": "overlay",
    "statusHookCommand": "",
    "enabled": False,
    "game": "wow",
    "confirmMode": False,
    "sendingMode": "immediate",
    "manualSend": False,
    "typeAsKeys": False,
    "textInsertionMode": "paste",
    "keyboardBackend": "xtest",
    "rememberLastChannel": False,
    "lastChannel": None,
    "shareDiagnostics": False,
    "modelSize": "base",
    "transcriptionLanguage": "auto",
    "spokenPunctuation": False,
}

SUPPORTED_WHISPER_MODEL_SIZES = {"base", "small", "medium", "parakeet-v3", "parakeet-ultra", TINYASR_MODEL_ID}
SUPPORTED_RECORDING_INDICATORS = {"overlay", "none"}

SUPPORTED_WHISPER_LANGUAGES = {
    "af", "am", "ar", "as", "az", "ba", "be", "bg", "bn", "bo", "br",
    "bs", "ca", "cs", "cy", "da", "de", "el", "en", "es", "et", "eu",
    "fa", "fi", "fo", "fr", "gl", "gu", "ha", "haw", "he", "hi", "hr",
    "ht", "hu", "hy", "id", "is", "it", "ja", "jw", "ka", "kk", "km",
    "kn", "ko", "la", "lb", "ln", "lo", "lt", "lv", "mg", "mi", "mk",
    "ml", "mn", "mr", "ms", "mt", "my", "ne", "nl", "nn", "no", "oc",
    "pa", "pl", "ps", "pt", "ro", "ru", "sa", "sd", "si", "sk", "sl",
    "sn", "so", "sq", "sr", "su", "sv", "sw", "ta", "te", "tg", "th",
    "tk", "tl", "tr", "tt", "uk", "ur", "uz", "vi", "yi", "yo", "yue",
    "zh",
}


def _normalize_transcription_language(language):
    language = (language or "auto").strip().lower()
    if language in ("", "auto"):
        return "auto"
    if language not in SUPPORTED_WHISPER_LANGUAGES:
        raise ValueError(f"Unsupported transcription language: {language}")
    return language


def _profile_editor_language(model_size, language):
    """The language a game profile should show for the active backend."""
    if model_size.startswith("parakeet-"):
        return "auto"
    if model_size == TINYASR_MODEL_ID:
        return language if language == "auto" else effective_language(language)
    return language


def _normalize_model_size(model_size):
    model_size = (model_size or "base").strip().lower()
    if model_size not in SUPPORTED_WHISPER_MODEL_SIZES:
        raise ValueError(f"Unsupported model size: {model_size}")
    return model_size


def _normalize_recording_indicator(indicator):
    indicator = (indicator or "overlay").strip().lower()
    if indicator not in SUPPORTED_RECORDING_INDICATORS:
        raise ValueError(f"Unsupported recording indicator: {indicator}")
    return indicator


_status_hooks = StatusHook()


def _status_hook(event):
    try:
        _status_hooks.submit(
            _read_button_config().get("statusHookCommand", ""), event,
            getattr(decky, "DECKY_USER_HOME", None),
        )
    except Exception:
        logger.exception("Could not queue status hook for %s", event)


def _read_button_config():
    config = dict(DEFAULT_BUTTON_CONFIG)
    saved_config = {}
    if os.path.exists(BUTTON_CONFIG_FILE):
        with open(BUTTON_CONFIG_FILE, "r") as config_file:
            saved_config = json.load(config_file)
        if isinstance(saved_config, dict):
            config.update(saved_config)

    # Replace old toast cues with the overlay, retaining explicit None and
    # the older disabled-notifications preference when no cue was saved.
    if "recordingIndicator" not in saved_config:
        config["recordingIndicator"] = "none" if config.get("showNotifications") is False else "overlay"
    elif config.get("recordingIndicator") == "toast":
        config["recordingIndicator"] = "overlay"

    if "sendingMode" not in saved_config:
        config["sendingMode"] = "countdown" if config.get("confirmMode") else "immediate"
    if config.get("sendingMode") not in {"immediate", "countdown", "review"}:
        config["sendingMode"] = "immediate"

    if "textInsertionMode" not in saved_config:
        config["textInsertionMode"] = "ydotool" if config.get("typeAsKeys") is True else "paste"
    if type(config["textInsertionMode"]) is not str or config["textInsertionMode"] not in {"paste", "ydotool"}:
        config["textInsertionMode"] = "paste"
    config["typeAsKeys"] = config["textInsertionMode"] != "paste"
    if config["keyboardBackend"] not in ("xtest", "ydotool"):
        config["keyboardBackend"] = DEFAULT_BUTTON_CONFIG["keyboardBackend"]
    config["transcriptionLanguage"] = _normalize_transcription_language(
        config.get("transcriptionLanguage")
    )
    config["modelSize"] = _normalize_model_size(config.get("modelSize"))
    config["recordingIndicator"] = _normalize_recording_indicator(
        config.get("recordingIndicator")
    )
    config["translateToEnglish"] = False
    if (config.get("controllerBackend") not in ("sdl", "legacy") or
            (config.get("controllerBackend") == "sdl" and config.get("controllerBackendOptIn") is not True)):
        config["controllerBackend"] = "legacy"
    return config


def _write_button_config(config):
    normalized_config = dict(DEFAULT_BUTTON_CONFIG)
    normalized_config.update(config)
    if normalized_config.get("controllerBackend") not in ("sdl", "legacy"):
        raise ValueError("Unsupported controller backend")
    if type(normalized_config.get("textInsertionMode")) is not str or normalized_config["textInsertionMode"] not in {"paste", "ydotool"}:
        raise ValueError("Unsupported text insertion mode")
    normalized_config["typeAsKeys"] = normalized_config["textInsertionMode"] != "paste"
    if normalized_config["keyboardBackend"] not in ("xtest", "ydotool"):
        raise ValueError("Unsupported keyboard backend")
    normalized_config["transcriptionLanguage"] = _normalize_transcription_language(
        normalized_config.get("transcriptionLanguage")
    )
    normalized_config["modelSize"] = _normalize_model_size(
        normalized_config.get("modelSize")
    )
    normalized_config["recordingIndicator"] = _normalize_recording_indicator(
        normalized_config.get("recordingIndicator")
    )
    # Keep old frontends/config readers compatible with the new modes.
    normalized_config["showNotifications"] = (
        normalized_config["recordingIndicator"] != "none"
    )
    normalized_config["translateToEnglish"] = False
    with open(BUTTON_CONFIG_FILE, "w") as config_file:
        json.dump(normalized_config, config_file)
    return normalized_config

USER_PROFILES_FILE = os.path.join(CONFIG_DIR, "profiles.json")


def _merge_game_profile(default_profile, user_profile):
    """Merge a user profile without discarding built-in channel additions."""
    merged = dict(default_profile)
    merged.update(user_profile)

    default_channels = default_profile.get("channels")
    user_channels = user_profile.get("channels")
    if isinstance(default_channels, dict) and isinstance(user_channels, dict):
        merged["channels"] = {**default_channels, **user_channels}

    return merged


def _load_game_presets():
    """Load default game presets and merge user profile overrides from CONFIG_DIR."""
    presets = {}
    if os.path.exists(PRESETS_FILE):
        try:
            with open(PRESETS_FILE, "r") as f:
                presets = json.load(f)
        except Exception as e:
            logger.error(f"Failed to load default game presets from {PRESETS_FILE}: {e}")

    # Check for user profile overrides in CONFIG_DIR
    user_file = None
    for candidate in [
        os.path.join(CONFIG_DIR, "profiles.json"),
        os.path.join(CONFIG_DIR, "custom_presets.json"),
        os.path.join(CONFIG_DIR, "game_presets.json"),
    ]:
        if os.path.exists(candidate):
            user_file = candidate
            break

    if user_file:
        try:
            with open(user_file, "r") as f:
                user_profiles = json.load(f)
            if isinstance(user_profiles, dict):
                for game_key, profile_data in user_profiles.items():
                    if isinstance(profile_data, dict):
                        if game_key in presets and isinstance(presets[game_key], dict):
                            presets[game_key] = _merge_game_profile(
                                presets[game_key], profile_data
                            )
                        else:
                            presets[game_key] = profile_data
                logger.info(f"Loaded user profile overrides from {user_file}")
        except Exception as e:
            logger.error(f"Failed to load user profiles from {user_file}: {e}")

    logger.info(f"Loaded {len(presets)} game presets: {list(presets.keys())}")
    return presets


# Load game presets
_game_presets = _load_game_presets()


class Plugin:
    # Class variables (shared state)
    voice_service = None
    listener_process = None
    ydotoold_process = None
    ydotoold_ready = False
    poll_thread = None
    poll_running = False
    controller_enabled = False
    # Serializes recording starts with disable requests and diagnostic entry.
    controller_lock = threading.Lock()
    # Serializes complete enable/disable transitions so an older disable cannot
    # finish its teardown after a newer enable has returned.
    enable_transition_lock = asyncio.Lock()
    updater = PluginUpdater(plugin_version, logger)
    update_preparing = False
    model_operations = 0
    recording_start_count = 0  # Increments each time recording starts
    binding_session = None
    binding_deadline = 0
    controller_debug = None
    active_preset = "wow"
    dictation_transaction = None
    haptic_feedback = None
    recording_volume = None
    recording_overlay = None
    review_qam_visible = False
    review_context_known = False
    review_context_time = 0
    review_closed_at = 0
    review_armed_id = None

    @staticmethod
    def _overlay_status(text):
        """Show a detail line under the recording indicator, if the overlay is up."""
        if not Plugin.recording_overlay:
            return
        try:
            Plugin.recording_overlay.set_status(text)
        except Exception as exc:
            logger.debug("Could not update overlay status: %s", exc)

    @staticmethod
    def _pending_changed(draft):
        if not Plugin.recording_overlay:
            return
        if draft and draft.get("mode") == "result":
            Plugin.review_armed_id = None
            Plugin.recording_overlay.show_result(draft["message"])
        elif draft:
            config = _read_button_config()
            Plugin.recording_overlay.show_preview(draft, "+".join(config["buttons"]))
        else:
            Plugin.review_armed_id = None
            Plugin.recording_overlay.hide()

    @staticmethod
    def _hide_unless_pending():
        if Plugin.recording_overlay and not (
            Plugin.voice_service and Plugin.voice_service.pending_snapshot()
        ):
            Plugin.recording_overlay.hide()

    @staticmethod
    def _review_block_reason(draft, overlay_status=None):
        if not draft:
            return ""
        if draft.get("sending"):
            return "Typing transcription…"
        if draft.get("error"):
            return "Open Decktation to retry typing"
        status = overlay_status
        if status is None:
            status = Plugin.recording_overlay.preview_status(draft["id"]) if Plugin.recording_overlay else {}
        if not status.get("visible"):
            return "Open Decktation to review and send"
        if not status.get("ready"):
            return "Open Decktation to review all"
        focused_app = status.get("focus_app")
        # Gamescope publishes the input-focus app (Steam UI uses app ID 769).
        # Prefer this native observation over hidden Steam browser state.
        if isinstance(focused_app, int):
            return "Close Steam menus and return to your game" if focused_app in (0, 769) else ""
        if not Plugin.review_context_known:
            return "Open Decktation to confirm sending"
        if Plugin.review_qam_visible or time.monotonic() - Plugin.review_closed_at < 0.5:
            return "Close Steam menus and return to your game"
        return ""

    @staticmethod
    def _review_ready(draft):
        return bool(draft) and not Plugin._review_block_reason(draft)

    @staticmethod
    def _set_controller_enabled(enabled):
        with Plugin.controller_lock:
            error = None
            if enabled:
                keyboard_running = (Plugin.ydotoold_ready and Plugin.ydotoold_process and
                                    Plugin.ydotoold_process.poll() is None)
                needs_ydotool = _read_button_config()["keyboardBackend"] == "ydotool"
                if needs_ydotool and not keyboard_running and not Plugin.start_ydotoold():
                    error = "Keyboard helper unavailable. Reload or reinstall Decktation."
                elif not Plugin._listener_running() and not Plugin.start_controller_listener():
                    error = "Controller listener unavailable."
                else:
                    Plugin.controller_enabled = True
                    return None

            Plugin.controller_enabled = False
            try:
                Plugin.stop_controller_listener()
            finally:
                Plugin.stop_ydotoold()
            return error

    @staticmethod
    def _controller_type():
        try:
            with open(CONTROLLER_TYPE_FILE, "r") as controller_file:
                return controller_file.read().strip() or "unknown"
        except OSError:
            return "unknown"

    @staticmethod
    def _start_dictation_trace():
        if telemetry_is_enabled():
            Plugin.dictation_transaction = telemetry_start_dictation(
                Plugin.active_preset,
                Plugin._controller_type(),
            )

    @staticmethod
    def _finish_dictation_trace(success):
        if telemetry_available:
            telemetry_finish_dictation(Plugin.dictation_transaction, success)
        Plugin.dictation_transaction = None

    @staticmethod
    def start_ydotoold():
        """Start Decktation's private virtual-keyboard daemon."""
        Plugin.ydotoold_ready = False
        ydotoold = os.path.join(plugin_path, "bin", "ydotoold")
        if not os.path.isfile(ydotoold):
            logger.error(f"Bundled ydotoold not found: {ydotoold}")
            return False

        Plugin.stop_ydotoold()
        try:
            Plugin.ydotoold_process = subprocess.Popen(
                [
                    ydotoold,
                    "--socket-path", YDOTOOL_SOCKET,
                    "--socket-perm", "0600",
                    "--mouse-off",
                ],
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
            )
            threading.Thread(
                target=Plugin._log_process_output,
                args=(Plugin.ydotoold_process,),
                daemon=True,
            ).start()

            deadline = time.monotonic() + 3
            while time.monotonic() < deadline:
                if Plugin.ydotoold_process.poll() is not None:
                    logger.error(
                        "ydotoold exited with code "
                        f"{Plugin.ydotoold_process.returncode}"
                    )
                    Plugin.ydotoold_process = None
                    return False
                if os.path.exists(YDOTOOL_SOCKET):
                    logger.info(f"ydotoold ready on {YDOTOOL_SOCKET}")
                    Plugin.ydotoold_ready = True
                    return True
                time.sleep(0.05)
            logger.error("Timed out waiting for ydotoold socket")
        except Exception:
            logger.error(f"Failed to start ydotoold: {traceback.format_exc()}")

        Plugin.stop_ydotoold()
        return False

    @staticmethod
    def stop_ydotoold():
        """Stop only the ydotoold process started by this plugin."""
        Plugin.ydotoold_ready = False
        process = Plugin.ydotoold_process
        Plugin.ydotoold_process = None
        if process and process.poll() is None:
            process.terminate()
            try:
                process.wait(timeout=2)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=2)
        try:
            if os.path.exists(YDOTOOL_SOCKET):
                os.remove(YDOTOOL_SOCKET)
        except OSError as error:
            logger.warning(f"Could not remove ydotool socket: {error}")

    @staticmethod
    def _log_process_output(process):
        """Continuously forward child-process output into the plugin log."""
        try:
            for line in process.stdout:
                message = line.rstrip()
                logger.info(f"Child process: {message}")
                if telemetry_available:
                    telemetry_controller_event(message)
        except Exception as e:
            logger.warning(f"Stopped reading child-process output: {e}")

    @staticmethod
    def start_controller_listener():
        """Start the external controller listener process"""
        try:
            # Kill any existing listener
            Plugin.stop_controller_listener()

            listener_script = os.path.join(plugin_path, "bin", "controller_listener.py")
            if not os.path.exists(listener_script):
                logger.error(f"Controller listener script not found: {listener_script}")
                return False

            controller_backend = _read_button_config()["controllerBackend"]
            logger.info(
                "Starting controller listener: backend=%s uid=%s gid=%s groups=%s",
                controller_backend, os.geteuid(), os.getegid(), os.getgroups(),
            )

            # Start the listener as a subprocess using system Python
            # Note: sys.executable is the PyInstaller frozen Decky binary, not a Python interpreter
            python_bin = "/usr/bin/python3"
            if not os.path.exists(python_bin):
                # Fallback to finding python3 in PATH
                import shutil
                python_bin = shutil.which("python3")
                if not python_bin:
                    logger.error("No python3 found in system")
                    return False

            Plugin.listener_process = subprocess.Popen(
                [python_bin, listener_script],
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                env={
                    **os.environ,
                    "DECKTATION_CONFIG_DIR": CONFIG_DIR,
                    "DECKTATION_CONTROLLER_IPC_DIR": CONTROLLER_IPC_DIR,
                    "DECKTATION_CONTROLLER_BACKEND": controller_backend,
                },
            )
            logger.info(f"Started controller listener (PID {Plugin.listener_process.pid})")

            threading.Thread(
                target=Plugin._log_process_output,
                args=(Plugin.listener_process,),
                daemon=True,
            ).start()

            # Give it a moment to start
            time.sleep(0.5)

            # Check if it's still running
            if Plugin.listener_process.poll() is not None:
                logger.error(
                    f"Controller listener exited immediately with code "
                    f"{Plugin.listener_process.returncode}"
                )
                return False

            return True
        except Exception as e:
            logger.error(f"Failed to start controller listener: {e}")
            return False

    @staticmethod
    def _listener_running():
        process = Plugin.listener_process
        return process is not None and process.poll() is None

    @staticmethod
    def stop_controller_listener():
        """Stop the external controller listener process"""
        if telemetry_available:
            telemetry_clear_controller_context()
        try:
            if Plugin.listener_process is not None:
                Plugin.listener_process.kill()
                Plugin.listener_process.wait(timeout=2)
                Plugin.listener_process = None
            elif os.path.exists(PID_FILE):
                # Recover a listener left behind by an earlier backend process.
                try:
                    pid = int(Path(PID_FILE).read_text().strip())
                    listener_script = os.fsencode(os.path.join(plugin_path, "bin", "controller_listener.py"))
                    args = Path(f"/proc/{pid}/cmdline").read_bytes().split(b"\x00")
                    if listener_script in args:
                        os.kill(pid, 9)
                        logger.info(f"Killed old listener process {pid}")
                except (OSError, ValueError):
                    pass

            # Clean up files
            for f in [STATE_FILE, PREVIEW_FILE, PID_FILE, CONTROLLER_TYPE_FILE,
                      HAPTIC_SOURCE_FILE, RECENT_SOURCE_FILE, CONTROLLER_STATUS_FILE]:
                if os.path.exists(f):
                    os.remove(f)
        except Exception as e:
            logger.error(f"Error stopping controller listener: {e}")

    @staticmethod
    def poll_button_state():
        """Poll the state file for button presses"""
        logger.info("Button state polling started")
        last_state = False
        last_recording_state = False
        health_check_counter = 0
        gesture = ReviewGesture()

        while Plugin.poll_running:
            try:
                # The window can close without ending capture. Keep lifecycle
                # timeouts/final publication advancing without renderer polls.
                debug_active = (Plugin.controller_debug is not None and
                                Plugin.controller_debug.resume()['state'] in ACTIVE)
                model_busy = Plugin.model_operations or (Plugin.voice_service and getattr(Plugin.voice_service, "model_loading", False) is True)
                if ((not Plugin.controller_enabled or
                     model_busy or
                     (Plugin.binding_session and time.time() < Plugin.binding_deadline) or
                     debug_active) and
                    not (Plugin.voice_service and Plugin.voice_service.is_recording)):
                    last_state = False
                    gesture.suppress_until_release(True)
                    time.sleep(0.1)
                    continue

                if os.path.exists(STATE_FILE):
                    with open(STATE_FILE, 'r') as f:
                        state = f.read().strip() == "1"

                    draft = Plugin.voice_service.pending_snapshot() if Plugin.voice_service else None
                    block_reason = Plugin._review_block_reason(draft) if draft else ""
                    handled, action, progress = gesture.update(
                        state, draft, not block_reason if draft else False,
                        time.monotonic(),
                    )
                    if draft and state != last_state:
                        logger.info("Review binding %s: ready=%s reason=%s action=%s",
                                    "pressed" if state else "released", not block_reason,
                                    block_reason or "none", action or "none")
                    if draft and Plugin.recording_overlay:
                        Plugin.recording_overlay.set_send_block_reason(block_reason)
                        Plugin.recording_overlay.set_cancel_progress(progress)
                    if action and draft:
                        if action == "cancel":
                            Plugin.voice_service.cancel_pending(draft["id"], feedback=True, source="controller_gesture")
                        else:
                            Plugin.voice_service.confirm_pending(draft["id"])
                    # Review presses are consumed, including release after cancellation.
                    if state and not last_state and not handled:
                        with Plugin.controller_lock:
                            # Capture may have entered since the loop's initial check.
                            capture_active = (Plugin.controller_debug is not None and
                                              Plugin.controller_debug.state in ACTIVE)
                            if capture_active:
                                gesture.suppress_until_release(True)
                            if (Plugin.controller_enabled and not capture_active and
                                    not Plugin.model_operations and
                                    not (Plugin.voice_service and getattr(Plugin.voice_service, "model_loading", False) is True)):
                                # Button pressed - cancel pending send if one is waiting
                                if Plugin.voice_service and Plugin.voice_service.pending_text:
                                    cancelled = Plugin.voice_service.cancel_pending(source="controller_button")
                                    if cancelled:
                                        logger.info("Pending send cancelled by button press")
                                elif Plugin.voice_service and not Plugin.voice_service.is_recording:
                                    logger.info("Button combo pressed - starting recording")
                                    if Plugin.haptic_feedback:
                                        Plugin.haptic_feedback.begin_session(HAPTIC_SOURCE_FILE)
                                    Plugin._start_dictation_trace()
                                    try:
                                        Plugin.voice_service.start_recording(
                                            controller_source=read_json(HAPTIC_SOURCE_FILE),
                                            live_preview=_read_button_config()["recordingIndicator"] == "overlay")
                                        Plugin.recording_start_count += 1
                                        if Plugin.recording_overlay and _read_button_config()["recordingIndicator"] == "overlay":
                                            Plugin.recording_overlay.show("compact")
                                    except Exception as e:
                                        _status_hook("error")
                                        if Plugin.haptic_feedback:
                                            Plugin.haptic_feedback.end_session()
                                        Plugin._finish_dictation_trace(False)
                                        if telemetry_is_enabled():
                                            telemetry_capture_error(
                                                "recording.start_failed",
                                                e,
                                                preset=Plugin.active_preset,
                                                controller_type=Plugin._controller_type(),
                                            )
                                        raise
                    elif not state and last_state and not handled:
                        # Button released
                        logger.info("Button combo released - stopping recording")
                        if Plugin.voice_service and Plugin.voice_service.is_recording:
                            if Plugin.recording_overlay and _read_button_config()["recordingIndicator"] == "overlay":
                                Plugin.recording_overlay.show("transcribing")
                            try:
                                Plugin.voice_service.stop_recording()
                            except Exception as e:
                                Plugin._finish_dictation_trace(False)
                                if telemetry_is_enabled():
                                    telemetry_capture_error(
                                        "recording.stop_failed",
                                        e,
                                        preset=Plugin.active_preset,
                                        controller_type=Plugin._controller_type(),
                                    )
                                raise
                            else:
                                Plugin._finish_dictation_trace(True)
                            finally:
                                Plugin._hide_unless_pending()
                                # Transcription blocks this poller. A binding already
                                # held when text appears must be released before acting.
                                try:
                                    state = Path(STATE_FILE).read_text().strip() == "1"
                                except OSError:
                                    state = False
                                gesture.suppress_until_release(state)

                    last_state = state

                # Log recording state changes for notification debugging
                current_recording = Plugin.voice_service.is_recording if Plugin.voice_service else False
                if current_recording != last_recording_state:
                    logger.info(f"Recording state changed: {last_recording_state} -> {current_recording}")
                    last_recording_state = current_recording

                # Periodically check if listener process is still alive, restart if dead
                health_check_counter += 1
                if health_check_counter >= 20:  # Every ~1 second (20 * 50ms)
                    health_check_counter = 0
                    with Plugin.controller_lock:
                        if (Plugin.controller_enabled and Plugin.listener_process and
                                Plugin.listener_process.poll() is not None):
                            logger.warning("Controller listener died, restarting...")
                            if telemetry_is_enabled():
                                telemetry_capture_error(
                                    "controller.listener_crashed",
                                    controller_type=Plugin._controller_type(),
                                    exit_code=Plugin.listener_process.returncode,
                                )
                            if not Plugin.start_controller_listener() and telemetry_is_enabled():
                                telemetry_capture_error(
                                    "controller.listener_restart_failed",
                                    controller_type=Plugin._controller_type(),
                                )

                time.sleep(0.05)  # 50ms polling interval
            except Exception as e:
                logger.error(f"Error polling button state: {e}")
                time.sleep(0.1)

        logger.info("Button state polling stopped")

    async def _main(self):
        """Initialize the plugin"""
        try:
            uid = os.geteuid()
            try:
                user = pwd.getpwuid(uid).pw_name
            except KeyError:
                user = "unknown"
            logger.info(
                "Initializing Decktation plugin: version=%s user=%s uid=%s gid=%s",
                plugin_version, user, uid, os.getegid(),
            )
            try:
                await asyncio.to_thread(cleanup_stale)
            except Exception as error:
                logger.warning("updater: stale-file cleanup failed: %s", error)

            if WoWVoiceChat is None:
                logger.error("WoWVoiceChat not available - dependencies may be missing")
                return

            # Load persisted settings
            saved_config = dict(DEFAULT_BUTTON_CONFIG)
            try:
                saved_config = _read_button_config()
            except Exception as e:
                logger.error(f"Error reading settings from config: {e}")

            global _game_presets
            _game_presets = _load_game_presets()
            Plugin.recording_overlay = RecordingOverlay(
                plugin_path,
                logger,
                decky_user_home=getattr(decky, "DECKY_USER_HOME", None),
                enabled=(saved_config.get("recordingIndicator") == "overlay" or saved_config.get("sendingMode") != "immediate"),
            )
            active_game = saved_config.get("game", "wow")
            active_preset = _game_presets.get(active_game, _game_presets.get("wow", {}))
            Plugin.active_preset = active_game
            logger.info(f"Active game preset: {active_game}")

            confirm_mode = saved_config.get("sendingMode") == "countdown"
            manual_send = saved_config.get("manualSend", False)
            remember_last_channel = saved_config.get("rememberLastChannel", False)
            last_channel = saved_config.get("lastChannel")
            model_size = saved_config.get("modelSize", "base")
            transcription_language = saved_config.get("transcriptionLanguage", "auto")
            Plugin.haptic_feedback = HapticFeedback(
                enabled=saved_config.get("hapticFeedback", False), logger=logger
            )

            # Initialize the voice service with lazy model loading
            context_file = f"{plugin_path}/wow_context.json"

            Plugin.recording_volume = RecordingVolume(saved_config.get("recordingVolume", "off"), logger)
            Plugin.voice_service = WoWVoiceChat(
                context_file=context_file,
                lazy_load=True,
                test_mode=False,
                test_audio_file=None,
                preset=active_preset,
                confirm_delay=2.0 if confirm_mode else 0,
                review_mode=saved_config.get("sendingMode") == "review",
                pending_callback=Plugin._pending_changed,
                overlay_status=Plugin._overlay_status,
                overlay_preview=Plugin._overlay_live_preview,
                manual_send=manual_send,
                type_as_keys=saved_config.get("typeAsKeys", False) is True,
                text_insertion_mode=saved_config["textInsertionMode"],
                keyboard_backend=saved_config["keyboardBackend"],
                remember_last_channel=remember_last_channel,
                last_channel=last_channel,
                channel_rememberer=Plugin._remember_channel,
                model_size=model_size,
                spoken_punctuation=saved_config.get("spokenPunctuation", False),
                transcription_language=(
                    None if transcription_language == "auto" else transcription_language
                ),
                diagnostic_reporter=lambda name, error=None: (
                    telemetry_capture_error(
                        name,
                        error,
                        preset=Plugin.active_preset,
                        controller_type=Plugin._controller_type(),
                    )
                    if telemetry_is_enabled() else None
                ),
                metric_reporter=report_telemetry_metric,
                recording_state_callback=Plugin._recording_transition,
            )
            logger.info("Voice service initialized (model will load on first use)")
            if telemetry_is_enabled():
                telemetry_breadcrumb("voice_service.initialized")

            async with Plugin.enable_transition_lock:
                error = await asyncio.to_thread(Plugin._set_controller_enabled, saved_config["enabled"])
                if error:
                    logger.error("Could not restore enabled state: %s", error)
                    if telemetry_is_enabled():
                        telemetry_capture_error("controller.input_start_failed")

                Plugin.poll_running = True
                Plugin.poll_thread = threading.Thread(target=Plugin.poll_button_state, daemon=True)
                Plugin.poll_thread.start()

        except Exception as e:
            logger.error(f"Failed to initialize: {traceback.format_exc()}")
            if telemetry_is_enabled():
                telemetry_capture_error("plugin.initialization_failed", e)
        return

    async def _unload(self):
        """Cleanup when plugin unloads"""
        await Plugin.cancel_binding_capture(None, Plugin.binding_session)
        logger.info("Unloading Decktation plugin")
        if Plugin.voice_service:
            Plugin.voice_service.begin_shutdown()
        if Plugin.haptic_feedback:
            Plugin.haptic_feedback.set_enabled(False)
        try:
            Plugin.poll_running = False
            await asyncio.to_thread(Plugin._set_controller_enabled, False)
            if Plugin.recording_overlay:
                Plugin.recording_overlay.stop()
        except Exception as e:
            logger.error(f"Error during unload: {traceback.format_exc()}")
            if telemetry_is_enabled():
                telemetry_capture_error("plugin.unload_failed", e)
        finally:
            await self._shutdown_voice_service()
        if telemetry_is_enabled():
            telemetry_flush()
        return

    async def _uninstall(self):
        """Remove runtime processes and transient files on uninstall."""
        if Plugin.voice_service:
            Plugin.voice_service.begin_shutdown()
        try:
            if Plugin.haptic_feedback:
                Plugin.haptic_feedback.set_enabled(False)
            Plugin.poll_running = False
            await asyncio.to_thread(Plugin._set_controller_enabled, False)
            if Plugin.recording_overlay:
                Plugin.recording_overlay.stop()
        finally:
            await self._shutdown_voice_service()

    async def _shutdown_voice_service(self):
        if Plugin.recording_volume:
            await asyncio.to_thread(Plugin.recording_volume.transition, "shutdown")
        service = Plugin.voice_service
        if service is None:
            return
        Plugin.voice_service = None
        service.begin_shutdown()
        finished = threading.Event()

        def cleanup():
            try:
                service.shutdown()
            except Exception:
                logger.exception("Voice service shutdown failed")
            finally:
                finished.set()

        # A stuck native audio call must not keep Python's executor alive.
        threading.Thread(target=cleanup, name="decktation-shutdown", daemon=True).start()
        deadline = time.monotonic() + 3
        while not finished.is_set() and time.monotonic() < deadline:
            await asyncio.sleep(0.05)
        if not finished.is_set():
            logger.warning("Voice service shutdown exceeded 3 seconds; continuing plugin stop")
        Plugin._finish_dictation_trace(False)

    async def _migration(self):
        """Move settings created by pre-store releases into Decky's settings."""
        legacy_dir = os.path.join(decky_user_home, ".config", "decktation")
        legacy_config = os.path.join(legacy_dir, "button_config.json")
        if not os.path.exists(BUTTON_CONFIG_FILE) and os.path.isfile(legacy_config):
            try:
                shutil.copy2(legacy_config, BUTTON_CONFIG_FILE)
                logger.info(f"Migrated settings from {legacy_config}")
            except OSError as error:
                logger.warning(f"Could not migrate settings: {error}")

    async def set_enabled(self, enabled: bool):
        """Enable or disable dictation and its input processes."""
        async with Plugin.enable_transition_lock:
            error = await asyncio.to_thread(Plugin._set_controller_enabled, enabled)
            if error:
                return {"success": False, "error": error}

            # Persist before potentially slow teardown.  The transition lock
            # preserves ordering if another toggle request arrives meanwhile.
            try:
                config = _read_button_config()
                config["enabled"] = enabled
                _write_button_config(config)
            except Exception as e:
                logger.error(f"Error saving enabled state: {e}")

            if not enabled:
                await Plugin.cancel_binding_capture(None, Plugin.binding_session)
                if Plugin.recording_overlay:
                    Plugin.recording_overlay.hide()

            if not enabled and Plugin.voice_service:
                try:
                    aborted = await asyncio.to_thread(Plugin.voice_service.abort_recording)
                    if aborted:
                        Plugin._finish_dictation_trace(False)
                finally:
                    await asyncio.to_thread(Plugin.voice_service.unload_model)

            logger.info(f"Controller listening {'enabled' if enabled else 'disabled'}")
            return {"success": True}

    async def get_button_config(self):
        """Get current button configuration and settings"""
        try:
            return {"success": True, "config": _read_button_config()}
        except Exception as e:
            logger.error(f"Error getting button config: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    @staticmethod
    def _overlay_live_preview(confirmed, partial):
        if Plugin.recording_overlay:
            try:
                Plugin.recording_overlay.set_live_preview(confirmed, partial)
            except Exception:
                logger.debug("Could not update live preview")

    async def set_share_diagnostics(self, enabled: bool):
        """Persist and immediately apply anonymous diagnostics consent."""
        try:
            config = _read_button_config()
            config["shareDiagnostics"] = bool(enabled)
            _write_button_config(config)

            diagnostics_enabled = bool(enabled) and telemetry_available
            if telemetry_available:
                telemetry_set_enabled(diagnostics_enabled, plugin_version)
            diagnostics_active = telemetry_is_enabled()
            logger.info(
                f"Anonymous diagnostics {'enabled' if diagnostics_active else 'disabled'}"
            )
            return {"success": True, "enabled": diagnostics_active}
        except Exception as e:
            logger.error(f"Error saving diagnostics preference: {e}")
            return {"success": False, "error": str(e)}

    @staticmethod
    def _recording_transition(state):
        event = {"started": "record_start", "stopped": "record_stop",
                 "aborted": "record_abort", "transcribed": "transcription_done",
                 "error": "error"}.get(state)
        if event:
            _status_hook(event)
        if Plugin.recording_volume:
            Plugin.recording_volume.transition(state)
        if Plugin.haptic_feedback and state in ("started", "stopped"):
            Plugin.haptic_feedback.emit(state)

    async def set_recording_volume(self, mode: str):
        if mode not in ("off", "mute"):
            return {"success": False, "error": "Unsupported recording volume"}
        try:
            config = _read_button_config()
            config["recordingVolume"] = mode
            _write_button_config(config)
            if Plugin.recording_volume:
                await asyncio.to_thread(Plugin.recording_volume.set_mode, mode)
            return {"success": True}
        except Exception as error:
            return {"success": False, "error": str(error)}

    async def set_haptic_feedback(self, enabled: bool):
        """Persist the optional recording cues without restarting input."""
        try:
            config = _read_button_config()
            config["hapticFeedback"] = bool(enabled)
            _write_button_config(config)
            if Plugin.haptic_feedback:
                Plugin.haptic_feedback.set_enabled(enabled)
            return {"success": True}
        except Exception as e:
            logger.error("Error saving haptic preference: %s", e)
            return {"success": False, "error": str(e)}

    @staticmethod
    def _controller_debug():
        if Plugin.controller_debug is None:
            Plugin.controller_debug = ControllerDebugSession(
                CONFIG_DIR, listener_alive=Plugin._listener_running)
        return Plugin.controller_debug

    async def start_controller_debug(self):
        # No awaited work under this lock. PTT publishes recording busy before
        # releasing it; the poller rechecks capture under the same lock.
        with Plugin.controller_lock:
            debug = Plugin._controller_debug()
            if not Plugin.controller_enabled:
                return debug.snapshot(False, "Decktation is off")
            if debug.state in ACTIVE or debug.uploading:
                return debug.resume()
            voice = Plugin.voice_service
            if voice and (voice.is_recording or getattr(voice, 'is_transcribing', False) or
                          voice.pending_snapshot()):
                return debug.snapshot(False, 'Finish recording, transcription, or the pending draft before starting controller diagnostics.')
            if not Plugin._listener_running():
                Plugin.start_controller_listener()
            return debug.start(collect_runtime_metadata(plugin_version))

    async def resume_controller_debug(self):
        return Plugin._controller_debug().resume()

    async def get_controller_debug(self, session: str):
        return Plugin._controller_debug().get(session)

    async def stop_controller_debug(self, session: str):
        # Stop acknowledges intent immediately. Only producer publication can
        # make a report ready; subsequent polls advance or time out this state.
        return Plugin._controller_debug().stop(session)

    async def upload_controller_debug(self, session: str, consent: bool):
        debug = Plugin._controller_debug()
        report = debug.begin_upload(session, consent)
        if report is None:
            return debug.snapshot(False, 'Review the completed report and explicitly consent before sending.')
        if not telemetry_upload_controller_report:
            return debug.finish_upload(error='Sentry SDK unavailable.')
        async def send_reviewed_report():
            try:
                # Keep the claim until the worker actually finishes, even if
                # the renderer closes and Decky cancels the awaiting RPC.
                event_id = await asyncio.to_thread(telemetry_upload_controller_report, report, plugin_version)
                return debug.finish_upload(event_id)
            except Exception as error:
                logger.error('Controller report upload failed: %s', error)
                return debug.finish_upload(error='Upload failed. Please retry.')

        debug.upload_task = asyncio.create_task(send_reviewed_report())
        return await asyncio.shield(debug.upload_task)

    async def start_binding_capture(self):
        with Plugin.controller_lock:
            if not Plugin.controller_enabled:
                return {"success": False, "error": "Decktation is off"}
            if Plugin.voice_service and (Plugin.voice_service.is_recording or getattr(Plugin.voice_service, "is_transcribing", False) or Plugin.voice_service.pending_snapshot()):
                return {"success": False, "error": "Finish recording before changing the binding."}
            if not Plugin._listener_running():
                if not Plugin.start_controller_listener():
                    return {"success": False, "error": "Controller listener unavailable."}
            Plugin.binding_session = uuid.uuid4().hex
            Plugin.binding_deadline = time.time() + 20
            write_json(os.path.join(CONFIG_DIR, "binding_capture_request.json"), {
                "session": Plugin.binding_session, "deadline": Plugin.binding_deadline})
            return {"success": True, "session": Plugin.binding_session}

    async def cancel_binding_capture(self, session: str):
        if session and session == Plugin.binding_session:
            write_json(os.path.join(CONFIG_DIR, "binding_capture_request.json"), {
                "session": session, "deadline": Plugin.binding_deadline, "cancelled": True})
            Plugin.binding_session = None
        return {"success": True}

    async def get_binding_capture(self, session: str):
        if session != Plugin.binding_session:
            return {"success": False, "error": "Binding session ended."}
        result = read_json(os.path.join(CONFIG_DIR, "binding_capture_result.json"))
        if result.get("session") != session:
            result = {"phase": "release", "buttons": []}
        if time.time() >= Plugin.binding_deadline and result.get("phase") != "captured":
            result = {"phase": "cancelled", "error": "Binding timed out. Your previous binding is unchanged."}
        if result.get("phase") == "captured":
            write_json(os.path.join(CONFIG_DIR, "binding_capture_request.json"), {
                "session": session, "deadline": Plugin.binding_deadline, "cancelled": True})
            saved = await Plugin.set_button_config(None, result["buttons"])
            Plugin.binding_session = None
            return {**result, **saved, "phase": "saved" if saved["success"] else "cancelled"}
        if result.get("phase") == "cancelled":
            await Plugin.cancel_binding_capture(None, session)
        return {"success": True, **result}

    async def set_controller_backend(self, backend: str):
        """Select one active reader for the SDL test build, never two triggers."""
        if not isinstance(backend, str) or backend not in ("sdl", "legacy"):
            return {"success": False, "error": "Unsupported controller backend"}
        with Plugin.controller_lock:
            debug = Plugin._controller_debug()
            voice = Plugin.voice_service
            if (debug.state in ACTIVE or debug.uploading or
                    (Plugin.binding_session and time.time() < Plugin.binding_deadline) or
                    (voice and (voice.is_recording or getattr(voice, 'is_transcribing', False) or
                                voice.pending_snapshot()))):
                return {"success": False, "error": "Finish recording, drafts, and controller capture before switching input."}
            config = _read_button_config()
            previous = config.get("controllerBackend", "legacy")
            previous_opt_in = config.get("controllerBackendOptIn", False)
            config["controllerBackend"] = backend
            config["controllerBackendOptIn"] = backend == "sdl"
            _write_button_config(config)
            if Plugin.controller_enabled and not Plugin.start_controller_listener():
                config["controllerBackend"] = previous
                config["controllerBackendOptIn"] = previous_opt_in
                _write_button_config(config)
                Plugin.start_controller_listener()
                return {"success": False, "error": "Controller reader failed to start; previous selection restored. Check the runtime log."}
            return {"success": True, "backend": backend}

    async def set_button_config(self, buttons: list, showNotifications: bool = None):
        """Set button configuration and settings, restart listener"""
        try:
            # Validate buttons list
            if not isinstance(buttons, list) or len(buttons) == 0:
                return {"success": False, "error": "buttons must be a non-empty list"}

            # Remove duplicates while preserving order
            seen = set()
            unique_buttons = []
            for btn in buttons:
                if btn not in seen:
                    seen.add(btn)
                    unique_buttons.append(btn)

            config = _read_button_config()

            config["buttons"] = unique_buttons

            _write_button_config(config)

            combo_str = "+".join(unique_buttons)
            logger.info(f"Button config updated: {combo_str}")

            if Plugin.voice_service:
                Plugin.voice_service.cancel_pending()

            with Plugin.controller_lock:
                if Plugin.controller_enabled:
                    Plugin.start_controller_listener()

            return {"success": True}
        except Exception as e:
            logger.error(f"Error setting button config: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    async def set_exact_binding(self, enabled: bool):
        """Turn "Exact binding only" on (150 ms window) or off, and restart input.

        A window already set in the config file is kept when turning it on.
        """
        try:
            config = _read_button_config()
            current = config.get("exactBindingMs") or 0
            config["exactBindingMs"] = (current if current else 150) if enabled else 0
            _write_button_config(config)
            with Plugin.controller_lock:
                if Plugin.controller_enabled:
                    Plugin.start_controller_listener()
            return {"success": True}
        except Exception as e:
            logger.error("Error saving exact binding: %s", e)
            return {"success": False, "error": str(e)}

    async def set_overlay_transcribing_label(self, label: str):
        """Receive the interface translation independently of dictation language."""
        if not isinstance(label, str) or not label.strip() or len(label) > 100:
            return {"success": False, "error": "Invalid overlay label"}
        try:
            if Plugin.recording_overlay:
                Plugin.recording_overlay.set_transcribing_label(label.strip())
            return {"success": True}
        except Exception as exc:
            logger.warning("Could not update overlay label: %s", exc)
            return {"success": False, "error": str(exc)}

    async def set_recording_indicator(self, mode: str):
        """Select Gamescope overlay or no recording cue."""
        try:
            mode = _normalize_recording_indicator(mode)
            config = _read_button_config()
            config["recordingIndicator"] = mode
            _write_button_config(config)
            if Plugin.recording_overlay:
                Plugin.recording_overlay.set_enabled(mode == "overlay" or config.get("sendingMode") != "immediate")
            logger.info(f"Recording indicator set to {mode}")
            return {"success": True, "mode": mode}
        except Exception as e:
            logger.error(f"Error setting recording indicator: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    async def set_confirm_mode(self, enabled: bool):
        """Compatibility RPC for older frontends."""
        return await self.set_sending_mode("countdown" if enabled else "immediate")

    async def set_sending_mode(self, mode: str):
        try:
            if mode not in {"immediate", "countdown", "review"}:
                raise ValueError("Unsupported sending mode")
            config = _read_button_config()
            config["sendingMode"] = mode
            config["confirmMode"] = mode == "countdown"
            if Plugin.voice_service:
                Plugin.voice_service.cancel_pending()
                Plugin.voice_service.review_mode = mode == "review"
                Plugin.voice_service.confirm_delay = 2.0 if mode == "countdown" else 0
            _write_button_config(config)
            if Plugin.recording_overlay:
                Plugin.recording_overlay.set_enabled(config["recordingIndicator"] == "overlay" or mode != "immediate")
            return {"success": True}
        except Exception as e:
            return {"success": False, "error": str(e)}

    async def cancel_draft(self, draft_id: str):
        success = bool(Plugin.voice_service and Plugin.voice_service.cancel_pending(draft_id, feedback=True, source="panel"))
        return {"success": success, "error": "Draft is no longer available" if not success else None}

    async def arm_draft(self, draft_id: str):
        """Panel approval is completed only after the frontend observes QAM closed."""
        service = Plugin.voice_service
        if service is None:
            return {"success": False, "error": "Service unavailable"}
        with service._pending_lock:
            draft = service.pending_draft
            if not draft or draft["id"] != draft_id or draft["sending"]:
                return {"success": False, "error": "Draft is no longer available"}
            if not Plugin.review_context_known or not Plugin.review_qam_visible or time.monotonic() - Plugin.review_context_time > 2:
                return {"success": False, "error": "Open Decktation to review this draft"}
            Plugin.review_armed_id = draft_id
            if service._pending_timer:
                service._pending_timer.cancel()
                service._pending_timer = None
            draft["deadline"] = None
        return {"success": True}

    async def set_review_context(self, qam_visible: bool, known: bool = True):
        if Plugin.review_qam_visible and not qam_visible:
            Plugin.review_closed_at = time.monotonic()
        Plugin.review_qam_visible = bool(qam_visible) if known else False
        Plugin.review_context_known = bool(known)
        Plugin.review_context_time = time.monotonic()
        if known and qam_visible and Plugin.voice_service:
            Plugin.voice_service.pause_countdown()
        return {"success": True}

    async def send_armed_draft(self, draft_id: str):
        if (Plugin.review_armed_id != draft_id or not Plugin.review_context_known or Plugin.review_qam_visible or
                time.monotonic() - Plugin.review_context_time > 2 or
                time.monotonic() - Plugin.review_closed_at < 0.5):
            return {"success": False, "error": "Close the Quick Access Menu before sending"}
        Plugin.review_armed_id = None
        success = await asyncio.to_thread(Plugin.voice_service.confirm_pending, draft_id)
        return {"success": success, "error": "Typing failed; review the draft before retrying" if not success else None}

    async def set_manual_send(self, enabled: bool):
        """Enable or disable manual send mode (skip final Enter press)"""
        try:
            config = _read_button_config()
            if Plugin.voice_service:
                Plugin.voice_service.cancel_pending()
            config["manualSend"] = enabled
            _write_button_config(config)

            if Plugin.voice_service:
                Plugin.voice_service.manual_send = enabled

            logger.info(f"Manual send mode {'enabled' if enabled else 'disabled'}")
            return {"success": True}
        except Exception as e:
            logger.error(f"Error setting manual send mode: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    async def set_type_as_keys(self, enabled: bool):
        """Use synthetic keystrokes rather than clipboard paste for text insertion."""
        if type(enabled) is not bool:
            return {"success": False, "error": "Expected a boolean"}
        try:
            config = _read_button_config()
            if Plugin.voice_service:
                Plugin.voice_service.cancel_pending()
            config["typeAsKeys"] = enabled
            config["textInsertionMode"] = "ydotool" if enabled else "paste"
            _write_button_config(config)
            if Plugin.voice_service:
                Plugin.voice_service.type_as_keys = enabled
                Plugin.voice_service.text_insertion_mode = config["textInsertionMode"]
            logger.info("Text insertion mode set to %s", config["textInsertionMode"])
            return {"success": True}
        except Exception as e:
            logger.error("Error setting text insertion mode: %s", type(e).__name__)
            return {"success": False, "error": str(e)}

    async def set_text_insertion_mode(self, mode: str):
        """Choose how the selected keyboard backend inserts the next message."""
        if type(mode) is not str or mode not in {"paste", "ydotool"}:
            return {"success": False, "error": "Unsupported text insertion mode"}
        try:
            config = _read_button_config()
            if Plugin.voice_service:
                Plugin.voice_service.cancel_pending()
            config["textInsertionMode"] = mode
            _write_button_config(config)
            if Plugin.voice_service:
                Plugin.voice_service.text_insertion_mode = mode
            logger.info("Text insertion mode set to %s", mode)
            return {"success": True}
        except Exception as e:
            logger.error("Error setting text insertion mode: %s", type(e).__name__)
            return {"success": False, "error": str(e)}

    async def set_keyboard_backend(self, backend: str):
        """Switch the global keyboard backend between dictations."""
        if backend not in ("xtest", "ydotool"):
            return {"success": False, "error": "Unsupported keyboard backend"}

        try:
            async with Plugin.enable_transition_lock:
                with Plugin.controller_lock:
                    config = _read_button_config()
                    service = Plugin.voice_service
                    if service and (service.is_recording or service.is_transcribing or service.pending_snapshot()):
                        return {"success": False, "error": "Finish recording or the pending draft before changing the keyboard backend."}
                    started = (Plugin.controller_enabled and backend == "ydotool"
                               and not Plugin.ydotoold_ready)
                    if started and not Plugin.start_ydotoold():
                        return {"success": False, "error": "Could not start the ydotool keyboard helper."}
                    config["keyboardBackend"] = backend
                    try:
                        _write_button_config(config)
                    except Exception:
                        if started:
                            Plugin.stop_ydotoold()
                        raise
                    if service:
                        service.keyboard_backend = backend
                    if backend == "xtest" and Plugin.ydotoold_process is not None:
                        Plugin.stop_ydotoold()
                    logger.info("Keyboard backend set to %s", backend)
                    return {"success": True}
        except Exception as error:
            logger.error("Error switching keyboard backend: %s", type(error).__name__)
            return {"success": False, "error": str(error)}

    @staticmethod
    def _remember_channel(channel):
        """Persist a channel selected by a spoken prefix."""
        try:
            config = _read_button_config()
            if config.get("rememberLastChannel", False):
                config["lastChannel"] = channel
                _write_button_config(config)
        except Exception as e:
            logger.error(f"Error remembering channel: {e}")

    async def set_remember_last_channel(self, enabled: bool):
        """Enable or disable reuse of the most recently spoken chat channel."""
        try:
            config = _read_button_config()
            config["rememberLastChannel"] = bool(enabled)
            # Enabling starts fresh; disabling must not influence later messages.
            config["lastChannel"] = None
            _write_button_config(config)

            if Plugin.voice_service:
                Plugin.voice_service.set_remember_last_channel(enabled)

            logger.info(f"Remember last channel {'enabled' if enabled else 'disabled'}")
            return {"success": True}
        except Exception as e:
            logger.error(f"Error setting remember last channel: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    async def set_spoken_punctuation(self, enabled: bool = False):
        """Persist and apply English spoken punctuation without reloading Whisper."""
        try:
            if not isinstance(enabled, bool):
                raise ValueError("Spoken punctuation must be a boolean")
            config = _read_button_config()
            config["spokenPunctuation"] = enabled
            _write_button_config(config)
            if Plugin.voice_service:
                Plugin.voice_service.spoken_punctuation = enabled
            return {"success": True}
        except Exception as e:
            logger.error(f"Error setting spoken punctuation: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    async def set_transcription_options(self, language: str = "auto", translateToEnglish: bool = False):
        """Set the transcription language; TinyASR installs its per-language pack."""
        with Plugin.controller_lock:
            service = Plugin.voice_service
            # A TinyASR language change may download a pack, so only that case is
            # guarded against interrupting an in-flight dictation.
            if (service and getattr(service, "model_size", None) == TINYASR_MODEL_ID
                    and (getattr(service, "is_recording", False) is True
                         or getattr(service, "is_transcribing", False) is True)):
                return {"success": False, "error": "Finish the current dictation before changing the language."}
        try:
            language = _normalize_transcription_language(language)
            config = _read_button_config()
            previous_language = config.get("transcriptionLanguage", "auto")
            config["transcriptionLanguage"] = language
            config["translateToEnglish"] = False
            _write_button_config(config)

            reloaded = False
            if Plugin.voice_service:
                reloaded = Plugin.voice_service.is_model_ready()
                success = await asyncio.to_thread(
                    Plugin.voice_service.set_transcription_options,
                    None if language == "auto" else language,
                )
                if not success:
                    # Do not leave a language persisted that failed to load, or a
                    # restart would retry it and break dictation again.
                    config["transcriptionLanguage"] = previous_language
                    _write_button_config(config)
                    return {"success": False,
                            "error": Plugin.voice_service.model_load_error
                            or "Could not load the TinyASR model for this language."}

            logger.info(
                "Transcription options updated: "
                f"language={language}"
            )
            return {
                "success": True,
                "language": language,
                "translateToEnglish": False,
                "reloaded": reloaded,
            }
        except Exception as e:
            logger.error(f"Error setting transcription options: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    async def set_model_size(self, modelSize: str = "base"):
        """Set the whisper.cpp model size and reload the model if needed."""
        with Plugin.controller_lock:
            service = Plugin.voice_service
            if service and (getattr(service, "is_recording", False) is True or
                            getattr(service, "is_transcribing", False) is True):
                return {"success": False, "error": "Finish the current dictation before changing models."}
            Plugin.model_operations += 1
        try:
            model_size = _normalize_model_size(modelSize)
            config = _read_button_config()
            previous_size = config.get("modelSize", "base")
            config["modelSize"] = model_size
            _write_button_config(config)

            reloaded = False
            if Plugin.voice_service:
                reloaded = Plugin.voice_service.is_model_ready()
                success = await asyncio.to_thread(
                    Plugin.voice_service.set_model_size,
                    model_size,
                )
                # After an initial download was cancelled there is no worker to
                # reload. A new selection while enabled must start that model.
                if success and Plugin.controller_enabled and not Plugin.voice_service.is_model_ready():
                    success = await asyncio.to_thread(Plugin.voice_service._load_model)
                if not success:
                    error = Plugin.voice_service.model_load_error
                    if getattr(Plugin.voice_service, "model_download_cancelled", False) is True:
                        config["modelSize"] = previous_size
                        _write_button_config(config)
                        # The previous worker was closed before the download.
                        # Reload its cached model so cancellation restores dictation.
                        restored = await asyncio.to_thread(
                            Plugin.voice_service.set_model_size, previous_size
                        )
                        if reloaded and restored:
                            restored = await asyncio.to_thread(Plugin.voice_service._load_model)
                        if not restored:
                            return {"success": False, "cancelled": True, "modelSize": previous_size,
                                    "error": "Download cancelled, but the previous model could not be restored."}
                        return {"success": False, "cancelled": True, "modelSize": previous_size,
                                "error": "Model download cancelled."}
                    return {"success": False, "error": error}

            logger.info(
                f"Whisper model size updated: {model_size}"
                f"{' (reloaded active model)' if reloaded else ''}"
            )
            return {"success": True, "modelSize": model_size, "reloaded": reloaded}
        except Exception as e:
            logger.error(f"Error setting model size: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}
        finally:
            Plugin.model_operations -= 1

    async def cancel_model_download(self):
        """Request cancellation; the active model operation cleans up and restores state."""
        service = Plugin.voice_service
        if service and service.cancel_model_download():
            return {"success": True, "cancelling": True}
        return {"success": False, "error": "No model download is in progress."}

    async def create_profile(self, name: str):
        """Create an empty user profile without changing the active game."""
        try:
            if (not isinstance(name, str) or not name.strip() or len(name) > 60
                    or any(ord(char) < 32 or ord(char) == 127 for char in name)):
                raise ValueError("Use a profile name of 1 to 60 characters.")
            name = name.strip()
            game = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")
            if not game:
                raise ValueError("Include at least one English letter or number in the profile name.")
            presets = _load_game_presets()
            if game in presets:
                raise ValueError("A profile with this name already exists.")
            existing = {}
            for filename in ("profiles.json", "custom_presets.json", "game_presets.json"):
                path = os.path.join(CONFIG_DIR, filename)
                if os.path.exists(path):
                    with open(path) as source:
                        existing = json.load(source)
                    break
            if not isinstance(existing, dict):
                raise ValueError("Existing profiles file must contain an object.")
            existing[game] = {"name": name, "channels": {"type": ""},
                              "default_channel": "type", "channel_triggers": {}, "hotwords": []}
            os.makedirs(CONFIG_DIR, exist_ok=True)
            path = os.path.join(CONFIG_DIR, "profiles.json")
            with open(path + ".tmp", "w") as target:
                json.dump(existing, target, ensure_ascii=False, indent=2)
            os.replace(path + ".tmp", path)
            global _game_presets
            _game_presets = _load_game_presets()
            return {"success": True, "id": game, "name": name}
        except Exception as error:
            return {"success": False, "error": str(error)}

    async def delete_profile(self, game: str):
        """Delete a user-created profile, preserving built-ins and the active game."""
        try:
            with open(PRESETS_FILE) as source:
                builtins = json.load(source)
            if not isinstance(game, str) or game in builtins:
                raise ValueError("Built-in profiles cannot be deleted.")
            active_game = _read_button_config().get("game", "wow")
            if game == active_game:
                raise ValueError("Switch to another active profile in Mode before deleting this profile.")
            existing = {}
            for filename in ("profiles.json", "custom_presets.json", "game_presets.json"):
                path = os.path.join(CONFIG_DIR, filename)
                if os.path.exists(path):
                    with open(path) as source:
                        existing = json.load(source)
                    break
            if not isinstance(existing, dict) or game not in existing:
                raise ValueError("Unknown user profile")
            del existing[game]
            path = os.path.join(CONFIG_DIR, "profiles.json")
            with open(path + ".tmp", "w") as target:
                json.dump(existing, target, ensure_ascii=False, indent=2)
            os.replace(path + ".tmp", path)
            global _game_presets
            _game_presets = _load_game_presets()
            return {"success": True, "active_game": active_game}
        except Exception as error:
            return {"success": False, "error": str(error)}

    async def get_profile_editor(self, game: str):
        presets = _load_game_presets()
        if game not in presets:
            return {"success": False, "error": "Unknown game profile"}
        profile = presets[game]
        config = _read_button_config()
        with open(PRESETS_FILE) as source:
            builtin_profiles = json.load(source)
        return {"success": True, "can_delete": game not in builtin_profiles,
                "transcription_language": _profile_editor_language(config["modelSize"], config["transcriptionLanguage"]),
                "profile": {
            "hotwords": profile.get("hotwords", []),
            "channels": profile.get("channels", {}),
            "chat_open_key": profile.get("chat_open_key", "enter"),
            "channel_open_keys": profile.get("channel_open_keys", {}),
            "channel_triggers": profile.get("channel_triggers", {}),
            "channel_trigger_language": profile.get("channel_trigger_language", "auto"),
            "default_channel": profile.get("default_channel", "type"),
            "chat_send_key": profile.get("chat_send_key", "enter"),
            "casual_case": bool(profile.get("casual_case", False)),
        }}

    async def save_profile_editor(self, game: str, profile: dict):
        """Persist the small profile editor without replacing unrelated settings."""
        try:
            presets = _load_game_presets()
            if game not in presets:
                raise ValueError("Unknown game profile")
            if Plugin.voice_service and (
                Plugin.voice_service.is_recording or Plugin.voice_service.is_transcribing
                or Plugin.voice_service.pending_snapshot()
            ):
                raise ValueError("Finish recording or the pending draft before editing a profile.")
            channels = profile.get("channels")
            hotwords = profile.get("hotwords")
            triggers = profile.get("channel_triggers")
            def valid_text(value, limit):
                return (isinstance(value, str) and len(value) <= limit
                        and not any(ord(char) < 32 or ord(char) == 127 for char in value))
            if (not isinstance(channels, dict) or not 1 <= len(channels) <= 40
                or any(not isinstance(key, str) or not re.fullmatch(r"[a-z][a-z0-9_]{0,39}", key)
                       or not valid_text(value, 80) for key, value in channels.items())):
                raise ValueError("Use up to 40 channels with simple lowercase names and single-line commands.")
            open_keys = profile.get("channel_open_keys", presets[game].get("channel_open_keys", {}))
            if (not isinstance(open_keys, dict)
                or any(key not in channels or value not in
                       (None, "enter", "ctrl_enter", "shift_enter", "ctrl_shift_enter")
                       for key, value in open_keys.items())):
                raise ValueError("Choose a supported chat-open key for each existing channel.")
            if (not isinstance(hotwords, list) or len(hotwords) > 100
                or any(not valid_text(word, 100) or not word.strip() for word in hotwords)):
                raise ValueError("Use up to 100 keywords, each at most 100 characters.")
            if (not isinstance(triggers, dict) or len(triggers) > 120
                or any(not valid_text(key, 80) or not key.strip() or key != key.strip().lower()
                       or not isinstance(value, str) or value not in channels
                       for key, value in triggers.items())):
                raise ValueError("Spoken triggers must be unique lowercase phrases targeting a channel.")
            if profile.get("default_channel") not in channels:
                raise ValueError("Choose an existing default channel.")
            trigger_language = profile.get("channel_trigger_language", presets[game].get("channel_trigger_language", "auto"))
            if not isinstance(trigger_language, str) or (
                    trigger_language != "auto" and trigger_language not in SUPPORTED_WHISPER_LANGUAGES):
                raise ValueError("Unsupported spoken channel language.")
            send_key = profile.get("chat_send_key", presets[game].get("chat_send_key", "enter"))
            if send_key not in (None, "enter", "controller_a"):
                raise ValueError("Choose Enter, Controller A, or no chat submission.")
            casual_case = profile.get("casual_case", presets[game].get("casual_case", False))
            if type(casual_case) is not bool:
                raise ValueError("Casual chat formatting must be a boolean.")
            # Preserve overrides from whichever legacy profile file is active.
            existing = {}
            for name in ("profiles.json", "custom_presets.json", "game_presets.json"):
                path = os.path.join(CONFIG_DIR, name)
                if os.path.exists(path):
                    with open(path) as source:
                        existing = json.load(source)
                    break
            if not isinstance(existing, dict):
                raise ValueError("Existing profiles file must contain an object.")
            override = dict(existing.get(game, {}))
            override.update({key: profile[key] for key in (
                "hotwords", "channels", "channel_triggers", "default_channel")})
            override["chat_send_key"] = send_key
            override["channel_open_keys"] = open_keys
            override["channel_trigger_language"] = trigger_language
            override["casual_case"] = casual_case
            existing[game] = override
            path = os.path.join(CONFIG_DIR, "profiles.json")
            temporary = path + ".tmp"
            with open(temporary, "w") as target:
                json.dump(existing, target, ensure_ascii=False, indent=2)
            os.replace(temporary, path)
            global _game_presets
            _game_presets = _load_game_presets()
            if Plugin.voice_service and Plugin.active_preset == game:
                Plugin.voice_service.set_preset(_game_presets[game])
            return {"success": True}
        except Exception as error:
            return {"success": False, "error": str(error)}

    async def get_presets(self):
        """Get all available game presets"""
        try:
            global _game_presets
            _game_presets = _load_game_presets()
            presets = [{"id": k, "name": v.get("name", k)} for k, v in _game_presets.items()]
            return {"success": True, "presets": presets}
        except Exception as e:
            logger.error(f"Error getting presets: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    async def get_active_preset(self):
        """Get the currently active game preset id"""
        try:
            config = _read_button_config()
            game = config.get("game", "wow")
            return {"success": True, "game": game}
        except Exception as e:
            logger.error(f"Error getting active preset: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    async def set_active_preset(self, game: str):
        """Switch to a different game preset"""
        try:
            global _game_presets
            _game_presets = _load_game_presets()
            if game not in _game_presets:
                return {"success": False, "error": f"Unknown preset: {game}"}

            config = _read_button_config()
            config["game"] = game
            config["lastChannel"] = None
            _write_button_config(config)

            # Update running voice service
            if Plugin.voice_service:
                Plugin.voice_service.set_preset(_game_presets[game])
                Plugin.voice_service.set_remember_last_channel(
                    config.get("rememberLastChannel", False)
                )
            Plugin.active_preset = game

            logger.info(f"Switched game preset to: {game}")
            return {"success": True}
        except Exception as e:
            logger.error(f"Error setting active preset: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    async def start_recording(self):
        """Start recording audio"""
        try:
            if Plugin.model_operations or (Plugin.voice_service and getattr(Plugin.voice_service, "model_loading", False) is True):
                return {"success": False, "error": "Wait for the transcription model to finish loading."}
            ensure_audio_environment(
                __import__("sounddevice"),
                getattr(decky, "DECKY_USER_HOME", None),
                logger,
            )
            if Plugin.voice_service is None:
                logger.error("Voice service not initialized")
                return {"success": False, "error": "Service not initialized"}

            with Plugin.controller_lock:
                if not Plugin.controller_enabled:
                    return {"success": False, "error": "Decktation is disabled"}
                if Plugin.model_operations or getattr(Plugin.voice_service, "model_loading", False) is True:
                    return {"success": False, "error": "Wait for the transcription model to finish loading."}

                logger.info("Starting recording")
                if Plugin.haptic_feedback and not Plugin.voice_service.is_recording:
                    Plugin.haptic_feedback.begin_session(RECENT_SOURCE_FILE, max_age=10)
                Plugin._start_dictation_trace()
                try:
                    Plugin.voice_service.start_recording(
                        live_preview=_read_button_config()["recordingIndicator"] == "overlay")
                    if Plugin.recording_overlay and _read_button_config()["recordingIndicator"] == "overlay":
                        Plugin.recording_overlay.show("compact")
                except Exception as e:
                    _status_hook("error")
                    if Plugin.haptic_feedback:
                        Plugin.haptic_feedback.end_session()
                    Plugin._finish_dictation_trace(False)
                    if telemetry_is_enabled():
                        telemetry_capture_error(
                            "recording.start_failed",
                            e,
                            preset=Plugin.active_preset,
                            controller_type=Plugin._controller_type(),
                        )
                    raise
            return {"success": True}
        except Exception as e:
            logger.error(f"Error starting recording: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    async def stop_recording(self, send: bool = True):
        """Stop recording and transcribe"""
        try:
            if Plugin.voice_service is None:
                logger.error("Voice service not initialized")
                return {"success": False, "error": "Service not initialized"}

            logger.info("Stopping recording")
            # Stream shutdown happens promptly in the worker, while Decky's
            # event loop remains available for status/UI requests during
            # transcription.
            if Plugin.recording_overlay and Plugin.voice_service.is_recording and _read_button_config()["recordingIndicator"] == "overlay":
                Plugin.recording_overlay.show("transcribing")
            try:
                await asyncio.to_thread(Plugin.voice_service.stop_recording, send)
            except Exception as e:
                Plugin._finish_dictation_trace(False)
                if telemetry_is_enabled():
                    telemetry_capture_error(
                        "recording.stop_failed",
                        e,
                        preset=Plugin.active_preset,
                        controller_type=Plugin._controller_type(),
                    )
                raise
            else:
                Plugin._finish_dictation_trace(True)
            finally:
                Plugin._hide_unless_pending()
            return {"success": True}
        except Exception as e:
            logger.error(f"Error stopping recording: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    async def is_recording(self):
        """Check if currently recording"""
        try:
            if Plugin.voice_service is None:
                return {"recording": False}
            return {"recording": Plugin.voice_service.is_recording}
        except Exception as e:
            logger.error(f"Error checking recording status: {traceback.format_exc()}")
            return {"recording": False}

    async def update_context(self, context: dict):
        """Update WoW context for better transcription"""
        try:
            logger.info(f"Updating context: {context}")
            context_file = f"{plugin_path}/wow_context.json"

            with open(context_file, 'w') as f:
                json.dump(context, f)

            return {"success": True}
        except Exception as e:
            logger.error(f"Error updating context: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    @staticmethod
    def _update_block_reason():
        service = Plugin.voice_service
        if Plugin.binding_session and time.time() < Plugin.binding_deadline:
            return "Finish changing the recording binding before updating."
        if Plugin.model_operations or (service and service.model_loading):
            return "Wait for the transcription model to finish loading."
        if service and (service.is_recording or getattr(service, "is_transcribing", False)
                        or service.pending_snapshot() or service.pending_text):
            return "Finish the current dictation before updating."
        return ""

    async def get_plugin_update(self, force: bool = False):
        if not isinstance(force, bool):
            return {"success": False, "error": "Could not check for updates."}
        if rootless_package:
            return {"success": True, "current": plugin_version, "update_available": False, "manual_update": True}
        return await asyncio.to_thread(Plugin.updater.check, force)

    async def prepare_plugin_update(self, version: str):
        if rootless_package:
            return {"success": False, "error": "Install Decktation-rootless.zip from GitHub Releases to update."}
        if Plugin.update_preparing:
            return {"success": False, "error": "An update is already being prepared."}
        if not isinstance(version, str):
            return {"success": False, "error": "The update could not be verified, so it was not installed."}
        Plugin.update_preparing = True
        try:
            reason = Plugin._update_block_reason()
            if reason:
                return {"success": False, "error": reason}
            result = await asyncio.to_thread(Plugin.updater.stage, version)
            # Dictation retains priority if it started during the download.
            reason = Plugin._update_block_reason()
            if reason:
                from urllib.parse import urlsplit
                await asyncio.to_thread(Path(urlsplit(result["artifact"]).path).unlink, missing_ok=True)
                return {"success": False, "error": reason}
            return result
        except Exception as error:
            logger.warning("updater: preparation failed: %s", error)
            return {"success": False, "error": "The update could not be verified, so it was not installed."}
        finally:
            Plugin.update_preparing = False

    async def get_status(self):
        """Get plugin status"""
        try:
            model_ready = False
            model_loading = False
            if Plugin.voice_service:
                model_ready = Plugin.voice_service.is_model_ready()
                model_loading = Plugin.voice_service.model_loading

            detected_button = "None"
            try:
                if os.path.exists(PREVIEW_FILE):
                    with open(PREVIEW_FILE, "r") as f:
                        detected_button = f.read().strip() or "None"
            except Exception:
                pass

            listener_running = Plugin._listener_running()
            controller_sources = []
            try:
                with open(CONTROLLER_STATUS_FILE) as status_file:
                    controller_sources = json.load(status_file).get('sources', [])
            except (OSError, ValueError, AttributeError):
                pass
            receiving_sources = [source for source in controller_sources if source.get('input_received')]
            controller_status = ('Listener stopped' if not listener_running else
                                 'No controller found' if not controller_sources else
                                 'Waiting for input' if not receiving_sources else
                                 'Receiving input')
            combo_supported = any(source.get('combo_supported') for source in receiving_sources)

            draft = Plugin.voice_service.pending_snapshot() if Plugin.voice_service else None
            if not isinstance(draft, dict):
                draft = None
            overlay_status = Plugin.recording_overlay.preview_status(draft["id"]) if Plugin.recording_overlay and draft else {}
            return {
                "success": True,
                "pending_draft": draft,
                "preview_overlay": overlay_status,
                "review_block_reason": Plugin._review_block_reason(draft, overlay_status),
                "review_menu_known": Plugin.review_context_known,
                "review_menu_open": Plugin.review_qam_visible,
                "manual_send": Plugin.voice_service.manual_send if Plugin.voice_service else False,
                "service_ready": Plugin.voice_service is not None,
                "model_ready": model_ready,
                "inference_device": (
                    Plugin.voice_service.inference_device
                    if Plugin.voice_service else None
                ),
                "model_loading": model_loading or Plugin.model_operations > 0,
                "model_stage": (
                    Plugin.voice_service.model_stage
                    if Plugin.voice_service and model_loading else "idle"
                ),
                "model_download": (Plugin.voice_service.model_download_status()
                                   if Plugin.voice_service and model_loading else None),
                "model_size": Plugin.voice_service.model_size if Plugin.voice_service else None,
                "transcribing": bool(Plugin.voice_service and getattr(Plugin.voice_service, "is_transcribing", False)),
                "recording": Plugin.voice_service.is_recording if Plugin.voice_service else False,
                "recording_start_count": Plugin.recording_start_count,
                "detected_button": detected_button,
                "controller_ready": listener_running and bool(receiving_sources),
                "controller_status": controller_status,
                "controller_combo_supported": combo_supported,
                "pending_text": Plugin.voice_service.pending_text or "" if Plugin.voice_service else "",
                "pending_delay": max(0, draft["deadline"] - time.time()) if draft and draft.get("deadline") else 0,
                "confirm_mode": Plugin.voice_service.confirm_delay > 0 if Plugin.voice_service else False,
                "input_ready": (getattr(Plugin.voice_service, "keyboard_backend", None) == "xtest"
                                or Plugin.ydotoold_ready),
            }
        except Exception as e:
            logger.error(f"Error getting status: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}

    async def load_model(self):
        """Explicitly load the Whisper model (called when user enables dictation)"""
        with Plugin.controller_lock:
            service = Plugin.voice_service
            if service and (getattr(service, "is_recording", False) is True or
                            getattr(service, "is_transcribing", False) is True):
                return {"success": False, "error": "Finish the current dictation before loading models."}
            Plugin.model_operations += 1
        try:
            if Plugin.voice_service is None:
                return {"success": False, "error": "Service not initialized"}

            logger.info("Loading Whisper model...")
            # Model construction and first-time download are blocking. Keep
            # Decky's RPC event loop responsive so status calls can report
            # progress instead of leaving the frontend stuck initializing.
            success = await asyncio.to_thread(Plugin.voice_service._load_model)
            if success:
                logger.info("Model loaded successfully")
            else:
                logger.error(f"Model load failed: {Plugin.voice_service.model_load_error}")

            return {"success": success, "error": Plugin.voice_service.model_load_error,
                    "cancelled": getattr(Plugin.voice_service, "model_download_cancelled", False) is True}
        except Exception as e:
            logger.error(f"Error loading model: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}
        finally:
            Plugin.model_operations -= 1

    async def get_last_transcription(self):
        """Get the last transcription result for UI display"""
        try:
            if Plugin.voice_service is None:
                return {"success": False, "error": "Service not initialized"}

            result = Plugin.voice_service.get_last_transcription()
            return {"success": True, "transcription": result}
        except Exception as e:
            logger.error(f"Error getting last transcription: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}
