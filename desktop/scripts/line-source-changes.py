#!/usr/bin/env python3
# Line Browser: text changes to the Firefox source tree.
# Each change names the exact text it replaces and fails loudly when that
# text is missing, so a new Firefox ESR version cannot be built half-branded.
# Works on both ESR trees (153 = main edition, 115 = Legacy edition).
# Usage: python3 -I line-source-changes.py <firefox-source-dir>
import re
import sys
from pathlib import Path

SRC = Path(sys.argv[1])
failed = []

DISCORD = "https://discord.gg/w4F7QAuHBf"
GITHUB = "https://github.com/line-inc/linebrowser"
SITE = "https://lineinc.ro/"


def edit(path, changes, optional=False):
    """changes: list of (regex, replacement). Each regex must match once or
    more unless optional=True. Already-applied changes are skipped."""
    p = SRC / path
    if not p.exists():
        if not optional:
            failed.append(f"{path}: file missing")
        return
    text = p.read_text(encoding="utf-8")
    for pattern, repl, *marker in changes:
        if marker and marker[0] in text:
            continue  # already applied (checked first: the anchor may have moved)
        new, n = re.subn(pattern, repl, text, flags=re.M)
        if n == 0:
            done = marker[0] if marker else repl
            if isinstance(done, str) and "\\" not in done and done in text:
                continue  # already applied
            if not optional:
                failed.append(f"{path}: not found: {pattern[:70]}")
            continue
        text = new
    p.write_text(text, encoding="utf-8")


def append(path, marker, block, optional=False):
    """Add block at the end of a file once (marker = a line inside block)."""
    p = SRC / path
    if not p.exists():
        if not optional:
            failed.append(f"{path}: file missing")
        return
    text = p.read_text(encoding="utf-8")
    if marker not in text:
        p.write_text(text.rstrip("\n") + "\n\n" + block.strip("\n") + "\n", encoding="utf-8")


# 1. Startup module (first run, what's new, Linux menu entry).
edit("browser/components/BrowserGlue.sys.mjs", [
    (r'^([ \t]*)AddonManager: "resource://gre/modules/AddonManager.sys.mjs",\n(?!\s*LineBrowser:)',
     r'\g<0>\1LineBrowser: "resource:///modules/LineBrowser.sys.mjs",\n',
     'LineBrowser: "resource:///modules/LineBrowser.sys.mjs"'),
    (r'^([ \t]*)this\._checkForOldBuildUpdates\(\);\n(?!\s*lazy\.LineBrowser)',
     r'\g<0>\1lazy.LineBrowser.onFirstWindowLoaded(aWindow);\n',
     "lazy.LineBrowser.onFirstWindowLoaded(aWindow);"),
    (r'^([ \t]*)_beforeUIStartup(?:: function BG__beforeUIStartup)?\(\) \{\n',
     r'\g<0>\1  lazy.LineBrowser.beforeUIStartup();\n',
     "lazy.LineBrowser.beforeUIStartup();"),
])
edit("browser/components/moz.build", [
    (r'^([ \t]*)"customizableui",\n(?!\s*"linebrowser")', r'\g<0>\1"linebrowser",\n', '"linebrowser",'),
])

# 2. Product names Mozilla keeps as "Firefox X".
edit("toolkit/locales/en-US/toolkit/branding/brandings.ftl", [
    (r"^-screenshots-brand-name = Firefox Screenshots$", "-screenshots-brand-name = Line Screenshots"),
    (r"^-translations-brand-name = Firefox Translations$", "-translations-brand-name = Line Translations"),
    (r"^-firefox-suggest-brand-name = Firefox Suggest$", "-firefox-suggest-brand-name = Line Suggest"),
    (r"^-firefox-home-brand-name = Firefox Home$", "-firefox-home-brand-name = Line Home"),
    (r"^-firefoxview-brand-name = Firefox View$", "-firefoxview-brand-name = Line View"),
])
edit("toolkit/locales/en-US/toolkit/branding/brandings.ftl", [
    (r"^-firefoxlabs-brand-name = Firefox Labs$", "-firefoxlabs-brand-name = Line Labs"),
], optional=True)  # not in 115

# 3. Default bookmarks.
edit("browser/base/content/default-bookmarks.html", [
    (r'href="https://support\.mozilla\.org/products/firefox"', f'href="{GITHUB}/issues"'),
    (r'href="https://support\.mozilla\.org/kb/customize-firefox[^"]*"', f'href="{GITHUB}"'),
    (r'href="https://www\.mozilla\.org/contribute/[^"]*"', f'href="{SITE}"'),
    (r'href="https://www\.mozilla\.org/about/"', f'href="{DISCORD}"'),
    # no Mozilla or Firefox pictures next to Line links
    (r' icon="@\w+_icon@"', "", "<!-- Line: no icons -->"),
    (r"^#define \w+_icon data:.*\n", "", "<!-- Line: no icons -->"),
    (r"(</title>|</TITLE>)", r"\1<!-- Line: no icons -->", "<!-- Line: no icons -->"),
])
# Welcome to Firefox bookmark (dropped in Firefox 141+, kept for older ESR).
edit("browser/base/content/default-bookmarks.html", [
    (r'href="https://www\.mozilla\.org/firefox/(central/|\?utm)[^"]*"', 'href="https://line-inc.github.io/linebrowser/"'),
], optional=True)
edit("browser/locales/en-US/browser/profile/default-bookmarks.ftl", [
    (r"^default-bookmarks-firefox-heading = Mozilla Firefox$", "default-bookmarks-firefox-heading = Line Browser"),
    (r"^default-bookmarks-firefox-customize = Customize Firefox$", "default-bookmarks-firefox-customize = Line Browser on GitHub"),
    (r"^default-bookmarks-firefox-community = Get Involved$", "default-bookmarks-firefox-community = Line Inc."),
    (r"^default-bookmarks-firefox-about = About Us$", "default-bookmarks-firefox-about = Line Discord"),
])

# 3b. In the Line look the main menu button is on the left: open its panel to the right.
edit("browser/components/customizableui/content/panelUI.js", [
    (r"^( +)await PanelMultiView\.openPopup\(this\.panel, anchor, \{\n",
     r'''\g<0>\1  position: Services.prefs.getStringPref("linebrowser.look", "line") == "line" ? "bottomleft topleft" : "bottomright topright",\n''',
     'getStringPref("linebrowser.look"'),
])

# 4. Green accent everywhere the design system uses the (violet/blue) accent.
#    High-contrast blocks use system colours (AccentColor, ButtonText) and are left alone.
GREEN = {"": "light-dark(#1e7d32, #5ee07a)",
         "-hover": "light-dark(#186a2a, #85ea9b)",
         "-active": "light-dark(#125520, #b0f3be)"}
for suffix, value in GREEN.items():
    edit("toolkit/themes/shared/design-system/dist/tokens-shared.css", [
        (rf"(--color-accent-primary{suffix}:\s*)(?![^;]*(?:AccentColor|ButtonText|SelectedItem|Highlight|#1e7d32|#186a2a|#125520))[^;]*(?:violet|blue|#)[^;]*;",
         rf"\g<1>{value};"),
    ], optional=True)

# 5. About dialog: Line links, Line wording, Line version number.
edit("browser/base/content/aboutDialog.xhtml", [
    (r'href="https://www\.mozilla\.org/\?utm_source=firefox-browser[^"]*"', f'href="{SITE}"'),
    (r'href="https://(?:foundation|donate)\.mozilla\.org/[^"]*"', f'href="{DISCORD}"'),
    (r'href="https://www\.mozilla\.org/contribute/[^"]*"', f'href="{GITHUB}"'),
])
edit("browser/base/content/aboutDialog.xhtml", [
    (r'^( +)Extended Support Release$', r'\1Windows and Linux'),
], optional=True)
edit("browser/locales/en-US/browser/aboutDialog.ftl", [
    (r'^community-exp = .*$',
     'community-exp = <label data-l10n-name="community-exp-mozillaLink">{ -vendor-short-name }</label> builds { -brand-short-name } on the Gecko engine, made by Mozilla and a <label data-l10n-name="community-exp-creditsLink">global community</label>.'),
    (r'^community-2 = .*$',
     'community-2 = { -brand-short-name } is made by <label data-l10n-name="community-mozillaLink">{ -vendor-short-name }</label> on the Gecko engine, made by Mozilla and a <label data-l10n-name="community-creditsLink">global community</label>.'),
    (r'^helpus = .*$',
     'helpus = Join us on <label data-l10n-name="helpus-donateLink">Discord</label> or <label data-l10n-name="helpus-getInvolvedLink">GitHub</label>!'),
    (r'^aboutDialog-version = \{ \$version \} \(\{ \$bits \}-bit\)$',
     'aboutDialog-version = Version { $version } ({ $bits }-bit)'),
])
edit("browser/locales/en-US/browser/aboutDialog.ftl", [
    (r'^helpus-referrals2 = .*$',
     'helpus-referrals2 = Join us on <label data-l10n-name="helpus-donateLink">Discord</label> or <label data-l10n-name="helpus-getInvolvedLink">GitHub</label>, and <label data-l10n-name="helpus-shareFirefoxLink">share { -brand-short-name }</label>!'),
    (r'^bottom-links-terms = Terms of Use$', 'bottom-links-terms = Source Code'),
], optional=True)
edit("browser/base/content/aboutDialog.js", [
    # Show the Line version (1.0.0), not the Gecko version.
    (r'version: AppConstants\.MOZ_APP_VERSION_DISPLAY,',
     'version: Services.prefs.getStringPref("linebrowser.appVersion", AppConstants.MOZ_APP_VERSION_DISPLAY),'),
    # Don't show the internal distribution id line.
    (r'if \(!distroId\.startsWith\("mozilla-"\) \|\| distroAbout\)',
     'if (!distroId.startsWith("mozilla-") && !distroId.startsWith("ro.lineinc."))'),
])

# 6. New tab: bigger Line logo, wordmark at its real proportions (504x100).
NEWTAB_CSS = """
/* Line Browser: logo and wordmark sizes */
.logo-and-wordmark .logo { width: 88px; height: 88px; background-size: 88px; }
.logo-and-wordmark .wordmark { width: 230px; height: 88px; background-size: 230px auto; }
@media (max-width: 609px) {
  .classic-enabled .logo-and-wordmark .logo { width: 64px; height: 64px; background-size: 64px; }
  .classic-enabled .logo-and-wordmark .wordmark { width: 170px; height: 64px; background-size: 170px auto; }
}
"""
NEWTAB_CSS_FILES = [  # 153: newtab is a built-in add-on; 115: browser/components/newtab
    "browser/extensions/newtab/css/activity-stream.css",
    "browser/extensions/newtab/css/nova/activity-stream.css",
    "browser/components/newtab/css/activity-stream-linux.css",
    "browser/components/newtab/css/activity-stream-windows.css",
    "browser/components/newtab/css/activity-stream-mac.css",
]
if not any((SRC / css).exists() for css in NEWTAB_CSS_FILES):
    failed.append("new tab stylesheet not found")
for css in NEWTAB_CSS_FILES:
    append(css, "/* Line Browser: logo and wordmark sizes */", NEWTAB_CSS, optional=True)

# 7. Line themes (Line Dark / Line Light) instead of Firefox's colour themes;
#    the private window theme turns from violet to dark Line green.
edit("browser/themes/BuiltInThemeConfig.sys.mjs", [
    (r'export const BuiltInThemeConfig = new Map\(\[\n(?!  \[\n    "line-dark@lineinc\.ro")',
     'export const BuiltInThemeConfig = new Map([\n'
     '  [\n    "line-dark@lineinc.ro",\n    { version: "1.0.0", path: "resource://builtin-themes/line-dark/" },\n  ],\n'
     '  [\n    "line-light@lineinc.ro",\n    { version: "1.0.0", path: "resource://builtin-themes/line-light/" },\n  ],\n',
     '"line-dark@lineinc.ro"'),
])
# Alpenglow (Firefox's colourful theme) is not offered
edit("browser/themes/BuiltInThemeConfig.sys.mjs", [
    (r'  \[\n    "firefox-alpenglow@mozilla\.org",\n    \{[^}]*\},\n  \],\n', ''),
], optional=True)
# the private window's page: dark Line green instead of violet
append("browser/themes/shared/privatebrowsing/aboutPrivateBrowsing.css", "/* Line Browser: private window in dark green */", """
/* Line Browser: private window in dark green */
@media not (prefers-contrast) {
  html.private {
    --background-color-canvas: #0b0d0c;
    --in-content-page-background: #0b0d0c;
    background: linear-gradient(160deg, #10291a 0%, #0d1610 45%, #0b0d0c 100%);
  }
  content-search-handoff-ui {
    --content-search-handoff-ui-background-color: #151f18;
    --content-search-handoff-ui-border-width: 2px;
    --content-search-handoff-ui-unfocused-border-color: #27402d;
    --content-search-handoff-ui-fakefocus-border-color: #39c653;
    --content-search-handoff-ui-fakefocus-box-shadow-inner: #39c653;
    --content-search-handoff-ui-fakefocus-box-shadow-outer: rgba(57, 198, 83, 0.3);
  }
  .info, .promo.below-search.promo-visible, .promo.bottom {
    background-color: #151f18;
  }
  .info-border { background: #27402d; }
}
""")
append("browser/themes/addons/jar.mn", "builtin-themes/line-dark/manifest.json", """
  content/builtin-themes/line-dark/manifest.json   (line-dark/manifest.json)
  content/builtin-themes/line-dark/icon.svg        (line-dark/icon.svg)
  content/builtin-themes/line-dark/preview.svg     (line-dark/preview.svg)
  content/builtin-themes/line-light/manifest.json  (line-light/manifest.json)
  content/builtin-themes/line-light/icon.svg       (line-light/icon.svg)
  content/builtin-themes/line-light/preview.svg    (line-light/preview.svg)
""")
PRIVATE_GREEN = {"90": "#090f0b", "80": "#0d1610", "70": "#121e15", "60": "#18281c",
                 "50": "#1f3324", "40": "#27402d", "30": "#335a3c", "20": "#5ee07a",
                 "10": "#d7efdc"}
edit("browser/themes/addons/privatewindow/manifest.in.json", [
    (r'"\.violet(?:-desaturated)?\.(\d+)\.value"',
     lambda m: '"%s"' % PRIVATE_GREEN.get(m.group(1), "#18281c"), "#121e15"),
    (r'"name": "Firefox Nova Private Window"', '"name": "Line Private Window"'),
], optional=True)  # not in 115

# 8. Line pages: about:linesetup (first-run setup) and about:line (Line features).
#    Privileged pages like about:preferences; websites cannot open them.
edit("browser/components/about/AboutRedirector.cpp", [
    (r'^([ \t]*)\{"preferences", "chrome://browser/content/preferences/preferences\.xhtml",\n'
     r'[ \t]*nsIAboutModule::ALLOW_SCRIPT \| nsIAboutModule::IS_SECURE_CHROME_UI\},\n',
     r'\g<0>\1{"linesetup", "chrome://browser/content/linebrowser/setup.html",\n'
     r'\1 nsIAboutModule::ALLOW_SCRIPT | nsIAboutModule::IS_SECURE_CHROME_UI},\n'
     r'\1{"line", "chrome://browser/content/linebrowser/line.html",\n'
     r'\1 nsIAboutModule::ALLOW_SCRIPT | nsIAboutModule::IS_SECURE_CHROME_UI},\n',
     '{"linesetup", '),
])
edit("browser/components/about/components.conf", [
    (r"^([ \t]*)'downloads',\n(?![ \t]*'line',)", r"\g<0>\1'line',\n\1'linesetup',\n", "'linesetup',"),
])

# 9. Own profile folder (never shared with Firefox), and distribution/ (Line
#    version in About, pre-installed add-ons) in the package. Mozilla only packages
#    distribution/ for its own builds (153), or not at all (115).
_gecko = (SRC / "browser/config/version.txt").read_text().split(".")[0]
if int(_gecko) < 120:  # 115: the profile folder name comes from confvars.sh
    append("browser/confvars.sh", "MOZ_APP_PROFILE=LineBrowser",
           "# Line Browser: its own profile folder, never shared with Firefox\nMOZ_APP_PROFILE=LineBrowser")
    edit("browser/moz.configure", [
        (r'# Line Browser: its own profile folder, never shared with Firefox\nimply_option\("MOZ_APP_PROFILE", "LineBrowser"\)\n', ''),
    ], optional=True)
else:
  edit("browser/moz.configure", [
    (r'^imply_option\("MOZ_PLACES", True\)\n(?!# Line Browser)',
     'imply_option("MOZ_PLACES", True)\n# Line Browser: its own profile folder, never shared with Firefox\n'
     'imply_option("MOZ_APP_PROFILE", "LineBrowser")\n',
     'imply_option("MOZ_APP_PROFILE", "LineBrowser")'),
])
# 32-bit Windows (Legacy): no stub installer, which would download Firefox from Mozilla
edit("browser/confvars.sh", [
    (r'^([ \t]*)if ! test "\$USE_STUB_INSTALLER"; then\n(?:.*\n){4}[ \t]*fi\n[ \t]*MOZ_STUB_INSTALLER=1\n',
     r'\1: # Line Browser: full installer only, never the stub (it downloads Firefox)\n',
     "Line Browser: full installer only"),
], optional=True)
_manifest = SRC / "browser/installer/package-manifest.in"
_m = _manifest.read_text(encoding="utf-8")
_m2 = re.sub(r'#if defined\(BUILT_BY_MOZILLA\)\n(@RESPATH@/distribution/\*)\n#endif\n',
             r'; Line Browser: distribution.ini and the pre-installed add-ons\n\1\n', _m)
if "@RESPATH@/distribution/*" not in _m2:
    _m2 = _m2.replace("[browser]\n", "[browser]\n; Line Browser: distribution.ini and the pre-installed add-ons\n@RESPATH@/distribution/*\n", 1)
if "@RESPATH@/distribution/*" not in _m2:
    failed.append("package-manifest.in: no place for distribution/")
_manifest.write_text(_m2, encoding="utf-8")

# 10. No Firefox wording or fox art left in the UI: add-on recommendations are
#     Mozilla's (addons.mozilla.org), the phone promo and add-ons tooltip lose the
#     Firefox name, and the downloadable "firefox" wallpapers (fox art) are hidden.
edit("toolkit/locales/en-US/toolkit/about/aboutAddons.ftl", [
    (r'a selection Firefox <a data-l10n-name="learn-more-trigger">recommends</a>',
     'a selection Mozilla <a data-l10n-name="learn-more-trigger">recommends</a>'),
    (r'\.title = Firefox only recommends extensions', '.title = Mozilla only recommends extensions'),
    (r'<a data-l10n-name="link">Build your own theme with Firefox Color\.</a>',
     '<a data-l10n-name="link">Build your own theme.</a>'),
], optional=True)  # Gecko 115 has no "Firefox" in these
edit("browser/locales/en-US/browser/preferences/preferences.ftl", [
    (r'^sync-mobile-promo = Download Firefox for ',
     'sync-mobile-promo = Use your Mozilla account on '),
    (r'to sync with your mobile device\.', 'to sync with your phone.'),
    (r'\.tooltiptext = Extensions and themes for Firefox desktop', '.tooltiptext = Extensions and themes'),
])
edit("browser/extensions/newtab/lib/Wallpapers/WallpaperFeed.sys.mjs", [
    (r'const records = await this\.wallpaperClient\.get\(\);\n',
     'const records = (await this.wallpaperClient.get())?.filter(\n'
     '      // Line Browser: no Firefox (fox) wallpapers\n'
     '      r => !/firefox|fox/i.test(`${r.category} ${r.title} ${r.attachment?.filename}`)\n'
     '    );\n',
     'Line Browser: no Firefox (fox) wallpapers'),
], optional=True)

# 12. Settings: the Line account card at the top of "Account and sync", and a
#     "Line Browser" link (about:line: personalization, Line Tools) in the menu.
edit("browser/components/preferences/sync.inc.xhtml", [
    (r'^(<script src="chrome://browser/content/preferences/sync\.js"/>\n)',
     r'\1<html:script type="module" src="chrome://browser/content/linebrowser/prefs-line.mjs"></html:script>\n',
     "linebrowser/prefs-line.mjs"),
    # trees prepared before: a XUL <script> does not run modules
    (r'^<script type="module" src="chrome://browser/content/linebrowser/prefs-line\.mjs"/>$',
     '<html:script type="module" src="chrome://browser/content/linebrowser/prefs-line.mjs"></html:script>',
     '<html:script type="module" src="chrome://browser/content/linebrowser/prefs-line.mjs">'),
    (r'(<hbox id="firefoxAccountCategory"[^>]*>\s*<html:h1 data-l10n-id="pane-sync-title3"/>\s*</hbox>\n)',
     r'\1<html:line-account-card data-category="paneSync" hidden="true" data-hidden-from-search="true"/>\n',
     "<html:line-account-card"),
])
edit("browser/components/preferences/preferences.xhtml", [
    (r'^([ \t]*)<html:moz-page-nav-button id="addonsButton"\n',
     r'\1<html:moz-page-nav-button id="lineBrowserButton"\n'
     r'\1  slot="secondary-nav"\n'
     r'\1  iconsrc="chrome://branding/content/about-logo.svg"\n'
     r'\1  href="about:line">Line Browser features\n'
     r'\1</html:moz-page-nav-button>\n\g<0>',
     'id="lineBrowserButton"'),
], optional=True)  # 153 menu
edit("browser/components/preferences/preferences.xhtml", [
    (r'^([ \t]*)<html:a id="addonsButton" class="sidebar-footer-link" href="about:addons">\n',
     r'\1<html:a id="lineBrowserButton" class="sidebar-footer-link" href="about:line">\n'
     r'\1  <image class="sidebar-footer-icon" src="chrome://branding/content/about-logo.svg"/>\n'
     r'\1  <label class="sidebar-footer-label" flex="1">Line Browser features</label>\n'
     r'\1</html:a>\n\g<0>',
     'id="lineBrowserButton"'),
], optional=True)  # 115 menu
edit("browser/components/preferences/preferences.js", [
    (r'^([ \t]*)"defaultBrowserSync",\n(?![ \t]*"lineAccount")', r'\g<0>\1"lineAccount",\n', '"lineAccount",'),
], optional=True)  # 153: setting-group panes
append("browser/components/preferences/config/account-sync.mjs", "Line Browser: the Line account card", """
// Line Browser: the Line account card (prefs-line.mjs defines <line-account-card>)
Preferences.addSetting({ id: "lineAccountCard" });
SettingGroupManager.registerGroups({
  lineAccount: {
    card: "never",
    items: [{ id: "lineAccountCard", control: "line-account-card" }],
  },
});
""", optional=True)
if 'id="lineBrowserButton"' not in (SRC / "browser/components/preferences/preferences.xhtml").read_text(encoding="utf-8"):
    failed.append("preferences.xhtml: no place for the Line Browser link")

# 13. New tab: LineOS wallpapers (shipped with the browser, so they work offline)
#     in the first wallpaper group, named "LineOS". scripts/prepare.sh copies the
#     pictures into the new tab's assets.
LIGHT_WALLPAPERS = ["05", "06", "07", "09", "10"]
edit("browser/extensions/newtab/lib/Wallpapers/WallpaperFeed.sys.mjs", [
    (r'const records = \(await this\.wallpaperClient\.get\(\)\)\?\.filter\(',
     'let records = (await this.wallpaperClient.get())?.filter(', "let records = (await this.wallpaperClient.get())"),
    (r'^([ \t]*)if \(!records\?\.length\) \{\n',
     r'\1// Line Browser: LineOS wallpapers\n'
     r'\1const LINEOS = "chrome://newtab/content/data/content/assets/lineos-wallpaper-";\n'
     r'\1records = [\n'
     r'\1  ...Array.from({ length: 17 }, (_, i) => {\n'
     r'\1    const n = String(i + 1).padStart(2, "0");\n'
     r'\1    return {\n'
     r'\1      id: `lineos-${n}`,\n'
     r'\1      title: `lineos-${n}`,\n'
     r'\1      category: "firefox",\n'
     r'\1      order: i,\n'
     rf'\1      theme: {LIGHT_WALLPAPERS!r}.includes(n) ? "light" : "dark",\n'
     r'\1      background_position: "center",\n'
     r'\1      wallpaperUrl: `${LINEOS}${n}.jpg`,\n'
     r'\1      thumbnail: `${LINEOS}${n}-thumb.jpg`,\n'
     r'\1    };\n'
     r'\1  }),\n'
     r'\1  ...(records || []),\n'
     r'\1];\n\g<0>',
     "// Line Browser: LineOS wallpapers"),
], optional=True)  # 115 has no wallpapers
edit("browser/locales/en-US/browser/newtab/newtab.ftl", [
    (r'^newtab-wallpaper-category-title-firefox = .*$', 'newtab-wallpaper-category-title-firefox = LineOS'),
], optional=True)

# 14. Colourful Mozilla illustrations (the shield in Privacy, error pages, empty
#     states, Sync...) in Line greens: every colour keeps its lightness and
#     saturation, the hue moves into the green range.
import colorsys
ILLUSTRATION_DIRS = [
    "toolkit/themes/shared/illustrations",
    "browser/themes/shared/illustrations",
    "browser/themes/shared/preferences",
    "browser/components/preferences",
    "browser/themes/shared/privatebrowsing",
    "browser/components/protections/content",
    "browser/themes/shared/firefoxview",
    "browser/components/firefoxview",
    "toolkit/components/aboutlogins/content",
    "browser/components/aboutlogins/content",
    "toolkit/themes/shared/aboutReader",
    "browser/themes/shared/backup",
    "browser/components/backup/content",
    "browser/themes/shared/webrtc",
    "toolkit/content/aboutNetError",
    "browser/themes/shared/translations",
]
_colour = re.compile(r"#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b")


def _greenish(m):
    h = m.group(1)
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    hue, light, sat = colorsys.rgb_to_hls(r, g, b)
    if sat < 0.3 or light < 0.08 or light > 0.95:
        return m.group(0)  # greys, black, white stay
    hue = (100 + hue * 360 * 50 / 360) / 360  # spread over 100-150 degrees (yellow-green to teal-green)
    r, g, b = colorsys.hls_to_rgb(hue, light, sat)
    return "#%02x%02x%02x" % (round(r * 255), round(g * 255), round(b * 255))


_greened = 0
for d in ILLUSTRATION_DIRS:
    base = SRC / d
    if not base.is_dir():
        continue
    for f in base.rglob("*.svg"):
        rel = f.relative_to(SRC).as_posix()
        if "/test" in rel or "flag" in f.name or "logo" in f.name:
            continue
        text = f.read_text(encoding="utf-8", errors="surrogateescape")
        if "Line Browser: green illustration" in text:
            continue
        new = _colour.sub(_greenish, text)
        if new != text:
            tag = "<!-- Line Browser: green illustration -->"
            if new.startswith("<?xml"):
                end = new.index("?>") + 2
                new = new[:end] + tag + new[end:]
            else:
                new = tag + "\n" + new
            f.write_text(new, encoding="utf-8", errors="surrogateescape")
            _greened += 1
print(f"line-source-changes: {_greened} illustrations made green")

# 15. Dash, the Line mascot, on the "can't reach this site" pages (153: the
#     no-connection picture). Security warnings keep their serious shield.
_dash = SRC / "browser/components/linebrowser/content/dash/dash-confused.svg"
_noconn = SRC / "toolkit/themes/shared/illustrations/no-connection.svg"
if _dash.is_file() and _noconn.is_file():
    _noconn.write_bytes(_dash.read_bytes())
    print("line-source-changes: Dash on the connection error pages")

# 11. Firefox's brand blues, cyans and violets, still hard-coded in some style
#     sheets and pictures (focus rings, promos, private browsing, Picture-in-
#     Picture, PDF viewer...), become the matching Line greens.
FIREFOX_TO_LINE = {
    "0060df": "1e7d32", "0061e0": "1e7d32", "0250bb": "17692a", "0090ed": "2fa84a",
    "00ddff": "39c653", "80ebff": "8be39b", "aaf2ff": "b6efc0",
    "9059ff": "39c653", "592acb": "1e7d32", "7542e5": "2a9d43",
}
_hex = re.compile(r"#(" + "|".join(FIREFOX_TO_LINE) + r")\b", re.I)
_recoloured = 0
for top in ("browser", "toolkit"):
    for f in (SRC / top).rglob("*"):
        if f.suffix not in (".css", ".scss", ".svg") or not f.is_file():
            continue
        rel = f.relative_to(SRC).as_posix()
        if "/test" in rel or "/branding/" in rel:
            continue
        text = f.read_text(encoding="utf-8", errors="surrogateescape")
        new = _hex.sub(lambda m: "#" + FIREFOX_TO_LINE[m.group(1).lower()], text)
        if new != text:
            f.write_text(new, encoding="utf-8", errors="surrogateescape")
            _recoloured += 1
print(f"line-source-changes: Firefox colours made green in {_recoloured} files")

# 16. Everywhere a person sees a version number, it is the Line Browser one
#     (1.0.4), never the Gecko/Firefox one: Settings > updates, about:support,
#     Windows "Apps & features" and the file details of the installer and .exe.
#     Gecko keeps its own version inside (add-ons, websites and updates compare it).
_line_version = next(l.split("=", 1)[1].strip()
                     for l in (Path(__file__).resolve().parent.parent / "version.env").read_text().splitlines()
                     if l.startswith("LINEBROWSER_VERSION="))
_LINE_VERSION_JS = 'Services.prefs.getStringPref("linebrowser.appVersion", AppConstants.MOZ_APP_VERSION_DISPLAY)'
# (trees prepared before 1.0.4 read "linebrowser.version", which only
# distribution.ini set: Mozilla updates never replace that file)
for _f in ("browser/base/content/aboutDialog.js", "browser/components/preferences/config/about-firefox.mjs",
           "browser/components/preferences/main.js", "toolkit/content/aboutSupport.js"):
    edit(_f, [(r'getStringPref\("linebrowser\.version"', 'getStringPref("linebrowser.appVersion"')], optional=True)
_prefs_files = [f for f in ("browser/components/preferences/config/about-firefox.mjs",  # 153
                            "browser/components/preferences/main.js")                    # 115
                if (SRC / f).is_file()
                and re.search(r"let version = (AppConstants\.MOZ_APP_VERSION_DISPLAY|Services\.prefs\.getStringPref\(\"linebrowser\.(?:appVersion|version)\")",
                              (SRC / f).read_text(encoding="utf-8"))]
if not _prefs_files:
    failed.append("Settings > updates: version line not found")
for _f in _prefs_files + ["toolkit/content/aboutSupport.js"]:
    edit(_f, [(r'let version = AppConstants\.MOZ_APP_VERSION_DISPLAY;',
               f'let version = {_LINE_VERSION_JS};')])
edit("browser/installer/windows/nsis/defines.nsi.in", [
    (r'^!define LineVersion +"[^"]*"\n', ''),
], optional=True)
edit("browser/installer/windows/nsis/defines.nsi.in", [
    (r'^(!define AppVersion +"@APP_VERSION@"\n)', rf'\g<1>!define LineVersion           "{_line_version}"\n'),
    (r'^VIAddVersionKey "(File|Product)Version" +"\$\{AppVersion\}"', r'VIAddVersionKey "\1Version"  "${LineVersion}"',
     'VIAddVersionKey "ProductVersion"  "${LineVersion}"'),
])
edit("browser/installer/windows/nsis/shared.nsh", [
    (r'"DisplayVersion" "\$\{AppVersion\}"', '"DisplayVersion" "${LineVersion}"'),
])
_ver = SRC / "browser/app/module.ver"  # Windows-1252 text (the copyright sign)
if _ver.is_file():
    _t = _ver.read_text(encoding="latin-1")
    _ver.write_text(re.sub(r"^WIN32_MODULE_PRODUCTVERSION_STRING=.*$",
                           f"WIN32_MODULE_PRODUCTVERSION_STRING={_line_version}", _t, flags=re.M),
                    encoding="latin-1")
else:
    failed.append("browser/app/module.ver: file missing")

# Windows installer: a License Agreement page after Welcome, like other Windows
# programs. Accept / Do not accept radio buttons; Next stays off until Accept.
# license.txt comes from the branding folder (prepare.sh copies it there).
edit("browser/installer/windows/Makefile.in", [
    (r'^(BRANDING_FILES = \\\n\tbranding\.nsi \\\n)(?!\tlicense\.txt)', r'\g<1>\tlicense.txt \\\n',
     '\tlicense.txt \\\n'),
])
edit("browser/installer/windows/nsis/installer.nsi", [
    (r'^(!insertmacro MUI_PAGE_WELCOME\n)', r'''\g<1>
; Line Browser: License Agreement page
!define MUI_PAGE_HEADER_TEXT "License Agreement"
!define MUI_PAGE_HEADER_SUBTEXT "Please read the license terms before you install Line Browser."
!define MUI_LICENSEPAGE_TEXT_TOP "Press Page Down or scroll to see the rest of the agreement."
!define MUI_LICENSEPAGE_TEXT_BOTTOM "If you accept the terms, select the first option and click Next. You must accept the agreement to install Line Browser."
!define MUI_LICENSEPAGE_RADIOBUTTONS
!define MUI_LICENSEPAGE_RADIOBUTTONS_TEXT_ACCEPT "I &accept the terms of the License Agreement"
!define MUI_LICENSEPAGE_RADIOBUTTONS_TEXT_DECLINE "I &do not accept the terms of the License Agreement"
!define MUI_PAGE_CUSTOMFUNCTION_PRE preLineLicense
!insertmacro MUI_PAGE_LICENSE "license.txt"
''', '; Line Browser: License Agreement page'),
    (r'^(Function leaveWelcome\n)', r'''Function preLineLicense
  StrCpy $PageName "License"
  ; same header text colour fix as the Options page
  GetDlgItem $0 $HWNDPARENT 1037
  SetCtlColors $0 SYSCLR:WINDOWTEXT SYSCLR:WINDOW
  GetDlgItem $0 $HWNDPARENT 1038
  SetCtlColors $0 SYSCLR:WINDOWTEXT SYSCLR:WINDOW
FunctionEnd

\g<1>''', 'Function preLineLicense'),
])

# Updates: Line Browser releases can share one Gecko version, so the build date decides.
# Without this a newer (test) build "updates" itself back to the published release.
edit("toolkit/mozapps/update/UpdateService.sys.mjs", [
    (r'\(versionComparison == 0 && update\.buildID == buildID\)',
     '(versionComparison == 0 && update.buildID <= buildID)'),
])

# The publisher in the Windows list of installed programs
edit("browser/installer/windows/nsis/shared.nsh", [
    (r'"Publisher" "Mozilla" 0', '"Publisher" "Line Inc." 0'),
])

# The AI library (onnxruntime.dll, main edition) needs one more Microsoft runtime file
if (SRC / "toolkit/components/ml").exists():
    edit("build/win32/moz.build", [
        (r'^(if CONFIG\["WIN32_REDIST_DIR"\] and CONFIG\["COMPILE_ENVIRONMENT"\]:\n)',
         r'\g<1>    FINAL_TARGET_FILES += ["%%%s/msvcp140_1.dll" % CONFIG["WIN32_REDIST_DIR"]]\n',
         "msvcp140_1.dll"),
    ], optional=True)
    edit("browser/installer/package-manifest.in", [
        (r'^(@BINPATH@/@MSVC_CXX_RUNTIME_DLL@\n)', r'\g<1>@BINPATH@/msvcp140_1.dll\n', "msvcp140_1.dll"),
    ], optional=True)

if failed:
    print("line-source-changes: FAILED", *failed, sep="\n  ")
    sys.exit(1)
print("line-source-changes: all changes applied")
