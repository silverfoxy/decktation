"""
Shared pytest fixtures and mocks for Decktation tests.

Heavy dependencies (NumPy and sounddevice) are mocked at the module level
so tests can import wow_voice_chat without requiring ML/audio hardware.
"""

import sys
import os
from unittest.mock import MagicMock

# Point tests at the reviewable backend source directory.
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend", "src"))

# Mock heavy deps before wow_voice_chat is imported.
# numpy's C-extensions require the right libstdc++ which may not be present in the
# test venv; mock it since no test here exercises audio processing code.
sys.modules.setdefault("numpy", MagicMock())
sys.modules.setdefault("sounddevice", MagicMock())
sys.modules.setdefault("decky", MagicMock())
os.environ.setdefault("DECKY_PLUGIN_DIR", os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


import pytest


@pytest.fixture(autouse=True)
def x86_platform(monkeypatch):
    """Run as the x86-64 package by default, including on ARM64 test hosts."""
    import platform_support
    monkeypatch.setattr(platform_support, "is_linux_arm64", lambda: False)
