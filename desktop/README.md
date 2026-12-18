# Line Browser for Windows and Linux — how it is made

Line Browser desktop is the Firefox source code (the Gecko engine) plus the files in
this folder. Nothing of Firefox is forked into this repository: every build downloads
the official Firefox source release, checks its SHA-512 and applies Line's changes.

```
desktop/
├── version.env              Line Browser version, Firefox version + checksum, update feed URL
├── branding/
│   ├── source/              the Line logo as SVG (icons, tiles, installer pictures come from it)
│   └── linebrowser/         names (brand.ftl), default settings (pref/linebrowser.js),
│                            Windows installer names (branding.nsi), About dialog colours
├── components/              LineBrowser.sys.mjs (startup, first run, "what's new", languages),
│   ├── content/             about:linesetup (setup wizard) and about:line
│   └── tools/               Line Tools, the built-in add-on (Burn Data, clean links, ...)
├── themes/                  Line Dark and Line Light
├── patches/                 the one change made as a patch (Windows file details)
├── distribution/            distribution.ini (version in About) and the pre-installed add-ons
├── update-keys/             public keys of the update signature
├── mozconfigs/              build options: common, linux64, win64, legacy-win64, legacy-win32
├── docker/Dockerfile        the build environment (Ubuntu 24.04 + Rust)
├── scripts/
│   ├── prepare.sh           Firefox source  →  Line Browser source (main or legacy edition)
│   ├── line-source-changes.py   the changes to Firefox's files, found by their text (so
│   │                        they survive Firefox updates); green colours, Line pages, themes
│   ├── replace-mascots.py   replaces every fox picture with Line art
│   ├── replace-pe-icon.py   Line icon in the installer's self-extractor
│   ├── sign-win.sh          Authenticode signature "Line Inc." (needs a certificate)
│   ├── render-artwork.sh    draws all pictures from the SVG logo
│   ├── fetch-addons.sh      downloads the pre-installed add-ons from addons.mozilla.org
│   ├── build.sh             configure, build, package (and the Windows installer)
│   └── make-update.sh       signed update (MAR) and update.xml for a package
├── install.sh               the Linux terminal installer (curl ... | sh)
├── release-notes.md         text of every GitHub release
└── update/release/…         the update feed (written by the release workflow)
```

## What is different from Firefox

| | Firefox | Line Browser |
|---|---|---|
| Name, icons, installer | Firefox | Line Browser, Line logo, Line Inc. |
| Telemetry, studies, crash reports | on | **off** (and not compiled in) |
| Sponsored tiles, stories, Mozilla promotions | on | **off** |
| Ad blocker | — | **Line Shield** (uBlock Origin) pre-installed |
| Search | Google | **DuckDuckGo** |
| Tracking protection | standard | **strict**, HTTPS-only, Global Privacy Control |
| Split view, tab groups, tab notes, compact mode | some hidden | **all on** |
| Session | new session | **restores the last session** |
| Updates | Mozilla's servers | GitHub releases, **signed with the Line Browser key** |
| Profile | `~/.mozilla/firefox` | `~/.linebrowser`, `%APPDATA%\LineBrowser` |

| Look | Firefox colours, fox art, onboarding | **green**, Line art, **Line setup** |
| Version shown | Firefox version | **Line Browser version** (1.0, 1.1, …) |

The browser keeps Firefox's add-on ID and Gecko version, so every add-on and every
website works exactly as in Firefox. Every setting can still be changed by the user.

## Editions

| Edition | Windows | Gecko | Update feed |
|---|---|---|---|
| main | 10, 11 (and Linux) | Firefox ESR (`FIREFOX_VERSION`) | `update/release/…` |
| Legacy | 7 SP1, 8, 8.1 | Firefox 115 ESR (`LEGACY_FIREFOX_VERSION`), the last that runs there | `update/legacy/release/…` |

The Legacy edition has its own update channel, so a Windows 7 PC is never offered the
main edition. Mozilla's 115 ESR still gets security fixes, but its end is announced by
Mozilla; Windows Vista cannot be supported (no Gecko version since 2017 runs there).

## Digital signature (Windows)

`scripts/sign-win.sh` signs every `.exe`/`.dll` and the installer as **Line Inc.** when
the repository secrets `LINEBROWSER_WIN_CERT_PFX` (the `.pfx` file, base64) and
`LINEBROWSER_WIN_CERT_PASSWORD` are set. Windows only trusts certificates from a
certificate authority (an OV/EV code-signing certificate for Line Inc., or the free
[SignPath Foundation](https://signpath.org) programme for open-source projects); with a
self-made certificate SmartScreen still shows "Unknown publisher".

## Updates

Made like Line Browser for Android: GitHub releases are the source of truth.

1. A release is the tag `vX.Y.Z`, one release per version for every platform (Windows,
   Linux, the Legacy edition, the Android `.apk` and the iOS `.ipa`). It is the
   repository's "latest" release, which the Android app checks.
2. The release workflow builds the desktop platforms, makes a complete update (MAR) for
   each, signs it with the Line Browser key and verifies the signature, attaches everything
   to the release, and commits `desktop/update/release/<platform>/update.xml` to `main`.
3. The **Pages** workflow publishes `desktop/update` at
   `https://line-inc.github.io/linebrowser/update/…` (with the download page and
   `install.sh`). Installed browsers read that feed every 12 hours, download the MAR from
   the release, check its SHA-512 and signature, and install it on the next start.
   After the update, the release notes open once in a background tab.

The browser shows the Line Browser version everywhere (About, Settings, about:line,
about:support, Windows "Apps & features"); Gecko keeps its own version inside, because
add-ons, websites and the updater compare it.

## Making a release

1. Change `LINEBROWSER_VERSION` in `version.env` (and `FIREFOX_VERSION` +
   `FIREFOX_SHA512` for a new Firefox release; the patches may need refreshing).
2. Commit, then tag and push: `git tag v1.0.5 && git push origin v1.0.5`.
3. The **Desktop** workflow does the rest (about 3–5 hours), then **Pages** publishes the feed.

The repository secret `LINEBROWSER_MAR_KEY` must hold the private update key (PEM).

## Building it yourself

Needs Docker, ~40 GB of disk, 8 GB of RAM (16 GB is better) and a few hours.

```sh
v=$(. desktop/version.env; echo $FIREFOX_VERSION)      # Legacy: $LEGACY_FIREFOX_VERSION
curl -LO https://archive.mozilla.org/pub/firefox/releases/$v/source/firefox-$v.source.tar.xz
mkdir src && tar -xJf firefox-$v.source.tar.xz -C src --strip-components=1
docker build -t linebrowser-build desktop/docker
docker run --rm -v $PWD/src:/src -v $PWD/desktop:/desktop:ro linebrowser-build \
    sh /desktop/scripts/prepare.sh /src            # Legacy: prepare.sh /src legacy
docker run --rm -v $PWD/src:/src -v $HOME/.mozbuild:/home/builder/.mozbuild \
    -v $PWD/desktop:/desktop:ro linebrowser-build sh /desktop/scripts/build.sh /src linux64
```

Use `win64` instead of `linux64` for Windows (cross-compiled on Linux), and
`legacy-win64` / `legacy-win32` for the Legacy edition. The packages are in
`src/obj-linebrowser-<platform>/dist/`.

---

Line Browser is based on Firefox, © Mozilla Foundation and contributors, under the
Mozilla Public License 2.0. Firefox is a trademark of the Mozilla Foundation; Line
Browser is not made or endorsed by Mozilla.
