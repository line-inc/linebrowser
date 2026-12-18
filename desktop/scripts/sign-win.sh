#!/bin/sh
# Line Browser - Authenticode-sign Windows files as Line Inc. (in place).
#   sign-win.sh FILE...
# Needs osslsigncode and a code-signing certificate:
#   LINEBROWSER_SIGN_PFX       path of the .pfx/.p12 (certificate + private key)
#   LINEBROWSER_SIGN_PASSWORD  its password
# Without a certificate trusted by Windows (bought from a certificate authority,
# or free for open-source projects from SignPath Foundation), Windows still shows
# "Unknown publisher"; see desktop/README.md.
set -eu
: "${LINEBROWSER_SIGN_PFX:?no certificate}"
for f in "$@"; do
    osslsigncode sign -pkcs12 "$LINEBROWSER_SIGN_PFX" -pass "${LINEBROWSER_SIGN_PASSWORD:-}" \
        -n "Line Browser" -i "https://lineinc.ro" -h sha256 \
        -ts http://timestamp.digicert.com -in "$f" -out "$f.signed" >/dev/null
    mv "$f.signed" "$f"
    echo "   signed $(basename "$f")"
done
