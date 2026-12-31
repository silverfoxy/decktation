"""Loopback-only TinyASR worker using the native file-recognition C API."""
import argparse
import ctypes
import json
import logging
import os
from pathlib import Path

import numpy as np
from parakeet_server import make_server
from tinyasr_languages import (
    AUTO_LANGUAGE,
    tinyasr_language_from_code,
    tinyasr_languages_for_packs,
    tinyasr_pack,
)

logger = logging.getLogger("tinyasr_server")
_ERROR_SIZE = 1024
_LANG_SIZE = 32
_SAMPLE_RATE = 16000


class TinylidEngine:
    """Spoken-language detection from the tinylid half of the TinyASR library.

    The lid model and the Silero VAD come from the same pinned revision as the
    packs; the VAD is the file ``tinyasr_load_file`` already takes, so detection
    hears speech and not the silence around it.
    """

    def __init__(self, lid, lib, vad, threads):
        self._lib = ctypes.CDLL(os.fspath(lib))
        c_void = ctypes.c_void_p
        c_byte_p = ctypes.POINTER(ctypes.c_uint8)
        c_float_p = ctypes.POINTER(ctypes.c_float)
        signatures = {
            "tinylid_load": (c_void, [c_byte_p, ctypes.c_size_t]),
            "tinylid_free": (None, [c_void]),
            "tinylid_set_vad": (ctypes.c_int, [c_void, c_byte_p, ctypes.c_size_t]),
            "tinylid_set_threads": (None, [c_void, ctypes.c_uint32]),
            "tinylid_detect": (ctypes.c_int, [c_void, c_float_p, ctypes.c_size_t,
                                              ctypes.c_char_p, ctypes.c_char_p,
                                              ctypes.c_size_t, c_float_p]),
        }
        for name, (result, arguments) in signatures.items():
            function = getattr(self._lib, name)
            function.restype = result
            function.argtypes = arguments
        self._model_bytes = Path(lid).read_bytes()
        self._vad_bytes = Path(vad).read_bytes()
        # tinylid copies the model, but the source buffer has to outlive the call.
        self._model_buffer = (ctypes.c_uint8 * len(self._model_bytes)).from_buffer_copy(self._model_bytes)
        self._model = self._lib.tinylid_load(self._model_buffer, len(self._model_bytes))
        if not self._model:
            raise RuntimeError(f"tinylid model load failed: {lid}")
        try:
            self._vad_buffer = (ctypes.c_uint8 * len(self._vad_bytes)).from_buffer_copy(self._vad_bytes)
            if self._lib.tinylid_set_vad(self._model, self._vad_buffer, len(self._vad_bytes)) != 0:
                raise RuntimeError(f"tinylid VAD load failed: {vad}")
            self._lib.tinylid_set_threads(self._model, max(1, threads))
        except BaseException:
            self.close()
            raise

    def close(self):
        if self._model:
            self._lib.tinylid_free(self._model)
            self._model = None

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.close()

    def detect(self, samples, candidates):
        """Return (language code, probability); the code is empty when nothing was heard."""
        if not len(samples):
            return "", 0.0
        language_out = ctypes.create_string_buffer(_LANG_SIZE)
        probability = ctypes.c_float(0.0)
        found = self._lib.tinylid_detect(
            self._model,
            samples.ctypes.data_as(ctypes.POINTER(ctypes.c_float)), len(samples),
            candidates.encode("utf-8") if candidates else None,
            language_out, len(language_out), ctypes.byref(probability),
        )
        if found != 1:
            return "", 0.0
        return language_out.value.decode("utf-8", "replace"), probability.value


class TinyASREngine:
    """Own the native packs a request may need; serialize calls via make_server's lock.

    ``cache`` is the directory of installed ``<pack>.tzf`` files, so one worker
    can serve every language the user has. Packs load lazily and stay loaded.
    """

    def __init__(self, cache, lib, vad, para, language=AUTO_LANGUAGE, lid=None):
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
        self._models = {}
        self._detector = None
        if lid is not None:
            # Detection is optional: without a lid model the worker still serves
            # the languages it is asked for explicitly.
            self._detector = TinylidEngine(lid, lib, vad, self._threads)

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
            raise RuntimeError(
                f"TinyASR language pack is not installed: {path.name}. "
                "Pick this language in the panel to download it."
            )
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
        """Detect among the packs the user has, so a recording never downloads one."""
        packs = set(self.installed_packs())
        candidates = tinyasr_languages_for_packs(packs)
        if not candidates:
            raise RuntimeError(
                "TinyASR auto detection needs an installed language pack. "
                "Pick a language in the panel to download one."
            )
        code, probability = self._detector.detect(samples, ",".join(candidates))
        language = tinyasr_language_from_code(code) if code else None
        if language is None or tinyasr_pack(language)[0] not in packs:
            # No speech, or nothing the installed packs cover: any real pack
            # keeps dictation working instead of failing the recording.
            logger.info("tinylid returned %r; using %s", code, candidates[0])
            return candidates[0]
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
        resolved = self._resolve_language(samples, language)
        model = self._handle(resolved)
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
    parser.add_argument("--lid", type=Path,
                        help="tinylid model; enables the auto language option")
    parser.add_argument("--language", default=AUTO_LANGUAGE)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, required=True)
    args = parser.parse_args(argv)
    if args.host != "127.0.0.1":
        parser.error("TinyASR binds 127.0.0.1 only")
    logging.basicConfig(level=logging.INFO)
    with TinyASREngine(args.cache, args.lib, args.vad, args.para, args.language, args.lid) as engine:
        server = make_server(engine, args.host, args.port, context_fields=True)
        try:
            logger.info("TinyASR listening on %s:%d", args.host, args.port)
            server.serve_forever()
        finally:
            server.server_close()


if __name__ == "__main__":
    main()
