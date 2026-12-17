# Line Browser Privacy Policy

*Line Inc. — https://lineinc.ro — last updated 13 December 2026*

This policy covers **Line Browser for Windows and Linux** (the desktop browser in
this repository). The Android and iOS apps are described on their own branches.

## The short version

Line Inc. does not collect or sell any personal data from Line Browser. There is
no telemetry, no usage statistics, no crash reports and no advertising IDs.
Everything Line Browser keeps (history, bookmarks, passwords, settings, Line Tools
settings) stays in your profile on your computer, unless you choose to sign in to
a **Line account** (below), which syncs a few settings — never your browsing.

## What Line Browser connects to

Line Browser only connects to:

| Service | When | What is sent |
|---|---|---|
| The websites you open and the search engine you choose (DuckDuckGo by default) | When you browse or search | What any browser sends: your requests, IP address, cookies of that site |
| GitHub (github.com, raw.githubusercontent.com) | Every 12 hours, and when you check for updates | A request for the update list for your system; then the update file |
| Google Safe Browsing | In the background | Partial hashes of addresses, so dangerous sites can be checked on your computer |
| Mozilla (firefox.settings.services.mozilla.com and others) | In the background | Requests for tracking-protection, certificate-revocation and cookie-banner lists |
| addons.mozilla.org | When you install an add-on, and to update add-ons | The add-on request |
| archive.mozilla.org | Only when you choose a language other than English in the Line setup | The language pack download |
| detectportal.firefox.com | When you connect to a network | A check for Wi-Fi login pages |
| Mozilla accounts and Sync | Only if you sign in to a Mozilla account | Your encrypted bookmarks, passwords, tabs and settings (end-to-end encrypted by Mozilla) |
| lineinc.ro (Line account) | Only if you sign in from about:line or the Line setup: then at start-up, every 30 minutes and after a synced setting changes | Your account token and the synced settings: theme, default search engine, layout and privacy switches. Never bookmarks, passwords, history or the pages you visit |
| A proxy or Tor | Only if you turn it on in the Line setup or about:line | All your browsing goes through it |

These services are run by their owners under their own privacy policies
(GitHub, Google, Mozilla). Line Inc. receives none of this data, except the Line
account sync you turn on yourself; what the Line account stores and how to delete
it is explained at https://lineinc.ro/privacy.html. Signing out (about:line) removes
the account token from your computer and from lineinc.ro.

## Your data and how to delete it

- **Burn Data** (Line Tools button, `Alt+Shift+B`, or about:line) deletes history,
  cookies, site data, cache, form data and downloads, and closes every tab.
- **Clear data when Line closes** (Line setup or about:line) does it every time you exit.
- Settings → Privacy & Security → *Clear browsing data* deletes chosen data.
- Uninstalling Line Browser and deleting its profile folder removes everything.

## Children

Line Browser does not collect data from anyone, including children.

## Changes and contact

Changes to this policy are published in this file (its history is on GitHub).
Questions: https://lineinc.ro → Contact, or contact@lineinc.ro.
