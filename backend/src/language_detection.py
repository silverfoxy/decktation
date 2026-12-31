"""Spoken-language detection, separate from the transcription engines.

A detector turns mono 16 kHz float audio into a language code. Keeping it behind
this interface means the detection model is a choice, not a property of a
transcription backend: one detector can serve several backends, one backend can
be paired with a different detector, and a future model (another lid checkpoint,
a cloud service, ...) only has to implement ``detect`` and register a factory
branch here.

Interface
---------
``detector.detect(samples, candidates) -> (code, probability)``
    ``samples`` is a float32 array of mono 16 kHz audio in [-1, 1]; ``candidates``
    is a comma-separated list of allowed codes ("" = anything the model knows).
    Returns the code it chose and its probability; an empty code means nothing
    was recognized, which callers treat as "no opinion".
``detector.close()``
    Release the model. Both are called from the worker's request thread.
"""


def create_detector(name, **options):
    """Build a detector by name.

    Options are passed through to the implementation, so callers name the files
    they ship rather than this factory knowing about any particular model.
    """
    if name == "tinylid":
        from tinylid_detector import TinylidDetector
        return TinylidDetector(**options)
    raise ValueError(f"Unknown language detector: {name}")
