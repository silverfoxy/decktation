"""tinylid: the bundled spoken-language detector.

Part of the TinyASR library (one shared object, ``--features c-api``) and the
default implementation of the detector interface in ``language_detection``.
It needs the pinned lid model and the same Silero VAD file ``tinyasr_load_file``
takes, so it hears speech and not the silence around it.
"""
import ctypes
import logging
import os
from pathlib import Path

logger = logging.getLogger("language_detection.tinylid")

_LANG_SIZE = 32


class TinylidDetector:
    """Detect a spoken language from 16 kHz mono float audio."""

    name = "tinylid"

    def __init__(self, lib, model, vad, threads=1):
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
        for function_name, (result, arguments) in signatures.items():
            function = getattr(self._lib, function_name)
            function.restype = result
            function.argtypes = arguments
        self._model_bytes = Path(model).read_bytes()
        self._vad_bytes = Path(vad).read_bytes()
        # tinylid copies the model, but the source buffer has to outlive the call.
        self._model_buffer = (ctypes.c_uint8 * len(self._model_bytes)).from_buffer_copy(self._model_bytes)
        self._model = self._lib.tinylid_load(self._model_buffer, len(self._model_bytes))
        if not self._model:
            raise RuntimeError(f"tinylid model load failed: {model}")
        try:
            self._vad_buffer = (ctypes.c_uint8 * len(self._vad_bytes)).from_buffer_copy(self._vad_bytes)
            if self._lib.tinylid_set_vad(self._model, self._vad_buffer, len(self._vad_bytes)) != 0:
                raise RuntimeError(f"tinylid VAD load failed: {vad}")
            self._lib.tinylid_set_threads(self._model, max(1, threads))
        except BaseException:
            self.close()
            raise

    def close(self):
        if getattr(self, "_model", None):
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
