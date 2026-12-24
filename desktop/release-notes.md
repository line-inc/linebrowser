**Line Browser @VERSION@** for Windows, Linux, Android and iOS, by Line Inc.

Built on the **Gecko engine by Mozilla**: Mozilla Gecko on Windows and Linux (the Extended Support Release, which gets Mozilla's security fixes) and **Mozilla GeckoView** on Android. On iPhone and iPad, Line Browser uses Apple WebKit, which Apple requires on iOS.

### New in 1.0.6
- **Cookie Shield**: cookie banners are refused automatically on first load, so the page stays quiet. Recognises the common frameworks (OneTrust, CookieBot, Didomi, Quantcast / TCF v2, Usercentrics, Osano, Sourcepoint, Iubenda, Complianz) and, if none is in the page, scans for a "Reject all", "Refuză", "Only necessary" button in your language. The site can be kept out of this in the Line Tools popup, like the other shields. Nothing is sent anywhere; the decision is made on your computer.
- **Weekly privacy report** in the Line Tools popup: how many cookie banners were refused and how many risky pages Line Guard caught in the past 7 days, on this profile. Counters reset every Monday and never leave your computer.
- **Open page in Wayback Machine**: right-click a page or a link and pick "Open page in Wayback Machine" to see it at archive.org — for pages that are gone or that changed.
- Line Tools bumped to 1.3.0 for Cookie Shield, the weekly report and the Wayback Machine right-click.
- Fix carried from 1.0.5: the update feed is now rebuilt for every platform on each release.

### New in 1.0.5
- **A new look of our own**: the page is a rounded card, tabs are soft capsules, the address bar sits in the middle, Line draws its own icons, and Dash opens the menu on the left. Prefer straight toolbars? Pick "Classic" in the setup or in about:line.
- **Line Home** in new tabs: clock, search with the engine's logo, your sites, recently closed tabs, a to-do list, notes, a focus timer and LineOS wallpapers or your own picture. Everything stays on your computer.
- **Settings and Add-ons redesigned**: Dash's green band with the title and the search, categories with Line's icons, switches instead of checkboxes. The main menu starts with six big buttons.
- **Line Guard**: a warning when a site only looks like your bank, a courier or a big service; a page cannot secretly put a command in your clipboard; programs that pretend to be documents (`invoice.pdf.exe`) are stopped. It works on your computer and sends nothing.
- **Simple view**: big text and only the buttons you need, for parents and grandparents.
- **Daily time limit** for the sites you choose, from 15 minutes to 2 hours.
- **Line Bar** (`Alt+L`): one box that finds open tabs, bookmarks, history and every action of the browser.
- **Line Tools 1.2**: hide any part of a page, easy reading, read aloud, a note for each site, loop / louder / save a frame for videos, tab tools (close doubles, sort, mute the others, copy all links, save for later), hide YouTube Shorts, warm screen, forget one site.
- **More add-ons to pick from** in about:line, installed with one click.
- **Fixed: the search engines in the setup now show their logos**; Brave Search, Startpage, Ecosia and Qwant have theirs too.
- The first start asks you to accept the Terms of use and the Privacy policy.
- Sums and unit conversion in the address bar.
- The account button and the menu now open your Line account. If you already sync with a Mozilla account, it keeps working.
- Default bookmarks no longer carry Mozilla icons.
- **Line account sync now covers everything in about:line**: accent colour, tab shape, corners, page zoom, the new tab wallpaper and the quick settings follow you to your other computers, together with the theme, search engine, layout and privacy settings.
- A browser signed out on lineinc.ro (or after a password change) notices it as soon as you open about:line or Settings.
- The devices list on lineinc.ro shows each computer's name, so two computers are easy to tell apart.
- **Profile picture in about:line**: pick a Line picture or one of your own; it is the same on lineinc.ro, Line Community and LineOS. about:line also shows whether 2-step verification is on, and links to Line Support and Line Community.
- **The Windows installer now shows the License Agreement** after the Welcome page: read the terms, select "I accept" and Next turns on.
- **Fixed: on a clean Windows the browser did not start** ("MSVCP140.dll is missing"), in both editions. The Microsoft files it needs are now part of Line Browser. If 1.0.4 does not start on your computer, install this version over it.
- Windows now lists Line Inc. as the publisher of the installed program.
- Fixed: Line Browser 1.0.4 could offer itself as an update, and a newer build could go back to an older release.

### Download
| | |
|---|---|
| **Windows 10 and 11** (64-bit) | `LineBrowser-@VERSION@-Setup-x64.exe` (installer) or `linebrowser-@VERSION@-windows-x64.zip` (portable) |
| **Windows 7, 8 and 8.1** (Legacy edition) | `LineBrowser-@VERSION@-Legacy-Setup-x86.exe` (installer, runs on 32-bit and 64-bit Windows) or `linebrowser-@VERSION@-legacy-windows-x86.zip` |
| **Linux** (x86_64) | `curl -fsSL https://line-inc.github.io/linebrowser/install.sh \| sh`, or `linebrowser-@VERSION@-linux-x86_64.tar.xz` (extract and run `linebrowser/linebrowser`) |
| **LineOS Lite** (Alpine Linux, x86_64 and x86) | `linebrowser-@VERSION@-r0-alpine-v3.25-x86_64.apk` and `linebrowser-@VERSION@-r0-alpine-v3.25-x86.apk` (LineOS Lite installs and updates them by itself) |
| **Android** 8.0 and newer | `linebrowser-@VERSION@-android.apk` |
| **iPhone and iPad** (iOS 16 and newer) | `LineBrowser-@VERSION@-iOS.ipa` (unsigned: install it with AltStore or Sideloadly) |

Download page: https://line-inc.github.io/linebrowser/

### Updates
Line Browser for Windows, Linux and Android updates itself: it checks every 12 hours (on the desktop, Menu › Help › About Line Browser checks now). The desktop browser reads its update feed from https://line-inc.github.io/linebrowser/update and installs only updates signed with the Line Browser key.

### What you get on Windows and Linux
- **Line Shield** (uBlock Origin) pre-installed: no ads, trackers or malware sites
- **Private by default**: no telemetry, no studies, no sponsored content; strict tracking protection, HTTPS-only, Global Privacy Control
- **Line setup** on first start: language, theme, search engine, layout, privacy (Tor or proxy), add-ons, updates
- **Dash**, the Line mascot, and **about:line** with colours, tab shapes and every Line feature
- **Line Home**, **Line Bar** (`Alt+L`) and **Line Tools**: Burn Data, hide parts of a page, easy reading, notes, video and tab tools, links without trackers, Universal Copy, AI-overview blocker
- **Line Guard** against fake sites, hidden commands and fake documents, **Simple view** and a daily time limit for the sites you choose
- **Line account** (optional): your settings follow you to every computer
- Split view, tab groups, tab notes, vertical tabs and the sidebar, offline page translation, picture-in-picture
- Every add-on from addons.mozilla.org works
- **Legacy edition** for Windows 7, 8 and 8.1, set up for older, slower computers

`SHA256SUMS` lists the checksums of the files. `*.complete.mar` are the update files the desktop browser downloads by itself.

Firefox is a trademark of the Mozilla Foundation. Line Browser is not made or endorsed by Mozilla.
