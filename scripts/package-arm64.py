#!/usr/bin/env python3
"""Create Decktation-arm64.zip from a built ARM64 backend and frontend.

Uses the same layout as the Decky CLI: backend/out becomes bin/, and the
contents of defaults/ move to the plugin root.
"""

import argparse
import json
import os
from pathlib import Path
import struct
import zipfile

ROOT = Path(__file__).resolve().parents[1]
EM_AARCH64 = 183
PLUGIN_FILES = ("plugin.json", "package.json", "main.py", "LICENSE", "README.md",
                "THIRD_PARTY_NOTICES.md")
REQUIRED = (
    "main.py", "plugin.json", "package.json", "LICENSE", "dist/index.js",
    "game_presets.json", "channel_languages.json",
    "bin/decktation_backend.py", "bin/platform_support.py", "bin/parakeet_server.py",
    "bin/runtime_proxy.py", "bin/runtime_worker.py", "bin/resident_whisper.py",
    "bin/wow_voice_chat.py", "bin/controller_listener.py",
    "bin/runtime/bin/python3.11", "bin/python/numpy/__init__.py",
    "bin/python/transcribe_cpp/__init__.py", "bin/lib/libtranscribe.so",
    "bin/lib/libggml.so.0", "bin/lib/libggml-base.so.0", "bin/lib/libggml-cpu.so.0",
    "bin/lib/libportaudio.so.2", "bin/lib/libSDL3.so.0", "bin/lib/libXmu.so.6",
    "bin/xclip", "bin/ydotool", "bin/ydotoold", "bin/gamescope-inject",
    "bin/licenses/transcribe.cpp-MIT.txt",
)


def elf_machine(path):
    """Return an ELF file's machine number, or None for other files."""
    with path.open("rb") as source:
        header = source.read(20)
    if len(header) < 20 or header[:4] != b"\x7fELF":
        return None
    return struct.unpack(("<" if header[5] == 1 else ">") + "H", header[18:20])[0]


def collect(root):
    files = {name: root / name for name in PLUGIN_FILES if (root / name).is_file()}
    for source, prefix in ((root / "dist", "dist/"), (root / "defaults", ""), (root / "backend/out", "bin/")):
        for path in sorted(source.rglob("*")):
            if path.is_symlink():
                # The plugin updater rejects archives containing links.
                raise ValueError(f"Symbolic link in package: {path}")
            if path.is_file() and "__pycache__" not in path.parts:
                files[prefix + path.relative_to(source).as_posix()] = path
    return files


def package_arm64(root, destination):
    files = collect(root)
    missing = [name for name in REQUIRED if name not in files]
    if missing:
        raise ValueError("Missing package files: " + ", ".join(missing))
    if "bin/whisper-server" in files:
        raise ValueError("The ARM64 package must not contain whisper-server")
    native = {name: machine for name, path in files.items()
              if (machine := elf_machine(path)) is not None}
    wrong = sorted(name for name, machine in native.items() if machine != EM_AARCH64)
    if wrong:
        raise ValueError("Not ARM64 binaries: " + ", ".join(wrong))
    if "bin/runtime/bin/python3.11" not in native or "bin/lib/libggml-cpu.so.0" not in native:
        raise ValueError("Expected native ARM64 runtime binaries")
    if json.loads(files["plugin.json"].read_text())["name"] != "Decktation":
        raise ValueError("Expected the Decktation manifest")

    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = destination.with_name(destination.name + ".tmp")
    try:
        with zipfile.ZipFile(temporary, "w", zipfile.ZIP_DEFLATED) as archive:
            for name, path in sorted(files.items()):
                info = zipfile.ZipInfo.from_file(path, "decktation/" + name)
                info.compress_type = zipfile.ZIP_DEFLATED
                executable = os.access(path, os.X_OK)
                info.external_attr = (0o100755 if executable else 0o100644) << 16
                archive.writestr(info, path.read_bytes())
        temporary.replace(destination)
    finally:
        temporary.unlink(missing_ok=True)
    return len(files), len(native)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "build-output/Decktation-arm64.zip")
    args = parser.parse_args()
    total, native = package_arm64(ROOT, args.output)
    print(f"{args.output}: {total} files, {native} ARM64 binaries, "
          f"{args.output.stat().st_size / 1048576:.1f} MiB")
