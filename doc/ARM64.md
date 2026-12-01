# ARM64 builds

`Decktation-arm64.zip` is an experimental package for Linux ARM64 handhelds that run ARM64 Steam with Decky Loader's native `PluginLoader-arm64`. It is separate from the x86-64 package.

## Requirements

- A Snapdragon 8 Gen 2 or newer, or another ARM64 CPU with the `asimddp`, `asimdhp`, and `i8mm` features on every core. Check with `grep -m1 Features /proc/cpuinfo`.
- glibc 2.28 or newer. Android and musl systems are not supported.
- PipeWire with its ALSA plugin, and Gamescope with Xwayland.
- Optional, for the recording overlay: `/usr/bin/python3` with PyGObject, GTK 3, and PyCairo, plus `xprop`. Dictation works without them.

## Differences from x86-64

- Parakeet V3 and Parakeet Ultra are the only models. A saved Whisper model changes to Parakeet V3. Each model is about 740 MB and downloads on first use.
- Parakeet runs on the CPU and skips cores with less than half the capacity of the fastest core. On a Snapdragon 8 Gen 3, that leaves out the two efficiency cores.
- Decktation's updater is off, because the stable catalog lists x86-64 packages only. Install a newer ARM64 ZIP to update. Decky's own store does not know about architectures, so do not accept a Decktation update from it.

## Build

Use an ARM64 machine with Docker or Podman. Docker Desktop on Apple Silicon also works. The build needs Node and Python 3.

```bash
npm install
npm run build
./scripts/build-arm64.sh
```

The result is `build-output/Decktation-arm64.zip`. CI builds the same package and uploads it as a workflow artifact.

## Install

Enable developer mode in Decky, rename the file to `Decktation.zip` so Decky recognizes an existing installation, and choose **Install Plugin from ZIP**.

## Troubleshooting

If the model does not load, check the plugin log. `This ARM64 CPU lacks required features` means the processor is too old for this build. If no controller is found, look for `Starting controller listener` in the log, and see [controller mappings](ADVANCED_CONFIGURATION.md).
