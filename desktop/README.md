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
├── components/              LineBrowser.sys.mjs: first-run settings, "what's new" after updates
├── patches/                 the few changes to Firefox's own files
├── distribution/            distribution.ini (version in About) and the pre-installed add-ons
├── update-keys/             public keys of the update signature
├── mozconfigs/              build options: common, linux64, win64
├── docker/Dockerfile        the build environment (Ubuntu 24.04 + Rust)
├── scripts/
│   ├── prepare.sh           Firefox source  →  Line Browser source
│   ├── render-artwork.sh    draws all pictures from the SVG logo
│   ├── fetch-addons.sh      downloads the pre-installed add-ons from addons.mozilla.org
│   ├── build.sh             configure, build, package (and the Windows installer)
│   └── make-update.sh       signed update (MAR) and update.xml for a package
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

The browser keeps Firefox's add-on ID and Gecko version, so every add-on and every
website works exactly as in Firefox. Every setting can still be changed by the user.

## Updates

Made like Line Browser for Android: GitHub releases are the source of truth.

1. A release is the tag `desktop-vX.Y.Z` (it never becomes the repository's "latest"
   release — that one is for the Android app).
2. The release workflow builds both platforms, makes a complete update (MAR) for each,
   signs it with the Line Browser key and verifies the signature, attaches everything to
   the release, and commits `desktop/update/release/<platform>/update.xml` to `main`.
3. Installed browsers read that feed every 12 hours
   (`raw.githubusercontent.com/line-inc/linebrowser/main/desktop/update/…`), download the
   MAR from the release, check its SHA-512 and signature, and install it on the next start.
   After the update, the release notes open once in a background tab.

## Making a release

1. Change `LINEBROWSER_VERSION` in `version.env` (and `FIREFOX_VERSION` +
   `FIREFOX_SHA512` for a new Firefox release; the patches may need refreshing).
2. Commit, then tag and push: `git tag desktop-v1.0.1 && git push origin desktop-v1.0.1`.
3. The **Desktop** workflow does the rest (about 3–5 hours).

The repository secret `LINEBROWSER_MAR_KEY` must hold the private update key (PEM).

## Building it yourself

Needs Docker, ~40 GB of disk, 8 GB of RAM (16 GB is better) and a few hours.

```sh
v=$(. desktop/version.env; echo $FIREFOX_VERSION)
curl -LO https://archive.mozilla.org/pub/firefox/releases/$v/source/firefox-$v.source.tar.xz
tar -xJf firefox-$v.source.tar.xz
docker build -t linebrowser-build desktop/docker
docker run --rm -v $PWD/firefox-$v:/src -v $PWD/desktop:/desktop:ro linebrowser-build \
    sh /desktop/scripts/prepare.sh /src
docker run --rm -v $PWD/firefox-$v:/src -v $HOME/.mozbuild:/home/builder/.mozbuild \
    -v $PWD/desktop:/desktop:ro linebrowser-build sh /desktop/scripts/build.sh /src linux64
```

Use `win64` instead of `linux64` for Windows (cross-compiled on Linux). The packages
are in `firefox-$v/obj-linebrowser-<platform>/dist/`.

---

Line Browser is based on Firefox, © Mozilla Foundation and contributors, under the
Mozilla Public License 2.0. Firefox is a trademark of the Mozilla Foundation; Line
Browser is not made or endorsed by Mozilla.
