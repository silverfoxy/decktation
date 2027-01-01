import http.client
import json
import threading
import queue

from tinyasr_server import make_server


def test_preview_updates_before_disconnect_and_releases_session():
    freed = threading.Event()

    class Preview:
        def push(self, body):
            assert body == b'\0' * 4
            return {'confirmed': 'hello', 'partial': 'world'}

        def close(self):
            freed.set()

    class Engine:
        def open_preview(self, language):
            assert language == 'en'
            return Preview()

    with make_server(Engine(), '127.0.0.1', 0, live_preview=True) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        conn = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=2)
        try:
            for _ in range(2):
                conn.request('POST', '/preview', b'\0' * 4, {'X-Language': 'en'})
                response = conn.getresponse()
                body = response.read()
                assert response.status == 200
                assert json.loads(body) == {'confirmed': 'hello', 'partial': 'world'}
                assert not freed.is_set()
            conn.close()
            assert freed.wait(2)
        finally:
            conn.close()
            server.shutdown()
            thread.join(2)


def test_commit_replaces_unstable_tail_and_preserves_join():
    from tinyasr_server import PreviewTranscript

    transcript = PreviewTranscript('en')
    words = lambda *texts: [{'text': text} for text in texts]
    assert transcript.apply([{'type': 'partial', 'open': words('a'), 'tail': words('guess')}]) == {
        'confirmed': '', 'partial': 'a guess',
    }
    assert transcript.apply([
        {'type': 'commit', 'words': words('a', 'word') + [{'text': '.', 'join': True}]},
        {'type': 'partial', 'open': [], 'tail': words('next')},
    ]) == {'confirmed': 'a word.', 'partial': 'next'}
    assert transcript.apply([{'type': 'commit', 'words': words('next')}]) == {
        'confirmed': 'a word. next', 'partial': '',
    }


def test_audio_feed_disables_only_preview_when_consumer_falls_behind():
    from resident_whisper import LivePreview

    preview = LivePreview('http://127.0.0.1:1', 'en', None, None)
    audio = object()
    for _ in range(preview.audio.maxsize):
        preview.offer(audio)
    assert not preview.stopped.is_set()
    preview.offer(audio)
    assert preview.stopped.is_set()
    assert preview.audio.qsize() == preview.audio.maxsize


def test_release_does_not_wait_for_in_flight_preview_or_publish_its_reply():
    from resident_whisper import LivePreview

    processing = threading.Event()
    release_reply = threading.Event()
    freed = threading.Event()

    class Preview:
        def push(self, body):
            processing.set()
            release_reply.wait(5)
            return {'confirmed': '', 'partial': 'too late'}

        def close(self):
            freed.set()

    class Engine:
        def open_preview(self, language):
            return Preview()

    updates = []

    def prepare(audio, stopped):
        try:
            return audio.get(timeout=0.1)
        except queue.Empty:
            return b''

    with make_server(Engine(), '127.0.0.1', 0, live_preview=True) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        preview = LivePreview(f'http://127.0.0.1:{server.server_port}', 'en', prepare,
                              lambda *text: updates.append(text))
        preview.thread.start()
        try:
            preview.offer(b'\0' * 4)
            assert processing.wait(2)
            preview.close()
            assert not freed.is_set()
            release_reply.set()
            assert freed.wait(2)
            assert updates == [('', '')]
        finally:
            release_reply.set()
            preview.close()
            preview.thread.join(2)
            server.shutdown()
            thread.join(2)
