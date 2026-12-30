"""Packaging guards for the released backend bundle."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_entrypoint_copies_every_backend_module():
    """A new backend/src module must be added to the release entrypoint copy list.

    The release ZIP's Python files come from the explicit `cp src/... out/` list
    in backend/entrypoint.sh; a module missing there is absent from the install
    and breaks the plugin at import time.
    """
    entrypoint = (ROOT / "backend" / "entrypoint.sh").read_text()
    listed = set(re.findall(r"src/([A-Za-z0-9_]+\.py)", entrypoint))
    modules = {path.name for path in (ROOT / "backend" / "src").glob("*.py")}
    assert modules - listed == set(), f"not copied by entrypoint.sh: {sorted(modules - listed)}"


def test_build_workflow_verifies_tinyasr_languages_artifact():
    workflow = (ROOT / ".github" / "workflows" / "build.yml").read_text()
    assert "decktation/bin/tinyasr_languages.py" in workflow
