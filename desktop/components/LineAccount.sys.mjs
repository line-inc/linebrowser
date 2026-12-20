/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Line account in Line Browser (Line Inc., https://lineinc.ro).
 *
 * Sign-in: the browser asks lineinc.ro for a code (/api/device/start), opens
 * lineinc.ro/link.html with it, and waits until the user approves it there
 * (/api/device/poll). The browser never sees the password; it gets a token that
 * can be signed out from the account page, and that stops working when the
 * password changes.
 *
 * Sync: a small set of Line settings (SYNCED_PREFS, the theme, the default
 * search engine) is kept in one document on lineinc.ro (/api/sync). Bookmarks,
 * passwords and history are never sent: that is what a Mozilla account is for.
 * Writes carry the version they are based on; if another computer wrote first
 * the server answers 409, the two are merged (settings changed here win) and the
 * write is retried.
 */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  AddonManager: "resource://gre/modules/AddonManager.sys.mjs",
  AppConstants: "resource://gre/modules/AppConstants.sys.mjs",
});

const PREF_SERVER = "linebrowser.account.server";
const PREF_SYNC_VERSION = "linebrowser.account.syncVersion";
const FILE_NAME = "line-account.json";
const TOPIC = "linebrowser-account-changed";
const SYNC_DELAY_MS = 10 * 1000;            // after a setting changes
const SYNC_INTERVAL_MS = 30 * 60 * 1000;    // and every 30 minutes

// Settings that follow the account. Proxy and Tor stay per computer on purpose.
export const SYNCED_PREFS = {
  "sidebar.revamp": "bool",
  "sidebar.verticalTabs": "bool",
  "browser.uidensity": "int",
  "browser.contentblocking.category": "string",
  "dom.security.https_only_mode": "bool",
  "dom.security.https_only_mode_pbm": "bool",
  "privacy.globalprivacycontrol.enabled": "bool",
  "cookiebanners.service.mode": "int",
  "cookiebanners.service.mode.privateBrowsing": "int",
  "privacy.sanitize.sanitizeOnShutdown": "bool",
  "privacy.clearOnShutdown_v2.historyFormDataAndDownloads": "bool",
  "privacy.clearOnShutdown_v2.cookiesAndStorage": "bool",
  "privacy.clearOnShutdown_v2.cache": "bool",
  "browser.startup.page": "int",
  "browser.tabs.closeWindowWithLastTab": "bool",
  // Personalize (about:line)
  "linebrowser.accent": "string",
  "linebrowser.tabs.shape": "string",
  "linebrowser.ui.roundness": "string",
  "linebrowser.look": "string",
  "linebrowser.home.enabled": "bool",
  "browser.newtabpage.activity-stream.newtabWallpapers.enabled": "bool",
  "browser.newtabpage.activity-stream.newtabWallpapers.user.enabled": "bool",
  "browser.newtabpage.activity-stream.newtabWallpapers.wallpaper": "string",
  // Quick settings (about:line)
  "browser.toolbars.bookmarks.visibility": "string",
  "browser.urlbar.trimURLs": "bool",
  "browser.urlbar.trimHttps": "bool",
  "browser.tabs.closeTabByDblclick": "bool",
  "browser.ctrlTab.sortByRecentlyUsed": "bool",
  "browser.tabs.hoverPreview.enabled": "bool",
  "browser.tabs.hoverPreview.showThumbnails": "bool",
  "browser.tabs.unloadOnLowMemory": "bool",
  "media.autoplay.default": "int",
  "general.smoothScroll": "bool",
  // "Clear data when Line closes" in the Legacy edition (Gecko 115 names)
  "privacy.clearOnShutdown.history": "bool",
  "privacy.clearOnShutdown.formdata": "bool",
  "privacy.clearOnShutdown.downloads": "bool",
  "privacy.clearOnShutdown.cookies": "bool",
  "privacy.clearOnShutdown.cache": "bool",
  "privacy.clearOnShutdown.sessions": "bool",
  "privacy.clearOnShutdown.offlineApps": "bool",
};
// the "Page zoom" choice of about:line: a site preference, not a pref
const ZOOM = "browser.content.full-zoom";

function cps() {
  return Cc["@mozilla.org/content-pref/service;1"].getService(Ci.nsIContentPrefService2);
}

function getZoom() {
  return new Promise(resolve => {
    let value = null;
    cps().getGlobal(ZOOM, Cu.createLoadContext(), {
      handleResult: r => { value = r.value; },
      handleCompletion: () => resolve(typeof value == "number" ? value : null),
    });
  });
}

function setZoom(value) {
  return new Promise(resolve => {
    cps().setGlobal(ZOOM, value, Cu.createLoadContext(), { handleCompletion: () => resolve() });
  });
}
const PREF_GET = { bool: "getBoolPref", int: "getIntPref", string: "getStringPref" };
const PREF_SET = { bool: "setBoolPref", int: "setIntPref", string: "setStringPref" };

function log(msg) {
  console.info("Line account: " + msg);
}

function server() {
  return Services.prefs.getStringPref(PREF_SERVER, "https://lineinc.ro").replace(/\/$/, "");
}

function deviceLabel() {
  let os = { win: "Windows", linux: "Linux", macosx: "macOS" }[lazy.AppConstants.platform] || "";
  // the computer's name, so two computers are told apart on lineinc.ro
  let host = "";
  try {
    host = Services.dns.myHostName || "";
  } catch (e) {}
  if (host == "localhost" || host.length > 40) {
    host = "";
  }
  return ["LineBrowser", os, host].filter(Boolean).join(" · ");
}

async function call(method, path, { token, data, raw, type } = {}) {
  let headers = { accept: "application/json" };
  if (data) headers["content-type"] = "application/json";
  if (raw) headers["content-type"] = type;
  if (token) headers.authorization = "Bearer " + token;
  let res = await fetch(`${server()}/api/${path}`, {
    method,
    headers,
    body: raw || (data ? JSON.stringify(data) : undefined),
    credentials: "omit",
    cache: "no-store",
  });
  let out = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, body: out };
}

export const LineAccount = {
  _account: null,      // { email, name, token } once signed in
  _loaded: false,
  _pending: null,      // sign-in in progress: { userCode, url, expires, cancelled }
  _dirty: new Set(),   // synced settings changed here since the last sync
  _applying: false,
  _timer: null,
  _syncing: null,
  lastError: "",
  lastSync: 0,

  get file() {
    return PathUtils.join(PathUtils.profileDir, FILE_NAME);
  },

  /** Called once after the first window opens. */
  async init() {
    if (this._loaded) {
      return;
    }
    this._loaded = true;
    try {
      if (await IOUtils.exists(this.file)) {
        this._account = await IOUtils.readJSON(this.file);
      }
    } catch (e) {
      console.error("Line account: cannot read " + FILE_NAME, e);
    }
    for (let pref of Object.keys(SYNCED_PREFS)) {
      Services.prefs.addObserver(pref, this);
    }
    Services.obs.addObserver(this, "browser-search-engine-modified");
    lazy.AddonManager.addAddonListener(this);
    cps().addObserverForName(ZOOM, this);
    if (this._account) {
      this._schedule(15 * 1000);
    }
  },

  /** about:line and Settings call this when they open: a browser signed out on
   *  lineinc.ro (or after a password change) finds out at once, and the settings
   *  are fresh. */
  async checkNow() {
    await this.init();
    if (this.signedIn && Date.now() - this.lastSync > 60 * 1000) {
      await this.sync().catch(() => {});
    }
  },

  get signedIn() {
    return Boolean(this._account?.token);
  },

  get account() {
    return this._account
      ? { email: this._account.email, name: this._account.name, avatar: this._account.avatar || "", twofa: !!this._account.twofa,
          staff: !!this._account.staff, staffTitle: this._account.staffTitle || "" }
      : null;
  },

  // ---------------------------------------------------------------- profile picture
  // The same picture as on lineinc.ro, Line Community and LineOS.

  /** Name, picture and 2-step verification from lineinc.ro (about:line opens). */
  async refreshProfile() {
    if (!this.signedIn) {
      return;
    }
    let r = await call("GET", "me", { token: this._account.token });
    if (r.status == 401) {
      return;  // _sync notices and signs out
    }
    if (r.ok && r.body.user) {
      let u = r.body.user;
      if (u.name != this._account.name || (u.avatar || "") != (this._account.avatar || "") || !!u.twofa != !!this._account.twofa ||
          !!u.staff != !!this._account.staff || (u.staff_title || "") != (this._account.staffTitle || "")) {
        // staff: the green check of Line Inc. staff, as on Line Community and lineinc.ro
        await this._save({ ...this._account, name: u.name, avatar: u.avatar || "", twofa: !!u.twofa,
                           staff: !!u.staff, staffTitle: u.staff_title || "" });
        this._changed();
      }
    }
  },

  /** The LineOS pictures: [{ id, url }]. */
  async avatarPresets() {
    let r = await call("GET", "avatars");
    return r.ok ? r.body.presets || [] : [];
  },

  /** preset: an id from avatarPresets(); file: { bytes, type } of a picture; or remove: true. */
  async setAvatar({ preset, file, remove } = {}) {
    if (!this.signedIn) {
      throw new Error("not_signed_in");
    }
    let r = file
      ? await call("PUT", "me/avatar", { token: this._account.token, raw: file.bytes, type: file.type })
      : await call("PUT", "me/avatar", { token: this._account.token, data: remove ? { remove: true } : { preset } });
    if (!r.ok) {
      throw new Error(r.body.error || "HTTP " + r.status);
    }
    await this._save({ ...this._account, avatar: r.body.avatar || "" });
    this._changed();
    return r.body.avatar || "";
  },

  get pending() {
    return this._pending && !this._pending.cancelled ? { ...this._pending } : null;
  },

  _changed() {
    Services.obs.notifyObservers(null, TOPIC);
  },

  async _save(account) {
    this._account = account;
    if (!account) {
      await IOUtils.remove(this.file, { ignoreAbsent: true });
      return;
    }
    await IOUtils.writeJSON(this.file, account, { tmpPath: this.file + ".tmp" });
    if (lazy.AppConstants.platform != "win") {
      await IOUtils.setPermissions(this.file, 0o600);
    }
  },

  /**
   * Starts signing in: returns the code to show, opens lineinc.ro/link.html in a
   * new tab and waits (in the background) for the user to approve it there.
   */
  async startSignIn(win) {
    this.cancelSignIn();
    let r = await call("POST", "device/start", { data: { label: deviceLabel() } });
    if (!r.ok) {
      throw new Error(r.body.error || "HTTP " + r.status);
    }
    let p = {
      userCode: r.body.user_code,
      url: r.body.verification_uri_complete,
      expires: Date.now() + r.body.expires_in * 1000,
      cancelled: false,
    };
    this._pending = p;
    this._changed();
    win?.openTrustedLinkIn(p.url, "tab");
    this._poll(p, r.body.device_code, Math.max(3, r.body.interval || 5) * 1000);
    return { ...p };
  },

  cancelSignIn() {
    if (this._pending) {
      this._pending.cancelled = true;
      this._pending = null;
      this._changed();
    }
  },

  async _poll(p, deviceCode, interval) {
    while (!p.cancelled && Date.now() < p.expires) {
      await new Promise(resolve => lazy.setTimeoutOnce(resolve, interval));
      if (p.cancelled) {
        return;
      }
      let r;
      try {
        r = await call("POST", "device/poll", { data: { device_code: deviceCode } });
      } catch (e) {
        continue; // offline for a moment: keep waiting
      }
      if (r.status == 202) {
        continue;
      }
      this._pending = null;
      if (r.ok && r.body.token) {
        await this._save({ email: r.body.user.email, name: r.body.user.name, token: r.body.token,
                           avatar: r.body.user.avatar || "", twofa: !!r.body.user.twofa,
                           staff: !!r.body.user.staff, staffTitle: r.body.user.staff_title || "" });
        Services.prefs.clearUserPref(PREF_SYNC_VERSION);
        this.lastError = "";
        log("signed in as " + r.body.user.email);
        this._changed();
        // the account's settings come to this computer (or this computer's go up, if the account has none)
        this.sync({ firstSync: true }).catch(e => console.error(e));
      } else {
        this.lastError = r.body.error == "denied" ? "denied" : "expired";
        this._changed();
      }
      return;
    }
    if (!p.cancelled) {
      this._pending = null;
      this.lastError = "expired";
      this._changed();
    }
  },

  async signOut() {
    let token = this._account?.token;
    await this._save(null);
    Services.prefs.clearUserPref(PREF_SYNC_VERSION);
    this._dirty.clear();
    this._changed();
    if (token) {
      call("POST", "logout", { token }).catch(() => {}); // the token stops working on the server too
    }
  },

  // ---------------------------------------------------------------- sync

  async _collect() {
    let prefs = {};
    for (let [name, type] of Object.entries(SYNCED_PREFS)) {
      if (Services.prefs.getPrefType(name) != Services.prefs.PREF_INVALID) {
        prefs[name] = Services.prefs[PREF_GET[type]](name);
      }
    }
    let theme = (await lazy.AddonManager.getAddonsByTypes(["theme"])).find(a => a.isActive);
    let search = "";
    try {
      let { getSearchService } = ChromeUtils.importESModule("resource:///modules/LineBrowser.sys.mjs");
      search = (await getSearchService()).defaultEngine?.name || "";
    } catch (e) {}
    let zoom = await getZoom().catch(() => null);
    return { prefs, theme: theme?.id || "", search, zoom };
  },

  async _apply(data) {
    this._applying = true;
    try {
      for (let [name, value] of Object.entries(data.prefs || {})) {
        let type = SYNCED_PREFS[name];
        if (type && typeof value == { bool: "boolean", int: "number", string: "string" }[type]) {
          Services.prefs[PREF_SET[type]](name, value);
        }
      }
      if (data.theme) {
        let addon = await lazy.AddonManager.getAddonByID(data.theme);
        if (addon && !addon.isActive) {
          await addon.enable(); // only themes installed here; others are skipped
        }
      }
      if (typeof data.zoom == "number" && data.zoom >= 0.3 && data.zoom <= 3 && data.zoom != (await getZoom().catch(() => null))) {
        await setZoom(data.zoom);
      }
      if (data.search) {
        let { getSearchService } = ChromeUtils.importESModule("resource:///modules/LineBrowser.sys.mjs");
        let search = await getSearchService();
        let engine = search.getEngineByName(data.search);
        if (engine && search.defaultEngine?.name != data.search) {
          await search.setDefault(engine, search.CHANGE_REASON?.UNKNOWN ?? 0);
        }
      }
    } finally {
      this._applying = false;
    }
  },

  /** Brings this computer and the account in line. Safe to call any time. */
  sync(options = {}) {
    if (!this._syncing) {
      this._syncing = this._sync(options).finally(() => {
        this._syncing = null;
        this._schedule(SYNC_INTERVAL_MS);
      });
    }
    return this._syncing;
  },

  async _sync({ firstSync = false } = {}) {
    if (!this.signedIn) {
      return;
    }
    let token = this._account.token;
    let known = Services.prefs.getIntPref(PREF_SYNC_VERSION, 0);
    let remote = await call("GET", "sync", { token });
    if (remote.status == 401) {
      // signed out on lineinc.ro (or the password changed)
      log("the account signed this browser out");
      await this._save(null);
      this.lastError = "signed_out";
      this._changed();
      return;
    }
    if (!remote.ok) {
      throw new Error("sync: HTTP " + remote.status);
    }
    let { version, data } = remote.body;
    if (data && (version > known || firstSync)) {
      // newer settings from another computer; ours that changed meanwhile win
      let mine = await this._collect();
      let changed = [...this._dirty];
      await this._apply(data);
      for (let key of changed) {
        this._dirty.add(key);
      }
      if (!changed.length) {
        Services.prefs.setIntPref(PREF_SYNC_VERSION, version);
        this._done();
        return;
      }
      data = this._merge(data, mine, changed);
    } else {
      data = null;
    }
    if (!this._dirty.size && version) {
      Services.prefs.setIntPref(PREF_SYNC_VERSION, version);
      this._done();
      return;
    }
    // upload: everything (first time) or the merge
    let doc = data || (await this._collect());
    for (let attempt = 0; attempt < 3; attempt++) {
      let put = await call("PUT", "sync", { token, data: { base_version: version, data: doc } });
      if (put.ok) {
        Services.prefs.setIntPref(PREF_SYNC_VERSION, put.body.version);
        this._dirty.clear();
        this._done();
        return;
      }
      if (put.status != 409) {
        throw new Error("sync: HTTP " + put.status);
      }
      // someone else wrote first: take theirs, keep ours on top, try again
      version = put.body.version;
      doc = this._merge(put.body.data, await this._collect(), [...this._dirty]);
    }
    throw new Error("sync: too many conflicts");
  },

  _merge(theirs, mine, keys) {
    let out = { prefs: { ...(theirs.prefs || {}) }, theme: theirs.theme || "", search: theirs.search || "", zoom: theirs.zoom ?? null };
    for (let key of keys) {
      if (key == "theme" || key == "search" || key == "zoom") {
        out[key] = mine[key];
      } else if (key in mine.prefs) {
        out.prefs[key] = mine.prefs[key];
      }
    }
    return out;
  },

  _done() {
    this.lastSync = Date.now();
    this.lastError = "";
    this._changed();
  },

  _schedule(ms) {
    if (!this.signedIn) {
      return;
    }
    if (!this._timer) {
      this._timer = Cc["@mozilla.org/timer;1"].createInstance(Ci.nsITimer);
    }
    this._timer.cancel();
    this._timer.initWithCallback(() => {
      this.sync().catch(e => {
        this.lastError = "offline";
        console.error(e);
      });
    }, ms, Ci.nsITimer.TYPE_ONE_SHOT);
  },

  _localChange(key) {
    if (this._applying || !this.signedIn) {
      return;
    }
    this._dirty.add(key);
    this._schedule(SYNC_DELAY_MS);
  },

  // nsIObserver: a synced pref, or the default search engine, changed here
  observe(subject, topic, data) {
    if (topic == "nsPref:changed") {
      this._localChange(data);
    } else if (topic == "browser-search-engine-modified" && data == "engine-default") {
      this._localChange("search");
    }
  },

  // nsIContentPrefObserver: the default page zoom changed here (group null = global)
  onContentPrefSet(group, name) {
    if (name == ZOOM && !group) {
      this._localChange("zoom");
    }
  },
  onContentPrefRemoved(group, name) {
    if (name == ZOOM && !group) {
      this._localChange("zoom");
    }
  },

  // AddonManager listener: another theme was turned on here
  onEnabled(addon) {
    if (addon.type == "theme") {
      this._localChange("theme");
    }
  },

  QueryInterface: ChromeUtils.generateQI(["nsIObserver", "nsIContentPrefObserver"]),
};

ChromeUtils.defineESModuleGetters(lazy, {
  setTimeout: "resource://gre/modules/Timer.sys.mjs",
});
lazy.setTimeoutOnce = (fn, ms) => lazy.setTimeout(fn, ms);
