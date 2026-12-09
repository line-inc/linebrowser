# 🟢 Line Browser

<p align="center">
  <img src="logo.png" width="128" height="128" alt="Line Browser logo" />
</p>

<p align="center">
  <b>A fast, private web browser by Line Inc. — for Windows, Linux, Android and iOS.</b>
</p>

<p align="center">
  <a href="https://lineinc.ro"><img src="https://img.shields.io/badge/Website-lineinc.ro-00E676?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Website" /></a>
  <a href="https://discord.gg/w4F7QAuHBf"><img src="https://img.shields.io/badge/Discord-Join%20Community-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord" /></a>
  <a href="https://github.com/line-inc/linebrowser/releases"><img src="https://img.shields.io/badge/Download-Releases-39c653?style=for-the-badge&logo=github&logoColor=white" alt="Releases" /></a>
</p>

---

## ⬇️ Download

| Platform | Engine | Get it |
|---|---|---|
| **Windows 10/11** (64-bit) | Gecko | `LineBrowser-*-Setup-x64.exe` from the [desktop releases](https://github.com/line-inc/linebrowser/releases?q=desktop-v&expanded=true) |
| **Linux** (x86_64) | Gecko | `linebrowser-*-linux-x86_64.tar.xz` from the [desktop releases](https://github.com/line-inc/linebrowser/releases?q=desktop-v&expanded=true) |
| **Android** 8.0+ | GeckoView | `.apk` from the [latest release](https://github.com/line-inc/linebrowser/releases/latest) |
| **iOS** | WebKit | `.ipa` from the [releases](https://github.com/line-inc/linebrowser/releases) |

Every version updates itself: the desktop and Android apps check GitHub for a new
release every 12 hours.

## 🌿 Branches

| Branch | What is in it |
|---|---|
| [`main`](https://github.com/line-inc/linebrowser/tree/main) | This page and **Line Browser for Windows and Linux** ([`desktop/`](desktop/)) |
| [`android`](https://github.com/line-inc/linebrowser/tree/android) | Line Browser for **Android** (Kotlin, Jetpack Compose, GeckoView) |
| [`ios`](https://github.com/line-inc/linebrowser/tree/ios) | Line Browser for **iOS** (SwiftUI) |

The earlier desktop launchers are kept as the tags `archive/windows-launcher` and
`archive/desktop-launcher`.

## 🖥️ Line Browser for Windows and Linux

A full desktop browser built from the Firefox source code (the Gecko engine), with
Line's look, Line's settings and its own updates — and nothing sent to anyone.

- 🛡️ **Line Shield** pre-installed (uBlock Origin): ads, trackers and malware sites blocked
- 🔒 **Private by default**: no telemetry, studies or crash reports; no sponsored
  tiles or stories; strict tracking protection, HTTPS-only mode, Global Privacy Control,
  tracking parameters removed from links
- 🦆 **DuckDuckGo** search
- 🗂️ **Split view**, **tab groups**, **tab notes**, **vertical tabs** and the sidebar,
  tab previews, unload tabs to save memory, restore the last session
- 🌍 **Translations** that run on your computer, **picture-in-picture** for every video
- 🧩 Every add-on from [addons.mozilla.org](https://addons.mozilla.org)
- 🔄 **Updates** signed with the Line Browser key, checked every 12 hours
- Its own profile (`~/.linebrowser`, `%APPDATA%\LineBrowser`): it never touches a Firefox profile

| | |
|---|---|
| ![New tab](desktop/screenshots/linux-new-tab.png) | ![Settings](desktop/screenshots/linux-settings.png) |
| ![About Line Browser](desktop/screenshots/linux-about.png) | ![Private window](desktop/screenshots/linux-private.png) |

How it is built, and how to build it yourself: [`desktop/README.md`](desktop/README.md).

## 🔒 Privacy

Line Browser for Windows and Linux sends **nothing** to Line Inc.: no telemetry, no
usage statistics, no crash reports, no studies. It only connects to:

- the websites you open, and the search engine you choose (DuckDuckGo by default);
- GitHub, every 12 hours, to check for Line Browser updates (`update.xml`, then the
  update file itself when there is one);
- the services the Gecko engine uses to keep you safe and up to date: Google Safe
  Browsing (lists of dangerous sites, checked on your computer), Mozilla's servers for
  tracking-protection and certificate lists, add-on updates from addons.mozilla.org and
  the network check for Wi-Fi login pages;
- Mozilla's servers for Sync, only if you sign in to a Mozilla account.

## 📜 License

Line Browser for Windows and Linux is based on Firefox, © Mozilla, under the
[Mozilla Public License 2.0](https://www.mozilla.org/MPL/2.0/); Line's changes in
[`desktop/`](desktop/) are under the MPL 2.0 as well. Line Browser is not made or
endorsed by Mozilla. The mobile apps are under the license in their branches.
