"""Exercise the same cold-to-warm transition used by the packaging workflow."""
import runpy
import shutil
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]


def test_native_cache_round_trip(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    monkeypatch.setenv("HOME", str(tmp_path))
    cache = runpy.run_path(str(ROOT / "scripts/ci-native-cache.py"))
    Path("backend").mkdir()
    recipe = Path("backend/Dockerfile")
    shutil.copyfile(ROOT / recipe, recipe)
    Path("build-output").mkdir()
    files = cache["SDL"] | cache["ENGINES"]
    with ZipFile("build-output/decktation.zip", "w") as archive:
        for name in files:
            archive.writestr("decktation/bin/" + name, name.encode())
        archive.writestr("decktation/bin/runtime_worker.py", b"old code")

    cache["collect"]()
    cache["restore"]()
    warm = recipe.read_text()
    assert "FROM toolchain AS runtime-base" in warm
    assert "FROM runtime-base AS package" in warm
    assert "FROM sdl-builder" not in warm
    assert "FROM engine-builder" not in warm
    assert "COPY --chmod=755 ci-native/whisper-server" in warm
    assert "RUN python3 /tmp/decktation-prepare-tinyasr-assets.py" in warm
    assert not Path("backend/ci-native/runtime_worker.py").exists()
    for name, destination in files.items():
        assert (Path("backend/ci-native") / name).read_bytes() == name.encode()
        assert f"ci-native/{name} {destination}\n" in warm
