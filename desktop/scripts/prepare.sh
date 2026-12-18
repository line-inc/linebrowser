#!/bin/sh
# Line Browser - turn a clean Firefox source tree into the Line Browser source tree.
#   desktop/scripts/prepare.sh FIREFOX_SOURCE_DIR [main|legacy]
# legacy = Legacy edition for Windows 7/8.1 (Firefox 115 ESR source): its own
# update feed (<base>/legacy/...), so it is never offered the main edition.
# Run it once on a freshly extracted firefox-<version>.source.tar.xz. Needs
# rsvg-convert (librsvg) and ImageMagick (magick or convert) for the artwork.
set -eu

HERE=$(cd "$(dirname "$0")/.." && pwd)          # desktop/
SRC=$(cd "${1:?usage: prepare.sh FIREFOX_SOURCE_DIR [main|legacy]}" && pwd)
EDITION=${2:-main}
. "$HERE/version.env"
case $EDITION in
    main) EDITION_ABOUT="Built on Mozilla Gecko" ;;
    legacy) FIREFOX_VERSION=$LEGACY_FIREFOX_VERSION; UPDATE_BASE_URL=$UPDATE_BASE_URL/legacy
            EDITION_ABOUT="Legacy edition for Windows 7, 8 and 8.1 · built on Mozilla Gecko" ;;
    *) echo "edition must be main or legacy" >&2; exit 1 ;;
esac

[ -f "$SRC/browser/config/version.txt" ] || { echo "not a Firefox source tree: $SRC" >&2; exit 1; }
gecko=$(cat "$SRC/browser/config/version.txt")
[ "$gecko" = "${FIREFOX_VERSION%esr}" ] || echo "warning: source is Firefox $gecko, version.env says $FIREFOX_VERSION" >&2
[ ! -e "$SRC/.linebrowser-prepared" ] || { echo "already prepared: $SRC" >&2; exit 1; }

say() { printf '\033[1;32m==>\033[0m %s\n' "$*"; }

# ---------------------------------------------------------------- 1. branding
say "Branding: browser/branding/linebrowser"
BR="$SRC/browser/branding/linebrowser"
cp -a "$SRC/browser/branding/unofficial" "$BR"
cp "$HERE/branding/linebrowser/configure.sh" "$BR/configure.sh"
cp "$HERE/branding/linebrowser/locales/en-US/"* "$BR/locales/en-US/"
cp "$HERE/branding/linebrowser/content/aboutDialog.css" "$BR/content/aboutDialog.css"
# Line Browser's default settings take the place of the branding prefs
cp "$HERE/branding/linebrowser/pref/linebrowser.js" "$BR/pref/firefox-branding.js"
# the Legacy edition adds its settings for old computers (fewer disk writes, unload tabs sooner)
[ "$EDITION" = legacy ] && cat "$HERE/branding/linebrowser/pref/legacy.js" >> "$BR/pref/firefox-branding.js"
cp "$HERE/branding/linebrowser/branding.nsi" "$BR/branding.nsi"
sh "$HERE/scripts/render-artwork.sh" "$HERE/branding/source" "$BR"
# the fox illustrations ("Kit") become Line pictures
python3 -I "$HERE/scripts/replace-mascots.py" "$SRC"
# the installer .exe gets its icon from a prebuilt 7-Zip stub with the Firefox logo
for sfx in "$SRC"/other-licenses/7zstub/firefox/7zSD.*.sfx; do
    python3 -I "$HERE/scripts/replace-pe-icon.py" "$sfx" "$BR/firefox.ico"
    # ... and "Firefox, Mozilla, 18.05" in its details: Line Browser and its version
    python3 -I "$HERE/scripts/replace-pe-version.py" "$sfx" "$LINEBROWSER_VERSION"
done
cp "$BR/firefox.ico" "$SRC/other-licenses/7zstub/firefox/setup.ico"

# --------------------------------------------------------------- 2. version
# Gecko keeps its own version (e.g. 153.9.0 ESR): add-ons, websites and Firefox's own feature
# checks compare it. The Line Browser version comes from distribution.ini
# (About dialog) and from the update feed (displayVersion).
say "Version: Line Browser $LINEBROWSER_VERSION (Gecko $gecko)"

# ---------------------------------------------------------------- 3. updates
say "Updates: $UPDATE_BASE_URL"
# Static feed on GitHub Pages: <base>/<channel>/<OS_ABI>/update.xml
sed -i "s|^URL=https://@MOZ_APPUPDATE_HOST@/update/6/.*|URL=$UPDATE_BASE_URL/%CHANNEL%/%BUILD_TARGET%/update.xml|" \
    "$SRC/build/application.ini.in"
grep -q "^URL=$UPDATE_BASE_URL/" "$SRC/build/application.ini.in" || { echo "update URL not patched" >&2; exit 1; }
# Only MARs signed with the Line Browser update key are installed
U="$SRC/toolkit/mozapps/update/updater"
for f in release_primary release_secondary nightly_aurora_level3_primary nightly_aurora_level3_secondary dep1 dep2; do
    cp "$HERE/update-keys/linebrowser_primary.der" "$U/$f.der"
done
cp "$HERE/update-keys/linebrowser_secondary.der" "$U/release_secondary.der"

# ------------------------------------------------------------- 4. Line code
say "Line Browser module and patches"
mkdir -p "$SRC/browser/components/linebrowser"
cp -r "$HERE/components/." "$SRC/browser/components/linebrowser/"
# Line Dark / Line Light themes (registered by line-source-changes.py)
cp -r "$HERE/themes/line-dark" "$HERE/themes/line-light" "$SRC/browser/themes/addons/"
for p in "$HERE"/patches/*.patch; do
    [ -e "$p" ] || continue
    echo "   $(basename "$p")"
    patch -d "$SRC" -p1 --no-backup-if-mismatch -s < "$p"
done
# LineOS wallpapers for the new tab page (153; Gecko 115 has no wallpapers)
NT="$SRC/browser/extensions/newtab/data/content/assets"
[ ! -d "$NT" ] || cp "$HERE"/wallpapers/lineos-wallpaper-*.jpg "$NT/"
# text changes that survive Firefox moving lines around (names, links, colours)
python3 -I "$HERE/scripts/line-source-changes.py" "$SRC"

# ---------------------------------------------------------- 5. distribution
# <install>/distribution: distribution.ini (Line Browser version in About) and the
# pre-installed add-ons, installed into every new profile.
say "Distribution: distribution.ini and pre-installed add-ons"
D="$SRC/browser/components/linebrowser/distribution"
mkdir -p "$D/extensions"
sed "s/@LINEBROWSER_VERSION@/$LINEBROWSER_VERSION/g; s/@FIREFOX_VERSION@/$gecko/g; s/@EDITION@/$EDITION/g; s/@EDITION_ABOUT@/$EDITION_ABOUT/g" \
    "$HERE/distribution/distribution.ini" > "$D/distribution.ini"
sh "$HERE/scripts/fetch-addons.sh" "$HERE/distribution/addons.txt" "$D/extensions"
( cd "$D" && {
    echo '# Generated by Line Browser prepare.sh'
    echo 'DIST_SUBDIR = ""'
    echo 'FINAL_TARGET_FILES.distribution += ["distribution.ini"]'
    printf 'FINAL_TARGET_FILES.distribution.extensions += [\n'
    for x in extensions/*.xpi; do printf '    "%s",\n' "$x"; done
    printf ']\n'
  } > moz.build )

# ------------------------------------------------------- 5b. Line languages
# Mozilla's language packs say "Firefox"; Line's brand files for each language of
# the setup (distribution/locales.txt) are registered ahead of them at startup.
say "Line brand strings for every setup language"
L="$SRC/browser/components/linebrowser/l10n"
rm -rf "$L" && mkdir -p "$L"
codes=$(grep -v '^#' "$HERE/distribution/locales.txt" | cut -f1 | grep -v '^en-US$' | grep .)
{
    echo '# Generated by Line Browser prepare.sh'
    echo 'browser.jar:'
    echo '% resource linebrowser-l10n %content/linebrowser-l10n/'
    echo '  content/browser/linebrowser/locales.json (locales.json)'
    for c in $codes; do
        mkdir -p "$L/$c/branding" "$L/$c/toolkit/branding"
        cp "$BR/locales/en-US/brand.ftl" "$L/$c/branding/brand.ftl"
        cp "$SRC/toolkit/locales/en-US/toolkit/branding/brandings.ftl" "$L/$c/toolkit/branding/brandings.ftl"
        echo "  content/linebrowser-l10n/$c/branding/brand.ftl ($c/branding/brand.ftl)"
        echo "  content/linebrowser-l10n/$c/toolkit/branding/brandings.ftl ($c/toolkit/branding/brandings.ftl)"
    done
} > "$L/jar.mn"
printf '# Generated by Line Browser prepare.sh\nJAR_MANIFESTS += ["jar.mn"]\n' > "$L/moz.build"
python3 -I -c '
import json, sys
rows = [l.rstrip("\n").split("\t") for l in open(sys.argv[1], encoding="utf-8") if l.strip() and not l.startswith("#")]
json.dump([{"code": c, "name": n, "english": e} for c, n, e in rows], open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
' "$HERE/distribution/locales.txt" "$L/locales.json"
printf '\n// Languages that get Line brand strings (generated by prepare.sh)\npref("linebrowser.l10n.brandLocales", "%s");\n' \
    "$(echo $codes | tr ' ' ',')" >> "$BR/pref/firefox-branding.js"

# -------------------------------------------------------------- 6. mozconfigs
mkdir -p "$SRC/linebrowser-mozconfigs"
cp "$HERE/mozconfigs/"* "$SRC/linebrowser-mozconfigs/"

touch "$SRC/.linebrowser-prepared"
say "Done: $SRC is Line Browser $LINEBROWSER_VERSION"
