import json
import os
from pathlib import Path
import subprocess
import zipfile

REPO = Path(__file__).resolve().parents[1]


def record_pr_metadata(tmp_path, monkeypatch, number=94):
    import importlib.util
    import sys
    import zipfile
    spec = importlib.util.spec_from_file_location('record_pr', REPO / 'scripts/record-pr-artifact.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    artifact = tmp_path / 'candidate.zip'
    with zipfile.ZipFile(artifact, 'w') as archive:
        archive.writestr('decktation/plugin.json', json.dumps({
            'name': 'Decktation', 'version': f'0.3.22-dev.pr-{number}.bbbbbbb'}))
    output = tmp_path / f'pages/pulls/{number}/123/1/metadata.json'
    for key, value in dict(GITHUB_TOKEN='unused', GITHUB_REPOSITORY='silverfoxy/decktation',
                           PAGES_BASE_URL='https://decktation.com', PR_NUMBER=str(number),
                           PR_RUN_ID='123', PR_RUN_ATTEMPT='1', PR_HEAD_REPO='contributor/decktation',
                           GITHUB_SHA='a' * 40, BUILD_SHA='b' * 40).items():
        monkeypatch.setenv(key, value)
    monkeypatch.setattr(module, 'artifact_metadata', lambda *args: {
        'id': 987, 'expires_at': '2099-01-01T00:00:00Z', 'size_in_bytes': artifact.stat().st_size})
    monkeypatch.setattr(sys, 'argv', ['record-pr-artifact.py', '--artifact', str(artifact), '--output', str(output)])
    module.main()
    return output, artifact


def test_publisher_uses_build_sha_instead_of_workflow_run_master_sha(tmp_path, monkeypatch):
    output, _ = record_pr_metadata(tmp_path, monkeypatch)
    assert json.loads(output.read_text())['commit'] == 'b' * 40
    workflow = (REPO / '.github/workflows/publish.yml').read_text()
    assert workflow.count('BUILD_SHA: ${{ github.event.workflow_run.head_sha }}') == 3
    assert 'GITHUB_SHA:' not in workflow


def test_trusted_publisher_uploads_regular_and_rootless_release_assets(tmp_path):
    workflow = (REPO / '.github/workflows/publish.yml').read_text()
    step = workflow.split('- name: Prepare regular and rootless release archives', 1)[1].split('- name:', 1)[0]
    command = step.split('run: |', 1)[1]
    scripts = tmp_path / 'scripts'
    scripts.mkdir()
    (scripts / 'package-rootless.py').write_bytes((REPO / 'scripts/package-rootless.py').read_bytes())
    output = tmp_path / 'build-output'
    output.mkdir()
    manifest = {'name': 'Decktation', 'version': '0.3.30', 'flags': ['root', 'debug']}
    executable = zipfile.ZipInfo('decktation/bin/whisper-server')
    executable.external_attr = 0o100755 << 16
    executable.compress_type = zipfile.ZIP_DEFLATED
    with zipfile.ZipFile(output / 'decktation.zip', 'w') as package:
        package.writestr('decktation/plugin.json', json.dumps(manifest))
        package.writestr(executable, b'installable runtime')
    original = (output / 'decktation.zip').read_bytes()
    subprocess.run(['bash', '-c', command], cwd=tmp_path, check=True)
    assert (output / 'Decktation.zip').read_bytes() == original
    assert (output / 'decktation.zip').read_bytes() == original
    with zipfile.ZipFile(output / 'Decktation-rootless.zip') as rootless:
        assert rootless.namelist() == ['decktation/plugin.json', executable.filename]
        assert json.loads(rootless.read('decktation/plugin.json')) == dict(manifest, flags=['debug'])
        assert rootless.read(executable.filename) == b'installable runtime'
        assert rootless.getinfo(executable.filename).external_attr == executable.external_attr
    upload = workflow.split('- name: Upload release archives', 1)[1].split('  publish-pr:', 1)[0]
    assert 'build-output/Decktation.zip' in upload
    assert 'build-output/Decktation-rootless.zip' in upload
    assert 'build-output/decktation.zip' not in upload


def test_rootless_packager_rejects_a_rootless_source(tmp_path):
    source = tmp_path / 'Decktation.zip'
    destination = tmp_path / 'Decktation-rootless.zip'
    with zipfile.ZipFile(source, 'w') as package:
        package.writestr('decktation/plugin.json', json.dumps({'name': 'Decktation', 'flags': []}))
    result = subprocess.run(['python3', str(REPO / 'scripts/package-rootless.py'), str(source), str(destination)],
                            capture_output=True, text=True)
    assert result.returncode != 0
    assert 'Expected the regular Decktation package with the root flag' in result.stderr
    assert not destination.exists()


def test_publisher_refreshes_testing_catalog_after_branch_package_is_written():
    script = (REPO / 'scripts/publish-pages.sh').read_text()
    assert 'git -C "$WORKSPACE_DIR" fetch origin master' in script
    assert 'scripts/generate-pr-catalog.py' in script
    assert '--repository "$GITHUB_REPOSITORY"' in script
    assert script.index('render_pages_content\n  refresh_testing_catalog\n  if publish_pages') > 0


def test_tag_stable_catalog_reads_release_manifests_not_current_master():
    script = (REPO / 'scripts/publish-pages.sh').read_text()
    assert 'git -C "$WORKSPACE_DIR" show "$BUILD_SHA:plugin.json"' in script
    assert 'git -C "$WORKSPACE_DIR" show "$BUILD_SHA:package.json"' in script


def test_published_branch_names_are_html_escaped(tmp_path):
    branch = tmp_path / 'branches' / 'hostile'
    branch.mkdir(parents=True)
    (branch / 'metadata.json').write_text(json.dumps({'ref': '<svg/onload=alert(1)>'}))
    script = (REPO / 'scripts/publish-pages.sh').read_text().split('\nfor attempt in 1 2 3;')[0]
    script += '''
PAGES_DIR="$TEST_PAGES_DIR"
render_index_list "$PAGES_DIR/branches" "Branches" "https://decktation.com"
write_download_page "$TEST_PAGE" "Decktation branch build: <svg/onload=alert(1)>" "https://example.com/zip" "https://example.com/metadata"
'''
    env = dict(os.environ, GITHUB_TOKEN='unused', GITHUB_REPOSITORY='silverfoxy/decktation',
               CLEANUP_ONLY='true', PAGES_BASE_URL='https://decktation.com',
               TEST_PAGES_DIR=str(tmp_path), TEST_PAGE=str(tmp_path / 'page.html'))
    result = subprocess.run(['bash', '-c', script], cwd=REPO, env=env,
                            check=True, capture_output=True, text=True)
    assert '<svg' not in result.stdout + (tmp_path / 'page.html').read_text()
    assert '&lt;svg' in result.stdout + (tmp_path / 'page.html').read_text()


def test_older_tag_cannot_roll_back_latest_release(tmp_path):
    latest = tmp_path / 'releases/latest'
    latest.mkdir(parents=True)
    (latest / 'metadata.json').write_text(json.dumps({
        'ref': 'v0.3.20', 'commit': 'a' * 40, 'channel': 'release-latest'}))
    script = (REPO / 'scripts/publish-pages.sh').read_text().split('\nfor attempt in 1 2 3;')[0]
    script += '\nPAGES_DIR="$TEST_PAGES_DIR"\nassert_release_is_not_older\n'
    env = dict(os.environ, GITHUB_TOKEN='unused', GITHUB_REPOSITORY='silverfoxy/decktation',
               CLEANUP_ONLY='true', PAGES_BASE_URL='https://decktation.com',
               TEST_PAGES_DIR=str(tmp_path), REF_TYPE='tag', RELEASE_TAG='v0.3.19', GITHUB_SHA='b' * 40)
    result = subprocess.run(['bash', '-c', script], cwd=REPO, env=env, capture_output=True)
    assert result.returncode != 0
    assert b'older release' in result.stderr.lower()


def test_pr_metadata_is_written_without_copying_zip_to_pages(tmp_path, monkeypatch):
    output, artifact = record_pr_metadata(tmp_path, monkeypatch, number=81)
    assert not list((tmp_path / 'pages').rglob('*.zip'))
    data = json.loads(output.read_text())
    assert data['zip_url'] == 'https://decktation.com/pulls/81/123/1/Decktation.zip'
    assert data['run_attempt'] == 1
    assert data['artifact_id'] == 987
    assert data['sha256'] == __import__('hashlib').sha256(artifact.read_bytes()).hexdigest()
    assert data['head_repository'] == 'contributor/decktation'


def test_publisher_only_allows_master_branch_packages():
    script = (REPO / 'scripts/publish-pages.sh').read_text()
    assert 'Only releases, master, and PR builds are published' in script
    assert '[ "$REF_TYPE" = "branch" ] && [ "$REF_NAME" = "master" ]' in script
    assert 'master-$BUILD_SHA/decktation.zip' in script
    assert '--latest-metadata' in script
    assert 'cp "$ZIP_SOURCE" "$PAGES_DIR/branches/' not in script
    assert 'Branch ZIP pattern' not in script
    workflow = (REPO / '.github/workflows/publish.yml').read_text()
    assert "startsWith(github.event.workflow_run.head_branch, 'v')" in workflow
    assert "elif bash scripts/verify-current-ref.sh \"$remote\" branch" not in workflow
