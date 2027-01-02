"""Run with TINYASR_LIVE_SMOKE_ROOT containing the pinned library and fixtures."""
import os
from pathlib import Path
import subprocess
import sys

import pytest


def test_native_continuous_speech_survives_and_finalizes_same_session():
    fixture = os.environ.get('TINYASR_LIVE_SMOKE_ROOT')
    if not fixture:
        pytest.skip('set TINYASR_LIVE_SMOKE_ROOT to run the native live smoke')
    source = Path(__file__).resolve().parents[1] / 'backend/src'
    subprocess.run([sys.executable, '-c', r'''
import ctypes
import os
from pathlib import Path
import queue
import sys
import threading
import time

from resident_whisper import LivePreview
from tinyasr_server import TinyASREngine, make_server

root = Path(sys.argv[1])
model = root / 'models/en-ru-uk.tzf'
speech = (root / 'speech.f32le').read_bytes()
assert len(speech) >= 16000 * 4 * 10
vad = root / 'models/silero_vad.onnx'
para = root / 'models/tinypar.tpar'
with TinyASREngine(model.parent, root / 'libtinyasr.so', vad, para) as engine:
    if not para.is_file():
        # Test the pinned live decoder and VAD even without optional formatting.
        error = ctypes.create_string_buffer(1024)
        handle = engine._lib.tinyasr_load_file(os.fsencode(model), os.fsencode(vad), error, len(error))
        assert handle, error.value.decode()
        engine._lib.tinyasr_set_threads(handle, engine._threads)
        engine._models[model] = handle

    def prepare(audio, stopped, finishing=None):
        blocks = []
        while len(blocks) < 32 and not stopped.is_set():
            try:
                blocks.append(audio.get(timeout=0.02))
            except queue.Empty:
                if finishing and finishing.is_set():
                    break
        return b''.join(blocks)

    updates = []
    open_preview = engine.open_preview

    def open_with_stall(language):
        session = open_preview(language)
        native_push = session.push
        calls = 0

        def delayed_push(body):
            nonlocal calls
            calls += 1
            if calls == 14:
                # Reproduce scheduling pressure after live text is visible:
                # 0.75 s is below the old request timeout but >64 callbacks.
                time.sleep(0.75)
            return native_push(body)

        session.push = delayed_push
        return session

    engine.open_preview = open_with_stall
    with make_server(engine, '127.0.0.1', 0, live_preview=True) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        preview = LivePreview(f'http://127.0.0.1:{server.server_port}', 'en', prepare,
                              lambda *parts: updates.append(parts))
        preview.thread.start()
        try:
            start = time.monotonic()
            # Real speech with no silence padding, delivered as 8 ms callbacks.
            for offset in range(0, len(speech), 512):
                time.sleep(max(0, start + offset / 64000 - time.monotonic()))
                preview.offer(speech[offset:offset + 512])
                assert not preview.stopped.is_set(), offset / 64000
            visible = [update for update in updates if any(update)]
            assert len(set(visible)) >= 3 and updates[-1] == visible[-1], updates
            final = preview.finish()
            assert final and len(final.split()) > 20, final
            assert final != ' '.join(visible[-1]), (final, visible[-1])
            print(f'Native live speech: {len(speech)/64000:.1f}s, '
                  f'{len(set(visible))} distinct updates, {len(final.split())} final words')
        finally:
            preview.close()
            preview.thread.join(9)
            server.shutdown()
            thread.join(2)
''', fixture], check=True, timeout=65, env={**os.environ, 'PYTHONPATH': str(source)})
