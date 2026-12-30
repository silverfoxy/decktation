"""TinyASR selection, verified cache and effective English-only behavior."""
import gzip
import hashlib
from pathlib import Path
from unittest.mock import MagicMock

import pytest
import decktation_backend as backend
import wow_voice_chat
from wow_voice_chat import WoWVoiceChat, ModelDownloadCancelled


def test_tinyasr_is_an_opt_in_supported_model():
    assert backend._normalize_model_size("tinyasr-en") == "tinyasr-en"
    assert backend.DEFAULT_BUTTON_CONFIG["modelSize"] == "base"


def test_tinyasr_download_verifies_archive_and_uncompressed_model(monkeypatch, tmp_path):
    payload = b"a tiny model payload"
    archive = gzip.compress(payload)
    spec = dict(id="tinyasr-en", filename="en-ru-uk.tzf", url="https://example.invalid/model.gz",
                sha256=hashlib.sha256(archive).hexdigest(), raw_sha256=hashlib.sha256(payload).hexdigest())
    monkeypatch.setattr(wow_voice_chat, "TINYASR_MODEL", spec, raising=False)
    monkeypatch.setenv("DECKY_USER_HOME", str(tmp_path))
    calls = []
    def download(url, destination, cancel, progress):
        calls.append(url)
        destination.write_bytes(archive)
    monkeypatch.setattr(wow_voice_chat, "_download_vulkan_model", download)
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en")
    path = service._ensure_tinyasr_model()
    assert path.read_bytes() == payload
    assert service._ensure_tinyasr_model() == path
    assert calls == [spec["url"]]
    path.write_bytes(b"corrupt")
    assert service._ensure_tinyasr_model().read_bytes() == payload
    assert calls == [spec["url"], spec["url"]]
    assert not list(path.parent.glob("*.download"))


def test_tinyasr_rejects_corrupt_download_without_replacing_model(monkeypatch, tmp_path):
    archive = gzip.compress(b"known good")
    spec = dict(id="tinyasr-en", filename="en-ru-uk.tzf", url="https://example.invalid/model.gz",
                sha256=hashlib.sha256(archive).hexdigest(), raw_sha256=hashlib.sha256(b"known good").hexdigest())
    monkeypatch.setattr(wow_voice_chat, "TINYASR_MODEL", spec, raising=False)
    monkeypatch.setenv("DECKY_USER_HOME", str(tmp_path))
    monkeypatch.setattr(wow_voice_chat, "_download_vulkan_model", lambda u, p, c, progress: p.write_bytes(b"bad"))
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en")
    with pytest.raises(RuntimeError, match="checksum"):
        service._ensure_tinyasr_model()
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
    script = root / "bin/tinyasr_server.py"
    script.parent.mkdir(parents=True, exist_ok=True)
    script.touch()
    interpreter = root / "bin/runtime/bin/python3.11"
    interpreter.parent.mkdir(parents=True)
    interpreter.touch()
    model = tmp_path / "en-ru-uk.tzf"
    model.touch()
    monkeypatch.setenv("DECKY_PLUGIN_DIR", str(root))
    monkeypatch.setattr(WoWVoiceChat, "_ensure_tinyasr_model", lambda self: model, raising=False)
    captured = []
    def worker(binary, selected, env, use_gpu, **kwargs):
        captured.append((binary, selected, env, use_gpu, kwargs))
        return MagicMock()
    monkeypatch.setattr(wow_voice_chat, "ResidentWhisper", worker)
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en", transcription_language="fr")
    assert service._load_model() is True
    assert service.inference_device == "cpu"
    assert captured[0][1] == model and captured[0][3] is False
    command = captured[0][4]["command"](4321)
    assert str(script) in command and str(native) in command and "4321" in command
    assert service.transcription_language == "fr"  # saved preference survives switching back


def test_tinyasr_cancel_cleans_partials_and_does_not_install(monkeypatch, tmp_path):
    payload = b"model"
    archive = gzip.compress(payload)
    spec = dict(id="tinyasr-en", filename="en-ru-uk.tzf", url="https://example.invalid/model.gz",
                sha256=hashlib.sha256(archive).hexdigest(), raw_sha256=hashlib.sha256(payload).hexdigest())
    monkeypatch.setattr(wow_voice_chat, "TINYASR_MODEL", spec)
    monkeypatch.setenv("DECKY_USER_HOME", str(tmp_path))
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en")
    def download(url, destination, cancel, progress):
        destination.write_bytes(archive)
        assert service.cancel_model_download() is True
    monkeypatch.setattr(wow_voice_chat, "_download_vulkan_model", download)
    with pytest.raises(ModelDownloadCancelled):
        service._ensure_tinyasr_model()
    cache = tmp_path / ".cache/decktation/tinyasr"
    assert not list(cache.iterdir())


def test_tinyasr_profile_editor_reports_effective_english_without_rewriting_saved_language(monkeypatch, tmp_path):
    import asyncio
    monkeypatch.setattr(backend, "BUTTON_CONFIG_FILE", str(tmp_path / "button_config.json"))
    backend._write_button_config({"modelSize": "tinyasr-en", "transcriptionLanguage": "fr"})
    result = asyncio.run(backend.Plugin().get_profile_editor("wow"))
    assert result["success"] is True
    assert result["transcription_language"] == "en"
    assert backend._read_button_config()["transcriptionLanguage"] == "fr"


def test_tinyasr_uses_effective_english_for_profile_prompt_without_changing_saved_whisper_language():
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en", transcription_language="fr")
    service.preset = {"whisper_prompt": "Speak clearly about Azeroth.", "hotwords": ["Orgrimmar"]}
    assert service.build_prompt_from_context() == ("Speak clearly about Azeroth.", "Orgrimmar")
    service.model_size = "base"
    assert service.build_prompt_from_context() == (None, "Orgrimmar")
    assert service.transcription_language == "fr"


def test_tinyasr_passes_hotwords_and_prompt_as_separate_worker_fields():
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en", transcription_language="fr")
    service.whisper_worker = MagicMock()
    service.whisper_worker.transcribe.return_value = "recognized"
    service.inference_device = "cpu"
    service.save_audio_to_wav = lambda *args, **kwargs: None
    assert service._transcribe_with_worker([0.0, 0.1], "game context", "Azeroth, Orgrimmar") == "recognized"
    args, kwargs = service.whisper_worker.transcribe.call_args
    assert args[1:] == ("en", "game context")
    assert kwargs == {"hotwords": "Azeroth, Orgrimmar"}


def test_tinyasr_uses_english_for_worker_and_channel_commands(monkeypatch):
    service = WoWVoiceChat(lazy_load=True, model_size="tinyasr-en", transcription_language="fr",
                           spoken_punctuation=True)
    worker = MagicMock()
    worker.transcribe.return_value = "party hello comma"
    worker.process.pid = 123
    service.whisper_worker = worker
    service.inference_device = "cpu"
    service.save_audio_to_wav = lambda *a, **kw: None
    service._prepare_audio = lambda audio, sample_rate: [0., 0.1]
    assert service.transcribe_audio([0., 0.1]) == "party hello,"
    assert worker.transcribe.call_args.args[1] == "en"
    assert service.parse_channel_and_text("party hello")[0] == "party"
    assert service.transcription_language == "fr"
