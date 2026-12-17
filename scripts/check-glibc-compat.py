#!/usr/bin/env python3
"""Reject Linux ELF files in a plugin ZIP requiring newer SteamOS glibc."""
import argparse
import re
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

VERSION = re.compile(rb"\bGLIBC_(\d+)\.(\d+)\b")


def incompatible(archive: Path, maximum: tuple[int, int]):
    failures = []
    checked = 0
    with zipfile.ZipFile(archive) as package, tempfile.TemporaryDirectory() as directory:
        for entry in package.infolist():
            if entry.is_dir():
                continue
            with package.open(entry) as source:
                if source.read(4) != b"\x7fELF":
                    continue
                output = Path(directory) / "elf"
                with output.open("wb") as target:
                    target.write(b"\x7fELF")
                    while block := source.read(1024 * 1024):
                        target.write(block)
            checked += 1
            result = subprocess.run(["readelf", "--version-info", str(output)],
                                    capture_output=True, check=True)
            versions = {tuple(map(int, match)) for match in VERSION.findall(result.stdout)}
            if versions and max(versions) > maximum:
                failures.append((entry.filename, max(versions)))
    return checked, failures


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--max-glibc", default="2.38")
    args = parser.parse_args()
    try:
        maximum = tuple(map(int, args.max_glibc.split(".")))
        if len(maximum) != 2:
            raise ValueError("Expected major.minor")
        checked, failures = incompatible(args.archive, maximum)
    except (OSError, ValueError, subprocess.CalledProcessError, zipfile.BadZipFile) as error:
        parser.exit(2, f"GLIBC check failed: {error}\n")
    for path, version in failures:
        print(f"{path}: requires GLIBC_{version[0]}.{version[1]}")
    print(f"Checked {checked} ELF files (maximum GLIBC_{args.max_glibc})")
    return 1 if failures or not checked else 0


if __name__ == "__main__":
    sys.exit(main())
