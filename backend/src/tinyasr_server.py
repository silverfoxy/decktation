"""Loopback-only TinyASR worker using the native file and live session APIs.

The transcription engine knows nothing about how the spoken language is chosen:
an optional detector (see language_detection) is passed in by main().
"""
import argparse
import ctypes
import json
import logging
import os
from pathlib import Path

import numpy as np
from language_detection import create_detector
from parakeet_server import make_server
from tinyasr_languages import (
    AUTO_LANGUAGE,
    LanguagePackRequired,
    tinyasr_candidates,
    tinyasr_language_from_code,
    tinyasr_pack,
)

logger = logging.getLogger("tinyasr_server")
_ERROR_SIZE = 1024
_SAMPLE_RATE = 16000
# Used when detection has no opinion, and to keep a recording when the detected
# language's pack is not installed yet.
FALLBACK_LANGUAGE = "en"
_PREVIEW_CHECK_BYTES = 2 * _SAMPLE_RATE * 4  # Two seconds of float32 PCM.
_PREVIEW_EARLY_BYTES = 3 * _PREVIEW_CHECK_BYTES // 4
_PREVIEW_EARLY_CONFIDENCE = 0.90
_PREVIEW_RECHECK_LIMIT = 15 * _PREVIEW_CHECK_BYTES  # Bounded 30 s prefix.
_PREVIEW_LANGUAGE_CONFIDENCE = 0.80


class PreviewTranscript:
    """Accumulate commits, replace partials, and retain the full native transcript."""

    def __init__(self, language):
        self.confirmed = ""
        self.partial = ""
        self.no_space = language.split("-", 1)[0].lower() in {"zh", "ja", "yue", "th", "lo", "km", "my"}

    def _append(self, text, words):
        for word in words:
            piece = word["text"]
            if piece:
                if text and not self.no_space and not word.get("join"):
                    text += " "
                text += piece
        return text

    def apply(self, events):
        for event in events:
            if event["type"] == "commit":
                self.confirmed = self._append(self.confirmed, event["words"])
                self.partial = ""
            elif event["type"] == "replace":
                self.confirmed = self._append("", event["words"])
                self.partial = ""
            elif event["type"] == "partial":
                self.partial = self._append("", event["open"] + event["tail"])
        return {"confirmed": self.confirmed[-256:], "partial": self.partial[-256:]}


class TinyASRPreview:
    def __init__(self, engine, language):
        self.engine = engine
        self.language = language
        self.audio = bytearray()
        self.session = None
        self._preview_language = None
        self._candidate = None
        self._waiting_for_pack = None
        self._last_check = 0
        self._next_check = _PREVIEW_CHECK_BYTES
        self._early_checked = False
        self._shown = {"confirmed": "", "partial": ""}
        self._replacing = False
        self._full_audio = True
        self.final_language = None
        self._replay = bytearray()

    def _start_session(self, language):
        model = self.engine._handle(language)
        lib = self.engine._lib
        error = ctypes.create_string_buffer(_ERROR_SIZE)
        # NULL clock, greedy full-context passes, low CPU preview.
        session = lib.tinyasr_session_new(model, language.encode(), None, 1, 1, error, len(error))
        if not session:
            raise RuntimeError("TinyASR preview session creation failed")
        if self.session is not None:
            lib.tinyasr_session_free(self.session)
        self.session = session
        self._preview_language = language
        self.transcript = PreviewTranscript(language)
        self._replacing = bool(self._shown["confirmed"] or self._shown["partial"])

    @staticmethod
    def _pcm(body):
        return np.asarray(np.frombuffer(body, dtype="<f4"), dtype=np.float32)

    def _check_language(self, fresh_start):
        language, probability = self.engine._detect_language(self._pcm(bytes(self.audio)))
        candidate = language if probability >= _PREVIEW_LANGUAGE_CONFIDENCE else None
        if fresh_start == 0 and self.session is not None and language != self._preview_language:
            # Restore the regular two-second decision if the early guess changed.
            self.close()
        previous, self._candidate = self._candidate, candidate
        # Start fast, but don't treat two seconds of speech as a final decision.
        # An available first guess stays visible until stronger evidence replaces it.
        settled = candidate is not None and candidate == previous and fresh_start >= _PREVIEW_CHECK_BYTES * 2
        target = self._waiting_for_pack
        if settled and candidate != (target or self._preview_language) and (target or self.session):
            # Consecutive prefixes overlap. Require the new audio to agree before
            # replacing a guess, so a single conflicting word can't vote twice.
            fresh, confidence = self.engine._detect_language(self._pcm(bytes(self.audio[fresh_start:])))
            settled = fresh == candidate and confidence >= _PREVIEW_LANGUAGE_CONFIDENCE
        if settled:
            target = candidate
        if target is None and self.session is None:
            target = language or FALLBACK_LANGUAGE
        if target is None or (self.session is not None and target == self._preview_language):
            return False
        correcting = self.session is not None
        try:
            self._start_session(target)
        except LanguagePackRequired:
            if target == candidate or target == self._waiting_for_pack:
                # Don't present English as live Persian. Retry during the bounded
                # prefix window; the full recording still owns download requests.
                self.close()
                self._waiting_for_pack = target
                return False
            self._start_session(FALLBACK_LANGUAGE)
        except RuntimeError as error:
            if self.session is None:
                raise
            logger.warning("could not switch TinyASR preview to %s: %s", target, error)
            return False
        else:
            if settled and correcting:
                # One corroborated correction is enough for the preview; the
                # independent final verdict can still choose another route.
                self._next_check = None
        self._waiting_for_pack = None
        return True  # Replay the prefix; the response replaces both text fields.

    def push(self, body):
        if self.language == AUTO_LANGUAGE:
            # Keep the prefix from recording start, not the last few seconds.
            take = min(len(body), _PREVIEW_RECHECK_LIMIT - len(self.audio))
            self.audio.extend(body[:take])
            if take < len(body):
                self._full_audio = False
        if self.language == AUTO_LANGUAGE and self._next_check is not None:
            if (not self._early_checked and self.engine._detector is not None
                    and _PREVIEW_EARLY_BYTES <= len(self.audio) < _PREVIEW_CHECK_BYTES):
                self._early_checked = True
                language, confidence = self.engine._detect_language(self._pcm(bytes(self.audio)))
                if language and confidence >= _PREVIEW_EARLY_CONFIDENCE:
                    try:
                        self._start_session(language)
                    except (LanguagePackRequired, RuntimeError):
                        pass  # Leave missing packs and failed starts to the normal check.
                    else:
                        body = bytes(self.audio)
            if len(self.audio) >= self._next_check:
                fresh_start, self._last_check = self._last_check, len(self.audio)
                interval = _PREVIEW_CHECK_BYTES * (1 if len(self.audio) < 6 * _PREVIEW_CHECK_BYTES else 2)
                self._next_check = min(len(self.audio) + interval, _PREVIEW_RECHECK_LIMIT)
                if self._check_language(fresh_start):
                    # Include any audio past the LID limit in the decoder feed.
                    self._replay = bytearray(self.audio)
                    self._replay.extend(body[take:])
                    body = b""
                if (self._next_check is None or len(self.audio) == _PREVIEW_RECHECK_LIMIT
                        or self.engine._detector is None):
                    self._next_check = None
            if self.session is None:
                return {"confirmed": "", "partial": ""}
        elif self.session is None:
            if self.language == AUTO_LANGUAGE:
                return {"confirmed": "", "partial": ""}
            self._start_session(self.engine._resolve_language(None, self.language))

        if self._replay:
            self._replay.extend(body)
            # Return to the transport between bounded pieces of catch-up.
            body = bytes(self._replay[:_PREVIEW_CHECK_BYTES * 2])
            del self._replay[:len(body)]
        pcm = self._pcm(body)
        pointer = pcm.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
        events = self.engine._lib.tinyasr_session_push(self.session, pointer, len(pcm))
        update = self.transcript.apply(json.loads(events))
        if self._replay:
            return self._shown
        if not self._replacing or update["confirmed"] or update["partial"]:
            self._replacing = False
            self._shown = update
        return self._shown

    def finish(self):
        if self.session is None or self._replay:
            return None
        if self.language == AUTO_LANGUAGE:
            if not self._full_audio:
                return None
            language, probability = self.engine._detect_language(self._pcm(bytes(self.audio)))
            if language != self._preview_language or probability < 0.60:
                return None
        events = self.engine._lib.tinyasr_session_finish(self.session)
        self.transcript.apply(json.loads(events))
        self.final_language = self._preview_language
        return self.transcript.confirmed

    def close(self):
        if self.session is not None:
            self.engine._lib.tinyasr_session_free(self.session)
            self.session = None


class TinyASREngine:
    """Own the native packs a request may need; serialize calls via make_server's lock.

    ``cache`` is the directory of installed ``<pack>.tzf`` files, so one worker
    can serve every language the user has. Packs load lazily and stay loaded.
    """

    def __init__(self, cache, lib, vad, para, language=AUTO_LANGUAGE, detector=None):
        self._cache = Path(cache)
        self._lib = ctypes.CDLL(os.fspath(lib))
        self._vad = vad
        self._para = para
        self._language = language
        self._threads = max(1, min(4, (os.cpu_count() or 2) // 2))
        c_void = ctypes.c_void_p
        c_char = ctypes.c_char_p
        c_size = ctypes.c_size_t
        c_float_p = ctypes.POINTER(ctypes.c_float)
        signatures = {
            "tinyasr_load_file": (c_void, [c_char, c_char, c_void, c_size]),
            "tinyasr_set_para_file": (ctypes.c_int, [c_void, c_char, c_void, c_size]),
            "tinyasr_set_threads": (None, [c_void, ctypes.c_uint32]),
            "tinyasr_free": (None, [c_void]),
            "tinyasr_file_new": (c_void, [c_void, c_char, ctypes.c_uint32, c_void, c_size]),
            "tinyasr_file_set_context": (None, [c_void, c_char, c_char, c_char, ctypes.c_float]),
            "tinyasr_file_push": (None, [c_void, c_float_p, c_size]),
            "tinyasr_file_next": (c_void, [c_void]),
            "tinyasr_file_finish": (None, [c_void]),
            "tinyasr_file_free": (None, [c_void]),
        }
        for name, (result, arguments) in signatures.items():
            function = getattr(self._lib, name)
            function.restype = result
            function.argtypes = arguments
        # A missing live ABI must not disable file recognition.
        self._preview_available = True
        for name, result, args in (
            ("tinyasr_session_new", c_void, [c_void, c_char, c_void, ctypes.c_uint32, ctypes.c_int, c_void, c_size]),
            ("tinyasr_session_push", c_char, [c_void, c_float_p, c_size]),
            ("tinyasr_session_finish", c_char, [c_void]),
            ("tinyasr_session_free", None, [c_void]),
        ):
            function = getattr(self._lib, name, None)
            if function is None:
                self._preview_available = False
                break
            function.restype, function.argtypes = result, args
        self._models = {}
        # Detection is optional: without a detector the worker still serves the
        # languages it is asked for explicitly.
        self._detector = detector
        # Set when detection picks a language whose pack is not installed yet.
        self.pending_download = None

    def close(self):
        for handle in self._models.values():
            self._lib.tinyasr_free(handle)
        self._models.clear()
        if self._detector:
            self._detector.close()
            self._detector = None

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.close()

    def open_preview(self, language):
        if not self._preview_available:
            raise RuntimeError("TinyASR live API not available")
        return TinyASRPreview(self, language)

    def installed_packs(self):
        """Pack names whose ``<pack>.tzf`` file is present in the cache."""
        return sorted(path.name[:-len(".tzf")] for path in self._cache.glob("*.tzf"))

    def _handle(self, language):
        pack = tinyasr_pack(language)
        if pack is None:
            raise RuntimeError(f"TinyASR has no language pack for: {language}")
        path = self._cache / f"{pack[0]}.tzf"
        handle = self._models.get(path)
        if handle is not None:
            return handle
        if not path.is_file():
            # The host installs the pack and repeats the request.
            raise LanguagePackRequired(language)
        error = ctypes.create_string_buffer(_ERROR_SIZE)
        handle = self._lib.tinyasr_load_file(os.fsencode(path), os.fsencode(self._vad), error, len(error))
        if not handle:
            raise RuntimeError(f"TinyASR model load failed: {error.value.decode('utf-8', 'replace')}")
        try:
            if not self._lib.tinyasr_set_para_file(handle, os.fsencode(self._para), error, len(error)):
                raise RuntimeError(f"TinyASR paragraph model failed: {error.value.decode('utf-8', 'replace')}")
            self._lib.tinyasr_set_threads(handle, self._threads)
        except BaseException:
            self._lib.tinyasr_free(handle)
            raise
        self._models[path] = handle
        return handle

    def _detect_language(self, samples):
        """Return a supported language and its confidence without a fallback."""
        if self._detector is None:
            return None, 0.0
        try:
            code, probability = self._detector.detect(samples, tinyasr_candidates())
        except Exception as error:
            # A detector that cannot answer must not cost a recording.
            logger.warning("language detection failed (%s)", error)
            return None, 0.0
        language = tinyasr_language_from_code(code) if code else None
        if language is None:
            logger.info("tinylid returned %r", code)
            return None, 0.0
        logger.info("tinylid detected %s (p=%.3f) -> %s", code, probability, language)
        return language, probability

    def _detected_language(self, samples):
        language, _ = self._detect_language(samples)
        return language or FALLBACK_LANGUAGE

    def _resolve_language(self, samples, language):
        requested = (language or self._language or AUTO_LANGUAGE).lower()
        if requested != AUTO_LANGUAGE:
            return requested
        if self._detector is None:
            raise RuntimeError("TinyASR language detection is not available in this build")
        return self._detected_language(samples)

    def transcribe(self, pcm, *, language=AUTO_LANGUAGE, hotwords="", prompt=""):
        samples = np.ascontiguousarray(pcm, dtype=np.float32)
        auto = (language or self._language or AUTO_LANGUAGE).lower() == AUTO_LANGUAGE
        resolved = self._resolve_language(samples, language)
        self.pending_download = None
        try:
            model = self._handle(resolved)
        except LanguagePackRequired:
            if not auto:
                # An explicitly chosen language: the host installs its pack.
                raise
            # Detection picked a language this device cannot speak yet. Keep the
            # recording by transcribing it with the fallback pack, and ask the
            # host for the pack so the next one is right.
            logger.info("no %s pack installed; transcribing as %s", resolved, FALLBACK_LANGUAGE)
            self.pending_download = resolved
            resolved = FALLBACK_LANGUAGE
            model = self._handle(resolved)
        # Reported back to the host so the interface can name the language used.
        self.last_language = resolved
        error = ctypes.create_string_buffer(_ERROR_SIZE)
        file = self._lib.tinyasr_file_new(model, resolved.encode("utf-8"), 4, error, len(error))
        if not file:
            raise RuntimeError(f"TinyASR file creation failed: {error.value.decode('utf-8', 'replace')}")
        words = []
        try:
            # The file/session is new for every recording, so empty context
            # cannot inherit a previous recording's vocabulary.
            if hotwords or prompt:
                self._lib.tinyasr_file_set_context(
                    file, hotwords.encode("utf-8") if hotwords else None,
                    prompt.encode("utf-8") if prompt else None, None, 0.0,
                )
            def drain():
                while True:
                    pointer = self._lib.tinyasr_file_next(file)
                    if not pointer:
                        break
                    # Native JSON is owned by the file and invalidated on its next call.
                    batch = json.loads(ctypes.string_at(pointer).decode("utf-8"))
                    if not isinstance(batch, list):
                        raise ValueError("TinyASR returned non-array words")
                    words.extend(batch)

            for offset in range(0, len(samples), _SAMPLE_RATE):
                chunk = samples[offset:offset + _SAMPLE_RATE]
                self._lib.tinyasr_file_push(file, chunk.ctypes.data_as(ctypes.POINTER(ctypes.c_float)), len(chunk))
                drain()
            self._lib.tinyasr_file_finish(file)
            drain()
            return "".join((word["text"] if word.get("join") else " " + word["text"]) for word in words).strip()
        finally:
            self._lib.tinyasr_file_free(file)


def main(argv=None):
    parser = argparse.ArgumentParser(description="Private TinyASR loopback worker")
    parser.add_argument("--cache", type=Path, required=True,
                        help="directory of installed <pack>.tzf language packs")
    parser.add_argument("--lib", type=Path, required=True)
    parser.add_argument("--vad", type=Path, required=True)
    parser.add_argument("--para", type=Path, required=True)
    parser.add_argument("--detector", default="tinylid",
                        help="language detector to build (see language_detection)")
    parser.add_argument("--lid", type=Path,
                        help="detector model; enables the auto language option")
    parser.add_argument("--language", default=AUTO_LANGUAGE)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, required=True)
    args = parser.parse_args(argv)
    if args.host != "127.0.0.1":
        parser.error("TinyASR binds 127.0.0.1 only")
    logging.basicConfig(level=logging.INFO)
    detector = None
    if args.lid is not None:
        try:
            detector = create_detector(args.detector, lib=args.lib, model=args.lid, vad=args.vad,
                                       threads=max(1, min(4, (os.cpu_count() or 2) // 2)))
        except Exception as error:
            # Losing detection must not lose dictation: the worker still serves
            # every language it is asked for by name.
            logger.warning("language detection is unavailable (%s)", error)
            detector = None
    else:
        logger.info("no detector model given; only explicit languages are served")
    try:
        with TinyASREngine(args.cache, args.lib, args.vad, args.para, args.language, detector) as engine:
            server = make_server(engine, args.host, args.port, context_fields=True, live_preview=True)
            try:
                logger.info("TinyASR listening on %s:%d", args.host, args.port)
                server.serve_forever()
            finally:
                server.server_close()
    finally:
        if detector is not None:
            detector.close()


if __name__ == "__main__":
    main()
