#!/bin/sh
# Line Browser for Linux - installer. Line Inc. (https://lineinc.ro)
#
#   curl -fsSL https://line-inc.github.io/linebrowser/install.sh | sh
#
# Installs the newest Line Browser desktop release into ~/.local/share/linebrowser
# (your user only, no root needed; Line Browser then updates itself), adds the
# "linebrowser" command (~/.local/bin) and an applications-menu entry.
#   ... | sh -s -- --system      install for every user in /opt/linebrowser (uses sudo)
#   ... | sh -s -- --uninstall   remove it (your profile and bookmarks stay)
set -eu

REPO=line-inc/linebrowser
MODE=user
case "${1:-}" in
    --system) MODE=system ;;
    --uninstall) MODE=uninstall ;;
    "") ;;
    *) echo "usage: install.sh [--system | --uninstall]" >&2; exit 2 ;;
esac

say() { printf '\033[1;32m==>\033[0m %s\n' "$*"; }
die() { printf '\033[1;31merror:\033[0m %s\n' "$*" >&2; exit 1; }
need() { command -v "$1" >/dev/null 2>&1 || die "$1 is needed (install it with your package manager)"; }

if [ "$MODE" = system ]; then
    DEST=/opt/linebrowser; BIN=/usr/local/bin; APPS=/usr/share/applications; SUDO=sudo
    [ "$(id -u)" = 0 ] && SUDO=
else
    DEST=${XDG_DATA_HOME:-$HOME/.local/share}/linebrowser; BIN=$HOME/.local/bin
    APPS=${XDG_DATA_HOME:-$HOME/.local/share}/applications; SUDO=
fi

if [ "$MODE" = uninstall ]; then
    for d in "${XDG_DATA_HOME:-$HOME/.local/share}/linebrowser" /opt/linebrowser; do
        [ -d "$d" ] || continue
        S=; [ -w "$(dirname "$d")" ] || S=sudo
        $S rm -rf "$d"; say "removed $d"
    done
    rm -f "$HOME/.local/bin/linebrowser" "${XDG_DATA_HOME:-$HOME/.local/share}/applications/linebrowser.desktop"
    [ -e /usr/local/bin/linebrowser ] && sudo rm -f /usr/local/bin/linebrowser /usr/share/applications/linebrowser.desktop
    say "Line Browser is uninstalled (your profile, bookmarks and passwords are kept)"
    exit 0
fi

[ "$(uname -s)" = Linux ] || die "this installer is for Linux; Windows: https://github.com/$REPO/releases"
[ "$(uname -m)" = x86_64 ] || die "Line Browser for Linux is 64-bit x86 only for now (this is $(uname -m))"
need curl; need tar; need xz; need sha256sum

say "Finding the newest Line Browser release"
# the newest release has every platform: Windows, Linux, Android and iOS
TAG=$(curl -fsSL "https://api.github.com/repos/$REPO/releases/latest" \
    | grep -o '"tag_name": *"v[0-9][^"]*"' | head -1 | sed 's/.*"\(v[^"]*\)"/\1/')
[ -n "$TAG" ] || die "no release found at https://github.com/$REPO/releases"
VER=${TAG#v}
FILE=linebrowser-$VER-linux-x86_64.tar.xz
URL=https://github.com/$REPO/releases/download/$TAG

TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
say "Downloading Line Browser $VER"
curl -fL --progress-bar -o "$TMP/$FILE" "$URL/$FILE"
curl -fsSL -o "$TMP/SHA256SUMS" "$URL/SHA256SUMS"
( cd "$TMP" && grep " $FILE\$" SHA256SUMS | sha256sum -c --quiet ) || die "the download is damaged (checksum does not match)"
say "Checksum OK"

say "Installing into $DEST"
tar -xJf "$TMP/$FILE" -C "$TMP"
[ -x "$TMP/linebrowser/linebrowser" ] || die "unexpected archive layout"
$SUDO mkdir -p "$(dirname "$DEST")" "$BIN" "$APPS"
$SUDO rm -rf "$DEST"
$SUDO mv "$TMP/linebrowser" "$DEST"
$SUDO ln -sf "$DEST/linebrowser" "$BIN/linebrowser"

ICON=$DEST/browser/chrome/icons/default/default128.png
$SUDO tee "$APPS/linebrowser.desktop" >/dev/null <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=Line Browser
GenericName=Web Browser
Comment=Browse the web privately
Exec="$DEST/linebrowser" %u
Icon=$ICON
Terminal=false
StartupNotify=true
StartupWMClass=linebrowser
Categories=Network;WebBrowser;
MimeType=text/html;text/xml;application/xhtml+xml;x-scheme-handler/http;x-scheme-handler/https;application/pdf;
Keywords=Internet;WWW;Browser;Web;Line;
Actions=new-window;new-private-window;

[Desktop Action new-window]
Name=New Window
Exec="$DEST/linebrowser" --new-window %u

[Desktop Action new-private-window]
Name=New Private Window
Exec="$DEST/linebrowser" --private-window %u
EOF
command -v update-desktop-database >/dev/null 2>&1 && $SUDO update-desktop-database "$APPS" >/dev/null 2>&1 || true

say "Line Browser $VER is installed. Open it from the applications menu or run: linebrowser"
case ":$PATH:" in *":$BIN:"*) ;; *) echo "   (add $BIN to your PATH to use the 'linebrowser' command)";; esac
[ "$MODE" = system ] && echo "   Updates: run this installer again (Line Browser cannot update itself in /opt without root)."
exit 0
