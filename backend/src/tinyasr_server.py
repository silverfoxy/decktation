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

    def push(self, body):
        if self.session is None:
            self.audio.extend(body)
            # The native session needs one language up front. In Auto, use
            # a short prefix; full-file detection still decides the final text.
            if self.language == AUTO_LANGUAGE and len(self.audio) < 2 * _SAMPLE_RATE * 4:
                return {"confirmed": "", "partial": ""}
            body = bytes(self.audio)
            self.audio.clear()
        pcm = np.asarray(np.frombuffer(body, dtype="<f4"), dtype=np.float32)
        lib = self.engine._lib
        if self.session is None:
            language = self.engine._resolve_language(pcm, self.language)
            try:
                model = self.engine._handle(language)
            except LanguagePackRequired:
                if self.language != AUTO_LANGUAGE:
                    raise
                language = FALLBACK_LANGUAGE
                model = self.engine._handle(language)
            error = ctypes.create_string_buffer(_ERROR_SIZE)
            # NULL clock, greedy full-context passes, low CPU preview.
            self.session = lib.tinyasr_session_new(model, language.encode(), None, 1, 1, error, len(error))
            if not self.session:
                raise RuntimeError("TinyASR preview session creation failed")
            self.transcript = PreviewTranscript(language)
        pointer = pcm.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
        events = lib.tinyasr_session_push(self.session, pointer, len(pcm))
        return self.transcript.apply(json.loads(events))

    def finish(self):
        # Auto prefix LID is only a preview; file LID examines the recording.
        if self.session is None or self.language == AUTO_LANGUAGE:
            return None
        events = self.engine._lib.tinyasr_session_finish(self.session)
        self.transcript.apply(json.loads(events))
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

    def _detected_language(self, samples):
        """Detect among every language the pinned packs cover."""
        candidates = tinyasr_candidates()
        try:
            code, probability = self._detector.detect(samples, candidates)
        except Exception as error:
            # A detector that cannot answer must not cost a recording.
            logger.warning("language detection failed (%s); using English", error)
            return FALLBACK_LANGUAGE
        language = tinyasr_language_from_code(code) if code else None
        if language is None:
            # No speech, or nothing the packs cover: English keeps dictation
            # working instead of failing the recording.
            logger.info("tinylid returned %r; using English", code)
            return FALLBACK_LANGUAGE
        logger.info("tinylid detected %s (p=%.3f) -> %s", code, probability, language)
        return language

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
