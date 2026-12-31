"""Fetch pinned TinyASR support files for the SteamOS builder image."""
import gzip
import hashlib
import os
from pathlib import Path
import sys
from urllib.request import urlopen

REV = "7a22af6ecb5b28aab96afb92be6b528b079a4d7d"
BASE = f"https://huggingface.co/TelegramMessenger/TinyASR/resolve/{REV}/models/"
ASSETS = {
    "silero_vad.onnx": {
        "url": BASE + "silero_vad.onnx.gz",
        "sha256": "4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13",
        "raw_sha256": "f6f4407b41e05e277e7f5cfd9b9ae957b1dfe763c6076a934734c0b448e09b31",
    },
    "tinypar.tpar": {
        "url": BASE + "tinypar.tpar.gz",
        "sha256": "cc84c450dd4e4fd84932e09f1e4154cced22ce2026a2e949d26ceeca072a4d50",
        "raw_sha256": "0a1d94dd4580a67ba3a38946ff66681e2640bf02e411604410a12b6103896ac9",
    },
    "tinylid.bin": {
        "url": BASE + "tinylid.bin.gz",
        "sha256": "40237963d6012b31ac8a62a3efe887f0a1a1a07ed6dd99bf0b3e48b739029876",
        "raw_sha256": "fd4535843d26625a3267b5ca269e145007c62188da718672930bb409653e64bc",
    },
}


def prepare(destination, assets=ASSETS, fetch=urlopen):
    destination = Path(destination)
    destination.mkdir(parents=True, exist_ok=True)
    for name, spec in assets.items():
        if Path(name).name != name:
            raise ValueError("asset name must be a basename")
        target = destination / name
        with fetch(spec["url"], timeout=60) as response:
            archive = response.read()
        if hashlib.sha256(archive).hexdigest() != spec["sha256"]:
            raise ValueError(f"TinyASR {name} archive checksum mismatch")
        raw = gzip.decompress(archive)
        if hashlib.sha256(raw).hexdigest() != spec["raw_sha256"]:
            raise ValueError(f"TinyASR {name} decompressed checksum mismatch")
        temporary = target.with_suffix(target.suffix + ".download")
        try:
            temporary.write_bytes(raw)
            os.replace(temporary, target)
        finally:
            temporary.unlink(missing_ok=True)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("usage: prepare_tinyasr_assets.py DESTINATION")
    prepare(sys.argv[1])
