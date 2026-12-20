#!/bin/sh
# Line Browser - build and package one platform inside a prepared source tree.
#   desktop/scripts/build.sh SOURCE_DIR linux64|win64 [JOBS]
# Output: SOURCE_DIR/obj-linebrowser-<platform>/dist/ (linebrowser-*.tar.xz, or .zip + .installer.exe)
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
SRC=$(cd "$1" && pwd) PLATFORM=$2 JOBS=${3:-$(nproc)}
[ -e "$SRC/.linebrowser-prepared" ] || { echo "run prepare.sh on $SRC first" >&2; exit 1; }
cd "$SRC"
export MOZCONFIG="$SRC/linebrowser-mozconfigs/$PLATFORM"
export MOZ_PARALLEL_BUILD=$JOBS
export MOZBUILD_STATE_PATH=${MOZBUILD_STATE_PATH:-$HOME/.mozbuild}
export MOZ_NOSPAM=1
# Legacy edition (Gecko 115): Mozilla built it with Rust 1.69 (newer Rust breaks old
# crates), and its toolchain download needs the source in a git repository.
if [ "$(cut -d. -f1 browser/config/version.txt)" -lt 120 ]; then
    if [ -z "${RUSTC:-}" ]; then
        rustup toolchain install 1.69.0 --profile minimal \
            --target i686-pc-windows-msvc --target x86_64-pc-windows-msvc
        T=$(rustup +1.69.0 which rustc); T=${T%/rustc}
        export PATH="$T:$PATH" RUSTC=$T/rustc CARGO=$T/cargo RUSTDOC=$T/rustdoc
    fi
    git config --global --add safe.directory "$SRC"
    if [ ! -d .git ]; then
        git init -q && echo "/obj-*/" >> .git/info/exclude
        git add -A && git -c user.name=build -c user.email=build@localhost commit -q -m "Gecko source"
        git remote add origin https://hg.mozilla.org/releases/mozilla-esr115
    fi
fi
# Windows: the Microsoft runtime files that go into the package. They come with the
# Visual Studio files that configure downloads, so the very first build configures twice.
ARCH=; case $PLATFORM in legacy-win32) ARCH=x86 ;; *win64) ARCH=x64 ;; esac
copy_redist() {
    R="$SRC/linebrowser-redist/$ARCH"; VS="$MOZBUILD_STATE_PATH/vs"
    VC=$(ls -d "$VS"/VC/Redist/MSVC/[0-9]*/"$ARCH"/Microsoft.VC*.CRT 2>/dev/null | tail -1)
    [ -n "$VC" ] || return 1
    rm -rf "$R"; mkdir -p "$R/vc" "$R/ucrt"; cp "$VC"/*.dll "$R/vc/"
    case $PLATFORM in legacy-*) # Windows 7 and 8 do not have the Universal CRT either
        for d in "$VS/Windows Kits/10/Redist"/*/ucrt/DLLs/"$ARCH"; do cp "$d"/*.dll "$R/ucrt/"; done ;;
    esac
}
if [ -n "$ARCH" ] && ! copy_redist; then
    ./mach --no-interactive configure
    copy_redist || { echo "the Microsoft runtime files are missing in $MOZBUILD_STATE_PATH/vs" >&2; exit 1; }
fi
./mach --no-interactive configure
./mach --no-interactive build -j"$JOBS"
# Windows: sign the programs as Line Inc. before they are packaged, when a
# certificate is given (LINEBROWSER_SIGN_PFX, see sign-win.sh)
SIGN=; [ "$PLATFORM" != linux64 ] && [ -n "${LINEBROWSER_SIGN_PFX:-}" ] && SIGN=$HERE/sign-win.sh
if [ -n "$SIGN" ]; then
    find "obj-linebrowser-$PLATFORM/dist/bin" -type f \( -name '*.exe' -o -name '*.dll' \) -exec sh "$SIGN" {} +
fi
# (for Windows this also makes the installer: dist/linebrowser-*.installer.exe)
./mach --no-interactive package
# a Windows package must start on a clean Windows: nothing it needs may be missing
if [ -n "$ARCH" ]; then
    python3 -I "$HERE/check-windows-dlls.py" "$PLATFORM" "obj-linebrowser-$PLATFORM"/dist/linebrowser-*."${PLATFORM#legacy-}".zip
fi
if [ -n "$SIGN" ]; then
    sh "$SIGN" "obj-linebrowser-$PLATFORM"/dist/linebrowser-*.installer.exe
fi
# Microsoft Store: an MSIX package (the Store signs it as the publisher, so
# Windows shows no warning). Only when the Store identity is given, from Partner
# Center > Product identity: MSIX_IDENTITY_NAME and MSIX_PUBLISHER ("CN=...").
# A failure here never stops the normal release.
if [ "$PLATFORM" = win64 ] && [ -n "${MSIX_IDENTITY_NAME:-}" ] && [ -n "${MSIX_PUBLISHER:-}" ]; then
    D="obj-linebrowser-$PLATFORM/dist"
    ./mach --no-interactive repackage msix --input "$(ls "$D"/linebrowser-*.zip | head -1)" \
        --arch x86_64 --channel official --vendor "Line Inc." \
        --identity-name "$MSIX_IDENTITY_NAME" --publisher "$MSIX_PUBLISHER" \
        --publisher-display-name "Line Inc." --output "$D/linebrowser-store.msix" \
        || echo "WARNING: MSIX package for the Microsoft Store failed" >&2
fi
# The Linux build also gives the tools that make signed updates (make-update.sh)
if [ "$PLATFORM" = linux64 ]; then
    D="obj-linebrowser-$PLATFORM/dist"; T="$D/update-tools"
    rm -rf "$T"; mkdir -p "$T/lib"
    cp "$D/host/bin/mar" "$D/bin/signmar" tools/update-packaging/make_full_update.sh \
       tools/update-packaging/common.sh "$T/"
    for l in nss3 nssutil3 nspr4 plc4 plds4 smime3 ssl3 softokn3 freebl3 freeblpriv3 mozsqlite3; do
        cp "$D/bin/lib$l.so" "$T/lib/"
    done
    tar -C "$D" -cJf "$D/linebrowser-update-tools.tar.xz" update-tools
fi
ls -la "obj-linebrowser-$PLATFORM/dist/"
