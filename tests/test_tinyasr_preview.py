import http.client
import json
import threading
import queue
from types import SimpleNamespace
from urllib.parse import urlsplit
from unittest.mock import Mock

import pytest

from tinyasr_server import make_server


@pytest.mark.parametrize('language, preset, native_final, expected, finalizes', [
    ('en', {}, 'i am\nready period', 'I am ready.', True),
    ('en', {}, None, 'full recording', True),
    ('auto', {}, 'i am ready', 'I am ready', True),
    ('auto', {}, None, 'full recording', True),
    ('auto', {'hotwords': ['Azeroth']}, 'unexpected', 'full recording', False),
    ('fr', {}, 'unexpected', 'full recording', False),
    ('en', {'hotwords': ['Azeroth']}, 'unexpected', 'full recording', False),
    ('en', {'whisper_prompt': 'Game chat'}, 'unexpected', 'full recording', False),
])
def test_recording_release_queues_only_compatible_final_text(monkeypatch, language, preset,
                                                             native_final, expected, finalizes):
    import wow_voice_chat
    from wow_voice_chat import TINYASR_MODEL, WoWVoiceChat

    # The unit runner may have no NumPy; the native smoke uses the real library.
    monkeypatch.setattr(wow_voice_chat, 'np', SimpleNamespace(
        concatenate=lambda blocks, axis: [sample for block in blocks for sample in block]))
    service = WoWVoiceChat(lazy_load=True, model_size=TINYASR_MODEL['id'], review_mode=True,
                          spoken_punctuation=True, transcription_language=language)
    service.preset = preset
    worker_url = 'http://127.0.0.1:1'
    service.whisper_worker = SimpleNamespace(url=worker_url)
    service.recording_stream = Mock()
    service.is_recording = True
    service.audio_queue.put([0.1, 0.2])
    service.transcribe_audio = Mock(return_value='full recording')
    service.queue_transcription = Mock()
    preview = Mock(language='auto' if language == 'auto' else 'en', url=urlsplit(worker_url),
                   final_language='fa' if language == 'auto' and native_final else None)

    def finish():
        assert service.recording_stream is None, 'must stop capture before draining'
        return native_final

    preview.finish.side_effect = finish
    service._live_preview = preview
    service.stop_recording()
    assert preview.finish.called == finalizes
    if expected == 'full recording':
        service.transcribe_audio.assert_called_once_with([0.1, 0.2])
    else:
        service.transcribe_audio.assert_not_called()
        assert service.last_transcription_language == ('fa' if language == 'auto' else 'en')
    assert service.queue_transcription.call_args.args[0] == expected
    assert service.last_transcription == expected
    preview.close.assert_called_once()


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


@pytest.fixture
def preview_engine(monkeypatch):
    import tinyasr_server

    engine = tinyasr_server.TinyASREngine.__new__(tinyasr_server.TinyASREngine)
    engine._preview_available = True
    engine._detector = Mock()
    engine._handle = Mock(return_value=1)
    engine._lib = Mock()
    engine._lib.tinyasr_session_new.side_effect = lambda model, language, *_: language

    def update(session, *_):
        if session == b'en':
            events = [{'type': 'commit', 'words': [{'text': 'wrong'}]},
                      {'type': 'partial', 'open': [{'text': 'guess'}], 'tail': []}]
        else:
            events = [{'type': 'partial', 'open': [{'text': 'سلام'}], 'tail': []}]
        return json.dumps(events)

    engine._lib.tinyasr_session_push.side_effect = update

    class MockPCM:
        ctypes = Mock()

        def __init__(self, body):
            self.body = body

        def __len__(self):
            return len(self.body) // 4

    monkeypatch.setattr(tinyasr_server, 'np', SimpleNamespace(
        asarray=lambda pcm, dtype: pcm, float32=None,
        frombuffer=lambda body, dtype: MockPCM(body),
    ))
    return engine


@pytest.mark.parametrize('early', [('en', 0.95), ('fa', 0.4)])
def test_early_auto_words_require_confidence_and_keep_two_second_check(preview_engine, early):
    detector = preview_engine._detector.detect
    detector.side_effect = [early, ('en', 0.95), ('fa', 0.95)]
    preview = preview_engine.open_preview('auto')
    assert preview.push(bytes(64000))['partial'] == ''
    assert preview.push(bytes(32000))['partial'] == ('guess' if early[0] == 'en' else '')
    assert preview.push(bytes(32000))['partial'] == 'guess'
    assert preview.push(bytes(128000))['partial'] == 'guess'
    assert [len(call.args[0]) for call in detector.call_args_list] == [24000, 32000, 64000]
    assert [call.args[2] for call in preview_engine._lib.tinyasr_session_push.call_args_list] == (
        [24000, 8000, 32000] if early[0] == 'en' else [32000, 32000]
    )


def test_two_second_auto_guess_replaces_conflicting_early_words(preview_engine):
    preview_engine._detector.detect.side_effect = [('en', 0.95), ('fa', 0.95)]
    preview = preview_engine.open_preview('auto')
    assert preview.push(bytes(96000)) == {'confirmed': 'wrong', 'partial': 'guess'}
    assert preview.push(bytes(32000)) == {'confirmed': '', 'partial': 'سلام'}
    assert preview_engine._lib.tinyasr_session_push.call_args.args[2] == 32000


def test_stable_auto_preview_does_not_flip_during_brief_conflicting_speech(preview_engine):
    # A brief Persian segment at second four could affect both later checks.
    detector = preview_engine._detector.detect
    detector.side_effect = [('en', 0.95), ('fa', 0.95), ('en', 0.95), ('en', 0.95)]
    preview = preview_engine.open_preview('auto')
    for second in range(1, 9):
        chunk = bytes([2 if second == 4 else 1]) * (16000 * 4)
        assert preview.push(chunk)['partial'] == ('' if second == 1 else 'guess')
    assert detector.call_count == 4
    preview_engine._lib.tinyasr_session_new.assert_called_once()


@pytest.mark.parametrize('first', [('en', 0.2), ('', 0.0), ('en', 0.99)])
def test_auto_preview_corrects_tentative_guess_using_cumulative_audio(preview_engine, first):
    preview_engine._detector.detect.side_effect = [first, ('fa', 0.55), *([('fa', 0.95)] * 3)]
    preview = preview_engine.open_preview('auto')
    chunks = [bytes([i]) * (16000 * 4) for i in range(1, 9)]
    assert preview.push(chunks[0]) == {'confirmed': '', 'partial': ''}
    assert preview.push(chunks[1]) == {'confirmed': 'wrong', 'partial': 'guess'}
    for chunk in chunks[2:7]:
        assert preview.push(chunk)['partial'] == 'guess'
    assert preview.push(chunks[7])['partial'] == 'guess'
    assert preview.push(chunks[7])['partial'] == 'guess'
    assert preview.push(chunks[7]) == {'confirmed': '', 'partial': 'سلام'}
    assert [call.args[0].body for call in preview_engine._detector.detect.call_args_list] == [
        *(b''.join(chunks[:n]) for n in (2, 4, 6, 8)), b''.join(chunks[6:8]),
    ]
    assert sum(call.args[2] for call in preview_engine._lib.tinyasr_session_push.call_args_list
               if call.args[0] == b'fa') == 10 * 16000
    preview_engine._lib.tinyasr_session_free.assert_called_once_with(b'en')
    for _ in range(6):
        assert preview.push(chunks[-1]) == {'confirmed': '', 'partial': 'سلام'}
    assert [call.args[1] for call in preview_engine._lib.tinyasr_session_new.call_args_list] == [b'en', b'fa']
    assert preview_engine._detector.detect.call_count == 5
    assert preview.finish() is None


def test_auto_preview_waits_for_confidently_detected_persian_pack(preview_engine):
    from tinyasr_languages import LanguagePackRequired

    preview_engine._detector.detect.return_value = ('fa', 0.95)
    installed = False

    def handle(language):
        if language == 'fa' and not installed:
            raise LanguagePackRequired(language)
        return 1

    preview_engine._handle.side_effect = handle
    preview = preview_engine.open_preview('auto')
    second = b'\0' * (16000 * 4)
    assert preview.push(second)['partial'] == ''
    for _ in range(7):
        assert preview.push(second) == {'confirmed': '', 'partial': ''}
    preview_engine._lib.tinyasr_session_new.assert_not_called()
    installed = True
    for _ in range(3):
        assert preview.push(second)['partial'] == ''
    assert preview.push(second)['partial'] == 'سلام'
    assert preview_engine._lib.tinyasr_session_new.call_args.args[1] == b'fa'
    assert sum(call.args[2] for call in preview_engine._lib.tinyasr_session_push.call_args_list) == 12 * 16000


def test_explicit_persian_preview_starts_without_language_detection(preview_engine):
    preview = preview_engine.open_preview('fa')
    assert preview.push(b'\0' * 4)['partial'] == 'سلام'
    preview_engine._detector.detect.assert_not_called()
    assert preview_engine._lib.tinyasr_session_new.call_args.args[1] == b'fa'


def test_auto_preview_rejects_conflict_repeated_by_overlapping_prefixes(preview_engine):
    preview_engine._detector.detect.side_effect = [
        ('en', .99), ('fa', .95), ('fa', .95), ('en', .95), ('en', .95), ('en', .95),
    ]
    preview = preview_engine.open_preview('auto')
    for _ in range(5):
        assert preview.push(b'\0' * (2 * 16000 * 4))['partial'] == 'guess'
    preview_engine._lib.tinyasr_session_new.assert_called_once()


def test_auto_preview_does_not_switch_on_alternating_evidence_or_recheck_indefinitely(preview_engine):
    preview_engine._detector.detect.side_effect = [
        ('en', 0.2), ('fa', 0.95), ('en', 0.95), ('fa', 0.95), ('', 0.0), ('fa', 0.95),
        ('en', 0.95), ('fa', 0.95), ('en', 0.95), ('fa', 0.95), ('en', 0.95),
    ]
    preview = preview_engine.open_preview('auto')
    second = b'\0' * (16000 * 4)
    assert preview.push(second)['partial'] == ''
    for _ in range(28):
        assert preview.push(second)['partial'] == 'guess'
    # This chunk starts before the 30-second check limit and ends after it.
    assert preview.push(second * 2)['partial'] == 'guess'
    assert preview_engine._lib.tinyasr_session_push.call_args.args[2] == 2 * 16000
    assert preview.push(second * 7)['partial'] == 'guess'
    assert [len(call.args[0]) for call in preview_engine._detector.detect.call_args_list] == [
        n * 16000 for n in (2, 4, 6, 8, 10, 12, 16, 20, 24, 28, 30)
    ]
    preview_engine._lib.tinyasr_session_new.assert_called_once()
    assert preview.finish() is None
    preview_engine._lib.tinyasr_session_finish.assert_not_called()


def test_strong_start_can_be_corrected_late_without_reverting(preview_engine):
    preview_engine._detector.detect.side_effect = [
        *([('en', .99)] * 6), ('fa', .95), ('fa', .95), ('fa', .95),
    ]
    preview = preview_engine.open_preview('auto')
    second = bytes(64000)
    for _ in range(19):
        preview.push(second)
    for _ in range(6):
        assert preview.push(second)['partial'] == 'guess'
    assert preview.push(second) == {'confirmed': '', 'partial': 'سلام'}
    assert sum(call.args[2] for call in preview_engine._lib.tinyasr_session_push.call_args_list
               if call.args[0] == b'fa') == 26 * 16000
    preview_engine._detector.detect.return_value = ('en', .99)
    for _ in range(14):
        assert preview.push(second)['partial'] == 'سلام'
    assert preview_engine._lib.tinyasr_session_new.call_count == 2


@pytest.mark.parametrize('verdict, expected', [(('fa', .95), 'سلام'), (('en', .95), None), (('', 0), None)])
def test_auto_final_uses_native_finish_only_with_full_audio_agreement(preview_engine, verdict, expected):
    detector = preview_engine._detector.detect
    detector.side_effect = [('fa', .95), verdict]
    preview = preview_engine.open_preview('auto')
    preview.push(bytes(128000))
    tail = bytes([1]) * 32000
    preview.push(tail)
    preview_engine._lib.tinyasr_session_finish.return_value = json.dumps([
        {'type': 'replace', 'words': [{'text': 'سلام'}]},
    ])
    assert preview.finish() == expected
    assert detector.call_args.args[0].body == bytes(128000) + tail
    assert preview_engine._lib.tinyasr_session_finish.called == bool(expected)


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


def test_native_commits_preserve_prefix_beyond_visible_tail():
    from tinyasr_server import PreviewTranscript

    transcript = PreviewTranscript('en')
    first = 'first ' + 'x' * 300
    update = transcript.apply([{'type': 'commit', 'words': [{'text': first}]}])
    assert update['confirmed'] == 'x' * 256
    assert transcript.confirmed == first
    transcript.apply([{'type': 'replace', 'words': [{'text': 'Native formatted text'}]}])
    assert transcript.confirmed == 'Native formatted text'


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


def test_short_native_stall_does_not_drop_high_cadence_callbacks():
    from resident_whisper import LivePreview

    preview = LivePreview('http://127.0.0.1:1', 'en', None, None)
    # A burst of 128-frame callbacks can arrive during a single decode.
    for _ in range(200):
        preview.offer(bytes(128 * 2))
    assert not preview.stopped.is_set()


def test_release_drains_in_flight_preview_and_uses_only_native_final():
    from resident_whisper import LivePreview

    processing = threading.Event()
    release_reply = threading.Event()
    freed = threading.Event()

    class Preview:
        chunks = []

        def push(self, body):
            self.chunks.append(body)
            processing.set()
            release_reply.wait(5)
            return {'confirmed': '', 'partial': 'too late'}

        def finish(self):
            assert self.chunks == [b'\0' * 6400, b'\1' * 4]
            return 'native final'

        def close(self):
            freed.set()

    class Engine:
        def open_preview(self, language):
            return Preview()

    updates = []

    def prepare(audio, stopped, finishing):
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
            preview.offer(b'\0' * 6400)
            assert processing.wait(2)
            preview.offer(b'\1' * 4)
            result = []
            finish_done = threading.Thread(target=lambda: result.append(preview.finish()))
            finish_done.start()
            assert preview.finishing.wait(2)
            release_reply.set()
            finish_done.join(3)
            assert result == ['native final']
            assert freed.wait(2)
            assert updates and all(update == ('', '') for update in updates)
        finally:
            release_reply.set()
            preview.close()
            preview.thread.join(2)
            server.shutdown()
            thread.join(2)
