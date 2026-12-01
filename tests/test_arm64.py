"""ARM64 packages are Parakeet-only and must not install x86-64 updates."""
import asyncio
import importlib.util
import json
from pathlib import Path
import struct
from unittest.mock import Mock
import zipfile

import pytest

import decktation_backend as backend
import platform_support
import resident_whisper
import wow_voice_chat

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('package_arm64', ROOT / 'scripts/package-arm64.py')
package_arm64 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(package_arm64)


@pytest.fixture
def arm64(monkeypatch):
    monkeypatch.setattr(platform_support, 'is_linux_arm64', lambda: True)


@pytest.mark.parametrize('saved', ['base', 'small', 'medium'])
def test_saved_whisper_model_migrates_only_on_arm64(monkeypatch, tmp_path, saved):
    path = tmp_path / 'button_config.json'
    path.write_text(json.dumps({'modelSize': saved}))
    monkeypatch.setattr(backend, 'BUTTON_CONFIG_FILE', str(path))
    assert backend._read_button_config()['modelSize'] == saved
    monkeypatch.setattr(platform_support, 'is_linux_arm64', lambda: True)
    assert backend._read_button_config()['modelSize'] == 'parakeet-v3'


def test_new_install_and_ultra_selection(arm64, monkeypatch, tmp_path):
    path = tmp_path / 'button_config.json'
    monkeypatch.setattr(backend, 'BUTTON_CONFIG_FILE', str(path))
    assert backend._read_button_config()['modelSize'] == 'parakeet-v3'
    backend._write_button_config({'modelSize': 'parakeet-ultra'})
    assert backend._read_button_config()['modelSize'] == 'parakeet-ultra'


def test_whisper_selection_is_rejected(arm64, monkeypatch, tmp_path):
    path = tmp_path / 'button_config.json'
    monkeypatch.setattr(backend, 'BUTTON_CONFIG_FILE', str(path))
    monkeypatch.setattr(backend.Plugin, 'voice_service', None)
    result = asyncio.run(backend.Plugin().set_model_size('base'))
    assert not result['success'] and 'ARM64' in result['error']
    assert not path.exists()
    assert backend.Plugin.model_operations == 0


def test_service_never_starts_whisper(arm64, monkeypatch, tmp_path):
    service = wow_voice_chat.WoWVoiceChat(lazy_load=True)
    assert service.model_size == 'parakeet-v3'
    monkeypatch.setattr(platform_support, 'missing_cpu_features', lambda: ['i8mm'])
    service._ensure_parakeet_model = Mock()
    assert service._load_model() is False
    assert 'i8mm' in service.model_load_error
    service._ensure_parakeet_model.assert_not_called()


def test_updates_are_manual(arm64, monkeypatch):
    updater = Mock()
    monkeypatch.setattr(backend.Plugin, 'updater', updater)
    status = asyncio.run(backend.Plugin().get_plugin_update(True))
    assert status['manual_update'] and status['architecture'] == 'arm64'
    assert not status['update_available']
    assert not asyncio.run(backend.Plugin().prepare_plugin_update('9.9.9'))['success']
    assert updater.mock_calls == []


def test_parakeet_launcher_uses_bundled_python():
    command = resident_whisper.parakeet_command('/plugin/python3.11', '/plugin/server.py', '/model', 1)
    assert command[0] == '/plugin/python3.11'
    assert command[2:4] == ['/plugin/python3.11', '/plugin/server.py']


def write_capacities(root, values):
    for cpu, value in enumerate(values):
        (root / f'cpu{cpu}').mkdir()
        (root / f'cpu{cpu}' / 'cpu_capacity').write_text(f'{value}\n')


def test_little_cores_are_excluded(arm64, monkeypatch, tmp_path):
    # 8 Gen 3 topology: 2 efficiency, 5 performance, 1 prime.
    write_capacities(tmp_path, [280, 280, 800, 800, 800, 760, 760, 1024])
    pinned = []
    monkeypatch.setattr(platform_support.os, 'sched_getaffinity', lambda _: set(range(8)), raising=False)
    monkeypatch.setattr(platform_support.os, 'sched_setaffinity', lambda _, cpus: pinned.append(cpus), raising=False)
    assert platform_support.configure_inference_threads(tmp_path) == 4
    assert pinned == [{2, 3, 4, 5, 6, 7}]


def test_unknown_topology_keeps_every_cpu(tmp_path):
    assert platform_support.performance_cpus({0, 1}, tmp_path) == {0, 1}


def test_feature_check_requires_every_core(arm64, tmp_path):
    info = tmp_path / 'cpuinfo'
    info.write_text('Features\t: fp asimddp asimdhp i8mm\nFeatures\t: fp asimddp asimdhp\n')
    assert platform_support.missing_cpu_features(info) == ['i8mm']
    info.write_text('Features\t: fp asimddp asimdhp i8mm\n')
    assert platform_support.missing_cpu_features(info) == []
    assert platform_support.missing_cpu_features(tmp_path / 'absent') == []


def build_tree(root, machine):
    for name in package_arm64.REQUIRED:
        relative = (Path('backend/out') / name[4:] if name.startswith('bin/')
                    else Path('defaults') / name if name in ('game_presets.json', 'channel_languages.json')
                    else Path(name))
        path = root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps({'name': 'Decktation'}) if name == 'plugin.json' else 'x')
    elf = b'\x7fELF\x02\x01' + bytes(12) + struct.pack('<H', machine)
    for name in ('runtime/bin/python3.11', 'lib/libggml-cpu.so.0'):
        path = root / 'backend/out' / name
        path.write_bytes(elf)
        path.chmod(0o755)


def test_package_layout_and_modes(tmp_path):
    build_tree(tmp_path, package_arm64.EM_AARCH64)
    output = tmp_path / 'result/Decktation-arm64.zip'
    package_arm64.package_arm64(tmp_path, output)
    with zipfile.ZipFile(output) as archive:
        assert {'decktation/' + name for name in package_arm64.REQUIRED} == set(archive.namelist())
        assert archive.getinfo('decktation/bin/runtime/bin/python3.11').external_attr >> 16 == 0o100755
        assert archive.getinfo('decktation/main.py').external_attr >> 16 == 0o100644


def test_package_rejects_x86_and_incomplete_builds(tmp_path):
    build_tree(tmp_path, 62)
    output = tmp_path / 'Decktation-arm64.zip'
    with pytest.raises(ValueError, match='Not ARM64'):
        package_arm64.package_arm64(tmp_path, output)
    (tmp_path / 'backend/out/xclip').unlink()
    with pytest.raises(ValueError, match='bin/xclip'):
        package_arm64.package_arm64(tmp_path, output)
    assert not output.exists()


def test_arm64_and_x86_builds_use_the_same_pins():
    def pins(name):
        lines = (ROOT / 'backend' / name).read_text().splitlines()
        return {line for line in lines if line.startswith('ARG ') and 'WHISPER' not in line}
    assert pins('Dockerfile') <= pins('Dockerfile.arm64')
