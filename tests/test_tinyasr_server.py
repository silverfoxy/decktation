"""TinyASR native worker and HTTP contract tests."""
import http.client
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
from tinyasr_languages import tinyasr_language_from_code, tinyasr_languages_for_packs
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
    vad = root / "models/silero_vad.onnx"
    para = root / "models/tinypar.tpar"
    clip = root / "jfk.f32le"
    import subprocess
    command = [sys.executable, "-c", "import numpy as np; from tinyasr_server import TinyASREngine; "
               "from pathlib import Path; import sys; r=Path(sys.argv[1]); "
               "e=TinyASREngine(r/'models/en-ru-uk.tzf',r/'libtinyasr.so',"
               "r/'models/silero_vad.onnx',r/'models/tinypar.tpar'); "
               "print(e.transcribe(np.fromfile(r/'jfk.f32le',dtype='<f4'), hotwords='country', prompt='public speech')); e.close()", str(root)]
    assert all(p.is_file() for p in (lib, model, vad, para, clip))
    result = subprocess.run(command, check=True, capture_output=True, text=True,
                            env={**os.environ, "PYTHONPATH": str(Path(__file__).resolve().parents[1] / "backend/src")})
    assert "country" in result.stdout.lower(), result.stdout


def test_language_codes_map_back_to_pack_languages():
    # tinylid names script and dialect variants with a subtag.
    assert tinyasr_language_from_code("uz-Cyrl") == "uz"
    assert tinyasr_language_from_code("ku-Sorani") == "ku"
    assert tinyasr_language_from_code("UK") == "uk"
    assert tinyasr_language_from_code("") is None
    assert tinyasr_language_from_code("xx") is None
    assert tinyasr_languages_for_packs({"en-ru-uk"}) == ["en", "ru", "uk"]
    assert tinyasr_languages_for_packs({"en-ru-uk", "fr-de"}) == ["de", "en", "fr", "ru", "uk"]


class _Detector:
    """Stand-in for the native tinylid engine."""

    def __init__(self, code, probability=0.9):
        self.code = code
        self.probability = probability
        self.candidates = None

    def detect(self, samples, candidates):
        self.candidates = candidates
        return self.code, self.probability


def _engine(cache, language="auto", detector=None):
    """An engine with the native library stubbed out."""
    engine = TinyASREngine.__new__(TinyASREngine)
    engine._cache = cache
    engine._language = language
    engine._detector = detector
    return engine


def test_auto_detection_resolves_the_installed_pack(tmp_path):
    (tmp_path / "en-ru-uk.tzf").touch()
    (tmp_path / "ku.tzf").touch()
    detector = _Detector("ku-Sorani")
    engine = _engine(tmp_path, detector=detector)
    samples = np.zeros(1600, dtype=np.float32)
    assert engine._resolve_language(samples, "auto") == "ku"
    # Candidates cover every language the installed packs hold.
    assert detector.candidates == "en,ku,ru,uk"
    # An explicit language is never detected.
    assert engine._resolve_language(samples, "FR") == "fr"


def test_auto_detection_falls_back_when_nothing_is_heard(tmp_path):
    (tmp_path / "en-ru-uk.tzf").touch()
    engine = _engine(tmp_path, detector=_Detector(""))
    assert engine._resolve_language(np.zeros(1600, dtype=np.float32), "auto") == "en"


def test_auto_detection_ignores_languages_without_a_pack(tmp_path):
    (tmp_path / "fr-de.tzf").touch()
    engine = _engine(tmp_path, detector=_Detector("ja"))
    assert engine._resolve_language(np.zeros(1600, dtype=np.float32), "auto") == "de"


def test_auto_detection_needs_an_installed_pack(tmp_path):
    engine = _engine(tmp_path, detector=_Detector("en"))
    with pytest.raises(RuntimeError, match="installed language pack"):
        engine._resolve_language(np.zeros(1600, dtype=np.float32), "auto")


def test_auto_detection_is_unavailable_without_the_lid_model(tmp_path):
    (tmp_path / "en-ru-uk.tzf").touch()
    engine = _engine(tmp_path, detector=None)
    with pytest.raises(RuntimeError, match="not available"):
        engine._resolve_language(np.zeros(1600, dtype=np.float32), "auto")


def test_native_auto_detection_smoke():
    """Real tinylid detection, when the pinned native fixtures are available.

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
        "from tinyasr_server import TinyASREngine",
        "r = Path(sys.argv[1])",
        "e = TinyASREngine(r/'models', r/'libtinyasr.so', r/'assets/silero_vad.onnx',",
        "                 r/'assets/tinypar.tpar', 'auto', r/'assets/tinylid.bin')",
        "for name in ('en', 'ru'):",
        "    pcm = np.fromfile(r / f'{name}.f32le', dtype='<f4')",
        "    print(f'{name}={e._detected_language(pcm)}')",
        "    assert e.transcribe(pcm, language='auto').strip(), name",
        "e.close()",
    ])
    import subprocess
    result = subprocess.run(
        [sys.executable, "-c", program, str(root)], check=True, capture_output=True, text=True,
        env={**os.environ, "PYTHONPATH": str(Path(__file__).resolve().parents[1] / "backend/src")})
    assert "en=en" in result.stdout and "ru=ru" in result.stdout, result.stdout
