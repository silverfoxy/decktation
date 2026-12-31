"""TinyASR selection, per-language packs, verified cache and context behavior."""
import gzip
import hashlib
from pathlib import Path
from unittest.mock import MagicMock

import pytest
import decktation_backend as backend
import threading

import wow_voice_chat
from tinyasr_languages import LanguagePackRequired
from tinyasr_languages import effective_language, tinyasr_pack, TINYASR_LANGUAGE_PACK
from wow_voice_chat import WoWVoiceChat, ModelDownloadCancelled


def test_tinyasr_is_an_opt_in_supported_model():
    assert backend._normalize_model_size("tinyasr-en") == "tinyasr-en"
    assert backend.DEFAULT_BUTTON_CONFIG["modelSize"] == "base"


def test_tinyasr_language_table_maps_languages_to_packs():
    assert tinyasr_pack("en")[0] == "en-ru-uk"
    assert tinyasr_pack("ru")[0] == "en-ru-uk"
    assert tinyasr_pack("uk")[0] == "en-ru-uk"
    assert tinyasr_pack("fr")[0] == "fr-de"
    pack, url, sha = tinyasr_pack("de")
    assert pack == "fr-de" and url.endswith("fr-de.tzf.gz") and len(sha) == 64
    assert tinyasr_pack("sw") is None  # no TinyASR pack for Swahili


def test_tinyasr_effective_language_uses_supported_language_else_english():
    assert effective_language("ru") == "ru"
    assert effective_language("fr") == "fr"
    assert effective_language(None) == "en"
    assert effective_language("sw") == "en"
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en", transcription_language="ru")
    assert service._effective_transcription_language() == "ru"
    service.transcription_language = "sw"
    assert service._effective_transcription_language() == "en"
    service.model_size = "base"
    assert service._effective_transcription_language() == "sw"


def test_tinyasr_download_uses_pack_for_language_and_caches(monkeypatch, tmp_path):
    payload = b"a tiny model payload"
    archive = gzip.compress(payload)
    sha = hashlib.sha256(archive).hexdigest()
    monkeypatch.setattr(wow_voice_chat, "tinyasr_pack",
                        lambda language: ("fr-de", "https://example.invalid/fr-de.tzf.gz", sha))
    monkeypatch.setenv("DECKY_USER_HOME", str(tmp_path))
    calls = []
    def download(url, destination, cancel, progress):
        calls.append(url)
        destination.write_bytes(archive)
    monkeypatch.setattr(wow_voice_chat, "_download_vulkan_model", download)
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en", transcription_language="fr")
    path = service._ensure_tinyasr_model("fr")
    assert path.name == "fr-de.tzf" and path.read_bytes() == payload
    assert service._ensure_tinyasr_model("fr") == path
    assert calls == ["https://example.invalid/fr-de.tzf.gz"]
    path.write_bytes(b"corrupt")
    assert service._ensure_tinyasr_model("fr").read_bytes() == payload
    assert calls == ["https://example.invalid/fr-de.tzf.gz"] * 2
    assert not list(path.parent.glob("*.download"))


def test_tinyasr_rejects_corrupt_download_without_replacing_model(monkeypatch, tmp_path):
    archive = gzip.compress(b"known good")
    sha = hashlib.sha256(archive).hexdigest()
    monkeypatch.setattr(wow_voice_chat, "tinyasr_pack",
                        lambda language: ("en-ru-uk", "https://example.invalid/model.gz", sha))
    monkeypatch.setenv("DECKY_USER_HOME", str(tmp_path))
    monkeypatch.setattr(wow_voice_chat, "_download_vulkan_model", lambda u, p, c, progress: p.write_bytes(b"bad"))
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en")
    with pytest.raises(RuntimeError, match="checksum"):
        service._ensure_tinyasr_model("en")
    cache = tmp_path / ".cache/decktation/tinyasr"
    assert not list(cache.glob("*.tzf"))
    assert not list(cache.glob("*.download"))
    assert service.model_stage == "loading"


def test_tinyasr_starts_cpu_worker_without_touching_whisper(monkeypatch, tmp_path):
    root = tmp_path / "plugin"
    native = root / "bin/lib/libtinyasr.so"
    native.parent.mkdir(parents=True)
    native.touch()
    (native.parent / "silero_vad.onnx").touch()
    (native.parent / "tinypar.tpar").touch()
    (native.parent / "tinylid.bin").touch()
    script = root / "bin/tinyasr_server.py"
    script.parent.mkdir(parents=True, exist_ok=True)
    script.touch()
    interpreter = root / "bin/runtime/bin/python3.11"
    interpreter.parent.mkdir(parents=True)
    interpreter.touch()
    model = tmp_path / "cache/en-ru-uk.tzf"
    model.parent.mkdir(parents=True)
    model.touch()
    monkeypatch.setenv("DECKY_PLUGIN_DIR", str(root))
    monkeypatch.setenv("DECKY_USER_HOME", str(tmp_path))
    monkeypatch.setattr(WoWVoiceChat, "_ensure_tinyasr_model", lambda self, language: model, raising=False)
    captured = []
    def worker(binary, selected, env, use_gpu, **kwargs):
        captured.append((binary, selected, env, use_gpu, kwargs))
        return MagicMock()
    monkeypatch.setattr(wow_voice_chat, "ResidentWhisper", worker)
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en", transcription_language="ru")
    assert service._load_model() is True
    assert service.inference_device == "cpu"
    # The worker identity is the language: packs load lazily from the cache.
    assert captured[0][1] == tmp_path / ".cache/decktation/tinyasr/ru" and captured[0][3] is False
    command = captured[0][4]["command"](4321)
    assert str(script) in command and str(native) in command and "4321" in command
    assert all(flag in command for flag in ("--cache", "--language", "--lid", "ru"))
    assert service.transcription_language == "ru"  # saved preference survives switching back


def test_tinyasr_language_change_installs_the_pack_without_restarting(monkeypatch):
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en", transcription_language="en")
    service.whisper_worker = MagicMock()
    installed = []
    monkeypatch.setattr(service, "_ensure_tinyasr_model",
                        lambda language: installed.append(language) or Path("/cache/x.tzf"), raising=False)
    stopped = []
    service._stop_whisper_worker = lambda: stopped.append(True)
    # Another language: install its pack, keep the running worker.
    assert service.set_transcription_options("ru") is True
    assert installed == ["ru"]
    # Auto detects per recording; it still needs English to fall back on.
    assert service.set_transcription_options("auto") is True
    assert installed == ["ru", "en"]
    assert service._effective_transcription_language() == "auto"
    assert stopped == []


def test_tinyasr_cancel_cleans_partials_and_does_not_install(monkeypatch, tmp_path):
    payload = b"model"
    archive = gzip.compress(payload)
    sha = hashlib.sha256(archive).hexdigest()
    monkeypatch.setattr(wow_voice_chat, "tinyasr_pack",
                        lambda language: ("en-ru-uk", "https://example.invalid/model.gz", sha))
    monkeypatch.setenv("DECKY_USER_HOME", str(tmp_path))
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en")
    def download(url, destination, cancel, progress):
        destination.write_bytes(archive)
        assert service.cancel_model_download() is True
    monkeypatch.setattr(wow_voice_chat, "_download_vulkan_model", download)
    with pytest.raises(ModelDownloadCancelled):
        service._ensure_tinyasr_model("en")
    cache = tmp_path / ".cache/decktation/tinyasr"
    assert not list(cache.iterdir())


def test_tinyasr_profile_editor_reports_effective_language_without_rewriting_saved_language(monkeypatch, tmp_path):
    import asyncio
    monkeypatch.setattr(backend, "BUTTON_CONFIG_FILE", str(tmp_path / "button_config.json"))
    backend._write_button_config({"modelSize": "tinyasr-en", "transcriptionLanguage": "ru"})
    result = asyncio.run(backend.Plugin().get_profile_editor("wow"))
    assert result["success"] is True
    assert result["transcription_language"] == "ru"
    assert backend._read_button_config()["transcriptionLanguage"] == "ru"
    backend._write_button_config({"modelSize": "tinyasr-en", "transcriptionLanguage": "sw"})
    result = asyncio.run(backend.Plugin().get_profile_editor("wow"))
    assert result["transcription_language"] == "en"  # unsupported language falls back


def test_tinyasr_passes_effective_language_hotwords_and_prompt_as_separate_worker_fields():
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en", transcription_language="ru")
    service.whisper_worker = MagicMock()
    service.whisper_worker.transcribe_detailed.return_value = ("recognized", "ru", None)
    service.inference_device = "cpu"
    service.save_audio_to_wav = lambda *args, **kwargs: None
    assert service._transcribe_with_worker([0.0, 0.1], "game context", "Azeroth, Orgrimmar") == "recognized"
    args, kwargs = service.whisper_worker.transcribe_detailed.call_args
    assert args[1:] == ("ru", "game context")
    assert kwargs == {"hotwords": "Azeroth, Orgrimmar"}


def test_tinyasr_uses_english_for_worker_and_channel_commands(monkeypatch):
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en", transcription_language="sw",
                           spoken_punctuation=True)
    worker = MagicMock()
    worker.transcribe_detailed.return_value = ("party hello comma", "en", None)
    worker.process.pid = 123
    service.whisper_worker = worker
    service.inference_device = "cpu"
    service.save_audio_to_wav = lambda *a, **kw: None
    service._prepare_audio = lambda audio, sample_rate: [0., 0.1]
    assert service.transcribe_audio([0., 0.1]) == "party hello,"
    assert worker.transcribe_detailed.call_args.args[1] == "en"
    assert service.parse_channel_and_text("party hello")[0] == "party"
    assert service.transcription_language == "sw"


def _fake_voice_service(**kwargs):
    class Service:
        model_size = "tinyasr-en"
        is_recording = False
        is_transcribing = False
        model_load_error = None
        def is_model_ready(self):
            return True
        def set_transcription_options(self, language):
            raise AssertionError("must not run while dictating")
    for key, value in kwargs.items():
        setattr(Service, key, value)
    return Service()


def test_tinyasr_language_change_is_blocked_while_dictating(monkeypatch, tmp_path):
    import asyncio
    monkeypatch.setattr(backend, "BUTTON_CONFIG_FILE", str(tmp_path / "button_config.json"))
    backend._write_button_config({"modelSize": "tinyasr-en", "transcriptionLanguage": "en"})
    monkeypatch.setattr(backend.Plugin, "voice_service", _fake_voice_service(is_transcribing=True), raising=False)
    result = asyncio.run(backend.Plugin().set_transcription_options("fr"))
    assert result["success"] is False
    assert "Finish the current dictation" in result["error"]
    assert backend._read_button_config()["transcriptionLanguage"] == "en"


def test_whisper_language_change_is_not_blocked_while_dictating(monkeypatch, tmp_path):
    import asyncio
    monkeypatch.setattr(backend, "BUTTON_CONFIG_FILE", str(tmp_path / "button_config.json"))
    backend._write_button_config({"modelSize": "base", "transcriptionLanguage": "auto"})
    service = _fake_voice_service(model_size="base", is_transcribing=True)
    service.set_transcription_options = lambda language: True
    monkeypatch.setattr(backend.Plugin, "voice_service", service, raising=False)
    result = asyncio.run(backend.Plugin().set_transcription_options("fr"))
    assert result["success"] is True


def test_tinyasr_language_failure_restores_previous_language(monkeypatch, tmp_path):
    import asyncio
    monkeypatch.setattr(backend, "BUTTON_CONFIG_FILE", str(tmp_path / "button_config.json"))
    backend._write_button_config({"modelSize": "tinyasr-en", "transcriptionLanguage": "en"})
    service = _fake_voice_service(model_load_error="TinyASR archive checksum mismatch")
    service.set_transcription_options = lambda language: False
    monkeypatch.setattr(backend.Plugin, "voice_service", service, raising=False)
    result = asyncio.run(backend.Plugin().set_transcription_options("fr"))
    assert result["success"] is False
    assert backend._read_button_config()["transcriptionLanguage"] == "en"


def test_tinyasr_detected_pack_is_fetched_without_losing_the_transcript(monkeypatch):
    statuses = []
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en", transcription_language=None,
                           overlay_status=statuses.append)
    worker = MagicMock()
    worker.process.pid = 123
    # Auto transcribed with the fallback pack and asked for the detected one.
    worker.transcribe_detailed.return_value = ("bonjour", "en", "fr")
    service.whisper_worker = worker
    service.inference_device = "cpu"
    service.save_audio_to_wav = lambda *a, **kw: None
    service._prepare_audio = lambda audio, sample_rate: [0., 0.1]
    installed = []
    fetched = threading.Event()

    def install(language):
        installed.append(language)
        fetched.set()

    monkeypatch.setattr(service, "_ensure_tinyasr_model", install, raising=False)
    # The recording is delivered immediately; only the pack download is deferred.
    assert service.transcribe_audio([0., 0.1]) == "bonjour"
    assert fetched.wait(5)
    assert installed == ["fr"]
    assert worker.transcribe_detailed.call_args.args[1] == "auto"
    assert service.last_transcription_language == "en"
    # The overlay names the pack being fetched, then clears again.
    assert statuses[0] == "FR · 0%"
    assert statuses[-1] == ""


def test_tinyasr_does_not_fetch_the_same_pack_twice_at_once(monkeypatch):
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en", transcription_language=None)
    worker = MagicMock()
    worker.transcribe_detailed.return_value = ("salut", "en", "fr")
    service.whisper_worker = worker
    service.inference_device = "cpu"
    service.save_audio_to_wav = lambda *a, **kw: None
    service._prepare_audio = lambda audio, sample_rate: [0., 0.1]
    started = threading.Event()
    release = threading.Event()

    def install(language):
        started.set()
        assert release.wait(5)

    monkeypatch.setattr(service, "_ensure_tinyasr_model", install, raising=False)
    assert service.transcribe_audio([0., 0.1]) == "salut"
    assert started.wait(5)
    try:
        assert service.transcribe_audio([0., 0.1]) == "salut"
        assert service._installing == {"fr"}
    finally:
        release.set()
