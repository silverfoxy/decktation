"""Reuse only pinned native outputs. BuildKit skips the disconnected builder stages."""
import shutil
import sys
from pathlib import Path
from zipfile import ZipFile

CACHE = Path.home() / "decktation-native"
BACKEND = Path("backend")
# Map packaged files back to the paths consumed by the normal Decky entrypoint.
SDL = {
    "lib/libSDL3.so.0": "/sdl-build/libSDL3.so.0",
    "licenses/SDL3-zlib.txt": "/sdl-src/LICENSE.txt",
}
ENGINES = {
    "whisper-server": "/whisper.cpp/build/bin/whisper-server",
    "lib/libtinyasr.so": "/tinyasr-lib.so",
    "licenses/tinyasr-Apache-2.0.txt": "/tinyasr-src/LICENSE",
    "licenses/transcribe.cpp-MIT.txt": "/transcribe.cpp/LICENSE",
    **{f"lib/{name}": f"/transcribe.cpp/build/{name}" for name in (
        "libtranscribe.so", "libggml.so.0", "libggml-base.so.0", "libggml-cpu.so.0"
    )},
}


def collect():
    with ZipFile("build-output/decktation.zip") as archive:
        for name in SDL | ENGINES:
            target = CACHE / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(archive.read("decktation/bin/" + name))


def restore():
    dockerfile = BACKEND / "Dockerfile"
    recipe = dockerfile.read_text()
    for stage, base, files in [
        ("FROM sdl-builder AS runtime-base", "FROM toolchain AS runtime-base", SDL),
        ("FROM engine-builder AS package", "FROM runtime-base AS package", ENGINES),
    ]:
        if recipe.count(stage) != 1:
            raise ValueError(f"Expected one Dockerfile stage: {stage}")
        lines = [base]
        for name, destination in files.items():
            target = BACKEND / "ci-native" / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(CACHE / name, target)
            mode = "755" if name == "whisper-server" else "644"
            lines.append(f"COPY --chmod={mode} ci-native/{name} {destination}")
        recipe = recipe.replace(stage, "\n".join(lines))
    dockerfile.write_text(recipe)


if __name__ == "__main__":
    {"collect": collect, "restore": restore}[sys.argv[1]]()
