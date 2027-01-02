#!/usr/bin/env python3
"""
WoW Voice-to-Chat Service for Steam Deck
Captures voice input, transcribes with whisper.cpp, and sends to WoW chat
"""

import hashlib
import gzip
import os
import json
import logging
import shutil
import ssl
import sys
import re
import time
import queue
import threading
import subprocess
import tempfile
import unicodedata
import uuid
import urllib.error
import urllib.request
import certifi
from pathlib import Path
import sounddevice as sd
import numpy as np
import wave
from contextlib import ExitStack
from copy import deepcopy
from controller_output import capture_output, open_output, press_a, press_b, ControllerOutputError
from audio_runtime import ensure_audio_environment
from clipboard_injection import temporary_clipboard
from resident_whisper import LivePreview, ResidentWhisper, parakeet_command, tinyasr_command
from tinyasr_languages import (AUTO_LANGUAGE, LID_ASSET, LID_DETECTOR, LanguagePackRequired,
                               tinyasr_language_badge, tinyasr_pack, TINYASR_LANGUAGE_PACK,
                               TINYASR_MODEL_ID)
from xtest_keyboard import prepare_xtest_keyboard, XTestKeyboardError


def _prepare_ydotool_keyboard(plugin_dir):
    bundled = os.path.join(plugin_dir, "bin", "ydotool")
    paths = (bundled, "/usr/bin/ydotool", "/usr/local/bin/ydotool")
    ydotool = next((path for path in paths if os.path.exists(path)), None) or shutil.which("ydotool")
    if not ydotool:
        raise RuntimeError("ydotool not found")
    env = os.environ.copy()
    env["YDOTOOL_SOCKET"] = "/tmp/decktation-ydotool.sock"
    key_actions = {
        "enter": ["key", "28:1", "28:0"],
        "ctrl_enter": ["key", "29:1", "28:1", "28:0", "29:0"],
        "shift_enter": ["key", "42:1", "28:1", "28:0", "42:0"],
        "ctrl_shift_enter": ["key", "29:1", "42:1", "28:1", "28:0", "42:0", "29:0"],
        "paste": ["key", "29:1", "47:1", "47:0", "29:0"],
    }

    def send(action, text=None, delay=0, hold=0):
        args = (["type", "-d", str(delay), "-H", str(hold), "-f", "-"]
                if action == "type" else key_actions[action])
        kwargs = {"input": text} if action == "type" else {}
        result = subprocess.run(
            [ydotool, *args], capture_output=True, text=True, env=env, **kwargs,
        )
        if result.returncode != 0:
            raise RuntimeError(f"ydotool {action} failed (exit {result.returncode})")

    return send


_AUDIO_CUE_PATTERN = re.compile(
    r"\[(?:blank[ _]audio|silence|no[ _]speech|music|applause|laughter|laughing|inaudible)\]"
    r"|\((?:blank[ _]audio|silence|no[ _]speech|music|applause|laughter|laughing|inaudible)\)",
    re.IGNORECASE,
)

_CHANNEL_SEPARATOR = re.compile(r"[\s:,.：，。、،।།]")


def _normalize_channel_trigger(phrase):
    folded = unicodedata.normalize("NFC", phrase.casefold()).replace("i\u0307", "i")
    return "".join(str(unicodedata.decimal(char)) if char.isdecimal() else char for char in folded)


def _remove_audio_cues(text: str) -> str:
    """Drop recognized non-speech annotations without removing bracketed speech."""
    text = _AUDIO_CUE_PATTERN.sub(" ", text)
    return re.sub(r"[ \t]+", " ", text).strip()


def _capitalize_standalone_i(text: str) -> str:
    """Capitalize every standalone English first-person pronoun."""
    return re.sub(r"\bi\b", "I", text)


_SPOKEN_PUNCTUATION = {
    "question mark": "?",
    "exclamation mark": "!",
    "exclamation point": "!",
    "full stop": ".",
    "period": ".",
    "comma": ",",
    "semicolon": ";",
    "colon": ":",
    "ellipsis": "...",
}
_SPOKEN_PUNCTUATION_PATTERN = re.compile(
    r"[ \t]*[.,!?;:]*[ \t]*(?<!\w)("
    + "|".join(re.escape(command).replace(r"\ ", r"[ \t-]+")
               for command in _SPOKEN_PUNCTUATION)
    + r")(?!\w)[ \t]*[.,!?;:]*[ \t]*",
    re.IGNORECASE,
)


class _TranscriptionText(str):
    """Keep punctuation provenance and command routing until chat formatting.

    A string remains compatible with existing callers and JSON previews. The
    annotation belongs to this recording, rather than shared service state.
    """
    def __new__(cls, text, spoken_terminal_period=False, slash_command=False):
        result = super().__new__(cls, text)
        result.spoken_terminal_period = spoken_terminal_period
        result.slash_command = slash_command
        return result


def _replace_spoken_punctuation(text: str) -> str:
    """Interpret English dictation commands, including Whisper's adjacent marks.

    Commands override punctuation next to them so 'ready, comma.' becomes
    'ready,' rather than 'ready,,.'. No commands means no changes to the text.
    """
    spoken_terminal_period = False

    def replace(match):
        nonlocal spoken_terminal_period
        command = re.sub(r"[ \t-]+", " ", match.group(1).lower())
        symbol = _SPOKEN_PUNCTUATION[command]
        if match.end() == len(text) and symbol.endswith("."):
            spoken_terminal_period = True
        return symbol + " "

    converted, count = _SPOKEN_PUNCTUATION_PATTERN.subn(replace, text)
    if count:
        converted = re.sub(r"[ \t]+(?=[.,!?;:])", "", converted).strip()
        return _TranscriptionText(converted, spoken_terminal_period)
    return text


_SPOKEN_COMMAND_PREFIX = re.compile(
    r"^command\b[ \t,.:;-]+(?:slash\b[ \t,.:;-]*|/[ \t]*)?",
    re.IGNORECASE,
)


def _replace_spoken_slash_command(text: str, spoken_punctuation=False, aliases=None) -> str:
    """Convert an explicit command prefix without treating ordinary slash words as commands."""
    original = text
    text = text.strip()
    prefix = _SPOKEN_COMMAND_PREFIX.match(text)
    if not prefix:
        return original
    # Whisper often punctuates an isolated command like an ordinary sentence.
    body = text[prefix.end():].strip().rstrip(".!?").rstrip()
    alias = (aliases or {}).get(" ".join(body.lower().split()))
    if alias:
        return _TranscriptionText("/" + alias, slash_command=True)
    command = re.fullmatch(r"([A-Za-z0-9_][A-Za-z0-9_-]*)(?:[ \t]+(.*))?", body)
    if not command:
        return original
    name, arguments = command.groups()
    arguments = (arguments or "").strip()
    if spoken_punctuation:
        arguments = _replace_spoken_punctuation(arguments)
    message = "/" + name.lower() + (" " + arguments if arguments else "")
    return _TranscriptionText(message, slash_command=True)


logger = logging.getLogger(__name__)


def _whisper_server_path():
    """Resolve the executable in Decky's bin layout or beside this module."""
    configured_root = os.environ.get("DECKY_PLUGIN_DIR")
    candidates = []
    if configured_root:
        candidates.append(Path(configured_root) / "bin" / "whisper-server")
    candidates.append(Path(__file__).resolve().parent / "whisper-server")
    return next((path for path in candidates if path.is_file()), candidates[0])


class ModelDownloadCancelled(Exception):
    """The selected model was not installed because its download was cancelled."""


def _download_vulkan_model(url, destination, cancel_event=None, progress=None):
    # Decky's frozen runtime needs an explicitly bundled CA store.
    context = ssl.create_default_context(cafile=certifi.where())
    # A pending network read cannot be interrupted by a threading.Event.
    # Bound each read so cancellation does not wait for the old 60s timeout.
    timeout = 15 if cancel_event is not None else 60
    with urllib.request.urlopen(url, context=context, timeout=timeout) as response:
        try:
            total = max(0, int(response.headers.get("Content-Length", 0))) or None
        except (AttributeError, TypeError, ValueError):
            total = None
        received = 0
        if progress:
            progress(received, total)
        with destination.open("wb") as output:
            while True:
                if cancel_event is not None and cancel_event.is_set():
                    raise ModelDownloadCancelled()
                chunk = response.read(256 * 1024)
                if cancel_event is not None and cancel_event.is_set():
                    raise ModelDownloadCancelled()
                if not chunk:
                    break
                output.write(chunk)
                received += len(chunk)
                if progress:
                    progress(received, total)
            if total is not None and received != total:
                raise IOError("Model download ended before the expected size was received")


def _vulkan_environment():
    """Use host libraries rather than Decky's frozen Python runtime."""
    env = os.environ.copy()
    if getattr(sys, "frozen", False) or hasattr(sys, "_MEIPASS"):
        original = env.pop("LD_LIBRARY_PATH_ORIG", None)
        if original:
            env["LD_LIBRARY_PATH"] = original
        else:
            env.pop("LD_LIBRARY_PATH", None)
    return env


TINYASR_MODEL = {
    "id": TINYASR_MODEL_ID,
}

PARAKEET_MODEL = {
    "id": "parakeet-v3",
    "filename": "parakeet-tdt-0.6b-v3-Q8_0.gguf",
    "url": "https://huggingface.co/handy-computer/parakeet-tdt-0.6b-v3-gguf/resolve/main/parakeet-tdt-0.6b-v3-Q8_0.gguf",
    "size": 739508576,
    "sha256": "5859f77944efcd8eafa23a6350731960b2b55b2203df51f319665c807d802cc7",
}

PARAKEET_MODELS = {
    "parakeet-v3": PARAKEET_MODEL,
    "parakeet-ultra": {
        "id": "parakeet-ultra",
        "filename": "parakeet-ultra-Q8_0.gguf",
        "url": "https://huggingface.co/handy-computer/parakeet-ultra-gguf/resolve/main/parakeet-ultra-Q8_0.gguf",
        "size": 740363168,
        "sha256": "007a59761e9258779f189df396b50d12b83bb5b79e66df4b955c230d2f2a0a59",
    },
}


def _plugin_root():
    configured = os.environ.get("DECKY_PLUGIN_DIR")
    return Path(configured) if configured else Path(__file__).resolve().parent.parent


def _parakeet_environment():
    root = _plugin_root()
    env = _vulkan_environment()
    lib = str(root / "bin" / "lib")
    env["TRANSCRIBE_LIBRARY"] = str(root / "bin" / "lib" / "libtranscribe.so")
    env["PYTHONPATH"] = ":".join(p for p in (str(root / "bin" / "python"), env.get("PYTHONPATH")) if p)
    env["LD_LIBRARY_PATH"] = ":".join(p for p in (lib, env.get("LD_LIBRARY_PATH")) if p)
    env["TRANSCRIBE_BACKEND"] = "cpu"
    return env


def _sha256(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def _format_casual_message(text: str, preserve_punctuation=False) -> str:
    """Format text for casual gaming chat."""
    if not text:
        return text

    text = _capitalize_standalone_i(text)

    if text.endswith(".") and not preserve_punctuation:
        text = text.rstrip(".")

    words = text.split(" ")
    first = words[0]
    if first != "I" and not (len(first) > 1 and first.isupper()):
        words[0] = first[:1].lower() + first[1:]
    return " ".join(words)


class WoWVoiceChat:
    @property
    def type_as_keys(self):
        """Compatibility with the original binary insertion preference."""
        return self.text_insertion_mode != "paste"

    @type_as_keys.setter
    def type_as_keys(self, enabled):
        self.text_insertion_mode = "ydotool" if enabled else "paste"

    def __init__(self, context_file="wow_context.json", sample_rate=44100, default_channel="say", lazy_load=False, test_mode=False, test_audio_file=None, preset=None, confirm_delay=0, manual_send=False, transcription_language=None, model_size="base", diagnostic_reporter=None, remember_last_channel=False, last_channel=None, channel_rememberer=None, recording_state_callback=None, review_mode=False, pending_callback=None, metric_reporter=None, spoken_punctuation=False, type_as_keys=False, text_insertion_mode=None, keyboard_backend="ydotool", overlay_status=None, overlay_preview=None):
        self.preset = preset or {}
        self.diagnostic_reporter = diagnostic_reporter
        self.metric_reporter = metric_reporter
        self.recording_state_callback = recording_state_callback
        self.context_file = Path(context_file)
        self.sample_rate = sample_rate  # Recording sample rate
        self.whisper_sample_rate = 16000  # Whisper expects 16kHz
        self.default_channel = self.preset.get("default_channel", default_channel)
        self.review_mode = review_mode
        self.pending_callback = pending_callback
        self.overlay_status = overlay_status
        self.overlay_preview = overlay_preview
        self._live_preview = None
        # Language the active worker last reported (TinyASR Auto detection).
        self.last_transcription_language = None
        self._tinyasr_install_language = None
        # Detected languages whose packs are being fetched in the background.
        self._installing = set()
        self._install_lock = threading.Lock()
        self.pending_draft = None
        self._recording_controller_output = None
        self._pending_controller_output = None
        self._injection_error = ''
        self._draft_generation = 0
        self.confirm_delay = confirm_delay  # seconds to wait before auto-sending (0 = disabled)
        self.manual_send = manual_send  # if True, skip final Enter press (user sends manually)
        self.text_insertion_mode = text_insertion_mode or ("ydotool" if type_as_keys else "paste")
        self.keyboard_backend = keyboard_backend
        self.remember_last_channel = remember_last_channel
        self.last_channel = last_channel
        self.channel_rememberer = channel_rememberer
        self.transcription_language = None if transcription_language in (None, "", "auto") else transcription_language
        self.spoken_punctuation = spoken_punctuation
        self.model_size = model_size
        self.pending_text = None
        self._pending_timer = None
        self._pending_lock = threading.RLock()

        # Test mode: use static audio file instead of recording
        self.test_mode = test_mode
        self.test_audio_file = test_audio_file

        # Lazy model loading - only load when needed
        # Guards native model use/teardown; reentrant because nested paths call _load_model.
        self._closing = threading.Event()
        self.model_lock = threading.RLock()
        self.whisper_model = None
        self.whisper_worker = None
        self.inference_device = None
        self.model_loading = False
        self.model_stage = "idle"  # idle, downloading, or loading; not a percent estimate
        self.model_download = None
        self.model_stage_lock = threading.Lock()
        self.model_cancel_event = threading.Event()
        self.model_download_cancelled = False
        self.model_load_error = None

        # Last transcription result (for UI display)
        self.last_transcription = None
        self.last_transcription_time = None

        if not lazy_load:
            self._load_model()

        # Audio recording
        self.audio_queue = queue.Queue()
        self.is_recording = False
        self.is_transcribing = False
        self.recording_stream = None
        self.input_channels = 1
        self.recording_lock = threading.Lock()

        # Context cache
        self.context = {}

        # Load language config for channel detection
        self._load_language_config()

        # Chat channel mappings - from preset or loaded config
        self.channel_commands = self.preset.get("channels") or self.default_channel_commands
        if self.last_channel not in self.channel_commands:
            self.last_channel = None
        self.casual_case = bool(self.preset.get("casual_case", False))

    def _report_diagnostic(self, name, error=None):
        if self.diagnostic_reporter:
            self.diagnostic_reporter(name, error)

    def _report_metric(self, name, value=1, unit=None, **attributes):
        if self.metric_reporter:
            try:
                self.metric_reporter(name, value, unit, **attributes)
            except Exception:
                logger.debug("Could not record diagnostics metric %s", name, exc_info=True)

    def _recording_transition(self, state):
        if getattr(self, "recording_state_callback", None):
            try:
                self.recording_state_callback(state)
            except Exception:
                # Feedback must never interrupt recording or transcription.
                pass

    def _load_language_config(self):
        """Load language configuration for multi-language channel detection"""
        # Default fallback configuration
        self.default_channel_commands = {
            "say": "/s ",
            "party": "/p ",
            "raid": "/raid ",
            "guild": "/g ",
            "officer": "/o ",
            "yell": "/y ",
            "instance": "/i ",
            "whisper": "/w ",
            "reply": "/r ",
            "type": "",
        }

        self.channel_triggers = {}  # Maps trigger word -> channel name
        self.localized_channel_triggers = {}
        self.auto_channel_triggers = self.channel_triggers

        # Try to load language config file
        plugin_root = Path(
            os.environ.get("DECKY_PLUGIN_DIR", Path(__file__).parents[2])
        )
        config_file = plugin_root / "channel_languages.json"
        if not config_file.exists():
            # Decky's builder flattens defaults/ into the installed plugin root.
            config_file = plugin_root / "defaults" / "channel_languages.json"
        if not config_file.exists():
            # Fallback: build English-only triggers
            fallback_channels = self.preset.get("channels") or self.default_channel_commands
            for channel in fallback_channels:
                # Preset keys use underscores where the spoken form uses spaces.
                self.channel_triggers[channel.replace("_", " ")] = channel
            return

        try:
            with open(config_file) as f:
                config = json.load(f)

            # Load channel commands
            self.default_channel_commands = config.get("channel_commands", self.default_channel_commands)

            # Build trigger lookup from all enabled languages
            languages = config.get("languages", {})
            enabled_languages = config.get("enabled_languages", ["en"])

            for lang_code in enabled_languages:
                if lang_code not in languages:
                    continue

                lang_data = languages[lang_code]
                channels = lang_data.get("channels", {})

                # For each channel, map all its triggers to the channel name
                for channel_name, triggers in channels.items():
                    for trigger in triggers:
                        # Store lowercase for case-insensitive matching
                        self.channel_triggers[_normalize_channel_trigger(trigger)] = channel_name

            self.localized_channel_triggers = {
                language: {
                    _normalize_channel_trigger(trigger): channel
                    for channel, triggers in channels.items() for trigger in triggers
                }
                for language, channels in config.get("localized_channels", {}).items()
            }
            automatic = {}
            for phrases in self.localized_channel_triggers.values():
                for trigger, channel in phrases.items():
                    if automatic.setdefault(trigger, channel) != channel:
                        automatic[trigger] = None
            # Retain the meaning of the original built-in English and French aliases.
            self.auto_channel_triggers = {**automatic, **self.channel_triggers}

            print(f"Loaded {len(enabled_languages)} languages with {len(self.channel_triggers)} channel triggers")
        except Exception as e:
            print(f"Warning: Could not load language config: {e}")
            # Use default English-only triggers
            fallback_channels = self.preset.get("channels") or self.default_channel_commands
            for channel in fallback_channels:
                self.channel_triggers[channel.replace("_", " ")] = channel

    def _load_model(self):
        """Load the Whisper model (can be called lazily)"""
        with self.model_lock:
            if self._closing.is_set():
                return False
            if self.whisper_worker is not None:
                return True
            if self.model_loading:
                return False

            self.model_loading = True
            self.model_stage = "loading"
            self.model_download_cancelled = False
            self.model_cancel_event.clear()
            try:
                if self.model_size == TINYASR_MODEL["id"]:
                    language = self._effective_transcription_language()
                    # Auto needs a pack to fall back on and to detect against.
                    self._ensure_tinyasr_model("en" if language == AUTO_LANGUAGE else language)
                    self._start_tinyasr_worker(language)
                elif self.model_size in PARAKEET_MODELS:
                    model = self._ensure_parakeet_model()
                    root = _plugin_root()
                    interpreter = root / "bin" / "runtime" / "bin" / "python3.11"
                    script = root / "bin" / "parakeet_server.py"
                    if not interpreter.is_file() or not script.is_file():
                        raise FileNotFoundError(f"Bundled Parakeet worker not found under {root / 'bin'}")
                    self._start_parakeet_worker(interpreter, script, model)
                else:
                    whisper_server = _whisper_server_path()
                    if not whisper_server.is_file():
                        raise FileNotFoundError(f"Bundled whisper-server not found: {whisper_server}")
                    model = self._ensure_whisper_model()
                    if self._vulkan_available():
                        try:
                            self._start_whisper_worker(whisper_server, model, use_gpu=True)
                        except Exception as error:
                            logger.warning("Resident Vulkan startup failed; using whisper.cpp CPU: %s", error)
                    if self.whisper_worker is None:
                        self._start_whisper_worker(whisper_server, model, use_gpu=False)
                self.model_load_error = None
                return True
            except ModelDownloadCancelled:
                self.model_download_cancelled = True
                self.model_load_error = "Model download cancelled."
                return False
            except Exception as e:
                print(f"Failed to load model: {e}")
                self.model_load_error = str(e)
                self._report_diagnostic("model.load_failed", e)
                return False
            finally:
                self.model_stage = "idle"
                self.model_loading = False
                if self._closing.is_set():
                    self._stop_whisper_worker()

    def _update_model_download(self, received, total):
        # Publish a complete snapshot for the status RPC's other thread.
        previous = self.model_download
        now = time.monotonic()
        self.model_download = {
            "received": received, "total": total,
            "updated": now if not previous or received != previous["received"] else previous["updated"],
        }
        if self._tinyasr_install_language:
            # A detected language is being installed mid-dictation; say so.
            percent = int(received * 100 / total) if total else 0
            self._set_overlay_status(f"{tinyasr_language_badge(self._tinyasr_install_language)} · {percent}%")

    def model_download_status(self):
        progress = self.model_download
        if self.model_stage != "downloading" or progress is None:
            return None
        return {
            "received": progress["received"], "total": progress["total"],
            "seconds_since_data": max(0, int(time.monotonic() - progress["updated"])),
        }

    def cancel_model_download(self):
        """Request cancellation without waiting for the model lock or network read."""
        with self.model_stage_lock:
            if self.model_stage != "downloading" or self.model_cancel_event.is_set():
                return False
            self.model_cancel_event.set()
            return True

    def unload_model(self):
        """Stop the resident Whisper worker and release its model."""
        with self.model_lock:
            self._stop_whisper_worker()
            self.model_load_error = None

    def is_model_ready(self):
        """Check if model is loaded and ready"""
        return self.whisper_worker is not None

    def _stop_whisper_worker(self):
        """Clear readiness and best-effort stop the resident worker."""
        worker = self.whisper_worker
        # Clear readiness before shutdown so a close failure can never leave a
        # dead or partially stopped worker advertised as usable.
        self.whisper_worker = None
        self.whisper_model = None
        self.inference_device = None
        if worker:
            try:
                worker.close()
            except Exception as error:
                # Cleanup must not mask an inference failure or fallback.
                logger.warning("Failed to close resident Whisper worker: %s", error)

    def _vulkan_available(self):
        """Return whether this host has the AMD render device we support."""
        amd_gpu = False
        for vendor in Path("/sys/class/drm").glob("card*/device/vendor"):
            try:
                if vendor.read_text(errors="ignore").strip().lower() == "0x1002":
                    amd_gpu = True
                    break
            except OSError as error:
                # Sandboxes and unusual DRM permissions should simply select
                # the portable CPU engine, never prevent dictation from loading.
                logger.warning("Cannot read GPU vendor at %s: %s", vendor, error)
                continue
        render_nodes = list(Path("/dev/dri").glob("renderD*"))
        if not amd_gpu or not render_nodes:
            logger.warning(
                "Vulkan skipped: AMD GPU=%s, render devices=%s; using whisper.cpp CPU",
                amd_gpu, render_nodes,
            )
            return False
        return True

    def _ensure_whisper_model(self):
        """Download the selected GGML model when it is not already cached."""
        model_names = {"base": "ggml-base.bin", "small": "ggml-small.bin", "medium": "ggml-medium.bin"}
        filename = model_names[self.model_size]
        cache_dir = Path(os.environ.get("DECKY_USER_HOME", Path.home())) / ".cache" / "decktation" / "whisper.cpp"
        model = cache_dir / filename
        if not model.exists():
            cache_dir.mkdir(parents=True, exist_ok=True)
            temporary = model.with_suffix(".download")
            logger.info("Downloading Whisper model %s to %s", self.model_size, model)
            url = f"https://huggingface.co/ggerganov/whisper.cpp/resolve/main/{filename}"
            self.model_download = None
            self.model_stage = "downloading"
            try:
                _download_vulkan_model(url, temporary, self.model_cancel_event, self._update_model_download)
                with self.model_stage_lock:
                    if self.model_cancel_event.is_set():
                        raise ModelDownloadCancelled()
                    self.model_stage = "loading"
                    temporary.replace(model)
            except Exception as error:
                with self.model_stage_lock:
                    cancelled = self.model_cancel_event.is_set()
                    self.model_stage = "loading"
                temporary.unlink(missing_ok=True)
                # Decide atomically with Cancel's acknowledgment: a timed-out
                # read can finish just as the user requests cancellation.
                if cancelled and not isinstance(error, ModelDownloadCancelled):
                    raise ModelDownloadCancelled() from error
                raise
            finally:
                self.model_stage = "loading"
        return model

    def _tinyasr_cache(self):
        """Directory holding the installed TinyASR ``<pack>.tzf`` files."""
        return Path(os.environ.get("DECKY_USER_HOME", Path.home())) / ".cache" / "decktation" / "tinyasr"

    def _ensure_tinyasr_model(self, language):
        """Install the pinned, checksum-verified TinyASR pack for a language."""
        pack, url, sha256 = tinyasr_pack(language)
        cache = self._tinyasr_cache()
        model = cache / f"{pack}.tzf"
        manifest = cache / f"{pack}.sha256"
        # The extracted file's digest is recorded when first verified, so a
        # cached pack can be re-validated without a full decompression.
        if model.is_file() and manifest.is_file() and manifest.read_text().strip() == _sha256(model):
            return model
        cache.mkdir(parents=True, exist_ok=True)
        archive = cache / f"{pack}.tzf.gz.download"
        temporary = cache / f"{pack}.tzf.download"
        self.model_download = None
        self.model_stage = "downloading"
        try:
            _download_vulkan_model(url, archive, self.model_cancel_event, self._update_model_download)
            if _sha256(archive) != sha256:
                raise RuntimeError("TinyASR archive checksum mismatch")
            with gzip.open(archive, "rb") as source, temporary.open("wb") as target:
                while block := source.read(1 << 20):
                    if self.model_cancel_event.is_set():
                        raise ModelDownloadCancelled()
                    target.write(block)
            extracted = _sha256(temporary)
            with self.model_stage_lock:
                if self.model_cancel_event.is_set():
                    raise ModelDownloadCancelled()
                self.model_stage = "loading"
                temporary.replace(model)
                manifest.write_text(extracted)
        except Exception as error:
            with self.model_stage_lock:
                cancelled = self.model_cancel_event.is_set()
                self.model_stage = "loading"
            if cancelled and not isinstance(error, ModelDownloadCancelled):
                raise ModelDownloadCancelled() from error
            raise
        finally:
            archive.unlink(missing_ok=True)
            temporary.unlink(missing_ok=True)
            self.model_stage = "loading"
        return model

    def _ensure_parakeet_model(self):
        """Download and verify the Parakeet V3 GGUF when missing or corrupt."""
        spec = PARAKEET_MODELS[self.model_size]
        cache_dir = Path(os.environ.get("DECKY_USER_HOME", Path.home())) / ".cache" / "decktation" / "transcribe.cpp"
        model = cache_dir / spec["filename"]
        if model.exists() and _sha256(model) == spec["sha256"]:
            return model
        model.unlink(missing_ok=True)
        cache_dir.mkdir(parents=True, exist_ok=True)
        temporary = model.with_suffix(".download")
        logger.info("Downloading Parakeet model %s to %s", self.model_size, model)
        self.model_download = None
        self.model_stage = "downloading"
        try:
            _download_vulkan_model(spec["url"], temporary, self.model_cancel_event, self._update_model_download)
            with self.model_stage_lock:
                if self.model_cancel_event.is_set():
                    raise ModelDownloadCancelled()
                self.model_stage = "loading"
            if _sha256(temporary) != spec["sha256"]:
                raise RuntimeError(f"Parakeet model checksum mismatch for {spec['filename']}")
            temporary.replace(model)
        except Exception as error:
            temporary.unlink(missing_ok=True)
            with self.model_stage_lock:
                cancelled = self.model_cancel_event.is_set()
            if cancelled and not isinstance(error, ModelDownloadCancelled):
                raise ModelDownloadCancelled() from error
            raise
        finally:
            self.model_stage = "loading"
        return model

    def _start_whisper_worker(self, whisper_server, model, use_gpu):
        """Start and record a healthy resident GPU or CPU worker."""
        if self._closing.is_set():
            raise RuntimeError("Voice service is shutting down")
        worker = ResidentWhisper(
            whisper_server, model, _vulkan_environment(), use_gpu=use_gpu
        )
        if self._closing.is_set():
            worker.close()
            raise RuntimeError("Voice service is shutting down")
        self.whisper_worker = worker
        self.whisper_model = model
        self.inference_device = "gpu" if use_gpu else "cpu"
        logger.info(
            "Using resident whisper.cpp transcription: device=%s executable=%s model=%s",
            self.inference_device, whisper_server, model,
        )

    def _start_parakeet_worker(self, interpreter, script, model):
        """Start the resident transcribe.cpp Parakeet worker on CPU."""
        if self._closing.is_set():
            raise RuntimeError("Voice service is shutting down")
        worker = ResidentWhisper(
            None, model, _parakeet_environment(), use_gpu=False, timeout=120,
            command=lambda port: parakeet_command(interpreter, script, model, port),
        )
        if self._closing.is_set():
            worker.close()
            raise RuntimeError("Voice service is shutting down")
        self.whisper_worker = worker
        self.whisper_model = model
        self.inference_device = "cpu"
        logger.info("Using resident transcribe.cpp Parakeet: model=%s", model)

    def _start_tinyasr_worker(self, language):
        """Launch the bundled, loopback-only TinyASR CPU worker."""
        if self._closing.is_set():
            raise RuntimeError("Voice service is shutting down")
        root = _plugin_root() / "bin"
        interpreter = root / "runtime" / "bin" / "python3.11"
        script = root / "tinyasr_server.py"
        native = root / "lib" / "libtinyasr.so"
        vad = root / "lib" / "silero_vad.onnx"
        para = root / "lib" / "tinypar.tpar"
        lid = root / "lib" / LID_ASSET
        for dependency in (interpreter, script, native, vad, para, lid):
            if not dependency.is_file():
                raise FileNotFoundError(f"Bundled TinyASR dependency not found: {dependency}")
        environment = _vulkan_environment()
        environment["PYTHONPATH"] = ":".join(p for p in (str(root / "python"), environment.get("PYTHONPATH")) if p)
        cache = self._tinyasr_cache()
        # The identity is the language, not the pack file: the worker loads packs
        # lazily, so only a language change (including Auto) needs a new process.
        identity = cache / language
        worker = ResidentWhisper(
            None, identity, environment, use_gpu=False, timeout=60,
            command=lambda port: tinyasr_command(interpreter, script, cache, native, vad, para, lid,
                                                      LID_DETECTOR, language, port),
        )
        if self._closing.is_set():
            worker.close()
            raise RuntimeError("Voice service is shutting down")
        self.whisper_worker = worker
        self.whisper_model = identity
        self.inference_device = "cpu"
        logger.info("Using resident TinyASR CPU transcription: language=%s", language)

    def _effective_transcription_language(self):
        if self.model_size == TINYASR_MODEL["id"]:
            if self.transcription_language in (None, "", AUTO_LANGUAGE):
                return AUTO_LANGUAGE
            # TinyASR only knows the languages it ships a pack for; anything
            # else falls back to the bundled English pack.
            return self.transcription_language if self.transcription_language in TINYASR_LANGUAGE_PACK else "en"
        return self.transcription_language

    def _set_overlay_status(self, text):
        """Detail line under the recording indicator, when one can be shown."""
        if not self.overlay_status:
            return
        try:
            self.overlay_status(text or "")
        except Exception as error:  # an overlay failure must never break dictation
            logger.debug("Overlay status update failed: %s", error)

    def _tinyasr_transcribe(self, wav_path, initial_prompt, hotwords):
        """Transcribe with TinyASR; a detected language never costs a recording.

        Returns (text, language the worker used).
        """
        language = self._effective_transcription_language()
        try:
            text, language_used, download = self.whisper_worker.transcribe_detailed(
                wav_path, language, initial_prompt, hotwords=hotwords)
        except LanguagePackRequired as required:
            # The language was asked for by name and its pack is not installed:
            # install it (the panel and the overlay both show the download) and
            # repeat the request.
            logger.info("Installing the TinyASR pack for %s", required.language)
            self._tinyasr_install_language = required.language
            self._set_overlay_status(f"{tinyasr_language_badge(required.language)} · 0%")
            try:
                self._ensure_tinyasr_model(required.language)
            finally:
                self._tinyasr_install_language = None
                self._set_overlay_status("")
            text, language_used, download = self.whisper_worker.transcribe_detailed(
                wav_path, language, initial_prompt, hotwords=hotwords)
        if download:
            # Auto heard a language whose pack is missing. This transcript is
            # already in hand, so the pack is fetched in the background.
            self._install_detected_pack(download)
        return text, language_used

    def _install_detected_pack(self, language):
        """Fetch a detected language's pack without delaying the transcript."""
        with self._install_lock:
            if language in self._installing:
                return
            self._installing.add(language)

        def install():
            try:
                logger.info("Installing the detected TinyASR pack for %s", language)
                self._tinyasr_install_language = language
                self._set_overlay_status(f"{tinyasr_language_badge(language)} · 0%")
                self._ensure_tinyasr_model(language)
            except Exception as error:
                logger.warning("Could not install the %s TinyASR pack: %s", language, error)
            finally:
                self._tinyasr_install_language = None
                self._set_overlay_status("")
                with self._install_lock:
                    self._installing.discard(language)

        threading.Thread(target=install, daemon=True,
                         name=f"decktation-pack-{language}").start()

    def _transcribe_with_worker(self, audio_input, initial_prompt, hotwords):
        """Send one recording to the active resident worker."""
        with tempfile.TemporaryDirectory(prefix="decktation-whisper-") as directory:
            wav_path = Path(directory) / "audio.wav"
            self.save_audio_to_wav(audio_input, wav_path, source_rate=self.whisper_sample_rate)
            if not self.whisper_worker:
                raise RuntimeError("Resident worker is not loaded")
            prompt = ". ".join(part for part in (hotwords, initial_prompt) if part)
            started = time.monotonic()
            backend = "vulkan" if self.inference_device == "gpu" else "cpu"
            attributes = {"backend": backend, "model_size": self.model_size}
            self._report_metric("decktation.inference.attempt", **attributes)
            try:
                if self.model_size == TINYASR_MODEL["id"]:
                    text, language_used = self._tinyasr_transcribe(
                        wav_path, initial_prompt or "", hotwords or "")
                    # The overlay and review card can name the language used.
                    self.last_transcription_language = language_used
                else:
                    text = self.whisper_worker.transcribe(
                        wav_path, self._effective_transcription_language(), prompt
                    )
            except Exception:
                self._report_metric("decktation.inference.failed", **attributes)
                raise
            finally:
                self._report_metric(
                    "decktation.inference.duration",
                    time.monotonic() - started,
                    "second",
                    **attributes,
                )
            logger.info(
                "Resident Whisper inference: device=%s pid=%s audio=%.3fs request=%.3fs text=%r",
                self.inference_device, self.whisper_worker.process.pid,
                len(audio_input) / self.whisper_sample_rate,
                time.monotonic() - started, text.strip(),
            )
            return self._postprocess_transcription(text)

    def _postprocess_transcription(self, text):
        # whisper-server wraps longer output into multiple lines. Chat
        # injection intentionally rejects control characters; convert
        # only presentation line breaks to spaces at this boundary.
        text = re.sub(r"[ \t]*[\r\n]+[ \t]*", " ", text).strip()
        text = _remove_audio_cues(text)
        text = _capitalize_standalone_i(text)
        if self._effective_transcription_language() in (None, "en"):
            text = _replace_spoken_slash_command(
                text, self._spoken_punctuation_active(), self.preset.get("spoken_command_aliases")
            )
        if self._spoken_punctuation_active() and not (
            isinstance(text, _TranscriptionText) and text.slash_command
        ):
            text = _replace_spoken_punctuation(text)
        return text

    def _transcribe_whisper(self, audio_input, initial_prompt, hotwords):
        """Transcribe with the active worker, retrying once on CPU after GPU failure."""
        try:
            return self._transcribe_with_worker(audio_input, initial_prompt, hotwords)
        except Exception as error:
            if self.inference_device != "gpu":
                # A 4xx is about this recording (too long, malformed); the
                # resident worker is healthy, so keep it instead of reloading.
                if not (isinstance(error, urllib.error.HTTPError) and 400 <= error.code < 500):
                    self._stop_whisper_worker()
                raise
            logger.warning("Vulkan Whisper failed; retrying with whisper.cpp CPU: %s", error)
            model = self.whisper_model
            self._stop_whisper_worker()
            if model is None:
                raise RuntimeError("Vulkan worker failed without a loaded model") from error
            self._start_whisper_worker(
                _whisper_server_path(), model, use_gpu=False
            )
            try:
                return self._transcribe_with_worker(audio_input, initial_prompt, hotwords)
            except Exception:
                self._stop_whisper_worker()
                raise

    def get_last_transcription(self):
        """Get the last transcription result"""
        return {
            "text": self.last_transcription or "",
            "timestamp": self.last_transcription_time or 0
        }

    def set_preset(self, preset: dict):
        """Update the active game preset without restarting the service"""
        self.cancel_pending()
        self.preset = preset
        self.default_channel = preset.get("default_channel", "say")
        self.channel_commands = preset.get("channels") or {"say": "", "type": ""}
        self.casual_case = bool(preset.get("casual_case", False))
        if self.last_channel not in self.channel_commands:
            self.last_channel = None

    def set_remember_last_channel(self, enabled, last_channel=None):
        """Configure whether unprefixed messages reuse the last spoken channel."""
        self.remember_last_channel = bool(enabled)
        self.last_channel = (
            last_channel if self.remember_last_channel and last_channel in self.channel_commands
            else None
        )

    def _parse_channel_and_text(self, text):
        """Return the parsed channel, message, and whether a channel was spoken."""
        if not (isinstance(text, _TranscriptionText) and text.slash_command):
            if self._effective_transcription_language() in (None, "en"):
                text = _replace_spoken_slash_command(
                    text, self._spoken_punctuation_active(), self.preset.get("spoken_command_aliases")
                )
        if isinstance(text, _TranscriptionText) and text.slash_command:
            # Commands bypass channel selection and casual-case formatting.
            # They also leave the remembered chat channel unchanged.
            return "command", str(text), False
        preserve_punctuation = (
            isinstance(text, _TranscriptionText) and text.spoken_terminal_period
        )
        text = text.strip()
        language = self.preset.get("channel_trigger_language", "auto")
        if not isinstance(language, str) or language == "auto":
            language = None if self.model_size in PARAKEET_MODELS else self._effective_transcription_language()
        triggers = (self.auto_channel_triggers if language is None else
                    {**self.channel_triggers, **self.localized_channel_triggers.get(language, {})})
        custom = {
            _normalize_channel_trigger(trigger): channel
            for trigger, channel in self.preset.get("channel_triggers", {}).items()
        }
        # Try complete prefixes up to the longest configured phrase. A later
        # match wins, so a phrase such as "guild chat" takes priority over "guild".
        selected = None
        longest = max(max(map(len, triggers), default=0), max(map(len, custom), default=0))
        for separator in _CHANNEL_SEPARATOR.finditer(text):
            phrase = _normalize_channel_trigger(text[:separator.start()])
            if len(phrase) > longest:
                break
            channel_name = custom.get(phrase, triggers.get(phrase))
            if channel_name in self.channel_commands:
                selected = channel_name, separator.end()
            elif channel_name is None and phrase in triggers:
                # A longer ambiguous match cannot safely fall back to a shorter trigger.
                selected = None
        if selected:
            channel, offset = selected
            message = text[offset:].strip()
            if self.casual_case:
                message = _format_casual_message(message, preserve_punctuation)
            return channel, message, True

        channel = self.last_channel if (
            self.remember_last_channel and self.last_channel in self.channel_commands
        ) else self.default_channel
        if self.casual_case:
            text = _format_casual_message(text, preserve_punctuation)
        return channel, text, False

    def _spoken_punctuation_active(self):
        return self.spoken_punctuation and self._effective_transcription_language() in (None, "en")

    def set_transcription_options(self, language=None):
        """Set the transcription language; TinyASR installs the pack it needs."""
        language = None if language in (None, "", "auto") else language
        if language == self.transcription_language:
            return True
        previous = self.transcription_language
        self.transcription_language = language
        # Whisper/Parakeet take the language per request. The TinyASR worker
        # resolves packs from the cache lazily, so a change only has to make
        # sure the pack is installed - the running process stays up.
        if self.model_size != TINYASR_MODEL["id"] or self.whisper_worker is None:
            return True
        effective = self._effective_transcription_language()
        try:
            self._ensure_tinyasr_model("en" if effective == AUTO_LANGUAGE else effective)
        except ModelDownloadCancelled:
            self.transcription_language = previous
            return False
        except Exception as error:
            self.transcription_language = previous
            self.model_load_error = str(error)
            return False
        return True

    def set_model_size(self, model_size):
        """Update the selected model size and reload if a model is already active."""
        with self.model_lock:
            if model_size == self.model_size:
                return True

            self.model_size = model_size
            self.model_load_error = None

            if self.whisper_worker is None:
                return True

            self._stop_whisper_worker()
            return self._load_model()

    def _confirm_delay_for(self, text: str) -> float:
        """Calculate how long to wait based on text length: 3s base + 0.4s per word, max 6s."""
        words = len(text.split())
        return min(3.0 + words * 0.4, 6.0)

    def pending_snapshot(self):
        with self._pending_lock:
            return dict(self.pending_draft) if self.pending_draft else None

    def _publish_pending(self, outcome=None):
        if self.pending_callback:
            try:
                self.pending_callback(self.pending_snapshot() or ({"mode": "result", "message": outcome} if outcome else None))
            except Exception:
                logger.exception("Could not update transcription preview")

    def queue_transcription(self, text, generation=None, controller_output=None):
        """Freeze the final message and destination before presenting a draft."""
        with self._pending_lock:
            if self._closing.is_set():
                return
            if generation is not None and generation != self._draft_generation:
                return
            output = deepcopy(controller_output)
            send_key = self.preset.get("chat_send_key")
            preserve_on_failure = (send_key == "controller_a" and not self.manual_send) or self.keyboard_backend == "xtest"
            immediate_failed = False
            if not self.review_mode and not self.confirm_delay:
                if preserve_on_failure:
                    kwargs = {"controller_output": output} if send_key == "controller_a" else {}
                    immediate_failed = not self.send_to_wow_chat(text, **kwargs)
                    if not immediate_failed:
                        return
                else:
                    self.send_to_wow_chat(text)
                    return
            self.cancel_pending()
            channel, message, explicit = self._parse_channel_and_text(text)
            if not message:
                return
            draft_id = uuid.uuid4().hex
            delay = self._confirm_delay_for(message) if not self.review_mode and not immediate_failed else 0
            typing_only = self.manual_send or channel == "type" or (
                self.preset.get("chat_send_key", "enter") is None
            )
            self.pending_text = message
            self._pending_controller_output = output
            self.pending_draft = {
                "id": draft_id, "text": message, "channel": channel,
                "destination": channel.title() if channel != "type" else "Active app",
                "mode": "review" if self.review_mode or immediate_failed else "countdown",
                "deadline": time.time() + delay if delay else None,
                "action": "Type into chat" if typing_only else "Send",
                "manual": self.manual_send, "explicit_channel": explicit,
                "error": self._injection_error if immediate_failed else "", "sending": False,
                # Only an engine that picks the language itself fills this in.
                "language": (tinyasr_language_badge(self.last_transcription_language)
                             if self.model_size == TINYASR_MODEL["id"] else ""),
            }
            self._publish_pending()
            self._report_metric(
                "decktation.draft.created",
                mode=self.pending_draft["mode"],
                model_size=self.model_size,
            )
            if delay:
                self._pending_timer = threading.Timer(delay, self._send_pending, args=(draft_id,))
                self._pending_timer.start()

    def cancel_pending(self, draft_id=None, feedback=False, source=None):
        """Cancel only the specified draft; invalidate transcription in flight."""
        with self._pending_lock:
            if draft_id is not None and (
                not self.pending_draft or self.pending_draft["id"] != draft_id
            ):
                return False
            if self.pending_draft and self.pending_draft["sending"]:
                return False
            self._draft_generation += 1
            if self._pending_timer:
                self._pending_timer.cancel()
                self._pending_timer = None
            had_pending = bool(self.pending_text)
            cancelled_mode = self.pending_draft.get("mode") if self.pending_draft else "unknown"
            if had_pending and source in {"controller_gesture", "controller_button", "panel"}:
                self._report_metric(
                    "decktation.draft.cancelled",
                    source=source,
                    mode=cancelled_mode,
                    model_size=self.model_size,
                )
            self.pending_text = None
            self.pending_draft = None
            self._pending_controller_output = None
            if had_pending:
                self._publish_pending("Cancelled" if feedback else None)
            return had_pending

    def pause_countdown(self):
        """Opening QAM converts this draft to explicit review; never type into it."""
        with self._pending_lock:
            draft = self.pending_draft
            if not draft or draft["mode"] != "countdown" or draft["sending"]:
                return
            if self._pending_timer:
                self._pending_timer.cancel()
                self._pending_timer = None
            draft["mode"] = "review"
            draft["deadline"] = None
            self._publish_pending()

    def confirm_pending(self, draft_id, countdown=False):
        """Serialize confirmation and preserve a failed draft for explicit retry."""
        with self._pending_lock:
            draft = self.pending_draft
            if not draft or draft["id"] != draft_id or draft["sending"]:
                return False
            if countdown and (draft["mode"] != "countdown" or not draft["deadline"]):
                return False
            if self._pending_timer:
                self._pending_timer.cancel()
                self._pending_timer = None
            draft["sending"] = True
            self._publish_pending()
            try:
                kwargs = ({'controller_output': self._pending_controller_output}
                          if self.preset.get('chat_send_key') == 'controller_a' else {})
                success = self.send_to_wow_chat(draft["text"], channel=draft["channel"], **kwargs)
            except Exception as exc:
                logger.error("Draft injection failed (%s)", type(exc).__name__)
                success = False
            if success:
                if draft["explicit_channel"] and self.remember_last_channel:
                    self.last_channel = draft["channel"]
                    if self.channel_rememberer:
                        try:
                            self.channel_rememberer(self.last_channel)
                        except Exception as exc:
                            logger.warning("Could not remember channel (%s)", type(exc).__name__)
                self.pending_text = None
                self.pending_draft = None
                self._pending_controller_output = None
            else:
                draft["id"] = uuid.uuid4().hex
                draft["sending"] = False
                draft["deadline"] = None
                draft["mode"] = "review"
                draft["error"] = self._injection_error or "Typing failed. Check game focus before retrying; some input may already have been typed."
            self._publish_pending(("Typed into chat" if draft["action"] == "Type into chat" else "Sent") if success else None)
            return bool(success)

    def _send_pending(self, draft_id=None):
        snapshot = self.pending_snapshot()
        if snapshot and snapshot["mode"] == "countdown" and snapshot.get("deadline"):
            self.confirm_pending(draft_id or snapshot["id"], countdown=True)

    def load_context(self):
        """Load WoW context from addon-generated file"""
        if self.context_file.exists():
            try:
                with open(self.context_file) as f:
                    self.context = json.load(f)
                return True
            except Exception as e:
                print(f"Warning: Could not load context: {e}")
        return False

    def build_prompt_from_context(self):
        """Build initial_prompt and hotwords from context"""
        # Bundled presets intentionally use an empty prompt because English
        # examples can bias automatic language detection. Preserve user prompts
        # for Auto Detect and effective English, but do not send an English
        # prompt to an explicitly non-English recognizer. TinyASR is English
        # even when a different Whisper preference is saved for later.
        configured_prompt = self.preset.get("whisper_prompt") if self.preset else None
        initial_prompt = configured_prompt or None
        if self._effective_transcription_language() not in (None, "en"):
            initial_prompt = None

        # Extract preset hotwords if configured. Keep them as a list until the
        # context hotwords have also been added.
        preset_hotwords_raw = self.preset.get("hotwords") if self.preset else None
        if isinstance(preset_hotwords_raw, list):
            hotwords = [str(word).strip() for word in preset_hotwords_raw if str(word).strip()]
        elif isinstance(preset_hotwords_raw, str):
            hotwords = [preset_hotwords_raw.strip()] if preset_hotwords_raw.strip() else []
        else:
            hotwords = []

        # Keep dynamic context language-neutral: vocabulary and actual game
        # names are useful without constructing English prose around them.
        if not self.preset.get("context_file"):
            return initial_prompt, ", ".join(hotwords) or None
        zone = self.context.get("zone", "")
        boss = self.context.get("boss", "")
        target = self.context.get("target", "")

        # Preserve the context-derived hotwords used by existing presets while
        # allowing user profiles to add their own vocabulary.
        for contextual_hotword in (zone, boss, target):
            if contextual_hotword and contextual_hotword not in hotwords:
                hotwords.append(contextual_hotword)

        return initial_prompt, ", ".join(hotwords) or None

    def audio_callback(self, indata, frames, time_info, status):
        """Callback for audio recording"""
        if status:
            print(f"Audio status: {status}")
        audio = indata.copy()
        self.audio_queue.put(audio)
        preview = self._live_preview
        if preview is not None:
            if getattr(status, "input_overflow", False):
                preview.stopped.set()
            else:
                preview.offer(audio)

    def _start_live_preview(self, enabled):
        worker = self.whisper_worker
        if not (enabled and self.overlay_preview and worker and self.model_size == TINYASR_MODEL["id"]):
            return
        if self._live_preview is not None and self._live_preview.thread.is_alive():
            return
        source_rate = self.sample_rate

        def prepare(audio, stopped, finishing):
            blocks = []
            frames = 0
            while frames < source_rate // 4 and not stopped.is_set():
                try:
                    block = audio.get(timeout=0.1)
                except queue.Empty:
                    if finishing.is_set() and audio.empty():
                        break
                    continue
                blocks.append(block)
                frames += len(block)
            if stopped.is_set() or not blocks:
                return b""
            pcm = self._prepare_audio(np.concatenate(blocks), source_rate)
            return pcm.astype("<f4", copy=False).tobytes()

        self._live_preview = LivePreview(worker.url, self._effective_transcription_language(),
                                         prepare, self.overlay_preview)
        self._live_preview.thread.start()

    def _stop_live_preview(self):
        if self._live_preview is not None:
            self._live_preview.close()
            self._live_preview = None

    def _finish_live_preview(self):
        preview = self._live_preview
        if preview is None:
            return None
        self._live_preview = None
        try:
            with self.model_lock:
                language = self._effective_transcription_language()
                # The worker validates Auto against the complete preview PCM.
                # The live decoder biases only its re-decodes, not all file passes;
                # keep the file path when the current profile needs context.
                if (self.model_size != TINYASR_MODEL["id"]
                        or language != preview.language or not self.whisper_worker
                        or self.whisper_worker.url != preview.url.geturl()):
                    return None
                self.load_context()
                if any(self.build_prompt_from_context()):
                    return None
                text = preview.finish()
                final_language = preview.final_language if language == AUTO_LANGUAGE else language
                if text is not None and final_language:
                    self.last_transcription_language = final_language
                    return self._postprocess_transcription(text)
        finally:
            preview.close()

    def _input_stream_settings(self):
        """Choose a supported input format, preferring mono when available."""
        device = sd.default.device[0]
        device_info = sd.query_devices(device, "input")
        self.sample_rate = int(device_info["default_samplerate"])
        maximum = int(device_info["max_input_channels"])
        candidates = [1]
        if maximum >= 2:
            candidates.append(2)
        if maximum > 2:
            candidates.append(maximum)

        last_error = None
        for channels in candidates:
            try:
                sd.check_input_settings(
                    device=device,
                    channels=channels,
                    samplerate=self.sample_rate,
                    dtype="int16",
                )
                self.input_channels = channels
                print(
                    f"Using input device {device}: {self.sample_rate} Hz, "
                    f"{channels} channel(s)"
                )
                return {
                    "device": device,
                    "samplerate": self.sample_rate,
                    "channels": channels,
                    "callback": self.audio_callback,
                    "dtype": "int16",
                }
            except Exception as error:
                last_error = error

        raise RuntimeError(
            f"No supported capture format for input device {device} "
            f"at {self.sample_rate} Hz (up to {maximum} channels): {last_error}"
        )

    def _open_input_stream(self):
        return sd.InputStream(**self._input_stream_settings())

    def record_audio(self, duration=5):
        """Record audio for specified duration"""
        print(f"Recording for {duration} seconds...")
        self.audio_queue = queue.Queue()

        with self._open_input_stream():
            time.sleep(duration)

        # Collect all audio
        audio_data = []
        while not self.audio_queue.empty():
            audio_data.append(self.audio_queue.get())

        if not audio_data:
            return None

        return np.concatenate(audio_data, axis=0)

    def save_audio_to_wav(self, audio_data, filename, source_rate=None):
        """Save audio data to WAV file, resampling to 16kHz for Whisper"""
        audio_data = self._prepare_audio(audio_data, self.sample_rate if source_rate is None else source_rate)
        audio_data = np.clip(audio_data * 32768, -32768, 32767).astype(np.int16)

        with wave.open(os.fspath(filename), 'wb') as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)  # 16-bit
            wf.setframerate(self.whisper_sample_rate)
            wf.writeframes(audio_data.tobytes())

    def _prepare_audio(self, audio_data, source_rate):
        """Return mono 16 kHz float32 samples for Whisper."""
        audio_data = np.asarray(audio_data)

        if audio_data.ndim > 1:
            # Device callbacks are frames x channels.  Mix channels before
            # resampling; flattening would interleave them and distort timing.
            if np.issubdtype(audio_data.dtype, np.integer):
                max_value = float(max(abs(np.iinfo(audio_data.dtype).min), np.iinfo(audio_data.dtype).max))
                audio_data = audio_data.astype(np.float32) / max_value
            else:
                audio_data = audio_data.astype(np.float32)
            audio_data = audio_data.mean(axis=1)
        else:
            audio_data = audio_data.reshape(-1)

        # sounddevice records int16 PCM, while Whisper expects float32
        # PCM in [-1, 1]. Normalize before interpolation: np.interp promotes
        # int16 to float64, which previously caused this integer check to be
        # skipped and sent values up to 32768 directly to Whisper.
        if np.issubdtype(audio_data.dtype, np.integer):
            max_value = float(max(abs(np.iinfo(audio_data.dtype).min), np.iinfo(audio_data.dtype).max))
            audio_data = audio_data.astype(np.float32) / max_value
        else:
            audio_data = audio_data.astype(np.float32)

        if source_rate != self.whisper_sample_rate and len(audio_data) > 0:
            new_length = int(len(audio_data) * self.whisper_sample_rate / source_rate)
            indices = np.linspace(0, len(audio_data) - 1, new_length)
            audio_data = np.interp(indices, np.arange(len(audio_data)), audio_data).astype(np.float32)
        return np.clip(audio_data, -1.0, 1.0)

    def _load_wav(self, audio_file):
        """Decode the PCM WAV files used by test and CLI modes."""
        with wave.open(str(audio_file), "rb") as wav_file:
            if wav_file.getsampwidth() != 2:
                raise ValueError("Only 16-bit PCM WAV files are supported")
            channels = wav_file.getnchannels()
            source_rate = wav_file.getframerate()
            audio_data = np.frombuffer(wav_file.readframes(wav_file.getnframes()), dtype=np.int16)
        if channels > 1:
            # Averaging integers promotes them to floating point, so normalize
            # here before _prepare_audio treats them as already-normalized PCM.
            audio_data = audio_data.reshape(-1, channels).astype(np.float32)
            audio_data = audio_data.mean(axis=1) / 32768.0
        return self._prepare_audio(audio_data, source_rate)

    def transcribe_audio(self, audio_input):
        with self.model_lock:
            return self._transcribe_audio(audio_input)

    def _transcribe_audio(self, audio_input):
        """Transcribe PCM samples or a 16-bit PCM WAV file."""
        # Ensure model is loaded
        if not self._load_model():
            print("Model not ready, cannot transcribe")
            return ""

        # Load context, prepare audio and build prompts.
        preparation_started = time.monotonic()
        self.load_context()
        initial_prompt, hotwords = self.build_prompt_from_context()

        print(f"Context: {initial_prompt}")
        print(f"Hotwords: {hotwords}")

        if isinstance(audio_input, (str, os.PathLike, Path)):
            audio_input = self._load_wav(audio_input)
        else:
            audio_input = self._prepare_audio(audio_input, self.sample_rate)

        self._report_metric(
            "decktation.audio.prepare_duration",
            time.monotonic() - preparation_started,
            "second",
            model_size=self.model_size,
        )
        if len(audio_input) == 0:
            print("No audio samples to transcribe")
            return ""

        self._report_metric(
            "decktation.audio.duration",
            len(audio_input) / self.whisper_sample_rate,
            "second",
            model_size=self.model_size,
        )
        transcription_started = time.monotonic()
        try:
            return self._transcribe_whisper(audio_input, initial_prompt, hotwords)
        except Exception as e:
            self._report_diagnostic("transcription.failed", e)
            raise
        finally:
            self._report_metric(
                "decktation.transcription.duration",
                time.monotonic() - transcription_started,
                "second",
                model_size=self.model_size,
            )

    def parse_channel_and_text(self, text):
        """
        Parse channel prefix from text using multi-language triggers
        Supports formats like:
        - "party let's go" -> (party, "let's go")
        - "groupe allons-y" -> (party, "allons-y")
        - "party: pull boss" -> (party, "pull boss")
        - "Party, I need mana" -> (party, "I need mana")
        - "hello world" -> (default_channel, "hello world")
        """
        channel, message, _ = self._parse_channel_and_text(text)
        return channel, message

    def send_to_wow_chat(self, text, channel=None, controller_output=None):
        """Insert a transcription into the focused game via paste or keystrokes."""
        self._injection_error = ''
        if not text or self._closing.is_set():
            return False

        # Parse channel from text if not explicitly provided.
        if channel is None:
            channel, text, explicitly_selected = self._parse_channel_and_text(text)
            if explicitly_selected and self.remember_last_channel:
                self.last_channel = channel
                if self.channel_rememberer:
                    self.channel_rememberer(channel)

        channel_cmd = "" if channel == "command" else self.channel_commands.get(channel, "/s ")

        full_message = f"{channel_cmd}{text}"
        insertion_mode = self.text_insertion_mode  # Snapshot validation and insertion together.
        keyboard_backend = self.keyboard_backend
        if channel == "type":
            open_key = None
            send_key = None
        else:
            open_key = self.preset.get("channel_open_keys", {}).get(
                channel, self.preset.get("chat_open_key", "enter"))
            send_key = self.preset.get("chat_send_key", "enter")
            if self.manual_send:
                send_key = None

        import logging

        logger = logging.getLogger()
        logger.info("Chat injection settings: insertion=%s manual_send=%s channel=%s open=%s submit=%s keyboard=%s",
                    insertion_mode, self.manual_send, channel, open_key,
                    "controller_a_then_b" if send_key == "controller_a" else send_key, keyboard_backend)
        if send_key is None:
            reason = ("type_channel" if channel == "type" else
                      "manual_send" if self.manual_send else "profile_no_submit")
            logger.info("Chat submission skipped: reason=%s", reason)
        if insertion_mode not in {"paste", "ydotool"}:
            self._report_diagnostic("text_injection.failed")
            return False
        if any(ord(char) < 32 or ord(char) == 127 for char in full_message):
            self._report_diagnostic("text_injection.failed")
            return False
        # Direct typing is limited to printable ASCII for both keyboard backends.
        if insertion_mode == "ydotool" and not full_message.isascii():
            logger.warning("Keyboard text insertion supports ASCII only")
            self._report_diagnostic("text_injection.failed")
            return False
        logger.info("Injecting transcription into the %s channel", channel)

        plugin_dir = os.environ.get(
            "DECKY_PLUGIN_DIR", os.path.dirname(os.path.abspath(__file__))
        )
        if send_key not in (None, "enter", "controller_a"):
            logger.error("Unsupported chat submission input")
            self._report_diagnostic("text_injection.failed")
            return False
        if open_key not in (None, "enter", "ctrl_enter", "shift_enter", "ctrl_shift_enter"):
            logger.error("Unsupported chat-open input")
            self._report_diagnostic("text_injection.failed")
            return False

        chat_open_delay = float(self.preset.get("chat_open_delay", 0))
        chat_send_delay = float(self.preset.get("chat_send_delay", 0))

        key_delay = self.preset.get("key_delay", 1)
        key_hold = self.preset.get("key_hold", 0)
        resources = ExitStack()
        inserted = False
        stage = "validate_controller"
        try:
            # Verify and hold the exact device before opening or modifying chat.
            controller_fd = (resources.enter_context(open_output(controller_output))
                             if send_key == 'controller_a' else None)
            stage = "validate_key_timing"
            if insertion_mode == "ydotool":
                if (type(key_delay) is not int or type(key_hold) is not int or
                        not 0 <= key_delay <= 100 or not 0 <= key_hold <= 100):
                    raise ValueError("Key timing must be an integer between 0 and 100 ms")
            stage = "validate_keyboard"
            if keyboard_backend == "xtest":
                keyboard = prepare_xtest_keyboard(full_message if insertion_mode == "ydotool" else None)
            else:
                keyboard = _prepare_ydotool_keyboard(plugin_dir)
            stage = "open_chat"
            if open_key is not None:
                keyboard(open_key)
                if chat_open_delay > 0:
                    time.sleep(chat_open_delay)

            stage = "insert_text"
            if insertion_mode == "ydotool":
                keyboard("type", full_message, key_delay, key_hold)
            else:
                with temporary_clipboard(full_message, plugin_dir):
                    keyboard("paste")

            inserted = True
            logger.info("Chat text insertion completed: insertion=%s", insertion_mode)
            if chat_send_delay > 0:
                time.sleep(chat_send_delay)

            # Only submit after text insertion succeeds. This records command
            # success, not confirmation that the game displayed the text.
            if send_key == 'controller_a':
                stage = 'submit_a'
                logger.info('Chat submission attempted: input=controller_a hold_ms=100 close_delay_ms=150')
                press_a(controller_fd)
                logger.info('Chat submission input completed: input=controller_a')
                try:
                    # Give the game time to process submission before closing chat.
                    time.sleep(0.15)
                    stage = 'close_b'
                    logger.info('Chat close attempted: input=controller_b')
                    press_b(controller_fd)
                    logger.info('Chat close input completed: input=controller_b')
                except Exception as exc:
                    # A already submitted the message. Do not queue a retry that
                    # would insert and send the same message again.
                    logger.warning("Controller A input completed, but controller B failed to close chat (%s)",
                                   type(exc).__name__)
            elif send_key == "enter":
                stage = "submit_enter"
                logger.info("Chat submission attempted: input=enter keyboard=%s", keyboard_backend)
                keyboard("enter")
                logger.info("Chat submission input completed: input=enter keyboard=%s", keyboard_backend)
            return True
        except Exception as exc:
            self._injection_error = (str(exc) if isinstance(exc, (ControllerOutputError, XTestKeyboardError)) else
                                     'Typing failed. Check game focus before retrying.')
            if inserted:
                self._injection_error += ' Text may already be in chat; check it before retrying.'
            logger.error("Text injection failed: stage=%s inserted=%s error=%s",
                         stage, inserted, type(exc).__name__)
            self._report_diagnostic("text_injection.failed", exc)
            return False
        finally:
            resources.close()

    def run_once(self, duration=5):
        """Record, transcribe, and send to chat once"""
        # Record audio
        audio_data = self.record_audio(duration)
        if audio_data is None:
            print("No audio recorded")
            return

        # Save to temp file
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
            temp_file = f.name
            self.save_audio_to_wav(audio_data, temp_file)

        try:
            # Transcribe
            print("Transcribing...")
            text = self.transcribe_audio(temp_file)
            print(f"Transcribed: {text}")

            # Send to chat
            if text:
                self.send_to_wow_chat(text)
        finally:
            # Cleanup
            Path(temp_file).unlink(missing_ok=True)

    def run_continuous(self, duration=5, pause=1):
        """Run continuously, recording and transcribing"""
        print("Starting continuous voice-to-chat service...")
        print(f"Recording {duration}s clips with {pause}s pause between")
        print("Press Ctrl+C to stop")

        try:
            while True:
                self.run_once(duration)
                time.sleep(pause)
        except KeyboardInterrupt:
            print("\nStopping service...")

    def start_recording(self, controller_source=None, *, live_preview=False):
        """Start recording audio (for push-to-talk)"""
        with self.recording_lock:
            if self._closing.is_set():
                return
            ensure_audio_environment(sd, os.environ.get("DECKY_USER_HOME"))
            if self.is_recording:
                return
            self._recording_controller_output = capture_output(controller_source)

            # TEST MODE: Skip actual recording
            if self.test_mode:
                self.is_recording = True
                self._recording_transition("started")
                print(f"[TEST MODE] Recording started (will use {self.test_audio_file})")
                return

            print("Recording started...")
            self.audio_queue = queue.Queue()

            stream = self._open_input_stream()
            try:
                try:
                    self._start_live_preview(live_preview)
                except Exception:
                    logger.debug("Could not start TinyASR preview", exc_info=True)
                stream.start()
            except Exception:
                self._stop_live_preview()
                stream.close()
                raise
            self.recording_stream = stream
            self.is_recording = True
            self._recording_transition("started")

    def stop_recording(self, send=True):
        """Stop recording and process audio (for push-to-talk)"""
        with self.recording_lock:
            if not self.is_recording:
                return

            self.is_transcribing = True
            completion_state = "transcribed"
            try:
                self.is_recording = False
                with self._pending_lock:
                    generation = self._draft_generation

                # TEST MODE: Use static audio file instead of recorded audio
                if self.test_mode:
                    self._recording_transition("stopped")
                    print(f"[TEST MODE] Recording stopped, using {self.test_audio_file}")
                    if self.test_audio_file and Path(self.test_audio_file).exists():
                        try:
                            print("[TEST MODE] Transcribing...")
                            text = self.transcribe_audio(self.test_audio_file)
                            print(f"[TEST MODE] Transcribed: {text}")
                            self.last_transcription = text
                            self.last_transcription_time = time.time()
                            if text and send:
                                self.queue_transcription(text, generation, self._recording_controller_output)
                        except Exception as e:
                            completion_state = "error"
                            print(f"[TEST MODE] Error: {e}")
                            self._report_diagnostic("transcription.failed", e)
                    else:
                        print(f"[TEST MODE] Test audio file not found: {self.test_audio_file}")
                    return

                print("Recording stopped...")

                # Restore output even if the audio device fails while stopping.
                try:
                    if self.recording_stream:
                        self.recording_stream.stop()
                        self.recording_stream.close()
                        self.recording_stream = None
                finally:
                    self._recording_transition("stopped")

                # Collect all audio
                audio_data = []
                while not self.audio_queue.empty():
                    audio_data.append(self.audio_queue.get())

                if not audio_data:
                    print("No audio recorded")
                    return

                print("Transcribing...")
                text = self._finish_live_preview()
                if text is None:
                    text = self.transcribe_audio(np.concatenate(audio_data, axis=0))
                print(f"Transcribed: {text}")

                # Store last transcription result
                self.last_transcription = text
                self.last_transcription_time = time.time()

                if text and send:
                    self.queue_transcription(text, generation, self._recording_controller_output)
            except BaseException:
                completion_state = "error"
                raise
            finally:
                self._stop_live_preview()
                self.is_transcribing = False
                self._recording_transition(completion_state)

    def abort_recording(self):
        """Stop recording and discard audio instead of transcribing or sending it."""
        self.cancel_pending()
        with self.recording_lock:
            was_recording = self.is_recording
            self.is_recording = False
            self._stop_live_preview()
            if was_recording:
                self._recording_transition("aborted")

            stream = self.recording_stream
            if stream:
                try:
                    stream.abort()
                finally:
                    stream.close()
                self.recording_stream = None

            # Drop captured audio promptly so disabling does not start a
            # transcription after the model has been released.
            self.audio_queue = queue.Queue()

        self.cancel_pending()
        if was_recording:
            print("Recording aborted")
        return was_recording

    def begin_shutdown(self):
        """Reject new work and cancel delayed sends before cleanup starts."""
        self._closing.set()
        self.cancel_pending()

    def shutdown(self):
        """Interrupt inference, close capture, and terminate PortAudio."""
        self.begin_shutdown()
        # Closing the process interrupts HTTP inference and frees recording/model
        # locks held by stop_recording. Shutdown cannot wait behind those locks.
        self._stop_whisper_worker()
        try:
            self.abort_recording()
        finally:
            try:
                # sounddevice's exit hook becomes a no-op after explicit
                # termination. Never terminate a stream that failed to close.
                if self.recording_stream is None:
                    sd._terminate()
            finally:
                self.unload_model()

    def run_daemon_mode(self, control_file="wow_voice_control.json"):
        """Run as daemon, controlled by external file (for Decky integration)"""
        control_path = Path(control_file)
        print(f"Daemon mode: Watching {control_file} for commands")
        print("Commands: {\"recording\": true/false}")
        print("Press Ctrl+C to stop")

        last_state = False

        try:
            while True:
                if control_path.exists():
                    try:
                        with open(control_path) as f:
                            control = json.load(f)
                            recording = control.get("recording", False)

                            if recording and not last_state:
                                # Start recording
                                self.start_recording()
                                last_state = True
                            elif not recording and last_state:
                                # Stop recording
                                self.stop_recording()
                                last_state = False
                    except Exception as e:
                        print(f"Error reading control file: {e}")

                time.sleep(0.1)  # Check 10 times per second
        except KeyboardInterrupt:
            print("\nStopping service...")
            if self.is_recording:
                self.stop_recording()


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="WoW Voice-to-Chat Service")
    parser.add_argument("--context", default="wow_context.json",
                       help="Path to WoW context JSON file")
    parser.add_argument("--mode", choices=["once", "continuous", "daemon"],
                       default="once",
                       help="Recording mode (default: once)")
    parser.add_argument("--channel", choices=["say", "party", "raid", "guild", "officer", "yell", "instance", "whisper", "reply"],
                       default="say",
                       help="Default chat channel (default: say); voice prefixes can override it")
    parser.add_argument("--duration", type=int, default=5,
                       help="Recording duration in seconds for 'once' and 'continuous' modes (default: 5)")
    parser.add_argument("--pause", type=int, default=1,
                       help="Pause between recordings in continuous mode (default: 1)")
    parser.add_argument("--control-file", default="wow_voice_control.json",
                       help="Control file path for 'daemon' mode (default: wow_voice_control.json)")
    parser.add_argument("--spoken-punctuation", action="store_true",
                       help="Convert English punctuation commands such as comma and question mark")

    args = parser.parse_args()

    default_channel = args.channel

    service = WoWVoiceChat(context_file=args.context, default_channel=default_channel,
                          spoken_punctuation=args.spoken_punctuation)

    if args.mode == "once":
        service.run_once(duration=args.duration)
    elif args.mode == "continuous":
        service.run_continuous(duration=args.duration, pause=args.pause)
    elif args.mode == "daemon":
        service.run_daemon_mode(control_file=args.control_file)
