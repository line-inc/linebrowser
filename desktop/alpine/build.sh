#!/bin/sh
# Line Browser package for LineOS Lite. Runs as root in an Alpine container of
# the wanted architecture (alpine:3.25, or --platform linux/386 for x86):
#   desktop/alpine/build.sh GECKO_SOURCE_TAR WORKDIR PRIVATE_KEY [JOBS]
# Result: WORKDIR/packages/lineos/<arch>/linebrowser-<version>.apk
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); DESKTOP=$(cd "$HERE/.." && pwd)
TAR=$(readlink -f "$1"); mkdir -p "$2"; WORK=$(readlink -f "$2"); KEY=$(readlink -f "$3"); JOBS=${4:-4}
. "$DESKTOP/version.env"
G=${FIREFOX_VERSION%esr}
apk add -q alpine-sdk
id build >/dev/null 2>&1 || { adduser -D build; addgroup build abuild; }
install -d -o build /home/build/.abuild
install -m600 -o build "$KEY" /home/build/.abuild/lineos-lite.rsa
openssl rsa -in "$KEY" -pubout -out /home/build/.abuild/lineos-lite.rsa.pub 2>/dev/null
cp /home/build/.abuild/lineos-lite.rsa.pub /etc/apk/keys/
printf 'PACKAGER_PRIVKEY=/home/build/.abuild/lineos-lite.rsa\nPACKAGER="Line Inc. <packages@lineinc.ro>"\nexport JOBS=%s\n' "$JOBS" > /home/build/.abuild/abuild.conf
P=$WORK/lineos/linebrowser; mkdir -p "$P"
cp "$HERE"/*.patch "$HERE"/stab.h "$HERE"/mozconfig "$HERE"/linebrowser.desktop "$P"/
sed "s/@LINEBROWSER_VERSION@/$LINEBROWSER_VERSION/; s/@GECKO_VERSION@/$G/" "$HERE"/APKBUILD > "$P"/APKBUILD
echo "$FIREFOX_SHA512  $TAR" | sha512sum -c - >/dev/null
ln -sf "$TAR" "$P/firefox-${G}esr.source.tar.xz"
chown -R build "$WORK"
su build -c "cd '$P' && abuild checksum && LINEBROWSER_DESKTOP='$DESKTOP' REPODEST='$WORK/packages' abuild ${ABUILD_ARGS:--rK}"
