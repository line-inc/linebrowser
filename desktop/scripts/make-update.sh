#!/bin/bash
# Line Browser - make the signed update (complete MAR) and update.xml for one package.
#   make-update.sh TOOLS_DIR PACKAGE PLATFORM OUT_DIR
#     TOOLS_DIR  the "update tools" of a Linux build (see build.sh): mar, signmar,
#                lib/ (the NSS libraries signmar needs), make_full_update.sh, common.sh
#     PACKAGE    linebrowser-*.linux-x86_64.tar.xz or linebrowser-*.win64.zip
#     PLATFORM   linux64 | win64 | legacy-win64 | legacy-win32 (Legacy edition, Windows 7/8.1)
#   env: MAR_KEY_PEM, MAR_CERT_PEM   the Line Browser update key (PEM, never committed)
#   needs: openssl, xz, unzip, certutil and pk12util (Ubuntu: libnss3-tools)
# Output in OUT_DIR:
#   linebrowser-<version>-<platform>.complete.mar
#   update/release/<BUILD_TARGET>/update.xml   (one per BUILD_TARGET of the platform;
#   update/legacy/release/... for the Legacy edition)
set -euo pipefail
HERE=$(cd "$(dirname "$0")/.." && pwd)
. "$HERE/version.env"
TOOLS=$(cd "$1" && pwd) PACKAGE=$(realpath "$2") PLATFORM=$3 OUT=$(mkdir -p "$4" && cd "$4" && pwd)
: "${MAR_KEY_PEM:?set MAR_KEY_PEM to the update signing key}" "${MAR_CERT_PEM:?set MAR_CERT_PEM}"
CHANNEL=release MAR_CHANNEL_ID=linebrowser-release FEED=update/release
# The Legacy edition has its own feed and channel id: a Windows 7 PC must never
# be offered (or accept) an update of the main edition, which cannot run there.
case $PLATFORM in legacy-*) MAR_CHANNEL_ID=linebrowser-legacy FEED=update/legacy/release ;; esac
TAG="v$LINEBROWSER_VERSION"
DOWNLOAD="https://github.com/line-inc/linebrowser/releases/download/$TAG"

case $PLATFORM in
  linux64) TARGETS="Linux_x86_64-gcc3" ;;
  # x64 Windows, also running emulated on ARM64 Windows
  win64|legacy-win64) TARGETS="WINNT_x86_64-msvc-x64 WINNT_x86_64-msvc-aarch64" ;;
  # 32-bit Windows, and 32-bit Line on 64-bit Windows
  legacy-win32) TARGETS="WINNT_x86-msvc WINNT_x86-msvc-x86 WINNT_x86-msvc-x64" ;;
  *) echo "unknown platform $PLATFORM" >&2; exit 1 ;;
esac

W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
case $PACKAGE in
  *.tar.xz) tar -xJf "$PACKAGE" -C "$W" ;;
  *.zip)    unzip -q "$PACKAGE" -d "$W" ;;
  *) echo "unknown package $PACKAGE" >&2; exit 1 ;;
esac
APP="$W/linebrowser"
ini() { sed -n "s/^$1=//p" "$APP/application.ini" | tr -d '\r' | head -1; }
GECKO=$(ini Version) BUILDID=$(ini BuildID)
# The running browser reports the build ID compiled into libxul, and the update
# check compares against that one. A rebuild that only relinks some files can
# leave application.ini newer than libxul: then the feed would offer the same
# version again and again. So the ID in libxul wins.
for lib in "$APP/libxul.so" "$APP/xul.dll"; do
  if [ -f "$lib" ]; then
    COMPILED=$(grep -aoE "${BUILDID%??????}[0-9]{6}" "$lib" | sort | uniq -c | sort -rn | awk 'NR==1{print $2}')
    if [ -n "$COMPILED" ] && [ "$COMPILED" != "$BUILDID" ]; then
      echo "note: application.ini says $BUILDID, libxul was built as $COMPILED: using $COMPILED" >&2
      BUILDID=$COMPILED
    fi
  fi
done
echo "Line Browser $LINEBROWSER_VERSION ($PLATFORM), Gecko $GECKO, build $BUILDID"

# 1. complete MAR, unsigned (Mozilla's own packaging script)
NAME="linebrowser-$LINEBROWSER_VERSION-$PLATFORM.complete.mar"
MOZ_PRODUCT_VERSION=$GECKO MAR_CHANNEL_ID=$MAR_CHANNEL_ID MAR="$TOOLS/mar" \
    bash "$TOOLS/make_full_update.sh" -q "$W/unsigned.mar" "$APP" linebrowser

# 2. signed with the Line Browser key (NSS database made from the PEM key)
DB="$W/nss"; mkdir "$DB"
openssl pkcs12 -export -inkey "$MAR_KEY_PEM" -in "$MAR_CERT_PEM" -name linebrowser \
    -passout pass: -out "$W/key.p12"
certutil -N -d "sql:$DB" --empty-password
pk12util -i "$W/key.p12" -d "sql:$DB" -W "" >/dev/null
LD_LIBRARY_PATH="$TOOLS/lib" "$TOOLS/signmar" -d "sql:$DB" -n linebrowser -s "$W/unsigned.mar" "$OUT/$NAME"
# verify with the public certificate the browser has built in (not with the key)
VDB="$W/verify"; mkdir "$VDB"
certutil -N -d "sql:$VDB" --empty-password
certutil -A -d "sql:$VDB" -n lbverify -t ",," -i "$HERE/update-keys/linebrowser_primary.der"
LD_LIBRARY_PATH="$TOOLS/lib" "$TOOLS/signmar" -d "sql:$VDB" -n lbverify -v "$OUT/$NAME"
echo "signed and verified: $NAME"

# 3. update.xml - what the browser downloads every 12 hours
SIZE=$(stat -c %s "$OUT/$NAME")
HASH=$(sha512sum "$OUT/$NAME" | cut -d' ' -f1)
for t in $TARGETS; do
    mkdir -p "$OUT/$FEED/$t"
    cat > "$OUT/$FEED/$t/update.xml" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<updates>
  <update type="minor" displayVersion="$LINEBROWSER_VERSION" appVersion="$GECKO" platformVersion="$GECKO" buildID="$BUILDID" detailsURL="https://github.com/line-inc/linebrowser/releases/tag/$TAG">
    <patch type="complete" URL="$DOWNLOAD/$NAME" hashFunction="sha512" hashValue="$HASH" size="$SIZE"/>
  </update>
</updates>
EOF
done
ls -la "$OUT"
