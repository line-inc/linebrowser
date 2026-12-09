#!/bin/sh
# Line Browser - build and package one platform inside a prepared source tree.
#   desktop/scripts/build.sh SOURCE_DIR linux64|win64 [JOBS]
# Output: SOURCE_DIR/obj-linebrowser-<platform>/dist/ (linebrowser-*.tar.xz, or .zip + .installer.exe)
set -eu
SRC=$(cd "$1" && pwd) PLATFORM=$2 JOBS=${3:-$(nproc)}
[ -e "$SRC/.linebrowser-prepared" ] || { echo "run prepare.sh on $SRC first" >&2; exit 1; }
cd "$SRC"
export MOZCONFIG="$SRC/linebrowser-mozconfigs/$PLATFORM"
export MOZ_PARALLEL_BUILD=$JOBS
export MOZBUILD_STATE_PATH=${MOZBUILD_STATE_PATH:-$HOME/.mozbuild}
export MOZ_NOSPAM=1
./mach --no-interactive configure
./mach --no-interactive build -j"$JOBS"
# (for Windows this also makes the installer: dist/linebrowser-*.installer.exe)
./mach --no-interactive package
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
