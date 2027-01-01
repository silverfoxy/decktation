"""TinyASR native worker and HTTP contract tests."""
import http.client
import json
import io
import os
from pathlib import Path
import struct
import sys
import threading
import wave

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend" / "src"))
from tinyasr_languages import (LanguagePackRequired, tinyasr_candidates,
                               tinyasr_language_badge, tinyasr_language_from_code)
from tinyasr_server import TinyASREngine, make_server


class StubEngine:
    def transcribe(self, pcm):
        assert len(pcm) == 3200
        return "Hello world."


def request(server, method, path, body=None, headers=None):
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        connection = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=10)
        connection.request(method, path, body=body, headers=headers or {})
        response = connection.getresponse()
        return response.status, response.read().decode()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=10)


def wav_bytes():
    data = io.BytesIO()
    with wave.open(data, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(16000)
        wav.writeframes(b"\x00\x00" * 3200)
    return data.getvalue()


def test_http_health():
    assert request(make_server(StubEngine(), "127.0.0.1", 0), "GET", "/health") == (200, '{"status": "ok"}')


def test_http_inference(monkeypatch):
    import parakeet_server
    monkeypatch.setattr(parakeet_server, "wav_to_pcm16k", lambda audio: [0.0] * 3200)
    body = b'--abc\r\nContent-Disposition: form-data; name="file"; filename="audio.wav"\r\n\r\n' + wav_bytes() + b'\r\n--abc--\r\n'
    status, payload = request(make_server(StubEngine(), "127.0.0.1", 0), "POST", "/inference", body, {"Content-Type": "multipart/form-data; boundary=abc"})
    assert (status, payload) == (200, '{"text": "Hello world."}')


def test_http_tinyasr_forwards_each_request_context_without_leakage(monkeypatch):
    import parakeet_server
    monkeypatch.setattr(parakeet_server, "wav_to_pcm16k", lambda audio: [0.0] * 3200)
    class ContextEngine:
        def __init__(self):
            self.received = []
        def transcribe(self, pcm, *, language="en", hotwords="", prompt=""):
            self.received.append((language, hotwords, prompt))
            return "recognized"

    engine = ContextEngine()
    server = make_server(engine, "127.0.0.1", 0, context_fields=True)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        for language, hotwords, prompt in (("ru", "Azeroth, Orgrimmar", "World of Warcraft"), ("en", "", "")):
            parts = [('language', language.encode()), ('hotwords', hotwords.encode()), ('prompt', prompt.encode()), ('file', wav_bytes())]
            body = b''.join(b'--abc\r\nContent-Disposition: form-data; name="' + name.encode() + b'"\r\n\r\n' + data + b'\r\n' for name, data in parts) + b'--abc--\r\n'
            connection = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=10)
            connection.request("POST", "/inference", body, {"Content-Type": "multipart/form-data; boundary=abc"})
            response = connection.getresponse()
            payload = response.read()
            assert response.status == 200, payload
            assert b'recognized' in payload
            connection.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=10)
    assert engine.received == [("ru", "Azeroth, Orgrimmar", "World of Warcraft"), ("en", "", "")]


def test_http_bad_audio():
    body = b'--abc\r\nContent-Disposition: form-data; name="file"\r\n\r\ninvalid\r\n--abc--\r\n'
    status, payload = request(make_server(StubEngine(), "127.0.0.1", 0), "POST", "/inference", body, {"Content-Type": "multipart/form-data; boundary=abc"})
    assert status == 400
    assert "error" in payload


def test_non_loopback_rejected():
    with pytest.raises(ValueError):
        make_server(StubEngine(), "0.0.0.0", 0)


def test_native_jfk_smoke():
    root_value = os.environ.get("TINYASR_SMOKE_ROOT")
    if not root_value:
        pytest.skip("set TINYASR_SMOKE_ROOT to run the optional native smoke test")
    root = Path(root_value)
    lib = root / "libtinyasr.so"
    model = root / "models/en-ru-uk.tzf"
    assets = root / "assets" if (root / "assets").is_dir() else root / "models"
    vad = assets / "silero_vad.onnx"
    para = assets / "tinypar.tpar"
    clip = root / "jfk.f32le"
    for path in (lib, model, vad, para, clip):
        if not path.is_file():
            pytest.skip(f"jfk smoke fixtures are incomplete under {root}")
    import subprocess
    command = [sys.executable, "-c", """
import sys
from pathlib import Path
import numpy as np
from tinyasr_server import TinyASREngine

cache, lib, vad, para, clip = map(Path, sys.argv[1:])
pcm = np.fromfile(clip, dtype='<f4')
with TinyASREngine(cache, lib, vad, para) as engine:
    preview = engine.open_preview('en')
    try:
        updates = [preview.push(pcm[i:i+4000].tobytes()) for i in range(0, len(pcm), 4000)]
        assert any(update['confirmed'] or update['partial'] for update in updates)
    finally:
        preview.close()
    print(engine.transcribe(pcm, language='en', hotwords='country', prompt='public speech'))
""", str(model.parent), str(lib), str(vad), str(para), str(clip)]
    result = subprocess.run(command, check=True, capture_output=True, text=True,
                            env={**os.environ, "PYTHONPATH": str(Path(__file__).resolve().parents[1] / "backend/src")})
    assert "country" in result.stdout.lower(), result.stdout




def test_language_codes_map_back_and_candidates_cover_every_pack():
    # tinylid names script and dialect variants with a subtag.
    assert tinyasr_language_from_code("uz-Cyrl") == "uz"
    assert tinyasr_language_from_code("ku-Sorani") == "ku"
    assert tinyasr_language_from_code("UK") == "uk"
    assert tinyasr_language_from_code("") is None
    assert tinyasr_language_from_code("xx") is None
    assert tinyasr_language_badge("fr") == "FR" and tinyasr_language_badge(None) == ""
    candidates = tinyasr_candidates().split(",")
    assert candidates == sorted(candidates) and "en" in candidates and "ru" in candidates


class _Detector:
    """Stand-in for a spoken-language detector."""

    def __init__(self, code, probability=0.9):
        self.code = code
        self.probability = probability
        self.candidates = None

    def detect(self, samples, candidates):
        self.candidates = candidates
        return self.code, self.probability


def _engine(cache, language="auto", detector=None):
    """An engine with the native library and packs stubbed out."""
    engine = TinyASREngine.__new__(TinyASREngine)
    engine._cache = cache
    engine._language = language
    engine._detector = detector
    engine._models = {}
    return engine


def test_auto_detection_offers_every_supported_language(tmp_path):
    detector = _Detector("fr")
    engine = _engine(tmp_path, detector=detector)
    samples = np.zeros(1600, dtype=np.float32)
    assert engine._resolve_language(samples, "auto") == "fr"
    assert detector.candidates == tinyasr_candidates()
    # An explicit language is never detected.
    assert engine._resolve_language(samples, "FR") == "fr"


def test_auto_detection_falls_back_to_english(tmp_path):
    engine = _engine(tmp_path, detector=_Detector(""))
    assert engine._resolve_language(np.zeros(1600, dtype=np.float32), "auto") == "en"
    engine = _engine(tmp_path, detector=_Detector("xx-Unknown"))
    assert engine._resolve_language(np.zeros(1600, dtype=np.float32), "auto") == "en"


def test_auto_detection_is_unavailable_without_a_detector(tmp_path):
    engine = _engine(tmp_path, detector=None)
    with pytest.raises(RuntimeError, match="not available"):
        engine._resolve_language(np.zeros(1600, dtype=np.float32), "auto")


def test_missing_pack_asks_the_host_to_install_it(tmp_path):
    engine = _engine(tmp_path, detector=_Detector("fr"))
    with pytest.raises(LanguagePackRequired) as required:
        engine._handle("fr")
    assert required.value.language == "fr"
    assert required.value.code == "pack-required"


def test_any_detector_can_be_used(tmp_path):
    # The engine only needs detect(); nothing here is tinylid-specific.
    class Custom:
        def detect(self, samples, candidates):
            return "ru", 0.5

    assert _engine(tmp_path, detector=Custom())._resolve_language(
        np.zeros(1600, dtype=np.float32), "auto") == "ru"
    from language_detection import create_detector
    with pytest.raises(ValueError, match="Unknown language detector"):
        create_detector("does-not-exist")


def _inference_body():
    return (b'--abc\r\nContent-Disposition: form-data; name="file"; filename="audio.wav"\r\n\r\n'
            + wav_bytes() + b'\r\n--abc--\r\n')


def test_http_reports_the_language_the_engine_used(monkeypatch):
    import json as json_module
    import parakeet_server
    monkeypatch.setattr(parakeet_server, "wav_to_pcm16k", lambda audio: [0.0] * 3200)

    class Engine:
        last_language = "fr"

        def transcribe(self, pcm, *, language="en", hotwords="", prompt=""):
            return "bonjour"

    status, payload = request(make_server(Engine(), "127.0.0.1", 0, context_fields=True), "POST",
                              "/inference", _inference_body(),
                              {"Content-Type": "multipart/form-data; boundary=abc"})
    assert status == 200
    assert json_module.loads(payload) == {"text": "bonjour", "language": "fr"}


def test_http_reports_a_pack_the_host_should_install(monkeypatch):
    import json as json_module
    import parakeet_server
    monkeypatch.setattr(parakeet_server, "wav_to_pcm16k", lambda audio: [0.0] * 3200)

    class Engine:
        # Auto heard French, had no pack, and transcribed with the fallback.
        pending_download = "fr"

        def transcribe(self, pcm, *, language="en", hotwords="", prompt=""):
            return "bonjour"

    status, payload = request(make_server(Engine(), "127.0.0.1", 0, context_fields=True), "POST",
                              "/inference", _inference_body(),
                              {"Content-Type": "multipart/form-data; boundary=abc"})
    assert status == 200
    assert json_module.loads(payload) == {"text": "bonjour", "download": "fr"}


def test_http_asks_the_host_for_a_language_pack(monkeypatch):
    import json as json_module
    import parakeet_server
    monkeypatch.setattr(parakeet_server, "wav_to_pcm16k", lambda audio: [0.0] * 3200)

    class Engine:
        def transcribe(self, pcm, *, language="en", hotwords="", prompt=""):
            raise LanguagePackRequired("fr")

    status, payload = request(make_server(Engine(), "127.0.0.1", 0, context_fields=True), "POST",
                              "/inference", _inference_body(),
                              {"Content-Type": "multipart/form-data; boundary=abc"})
    assert status == 409
    assert json_module.loads(payload) == {
        "error": "TinyASR language pack is not installed: fr",
        "code": "pack-required",
        "language": "fr",
    }


def test_native_auto_detection_smoke():
    """Real detection through the detector factory, when native fixtures exist.

    Runs in a subprocess: conftest replaces numpy with a mock for the rest of
    the suite, and the native engine needs the real array protocol.
    """
    root_value = os.environ.get("TINYASR_SMOKE_ROOT")
    if not root_value:
        pytest.skip("set TINYASR_SMOKE_ROOT to run the optional native smoke test")
    root = Path(root_value)
    required = [root / "libtinyasr.so", root / "models/en-ru-uk.tzf",
                root / "assets/silero_vad.onnx", root / "assets/tinypar.tpar",
                root / "assets/tinylid.bin", root / "en.f32le", root / "ru.f32le"]
    if not all(path.is_file() for path in required):
        pytest.skip(f"native detection fixtures are incomplete under {root}")
    program = '\n'.join([
        "import numpy as np, sys",
        "from pathlib import Path",
        "from language_detection import create_detector",
        "from tinyasr_server import TinyASREngine",
        "r = Path(sys.argv[1])",
        "d = create_detector('tinylid', lib=r/'libtinyasr.so', model=r/'assets/tinylid.bin',",
        "                    vad=r/'assets/silero_vad.onnx')",
        "e = TinyASREngine(r/'models', r/'libtinyasr.so', r/'assets/silero_vad.onnx',",
        "                 r/'assets/tinypar.tpar', 'auto', d)",
        "for name in ('en', 'ru'):",
        "    pcm = np.fromfile(r / f'{name}.f32le', dtype='<f4')",
        "    print(f'{name}={e._detected_language(pcm)}')",
        "    assert e.transcribe(pcm, language='auto').strip(), name",
        "# A detected language with no installed pack must still transcribe.",
        "class FakeDetector:",
        "    def detect(self, samples, candidates):",
        "        return 'fr', 0.9",
        "    def close(self):",
        "        pass",
        "e._detector = FakeDetector()",
        "pcm = np.fromfile(r / 'en.f32le', dtype='<f4')",
        "text = e.transcribe(pcm, language='auto')",
        "assert text.strip(), 'fallback transcript'",
        "assert e.pending_download == 'fr', e.pending_download",
        "assert e.last_language == 'en', e.last_language",
        "print('fallback=fr->en')",
        "e.close()",
        "d.close()",
    ])
    import subprocess
    result = subprocess.run(
        [sys.executable, "-c", program, str(root)], check=True, capture_output=True, text=True,
        env={**os.environ, "PYTHONPATH": str(Path(__file__).resolve().parents[1] / "backend/src")})
    assert "en=en" in result.stdout and "ru=ru" in result.stdout, result.stdout
