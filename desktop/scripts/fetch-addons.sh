#!/bin/sh
# Line Browser - download the pre-installed add-ons listed in addons.txt
#   fetch-addons.sh addons.txt OUTDIR   ->   OUTDIR/<add-on ID>.xpi
set -eu
list=$1 out=$2
mkdir -p "$out"
grep -v '^\s*#' "$list" | while read -r id slug; do
    [ -n "$id" ] || continue
    echo "   $slug ($id)"
    curl -fsSL --retry 3 -o "$out/$id.xpi" \
        "https://addons.mozilla.org/firefox/downloads/latest/$slug/latest.xpi"
    # an AMO-signed add-on (zip with META-INF signature), not an error page
    python3 -c "import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); n=z.namelist(); \
assert 'manifest.json' in n and any(x.startswith('META-INF/') for x in n)" "$out/$id.xpi"
done
