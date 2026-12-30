"""TinyASR native worker and HTTP contract tests."""
import http.client
import io
import os
from pathlib import Path
import struct
import sys
import threading
import wave

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend" / "src"))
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
