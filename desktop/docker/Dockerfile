# Line Browser build environment (Linux and Windows builds).
# mach downloads clang, the Linux sysroot, node and the Windows SDK itself into
# ~/.mozbuild; Rust comes from rustup, at the version Mozilla builds the release with.
FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive
# i386 libc: the Windows build runs Microsoft's midl.exe through Wine, which needs it
RUN dpkg --add-architecture i386 && apt-get update && apt-get install -y --no-install-recommends \
        ca-certificates curl git python3 python3-venv python3-pip unzip zip xz-utils zstd \
        patch file make m4 librsvg2-bin imagemagick bzip2 tar msitools libnss3-tools openssl osslsigncode p7zip-full \
        libc6:i386 libgcc-s1:i386 \
    && rm -rf /var/lib/apt/lists/*
# a normal user with the same uid as the person/runner who mounts the source
ARG UID=1000
RUN (userdel -r ubuntu 2>/dev/null || true) && useradd -m -u $UID builder
USER builder
ARG RUST_VERSION=1.95.0
RUN curl -fsSL https://sh.rustup.rs | sh -s -- -y --profile minimal --default-toolchain $RUST_VERSION \
        --target x86_64-pc-windows-msvc
ENV PATH=/home/builder/.cargo/bin:$PATH
WORKDIR /src
