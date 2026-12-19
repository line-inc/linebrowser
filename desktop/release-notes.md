**Line Browser @VERSION@** for Windows, Linux, Android and iOS, by Line Inc.

Built on the **Gecko engine by Mozilla**: Mozilla Gecko on Windows and Linux (the Extended Support Release, which gets Mozilla's security fixes) and **Mozilla GeckoView** on Android. On iPhone and iPad, Line Browser uses Apple WebKit, which Apple requires on iOS.

### New in 1.0.5
- **Line account sync now covers everything in about:line**: accent colour, tab shape, corners, page zoom, the new tab wallpaper and the quick settings follow you to your other computers, together with the theme, search engine, layout and privacy settings.
- A browser signed out on lineinc.ro (or after a password change) notices it as soon as you open about:line or Settings.
- The devices list on lineinc.ro shows each computer's name, so two computers are easy to tell apart.
- **Profile picture in about:line**: pick a Line picture or one of your own; it is the same on lineinc.ro, Line Community and LineOS. about:line also shows whether 2-step verification is on, and links to Line Support and Line Community.
- **The Windows installer now shows the License Agreement** after the Welcome page: read the terms, select "I accept" and Next turns on.
- Fixed: Line Browser 1.0.4 could offer itself as an update.

### Download
| | |
|---|---|
| **Windows 10 and 11** (64-bit) | `LineBrowser-@VERSION@-Setup-x64.exe` (installer) or `linebrowser-@VERSION@-windows-x64.zip` (portable) |
| **Windows 7, 8 and 8.1** (Legacy edition) | `LineBrowser-@VERSION@-Legacy-Setup-x86.exe` (installer, runs on 32-bit and 64-bit Windows) or `linebrowser-@VERSION@-legacy-windows-x86.zip` |
| **Linux** (x86_64) | `curl -fsSL https://line-inc.github.io/linebrowser/install.sh \| sh`, or `linebrowser-@VERSION@-linux-x86_64.tar.xz` (extract and run `linebrowser/linebrowser`) |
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
- **Line Tools**: Burn Data, links without trackers, Universal Copy, AI-overview blocker, video speed keys
- **Line account** (optional): your settings follow you to every computer
- Split view, tab groups, tab notes, vertical tabs and the sidebar, offline page translation, picture-in-picture
- Every add-on from addons.mozilla.org works
- **Legacy edition** for Windows 7, 8 and 8.1, set up for older, slower computers

`SHA256SUMS` lists the checksums of the files. `*.complete.mar` are the update files the desktop browser downloads by itself.

Firefox is a trademark of the Mozilla Foundation. Line Browser is not made or endorsed by Mozilla.
