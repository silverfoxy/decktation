"""Architecture-specific runtime choices (standard library only).

Linux ARM64 packages ship only the Parakeet engine. x86-64 packages ship both.
"""
import os
import platform
import sys
from pathlib import Path

DEFAULT_PARAKEET_MODEL = "parakeet-v3"
# The ARM64 libggml-cpu is built for these extensions (see Dockerfile.arm64).
# Check first: without them the worker would die with an opaque SIGILL.
REQUIRED_ARM64_FEATURES = ("asimddp", "asimdhp", "i8mm")
MAX_INFERENCE_THREADS = 4


def is_linux_arm64():
    return sys.platform.startswith("linux") and platform.machine().lower() in ("aarch64", "arm64")


def parakeet_only():
    """Whether this build has no Whisper engine."""
    return is_linux_arm64()


def available_model(model_size):
    """Replace a Whisper selection with Parakeet when Whisper is not packaged."""
    if parakeet_only() and not model_size.startswith("parakeet-"):
        return DEFAULT_PARAKEET_MODEL
    return model_size


def missing_cpu_features(cpuinfo=Path("/proc/cpuinfo")):
    """Return required ARM64 features some core lacks; empty when unknown."""
    if not is_linux_arm64():
        return []
    try:
        lines = cpuinfo.read_text(errors="replace").splitlines()
    except OSError:
        return []
    cores = [set(line.partition(":")[2].split()) for line in lines if line.startswith("Features")]
    if not cores:
        return []
    common = set.intersection(*cores)
    return [name for name in REQUIRED_ARM64_FEATURES if name not in common]


def performance_cpus(allowed, sysfs=Path("/sys/devices/system/cpu")):
    """Drop little cores, which stall ggml's equal-work thread barriers.

    Snapdragon 8 Gen 3 mixes 1 prime, 5 performance and 2 efficiency cores.
    Returns all allowed CPUs when the kernel does not report capacities.
    """
    capacity = {}
    for cpu in allowed:
        try:
            capacity[cpu] = int((sysfs / f"cpu{cpu}" / "cpu_capacity").read_text())
        except (OSError, ValueError):
            return set(allowed)
    if not capacity:
        return set(allowed)
    fastest = max(capacity.values())
    return {cpu for cpu, value in capacity.items() if value * 2 >= fastest}


def configure_inference_threads(sysfs=Path("/sys/devices/system/cpu")):
    """Choose a thread count, pinning this process to fast cores on ARM64.

    Call before the native library creates threads; they inherit the affinity.
    """
    if not is_linux_arm64():
        return max(1, min(MAX_INFERENCE_THREADS, (os.cpu_count() or 4) // 2))
    allowed = os.sched_getaffinity(0)
    cpus = performance_cpus(allowed, sysfs)
    if cpus != allowed:
        try:
            os.sched_setaffinity(0, cpus)
        except OSError:
            cpus = allowed
    # Leave a fast core for the game when the cluster is large enough.
    return max(1, min(MAX_INFERENCE_THREADS, len(cpus) - 1))
