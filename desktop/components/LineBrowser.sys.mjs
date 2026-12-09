/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Line Browser (Line Inc., https://lineinc.ro) - work done when the first
 * browser window opens. Called from BrowserGlue._onFirstWindowLoaded.
 *
 *  - First start: DuckDuckGo becomes the default search engine, in normal and
 *    private windows. Done once; the user can change it in Settings.
 *  - After an update: the release notes of the new Line Browser version open
 *    in a background tab, once per version (like Line Browser for Android).
 *  - Linux: Line Browser adds itself to the applications menu
 *    (~/.local/share/applications/linebrowser.desktop) and keeps the entry
 *    pointing at the folder it runs from.
 */

import { AppConstants } from "resource://gre/modules/AppConstants.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  SearchService: "moz-src:///toolkit/components/search/SearchService.sys.mjs",
});

const PREF_FIRSTRUN = "linebrowser.firstrun.done";
const PREF_VERSION = "linebrowser.version"; // set by distribution.ini
const PREF_LAST_VERSION = "linebrowser.lastSeenVersion";
const RELEASES = "https://github.com/line-inc/linebrowser/releases";

function log(msg) {
  console.info("Line Browser: " + msg);
}

export const LineBrowser = {
  _started: false,

  onFirstWindowLoaded(win) {
    if (this._started) {
      return;
    }
    this._started = true;
    this._firstRun().catch(e => console.error("Line Browser first run", e));
    try {
      this._whatsNew(win);
    } catch (e) {
      console.error("Line Browser what's new", e);
    }
    if (AppConstants.platform == "linux") {
      this._linuxMenuEntry().catch(e =>
        console.error("Line Browser menu entry", e)
      );
    }
  },

  /** The Line Browser version (1.0.0), not the Gecko one. */
  get version() {
    return Services.prefs.getStringPref(PREF_VERSION, "");
  },

  async _firstRun() {
    if (Services.prefs.getBoolPref(PREF_FIRSTRUN, false)) {
      return;
    }
    await lazy.SearchService.init();
    let ddg =
      lazy.SearchService.getEngineById("ddg") ||
      lazy.SearchService.getEngineByName("DuckDuckGo");
    if (ddg) {
      let reason = lazy.SearchService.CHANGE_REASON.UNKNOWN;
      await lazy.SearchService.setDefault(ddg, reason);
      await lazy.SearchService.setDefaultPrivate(ddg, reason);
      log("DuckDuckGo is the default search engine");
    }
    Services.prefs.setBoolPref(PREF_FIRSTRUN, true);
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
    let gBrowser = win.gBrowser;
    if (gBrowser) {
      gBrowser.addTab(`${RELEASES}/tag/desktop-v${current}`, {
        inBackground: true,
        triggeringPrincipal:
          Services.scriptSecurityManager.getSystemPrincipal(),
      });
    }
  },
};
