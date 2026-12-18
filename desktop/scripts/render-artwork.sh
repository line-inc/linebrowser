#!/bin/sh
# Line Browser - draw every icon, tile and installer picture of a branding folder
# from the Line logo (SVG), at the size of the picture it replaces.
#   render-artwork.sh SOURCE_SVG_DIR BRANDING_DIR
# Needs rsvg-convert and ImageMagick (magick, or convert for ImageMagick 6).
set -eu
S=$1 B=$2
IM=$(command -v magick || command -v convert) || { echo "ImageMagick is missing" >&2; exit 1; }
command -v rsvg-convert >/dev/null || { echo "rsvg-convert (librsvg) is missing" >&2; exit 1; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
DARK='#0b0d0c'

png() { # png SVG SIZE OUT - the logo, square, transparent corners
    rsvg-convert -w "$2" -h "$2" "$1" -o "$3"
}
size() { "$IM" identify -format '%w %h' "$1" 2>/dev/null || identify -format '%w %h' "$1"; }
canvas() { # canvas W H BACKGROUND SVG LOGO_PERCENT OUT - logo centred on a canvas
    w=$1 h=$2; s=$(( (w < h ? w : h) * $5 / 100 ))
    png "$4" "$s" "$T/c.png"
    "$IM" -size "${w}x${h}" "xc:$3" "$T/c.png" -gravity center -composite "$6"
}
ico() { # ico SVG OUT SIZES...
    svg=$1 out=$2; shift 2; set --; for z in $ICO_SIZES; do png "$svg" "$z" "$T/i$z.png"; set -- "$@" "$T/i$z.png"; done
    "$IM" "$@" "$out"
}

echo "   icons"
for f in "$B"/default*.png; do
    z=${f##*/default}; z=${z%.png}; png "$S/logo.svg" "$z" "$f"
done
ICO_SIZES="16 24 32 48 64 128 256"
ico "$S/logo.svg" "$B/firefox.ico"
ico "$S/logo.svg" "$B/firefox64.ico"
ico "$S/logo.svg" "$B/document.ico"
ico "$S/logo.svg" "$B/document_pdf.ico"
ico "$S/logo.svg" "$B/newtab.ico"
ico "$S/logo.svg" "$B/newwindow.ico"
ico "$S/logo-private.svg" "$B/pbmode.ico"

echo "   tiles and about pictures"
for f in "$B"/VisualElements_*.png "$B"/msix/Assets/*.png "$B"/content/about-logo.png "$B"/content/about-logo@2x.png; do
    set -- $(size "$f"); canvas "$1" "$2" none "$S/logo.svg" 80 "$f"
done
for f in "$B"/PrivateBrowsing_*.png "$B"/content/about-logo-private*.png; do
    set -- $(size "$f"); canvas "$1" "$2" none "$S/logo-private.svg" 80 "$f"
done
set -- $(size "$B/content/about.png"); canvas "$1" "$2" none "$S/logo.svg" 70 "$B/content/about.png"
cp "$S/logo.svg" "$B/content/about-logo.svg"
cp "$S/about-wordmark.svg" "$B/content/about-wordmark.svg"
cp "$S/wordmark.svg" "$B/content/firefox-wordmark.svg"
set -- $(size "$B/background.png"); canvas "$1" "$2" "$DARK" "$S/logo.svg" 40 "$B/background.png"
set -- $(size "$B/stubinstaller/bgstub.jpg"); canvas "$1" "$2" "$DARK" "$S/logo.svg" 35 "$B/stubinstaller/bgstub.jpg"

echo "   installer pictures"
# 150x57 header (white, logo on the right) and 164x314 welcome side picture
png "$S/logo.svg" 44 "$T/h.png"
"$IM" -size 150x57 xc:white "$T/h.png" -gravity east -geometry +8+0 -composite -alpha off -type truecolor "BMP3:$B/wizHeader.bmp"
"$IM" -size 150x57 xc:white "$T/h.png" -gravity west -geometry +8+0 -composite -alpha off -type truecolor "BMP3:$B/wizHeaderRTL.bmp"
png "$S/logo.svg" 112 "$T/w.png"
"$IM" -size 164x314 "gradient:#163d1f-$DARK" "$T/w.png" -gravity north -geometry +0+70 -composite \
    -alpha off -type truecolor "BMP3:$B/wizWatermark.bmp"

# macOS-only files are not built for Windows or Linux; remove them so nothing
# of the template's artwork ships.
rm -f "$B/Assets.car" "$B/disk.icns" "$B/document.icns" "$B/firefox.icns" "$B/dsstore"
