#!/usr/bin/env python3
"""Create the rootless release variant from the validated Decky ZIP."""

import argparse
import copy
import json
from pathlib import Path
import shutil
import tempfile
import zipfile


MANIFEST = "decktation/plugin.json"


def package_rootless(source, destination):
    if source.resolve() == destination.resolve():
        raise ValueError("Rootless ZIP must have a separate destination")
    with zipfile.ZipFile(source) as regular:
        if regular.namelist().count(MANIFEST) != 1:
            raise ValueError("Expected exactly one Decktation manifest")
        manifest = json.loads(regular.read(MANIFEST))
        flags = manifest.get("flags")
        if manifest.get("name") != "Decktation" or not isinstance(flags, list) or "root" not in flags:
            raise ValueError("Expected the regular Decktation package with the root flag")
        manifest["flags"] = [flag for flag in flags if flag != "root"]
        with tempfile.TemporaryDirectory(dir=destination.parent) as directory:
            output = Path(directory) / destination.name
            with zipfile.ZipFile(output, "w") as rootless:
                rootless.comment = regular.comment
                for entry in regular.infolist():
                    target = copy.copy(entry)
                    if entry.filename == MANIFEST:
                        rootless.writestr(target, json.dumps(manifest, indent=2) + "\n")
                    else:
                        with regular.open(entry) as original, rootless.open(target, "w") as variant:
                            shutil.copyfileobj(original, variant)
            output.replace(destination)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    package_rootless(args.source, args.destination)
