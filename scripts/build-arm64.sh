#!/bin/sh
# Build Decktation-arm64.zip. Run on Linux ARM64 (or an ARM64 Docker/Podman VM,
# such as Docker Desktop on Apple Silicon); no emulation is needed there.
set -eu

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENGINE="${CONTAINER_ENGINE:-}"
if [ -z "$ENGINE" ]; then
    for candidate in docker podman; do
        if command -v "$candidate" >/dev/null 2>&1; then
            ENGINE="$candidate"
            break
        fi
    done
fi
[ -n "$ENGINE" ] || { echo "error: Docker or Podman is required" >&2; exit 1; }
[ -f "$ROOT/dist/index.js" ] || { echo "error: run npm run build first" >&2; exit 1; }

cd "$ROOT"
"$ENGINE" build --platform linux/arm64 -t decktation-backend-arm64 -f backend/Dockerfile.arm64 backend

# The container may write as root, so let it clear previous output as well.
"$ENGINE" run --rm --platform linux/arm64 -v "$ROOT/backend:/backend" \
    --entrypoint /bin/sh decktation-backend-arm64 \
    -c 'rm -rf /backend/out && /backend/entrypoint.sh && chmod -R a+rX /backend/out'

python3 scripts/package-arm64.py "$@"
