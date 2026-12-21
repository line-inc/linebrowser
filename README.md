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

Download page: **https://line-inc.github.io/linebrowser/** · every file is in the
[latest release](https://github.com/line-inc/linebrowser/releases/latest).

| Platform | Engine | Get it |
|---|---|---|
| **Windows 10/11** (64-bit) | Mozilla Gecko | `LineBrowser-*-Setup-x64.exe` |
| **Windows 7, 8, 8.1** | Mozilla Gecko (Legacy edition) | `LineBrowser-*-Legacy-Setup-x86.exe` (32-bit, runs on 64-bit Windows too) |
| **Linux** (x86_64) | Mozilla Gecko | the command below, or `linebrowser-*-linux-x86_64.tar.xz` |
| **Android** 8.0+ | Mozilla GeckoView | `linebrowser-*-android.apk` |
| **iOS** 16+ | Apple WebKit (required by Apple on iOS) | `LineBrowser-*-iOS.ipa` (unsigned, for AltStore or Sideloadly) |

**Linux, in a terminal** (installs for your user, no root; `sh -s -- --system` installs
for everyone in `/opt`, `sh -s -- --uninstall` removes it):

```sh
curl -fsSL https://line-inc.github.io/linebrowser/install.sh | sh
```

Line Browser for Windows, Linux and Android updates itself: it checks for a new
version every 12 hours. The desktop browser reads its update feed from GitHub Pages
(`line-inc.github.io/linebrowser/update`); the Android app reads the latest release.

## 🆕 New look and features

Pictures from the next version, now in testing.

<table>
  <tr>
    <td align="center" width="50%"><img src="desktop/screenshots/new/line-guard-fake.png" alt="Line Guard: a fake courier page" /><br/><sub><b>Line Guard: a fake courier page</b></sub></td>
    <td align="center" width="50%"><img src="desktop/screenshots/new/line-guard-reported.png" alt="Line Guard: a page people reported" /><br/><sub><b>Line Guard: a page people reported</b></sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="desktop/screenshots/new/line-guard-command.png" alt="Line Guard: a hidden command" /><br/><sub><b>Line Guard: a hidden command</b></sub></td>
    <td align="center" width="50%"><img src="desktop/screenshots/new/focus.png" alt="Focus: 25 minutes without distractions" /><br/><sub><b>Focus: 25 minutes without distractions</b></sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="desktop/screenshots/new/simple-mode.png" alt="Simple mode: big text and buttons" /><br/><sub><b>Simple mode: big text and buttons</b></sub></td>
    <td align="center" width="50%"><img src="desktop/screenshots/new/send-to-phone.png" alt="Line Tools: send the page to the phone" /><br/><sub><b>Line Tools: send the page to the phone</b></sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="desktop/screenshots/new/settings.png" alt="Settings with Dash" /><br/><sub><b>Settings with Dash</b></sub></td>
    <td align="center" width="50%"><img src="desktop/screenshots/new/privacy.png" alt="Privacy and security" /><br/><sub><b>Privacy and security</b></sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="desktop/screenshots/new/addons.png" alt="Add-ons" /><br/><sub><b>Add-ons</b></sub></td>
    <td align="center" width="50%"><img src="desktop/screenshots/new/error-page.png" alt="Error pages with Dash" /><br/><sub><b>Error pages with Dash</b></sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="desktop/screenshots/new/about-line.png" alt="about:line: colours and look" /><br/><sub><b>about:line: colours and look</b></sub></td>
  </tr>
</table>

## 🌿 Branches

| Branch | What is in it |
|---|---|
| [`main`](https://github.com/line-inc/linebrowser/tree/main) | This page and **Line Browser for Windows and Linux** ([`desktop/`](desktop/)) |
| [`android`](https://github.com/line-inc/linebrowser/tree/android) | Line Browser for **Android** (Kotlin, Jetpack Compose, GeckoView) |
| [`iOS`](https://github.com/line-inc/linebrowser/tree/iOS) | Line Browser for **iOS** (SwiftUI, WebKit) |

The earlier desktop launchers are kept as the tags `archive/windows-launcher` and
`archive/desktop-launcher`.

## 🖥️ Line Browser for Windows and Linux

A full desktop browser built on **Mozilla Gecko**, the engine of Firefox (the Extended
Support Release, the long-term version that gets Mozilla's security fixes), with Line's
look, Line's features and its own updates — and nothing sent to anyone. Line Browser
shows its own version number (1.0.5), not the Gecko one.

- 🚀 **Line setup** on first start, like the Android app: language, theme, search engine,
  layout, privacy (with Tor or a proxy), recommended add-ons, updates, import
- 🟢 **The Line look**: the page is a card, tabs are capsules, Dash opens the menu; **Line Dark** and
  **Line Light** themes, or a classic look if you prefer it
- 🏠 **Line Home** in new tabs: search, your sites, to-do list, notes, focus timer, wallpapers
- ⌨️ **Line Bar** (`Alt+L`): finds tabs, bookmarks, history and every action
- 🧰 **Line Tools**: Line Guard (fake sites, hidden commands, fake documents), daily time limits, Burn Data (`Alt+Shift+B`), copy links without trackers, Universal
  Copy on sites that block it, hide AI overviews and YouTube Shorts, hide any part of a page,
  dark pages, easy reading, read aloud, notes for a site, video tools, tab tools
- ⚙️ **about:line**: every Line feature and quick switch on one page
- 👤 **Line account** (optional): theme, search engine, layout and privacy settings follow
  you to every computer; bookmarks, passwords and history are never sent to Line Inc.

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
| ![Line setup on the first start](desktop/screenshots/linux-setup.png) | ![New tab](desktop/screenshots/linux-new-tab.png) |
| ![about:line with the Line account](desktop/screenshots/linux-account.png) | ![Settings](desktop/screenshots/linux-settings.png) |
| ![Private window](desktop/screenshots/linux-private.png) | ![About Line Browser](desktop/screenshots/linux-about.png) |

How it is built, and how to build it yourself: [`desktop/README.md`](desktop/README.md).

## 🔒 Privacy

Line Browser for Windows and Linux sends **nothing** to Line Inc. unless you sign in to a
Line account: no telemetry, no usage statistics, no crash reports, no studies. It only connects to:

- the websites you open, and the search engine you choose (DuckDuckGo by default);
- GitHub, every 12 hours, to check for Line Browser updates (`update.xml` on
  line-inc.github.io, then the update file itself when there is one);
- the services the Gecko engine uses to keep you safe and up to date: Google Safe
  Browsing (lists of dangerous sites, checked on your computer), Mozilla's servers for
  tracking-protection and certificate lists, add-on updates from addons.mozilla.org and
  the network check for Wi-Fi login pages;
- Mozilla's servers for Sync, only if you sign in to a Mozilla account;
- lineinc.ro, only if you sign in to a Line account (it syncs theme, search engine,
  layout and privacy switches — never bookmarks, passwords or history).

Full details: [Privacy Policy](PRIVACY.md) · [Terms of Use](TERMS.md)

## 📜 License

Line Browser for Windows and Linux is built on Mozilla Gecko (Firefox), © Mozilla, and
Line Browser for Android on Mozilla GeckoView, under the
[Mozilla Public License 2.0](https://www.mozilla.org/MPL/2.0/); Line's changes in
[`desktop/`](desktop/) are under the MPL 2.0 as well. Line Browser is not made or
endorsed by Mozilla. The mobile apps are under the license in their branches.
