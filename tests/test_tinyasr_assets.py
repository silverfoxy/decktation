"""Pinned TinyASR support asset packaging."""
import gzip
import hashlib
import importlib.util
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[1] / "backend" / "prepare_tinyasr_assets.py"


def test_installs_only_verified_uncompressed_assets(tmp_path):
    spec = importlib.util.spec_from_file_location("prepare_tinyasr_assets", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    payload = b"vad test payload"
    compressed = gzip.compress(payload)
    assets = {"vad.onnx": {"url": "https://example.invalid/vad.gz",
                           "sha256": hashlib.sha256(compressed).hexdigest(),
                           "raw_sha256": hashlib.sha256(payload).hexdigest()}}
    class Reply:
        def __enter__(self): return self
        def __exit__(self, *_): pass
        def read(self): return compressed
    module.prepare(tmp_path, assets, fetch=lambda url, timeout: Reply())
    assert (tmp_path / "vad.onnx").read_bytes() == payload
    assert sorted(p.name for p in tmp_path.iterdir()) == ["vad.onnx"]


def test_bad_digest_never_installs_asset(tmp_path):
    spec = importlib.util.spec_from_file_location("prepare_tinyasr_assets", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    class Reply:
        def __enter__(self): return self
        def __exit__(self, *_): pass
        def read(self): return gzip.compress(b"bad")
    assets = {"vad.onnx": {"url": "https://example.invalid/vad.gz", "sha256": "0" * 64,
                           "raw_sha256": "0" * 64}}
    with pytest.raises(ValueError, match="checksum"):
        module.prepare(tmp_path, assets, fetch=lambda url, timeout: Reply())
    assert not list(tmp_path.iterdir())
