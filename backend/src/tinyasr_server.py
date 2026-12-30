"""Loopback-only TinyASR worker using the native file-recognition C API."""
import argparse
import ctypes
import json
import logging
import os
from pathlib import Path

import numpy as np
from parakeet_server import make_server

logger = logging.getLogger("tinyasr_server")
_ERROR_SIZE = 1024


class TinyASREngine:
    """Own a native model; serialize transcribe calls via make_server's lock."""

    def __init__(self, model, lib, vad, para):
        self._lib = ctypes.CDLL(os.fspath(lib))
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
        error = ctypes.create_string_buffer(_ERROR_SIZE)
        self._model = self._lib.tinyasr_load_file(os.fsencode(model), os.fsencode(vad), error, len(error))
        if not self._model:
            raise RuntimeError(f"TinyASR model load failed: {error.value.decode('utf-8', 'replace')}")
        try:
            if not self._lib.tinyasr_set_para_file(self._model, os.fsencode(para), error, len(error)):
                raise RuntimeError(f"TinyASR paragraph model failed: {error.value.decode('utf-8', 'replace')}")
            self._lib.tinyasr_set_threads(self._model, max(1, min(4, (os.cpu_count() or 2) // 2)))
        except BaseException:
            self.close()
            raise

    def close(self):
        if self._model:
            self._lib.tinyasr_free(self._model)
            self._model = None

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.close()

    def transcribe(self, pcm, *, language="en", hotwords="", prompt=""):
        if not self._model:
            raise RuntimeError("TinyASR engine is closed")
        samples = np.ascontiguousarray(pcm, dtype=np.float32)
        error = ctypes.create_string_buffer(_ERROR_SIZE)
        file = self._lib.tinyasr_file_new(self._model, language.encode("utf-8"), 4, error, len(error))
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

            for offset in range(0, len(samples), 16000):
                chunk = samples[offset:offset + 16000]
                self._lib.tinyasr_file_push(file, chunk.ctypes.data_as(ctypes.POINTER(ctypes.c_float)), len(chunk))
                drain()
            self._lib.tinyasr_file_finish(file)
            drain()
            return "".join((word["text"] if word.get("join") else " " + word["text"]) for word in words).strip()
        finally:
            self._lib.tinyasr_file_free(file)


def main(argv=None):
    parser = argparse.ArgumentParser(description="Private TinyASR loopback worker")
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--lib", type=Path, required=True)
    parser.add_argument("--vad", type=Path, required=True)
    parser.add_argument("--para", type=Path, required=True)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, required=True)
    args = parser.parse_args(argv)
    if args.host != "127.0.0.1":
        parser.error("TinyASR binds 127.0.0.1 only")
    logging.basicConfig(level=logging.INFO)
    with TinyASREngine(args.model, args.lib, args.vad, args.para) as engine:
        server = make_server(engine, args.host, args.port, context_fields=True)
        try:
            logger.info("TinyASR listening on %s:%d", args.host, args.port)
            server.serve_forever()
        finally:
            server.server_close()


if __name__ == "__main__":
    main()
