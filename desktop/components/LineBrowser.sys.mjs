/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Line Browser (Line Inc., https://lineinc.ro) - startup work.
 *
 * beforeUIStartup (BrowserGlue._beforeUIStartup, before any window):
 *  - Line names in every language: Mozilla's language packs carry their own
 *    "Firefox" brand strings, so Line's brand files (resource://linebrowser-l10n/)
 *    are put ahead of them in the localization registry.
 *  - Line Tools (Universal Copy, AI Overview Blocker, Burn Data, video speed,
 *    dark pages) is installed/updated as a built-in add-on.
 *  - Personalization from about:line (accent colour, tab shape, wider pages)
 *    is applied as a user style sheet and follows the prefs live.
 *
 * onFirstWindowLoaded (BrowserGlue._onFirstWindowLoaded):
 *  - First start: Line Dark theme, DuckDuckGo, then the Line setup
 *    (about:linesetup) opens in the first tab.
 *  - After a Line update: the release notes open in a background tab.
 *  - After a Gecko update: the chosen language pack is downloaded again.
 *  - Linux: the applications-menu entry is kept up to date.
 *  - Line account: settings sync starts if this profile is signed in.
 */

import { AppConstants } from "resource://gre/modules/AppConstants.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  AddonManager: "resource://gre/modules/AddonManager.sys.mjs",
  BuiltInThemes: "resource:///modules/BuiltInThemes.sys.mjs",
});

const PREF_FIRSTRUN = "linebrowser.firstrun.done";
const PREF_SETUP = "linebrowser.setup.done";
// default pref from the browser package (prepare.sh): updates replace it, unlike
// distribution/distribution.ini, which Mozilla updates never touch
const PREF_VERSION = "linebrowser.appVersion";
const PREF_LAST_VERSION = "linebrowser.lastSeenVersion";
const PREF_LAST_GECKO = "linebrowser.lastGeckoVersion";
const RELEASES = "https://github.com/line-inc/linebrowser/releases";
const TOOLS_ID = "line-tools@lineinc.ro";
const TOOLS_URL = "resource://linebrowser-tools/";
const L10N_SOURCE = "linebrowser-brand";
/** Accent colours offered in about:line (green is the Line theme itself). */
export const LINE_ACCENTS = {
  green: { name: "Line green", color: "#39c653", strong: "#1e7d32" },
  blue: { name: "Blue", color: "#4a9dff", strong: "#1f5fbf" },
  purple: { name: "Purple", color: "#a87bff", strong: "#6a3fd1" },
  pink: { name: "Pink", color: "#ff6fb5", strong: "#c2337a" },
  red: { name: "Red", color: "#ff5f5f", strong: "#c02c2c" },
  orange: { name: "Orange", color: "#ff9a3c", strong: "#c0611a" },
  yellow: { name: "Yellow", color: "#f2c230", strong: "#a07a00" },
  teal: { name: "Teal", color: "#2fd0c0", strong: "#13877c" },
};
const PERSONAL_PREFS = ["linebrowser.accent", "linebrowser.tabs.shape", "linebrowser.ui.roundness"];

export const LINE_THEMES = {
  dark: "line-dark@lineinc.ro",
  light: "line-light@lineinc.ro",
  system: "default-theme@mozilla.org",
};

function log(msg) {
  console.info("Line Browser: " + msg);
}

/** Text of a built-in file (resource:// or chrome://), on every Gecko version. */
function readURL(url) {
  let { NetUtil } = ChromeUtils.importESModule("resource://gre/modules/NetUtil.sys.mjs");
  return new Promise((resolve, reject) => {
    NetUtil.asyncFetch({ uri: url, loadUsingSystemPrincipal: true }, (stream, status) => {
      if (!Components.isSuccessCode(status)) {
        reject(new Error(`${url}: ${status}`));
        return;
      }
      resolve(NetUtil.readInputStreamToString(stream, stream.available(), { charset: "UTF-8" }));
    });
  });
}

/** The search service moved from Services.search to a module (Gecko 13x). */
export async function getSearchService() {
  let search;
  try {
    ({ SearchService: search } = ChromeUtils.importESModule(
      "moz-src:///toolkit/components/search/SearchService.sys.mjs"
    ));
  } catch (e) {
    search = Services.search;
  }
  await search.init();
  return search;
}

export const LineBrowser = {
  _started: false,
  _early: false,

  /** The Line Browser version (1.0.0), not the Gecko one. */
  get version() {
    return Services.prefs.getStringPref(PREF_VERSION, "");
  },

  beforeUIStartup() {
    if (this._early) {
      return;
    }
    this._early = true;
    try {
      this.applyBrandStrings();
      Services.obs.addObserver(
        () => this.applyBrandStrings(),
        "webextension-langpack-startup"
      );
    } catch (e) {
      console.error("Line Browser brand strings", e);
    }
    this._installLineTools().catch(e => console.error("Line Tools", e));
    try {
      this.applyPersonalization();
      for (let pref of PERSONAL_PREFS) {
        Services.prefs.addObserver(pref, () => this.applyPersonalization());
      }
    } catch (e) {
      console.error("Line Browser personalization", e);
    }
  },

  /**
   * Accent colour and tab shape chosen in about:line. A user style sheet (it can
   * win over the theme's own colours) for the browser window and Line/Settings pages;
   * web pages only get the colour of focus rings and checkboxes (ui.accentcolor).
   */
  applyPersonalization() {
    let sss = Cc["@mozilla.org/content/style-sheet-service;1"].getService(Ci.nsIStyleSheetService);
    if (this._personalSheet && sss.sheetRegistered(this._personalSheet, sss.USER_SHEET)) {
      sss.unregisterSheet(this._personalSheet, sss.USER_SHEET);
    }
    this._personalSheet = null;
    let prefs = Services.prefs;
    let accent = LINE_ACCENTS[prefs.getStringPref("linebrowser.accent", "green")] || LINE_ACCENTS.green;
    let shape = prefs.getStringPref("linebrowser.tabs.shape", "rounded");
    let round = prefs.getStringPref("linebrowser.ui.roundness", "normal");
    prefs.setStringPref("ui.accentcolor", accent.strong);
    let rgb = accent.color.match(/\w\w/g).map(h => parseInt(h, 16)).join(", ");
    let css = [];
    if (accent != LINE_ACCENTS.green) {
      css.push(`@-moz-document url("chrome://browser/content/browser.xhtml") {
  :root {
    --lwt-tab-line-color: ${accent.color} !important;
    --tab-loading-fill: ${accent.color} !important;
    --toolbar-field-border-color-focus: ${accent.color} !important;
    --lwt-toolbar-field-highlight: ${accent.strong} !important;
    --toolbarbutton-icon-fill-attention: ${accent.color} !important;
    --toolbarbutton-background-color-hover: rgba(${rgb}, 0.16) !important;
    --toolbarbutton-background-color-active: rgba(${rgb}, 0.28) !important;
    --focus-outline-color: ${accent.color} !important;
    --color-accent-primary: ${accent.color} !important;
  }
}
@-moz-document url-prefix("about:"), url-prefix("chrome://") {
  :root {
    --color-accent-primary: light-dark(${accent.strong}, ${accent.color}) !important;
    --focus-outline-color: light-dark(${accent.strong}, ${accent.color}) !important;
    --line-accent: ${accent.color} !important;
    --line-accent-strong: ${accent.strong} !important;
  }
}`);
    }
    let radius = { square: "0px", rounded: null, pill: "999px" }[shape];
    if (radius != null) {
      css.push(`@-moz-document url("chrome://browser/content/browser.xhtml") {
  :root { --tab-border-radius: ${radius} !important; }
  .tab-background { border-radius: ${radius} !important; }
}`);
    }
    let ui = { sharp: "0px", soft: "12px" }[round];
    if (ui) {
      css.push(`@-moz-document url("chrome://browser/content/browser.xhtml") {
  :root { --toolbarbutton-border-radius: ${ui} !important; --toolbar-field-border-radius: ${ui} !important; --urlbar-border-radius: ${ui} !important; }
  #urlbar-background, .urlbar-background { border-radius: ${ui} !important; }
}`);
    }
    if (!css.length) {
      return;
    }
    this._personalSheet = Services.io.newURI("data:text/css;charset=utf-8," + encodeURIComponent(css.join("\n")));
    sss.loadAndRegisterSheet(this._personalSheet, sss.USER_SHEET);
  },

  /**
   * Line's brand files must win over the language packs' (which say "Firefox").
   * The registry groups sources by "metasource" and tries the last group first:
   * a language pack is its own group, registered after the app's, and a bundle
   * never mixes groups. So Line's brand files are registered inside each language
   * pack's group, after the pack's own sources (inside a group too, the source
   * registered last is tried first).
   */
  applyBrandStrings() {
    let reg = L10nRegistry.getInstance();
    let locales = Services.prefs
      .getStringPref("linebrowser.l10n.brandLocales", "")
      .split(",")
      .filter(Boolean);
    if (!locales.length) {
      return;
    }
    // Language pack sources are named "<source>-<langpack id>": the id is
    // "langpack-ro@firefox.mozilla.org" up to Gecko 115 and "langpack-ro-browser"
    // in newer versions (Extension.sys.mjs, Langpack.startup).
    let names = reg.getSourceNames();
    let langpackSources = names
      .map(name => {
        let m = name.match(/^([a-z]+)-(langpack-(.+?)(?:@.+|-browser))$/);
        return m && [name, m[1], m[2], m[3]];
      })
      .filter(Boolean);
    reg.removeSources(names.filter(n => n.startsWith(L10N_SOURCE)));
    reg.removeSources(langpackSources.map(m => m[0]));
    let packs = [...new Set(langpackSources.map(m => m[2]))];
    for (let langpackId of packs) {
      reg.registerSources([
        ...langpackSources
          .filter(m => m[2] == langpackId)
          .map(([name, sourceName, id, locale]) => {
            let base = sourceName == "toolkit" ? "" : sourceName + "/";
            return new L10nFileSource(
              name,
              id,
              [locale],
              `resource://${id}/${base}localization/{locale}/`
            );
          }),
        new L10nFileSource(
          `${L10N_SOURCE}-${langpackId}`,
          langpackId,
          locales,
          "resource://linebrowser-l10n/{locale}/"
        ),
      ]);
    }
  },

  async _installLineTools() {
    // Built-in add-ons ship inside Line Browser (no download, no signing).
    let manifest = JSON.parse(await readURL(TOOLS_URL + "manifest.json"));
    await lazy.AddonManager.maybeInstallBuiltinAddon(
      TOOLS_ID,
      manifest.version,
      TOOLS_URL
    );
  },

  onFirstWindowLoaded(win) {
    if (this._started) {
      return;
    }
    this._started = true;
    let firstRun = !Services.prefs.getBoolPref(PREF_FIRSTRUN, false);
    this._firstRun(win, firstRun).catch(e =>
      console.error("Line Browser first run", e)
    );
    try {
      this._whatsNew(win);
    } catch (e) {
      console.error("Line Browser what's new", e);
    }
    this._geckoUpdated().catch(e => console.error("Line Browser language", e));
    // Line account: settings sync, if signed in (see LineAccount.sys.mjs)
    ChromeUtils.importESModule("resource:///modules/LineAccount.sys.mjs")
      .LineAccount.init()
      .catch(e => console.error("Line account", e));
    if (AppConstants.platform == "linux") {
      this._linuxMenuEntry().catch(e =>
        console.error("Line Browser menu entry", e)
      );
    }
  },

  async _firstRun(win, firstRun) {
    if (firstRun) {
      Services.prefs.setBoolPref(PREF_FIRSTRUN, true);
      // Setting it (instead of a default value) is what switches on every part
      // of strict tracking protection.
      Services.prefs.setStringPref("browser.contentblocking.category", "strict");
      await this.setTheme("dark");
      let search = await getSearchService();
      let ddg =
        search.getEngineById?.("ddg") || search.getEngineByName("DuckDuckGo");
      if (ddg) {
        let reason = search.CHANGE_REASON?.UNKNOWN ?? 0;
        await search.setDefault(ddg, reason);
        await search.setDefaultPrivate(ddg, reason);
      }
    }
    // The setup shows until it is finished (or skipped), even after a restart
    // for a new language.
    if (!Services.prefs.getBoolPref(PREF_SETUP, false)) {
      this.openSetup(win);
    }
  },

  openSetup(win) {
    let gBrowser = win.gBrowser;
    if (!gBrowser) {
      return;
    }
    let tab = gBrowser.addTrustedTab("about:linesetup", { index: 0 });
    gBrowser.selectedTab = tab;
  },

  /**
   * Burn Data (like Line Browser for Android): history, cookies, site data,
   * cache, form data, downloads list and sessions are deleted, every tab is
   * closed and one clean window opens.
   */
  async burnData() {
    let { Sanitizer } = ChromeUtils.importESModule(
      "resource:///modules/Sanitizer.sys.mjs"
    );
    await Sanitizer.sanitize(
      ["cache", "cookies", "offlineApps", "history", "formdata", "downloads", "sessions", "openWindows"],
      { ignoreTimespan: true }
    );
    log("data burned");
  },

  async setTheme(name) {
    // Built-in themes are installed some time after the first window opens
    await lazy.BuiltInThemes.ensureBuiltInThemes();
    let addon = await lazy.AddonManager.getAddonByID(LINE_THEMES[name]);
    if (addon) {
      await addon.enable();
    }
  },

  /** archive.mozilla.org language pack for the running Gecko version. */
  langpackURL(locale) {
    // ESR builds show e.g. "153.9.0esr", the folder name on the archive.
    let v = AppConstants.MOZ_APP_VERSION_DISPLAY;
    return `https://archive.mozilla.org/pub/firefox/releases/${v}/linux-x86_64/xpi/${locale}.xpi`;
  },

  async installLanguage(locale) {
    if (locale != "en-US") {
      let install = await lazy.AddonManager.getInstallForURL(
        this.langpackURL(locale),
        { telemetryInfo: { source: "linebrowser-setup" } }
      );
      await install.install();
    }
    Services.locale.requestedLocales = [locale];
    Services.prefs.setStringPref("linebrowser.language", locale);
  },

  async _geckoUpdated() {
    let gecko = AppConstants.MOZ_APP_VERSION;
    let last = Services.prefs.getStringPref(PREF_LAST_GECKO, "");
    Services.prefs.setStringPref(PREF_LAST_GECKO, gecko);
    let locale = Services.prefs.getStringPref("linebrowser.language", "en-US");
    if (!last || last == gecko || locale == "en-US") {
      return;
    }
    // A new ESR line makes the old language pack incompatible.
    if (!Services.locale.availableLocales.includes(locale)) {
      log(`language pack ${locale} for Gecko ${gecko}`);
      await this.installLanguage(locale);
    }
  },

  async _linuxMenuEntry() {
    let appDir = Services.dirsvc.get("GreD", Ci.nsIFile).path;
    // A distribution package (/usr/lib/...) brings its own menu entry.
    if (appDir.startsWith("/usr/") || appDir.startsWith("/app/")) {
      return;
    }
    let dataHome =
      Services.env.get("XDG_DATA_HOME") ||
      PathUtils.join(Services.dirsvc.get("Home", Ci.nsIFile).path, ".local", "share");
    let dir = PathUtils.join(dataHome, "applications");
    let file = PathUtils.join(dir, "linebrowser.desktop");
    let exe = PathUtils.join(appDir, "linebrowser");
    let icon = PathUtils.join(appDir, "browser", "chrome", "icons", "default", "default128.png");
    let entry = [
      "[Desktop Entry]",
      "Version=1.0",
      "Type=Application",
      "Name=Line Browser",
      "GenericName=Web Browser",
      "Comment=Browse the web privately",
      `Exec="${exe}" %u`,
      `Icon=${icon}`,
      "Terminal=false",
      "StartupNotify=true",
      "StartupWMClass=linebrowser",
      "Categories=Network;WebBrowser;",
      "MimeType=text/html;text/xml;application/xhtml+xml;x-scheme-handler/http;x-scheme-handler/https;application/pdf;",
      "Keywords=Internet;WWW;Browser;Web;Line;",
      "Actions=new-window;new-private-window;",
      "",
      "[Desktop Action new-window]",
      "Name=New Window",
      `Exec="${exe}" --new-window %u`,
      "",
      "[Desktop Action new-private-window]",
      "Name=New Private Window",
      `Exec="${exe}" --private-window %u`,
      "",
    ].join("\n");
    let old = null;
    try {
      old = await IOUtils.readUTF8(file);
    } catch (e) {}
    if (old == entry) {
      return;
    }
    // Leave alone an entry the user (or a package) wrote themselves.
    if (old != null && !old.includes("StartupWMClass=linebrowser")) {
      return;
    }
    await IOUtils.makeDirectory(dir, { ignoreExisting: true });
    await IOUtils.writeUTF8(file, entry);
    log("applications menu entry: " + file);
  },

  _whatsNew(win) {
    let current = this.version;
    if (!current) {
      return;
    }
    let last = Services.prefs.getStringPref(PREF_LAST_VERSION, "");
    Services.prefs.setStringPref(PREF_LAST_VERSION, current);
    // A new profile has nothing to compare with: no tab on the very first start.
    if (!last || Services.vc.compare(current, last) <= 0) {
      return;
    }
    log(`updated from ${last} to ${current}`);
    win.gBrowser?.addTrustedTab(`${RELEASES}/tag/v${current}`, {
      inBackground: true,
    });
  },
};
