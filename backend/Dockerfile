# Build TinyASR against Debian 12's GLIBC 2.36, not the SteamOS image's
# newer GLIBC. Runtime dispatch still selects SIMD for the device CPU.
FROM debian:12.11-slim@sha256:b1a741487078b369e78119849663d7f1a5341ef2768798f7b7406c4240f86aef AS tinyasr-builder
ARG TINYASR_COMMIT=c2e03f26442ab2e4b9e14c3919a85eede2f86d84
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl xz-utils gcc libc6-dev \
    && rm -rf /var/lib/apt/lists/*
# Cargo 1.83 in SteamOS cannot parse TinyASR's 2024-edition manifest. Use a
# separately pinned toolchain in this disposable build stage only.
RUN curl --fail --location --silent --show-error --retry 3 \
        -o /tmp/tinyasr-rust.tar.xz \
        https://static.rust-lang.org/dist/rust-1.99.1-x86_64-unknown-linux-gnu.tar.xz \
    && printf '%s  %s\n' \
        231fcae47ee950621374725b5fc3b5441d2fbda2955ac45dd7dc816d8876cfe7 \
        /tmp/tinyasr-rust.tar.xz | sha256sum -c - \
    && tar -xJf /tmp/tinyasr-rust.tar.xz -C /tmp \
    && /tmp/rust-1.99.1-x86_64-unknown-linux-gnu/install.sh \
        --prefix=/opt/tinyasr-rust --disable-ldconfig \
    && rm -rf /tmp/tinyasr-rust.tar.xz /tmp/rust-1.99.1-x86_64-unknown-linux-gnu
# Do not copy the GPL-3.0 browser Space implementation or its WASM build.
RUN curl --fail --location --silent --show-error --retry 3 \
        -o /tmp/tinyasr-src.tar.gz \
        "https://codeload.github.com/dkaraush/tinyasr/tar.gz/${TINYASR_COMMIT}" \
    && printf '%s  %s\n' \
        2bdb29aa6d2325dd407f75cdbd75cc18dc78578d71001242727ae28ddb5334b8 \
        /tmp/tinyasr-src.tar.gz | sha256sum -c - \
    && mkdir -p /tinyasr-src \
    && tar -xzf /tmp/tinyasr-src.tar.gz --strip-components=1 -C /tinyasr-src \
    && cd /tinyasr-src \
    && RUSTC=/opt/tinyasr-rust/bin/rustc /opt/tinyasr-rust/bin/cargo build --release --features c-api \
    && cc -shared -Wl,--whole-archive target/release/libtinyasr.a \
        -Wl,--no-whole-archive -ldl -lpthread -lm -o /tinyasr-lib.so \
    && strip --strip-unneeded /tinyasr-lib.so

# Match the SteamOS 3.7 image and GLIBC ceiling used by the pending compatibility PR #148.
FROM ghcr.io/steamdeckhomebrew/holo-base:3.7.20@sha256:a0dd426efdb6add89648ce7c6fcd1a59ac0383da20146bff0f59ccaca3a902e2 AS toolchain

ARG YDOTOOL_COMMIT=57ba7d0af525e82da2de0e275d169477f293b197
ARG WHISPER_CPP_COMMIT=f24588a272ae8e23280d9c220536437164e6ed28
ARG TRANSCRIBE_CPP_COMMIT=4d7c1ccefd39e5a9ea36cca5f8fefc6dcc14b99b
ARG SDL_COMMIT=829a65d769d935c4852f8159e964312c0957260a

# holo-base ships glslc, shaderc, binutils, and libusb. Some image versions
# also ship Vulkan headers as untracked files; install them only when absent.
RUN pacman -Sydd --noconfirm --dbpath /var/lib/pacman \
        alsa-lib cmake cppdap git libuv python-pip rhash spirv-headers vulkan-icd-loader xclip wayland \
    && command -v strip \
    && cmake --version \
    && glslc --version

RUN if [ ! -f /usr/include/vulkan/vulkan.h ]; then \
        pacman -Sdd --noconfirm --dbpath /var/lib/pacman vulkan-headers; \
    fi \
    && test -f /usr/include/vulkan/vulkan.h

FROM toolchain AS sdl-builder
# SDL 3.4.18, pinned for reproducible controller testing. No video/audio device
# initialization is needed by the headless controller listener.
RUN git init /sdl-src \
    && git -C /sdl-src remote add origin https://github.com/libsdl-org/SDL.git \
    && git -C /sdl-src fetch --depth 1 origin "${SDL_COMMIT}" \
    && git -C /sdl-src checkout --detach FETCH_HEAD \
    && cmake -S /sdl-src -B /sdl-build \
        -DCMAKE_BUILD_TYPE=Release -DSDL_SHARED=ON -DSDL_STATIC=OFF \
        -DSDL_UNIX_CONSOLE_BUILD=ON -DSDL_VIDEO=OFF -DSDL_AUDIO=OFF \
        -DSDL_RENDER=OFF -DSDL_GPU=OFF -DSDL_CAMERA=OFF \
        -DSDL_TESTS=OFF -DSDL_TEST_LIBRARY=OFF -DSDL_EXAMPLES=OFF \
    && cmake --build /sdl-build -j2

FROM sdl-builder AS runtime-base
# Use ALSA (including the desktop PipeWire ALSA device), without starting
# JACK clients whose callbacks can crash while Decky replaces the plugin.
RUN git clone --depth 1 --branch v19.7.0 https://github.com/PortAudio/portaudio.git /portaudio-src \
    && cmake -S /portaudio-src -B /portaudio-build \
        -DCMAKE_BUILD_TYPE=Release -DCMAKE_POLICY_VERSION_MINIMUM=3.5 \
        -DPA_BUILD_SHARED=ON -DPA_BUILD_STATIC=OFF \
        -DPA_USE_ALSA=ON -DPA_USE_JACK=OFF -DPA_BUILD_EXAMPLES=OFF -DPA_BUILD_TESTS=OFF \
    && cmake --build /portaudio-build -j2

# The private interpreter and native wheels are deliberately the same ABI.
# Decky itself only loads the standard-library RPC bridge.
COPY prepare_runtime.py /tmp/decktation-prepare-runtime.py
RUN python3 /tmp/decktation-prepare-runtime.py /runtime/interpreter

COPY src/requirements.txt /tmp/decktation-requirements.txt

RUN mkdir -p /runtime/wheels /runtime/python \
    && python3 -m pip download \
        --no-cache-dir \
        --no-deps \
        --only-binary=:all: \
        --dest=/runtime/wheels \
        --implementation=cp \
        --python-version=311 \
        --abi=cp311 \
        --platform=manylinux_2_28_x86_64 \
        --platform=manylinux_2_27_x86_64 \
        --platform=manylinux_2_17_x86_64 \
        --platform=manylinux2014_x86_64 \
        -r /tmp/decktation-requirements.txt \
    && for wheel in /runtime/wheels/*.whl; do \
        python3 -m zipfile -e "$wheel" /runtime/python; \
    done \
    && for data_dir in /runtime/python/*.data; do \
        [ -d "$data_dir" ] || continue; \
        [ ! -d "$data_dir/purelib" ] || cp -a "$data_dir/purelib/." /runtime/python/; \
        [ ! -d "$data_dir/platlib" ] || cp -a "$data_dir/platlib/." /runtime/python/; \
        rm -rf "$data_dir"; \
    done

RUN git init /ydotool-src \
    && git -C /ydotool-src remote add origin https://github.com/ReimuNotMoe/ydotool.git \
    && git -C /ydotool-src fetch --depth 1 origin "${YDOTOOL_COMMIT}" \
    && git -C /ydotool-src checkout --detach FETCH_HEAD \
    && mkdir -p /ydotool-build \
    && cc -std=c99 -O2 -D_DEFAULT_SOURCE -DVERSION='"v1.0.4"' \
        -o /ydotool-build/ydotoold /ydotool-src/Daemon/ydotoold.c \
    && cc -std=c99 -O2 -D_DEFAULT_SOURCE -DVERSION='"v1.0.4"' \
        -I/ydotool-src/Client \
        -o /ydotool-build/ydotool \
        /ydotool-src/Client/ydotool.c \
        /ydotool-src/Client/tool_click.c \
        /ydotool-src/Client/tool_mousemove.c \
        /ydotool-src/Client/tool_type.c \
        /ydotool-src/Client/tool_key.c

RUN git init /xclip-src \
    && git -C /xclip-src remote add origin https://github.com/astrand/xclip.git \
    && git -C /xclip-src fetch --depth 1 origin 9aa7090c3b8b437c6489edca32ae43d82e0c1281 \
    && git -C /xclip-src checkout --detach FETCH_HEAD

FROM runtime-base AS engine-builder
# Benchmark-only Vulkan build. One binary exercises both paths: its normal
# mode uses Vulkan, while --no-gpu runs the same whisper.cpp revision/model on
# CPU for an apples-to-apples comparison on the Deck. Shader generation has its
# own parallelism; run it synchronously to avoid retaining async thread stacks.
COPY patches/whisper-shader-generation.patch /tmp/whisper-shader-generation.patch
RUN git init /whisper.cpp \
    && git -C /whisper.cpp remote add origin https://github.com/ggml-org/whisper.cpp.git \
    && git -C /whisper.cpp fetch --depth 1 origin "${WHISPER_CPP_COMMIT}" \
    && git -C /whisper.cpp checkout --detach FETCH_HEAD \
    && git -C /whisper.cpp apply /tmp/whisper-shader-generation.patch \
    && cmake -S /whisper.cpp -B /whisper.cpp/build \
        -DCMAKE_BUILD_TYPE=Release \
        -DBUILD_SHARED_LIBS=OFF \
        -DGGML_NATIVE=OFF \
        -DGGML_VULKAN=ON \
        -DWHISPER_BUILD_TESTS=OFF \
        -DWHISPER_BUILD_SERVER=ON \
    && cmake --build /whisper.cpp/build --config Release --target whisper-server -j2

# Optional Parakeet engine: transcribe.cpp v0.4.1 as a shared CPU library for
# the pure-Python transcribe-cpp binding (same version, ABI checked at import).
# x86-64-v3 SIMD (AVX2/FMA/F16C/BMI2) is enabled because the SIGILL-safe
# baseline ran Parakeet at about 1x real time on a Steam Deck while a game was
# running; with AVX2 an 11 s clip takes about 2.4 s on 4 threads.
RUN git init /transcribe.cpp \
    && git -C /transcribe.cpp remote add origin https://github.com/handy-computer/transcribe.cpp.git \
    && git -C /transcribe.cpp fetch --depth 1 origin "${TRANSCRIBE_CPP_COMMIT}" \
    && git -C /transcribe.cpp checkout --detach FETCH_HEAD \
    && cmake -S /transcribe.cpp -B /transcribe.cpp/build \
        -DCMAKE_BUILD_TYPE=Release \
        -DTRANSCRIBE_BUILD_SHARED=ON \
        -DTRANSCRIBE_VULKAN=OFF \
        -DTRANSCRIBE_USE_SYSTEM_BLAS=OFF \
        -DTRANSCRIBE_X86_CONSERVATIVE=OFF \
        -DGGML_NATIVE=OFF -DGGML_AVX=ON -DGGML_AVX2=ON -DGGML_FMA=ON -DGGML_F16C=ON -DGGML_BMI2=ON \
        -DTRANSCRIBE_BUILD_TESTS=OFF \
        -DTRANSCRIBE_BUILD_EXAMPLES=OFF \
        -DTRANSCRIBE_INSTALL=OFF \
        -DCMAKE_BUILD_RPATH_USE_ORIGIN=ON \
    && cmake --build /transcribe.cpp/build --config Release -j2

# Copy only the checked Apache-2.0 native library and its license from the
# older-GLIBC builder; neither Rust nor the source tree ships in the ZIP.
COPY --from=tinyasr-builder /tinyasr-lib.so /tinyasr-lib.so
COPY --from=tinyasr-builder /tinyasr-src/LICENSE /tinyasr-src/LICENSE

FROM engine-builder AS package
COPY prepare_tinyasr_assets.py /tmp/decktation-prepare-tinyasr-assets.py
RUN python3 /tmp/decktation-prepare-tinyasr-assets.py /tinyasr-assets

ENTRYPOINT ["/backend/entrypoint.sh"]
