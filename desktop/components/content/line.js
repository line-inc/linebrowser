/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// about:line - Line Browser hub (Line Inc.)
const { LineBrowser } = ChromeUtils.importESModule(
  "resource:///modules/LineBrowser.sys.mjs"
);
const { AppConstants } = ChromeUtils.importESModule(
  "resource://gre/modules/AppConstants.sys.mjs"
);
const prefs = Services.prefs;
const win = window.browsingContext.topChromeWindow;
const $ = (id) => document.getElementById(id);

$("version").textContent =
  `Version ${LineBrowser.version || "?"} · Gecko ${AppConstants.MOZ_APP_VERSION_DISPLAY} · ${Services.appinfo.is64Bit ? 64 : 32}-bit`;

// Web links open as normal tabs, never inside this privileged page.
document.addEventListener("click", (e) => {
  let a = e.target.closest("a[href]");
  if (a) {
    e.preventDefault();
    win.openTrustedLinkIn(a.href, "tab");
  }
});

const HAS_VERTICAL_TABS = Services.vc.compare(Services.appinfo.platformVersion, "130") >= 0;
const TOGGLES = [
  HAS_VERTICAL_TABS && ["Vertical tabs", "Tabs in the sidebar",
    () => prefs.getBoolPref("sidebar.verticalTabs", false),
    (v) => { prefs.setBoolPref("sidebar.revamp", true); prefs.setBoolPref("sidebar.verticalTabs", v); }],
  ["Compact layout", "Smaller toolbars and tabs",
    () => prefs.getIntPref("browser.uidensity", 0) == 1,
    (v) => prefs.setIntPref("browser.uidensity", v ? 1 : 0)],
  ["Strict protection", "Blocks trackers, cross-site cookies, fingerprinters",
    () => prefs.getStringPref("browser.contentblocking.category", "") == "strict",
    (v) => prefs.setStringPref("browser.contentblocking.category", v ? "strict" : "standard")],
  ["HTTPS-only", "Always use secure connections",
    () => prefs.getBoolPref("dom.security.https_only_mode", false),
    (v) => prefs.setBoolPref("dom.security.https_only_mode", v)],
  ["Reject cookie banners", "Says no to cookie pop-ups for you",
    () => prefs.getIntPref("cookiebanners.service.mode", 0) > 0,
    (v) => { prefs.setIntPref("cookiebanners.service.mode", v ? 1 : 0); prefs.setIntPref("cookiebanners.service.mode.privateBrowsing", v ? 1 : 0); }],
  ["Clear data when Line closes", "History, cookies and cache are wiped on exit",
    () => prefs.getBoolPref("privacy.sanitize.sanitizeOnShutdown", false),
    (v) => {
      prefs.setBoolPref("privacy.sanitize.sanitizeOnShutdown", v);
      prefs.setBoolPref("privacy.clearOnShutdown_v2.historyFormDataAndDownloads", v);
      prefs.setBoolPref("privacy.clearOnShutdown_v2.cookiesAndStorage", v);
      prefs.setBoolPref("privacy.clearOnShutdown_v2.cache", v);
      for (let k of ["history", "formdata", "downloads", "cookies", "cache", "sessions", "offlineApps"]) {
        prefs.setBoolPref("privacy.clearOnShutdown." + k, v); // Gecko 115 names
      }
    }],
  ["Tor", "Route traffic through Tor running on this computer (127.0.0.1:9050)",
    () => prefs.getIntPref("network.proxy.type", 5) == 1 && prefs.getStringPref("network.proxy.socks", "") == "127.0.0.1" && prefs.getIntPref("network.proxy.socks_port", 0) == 9050,
    (v) => {
      if (v) {
        prefs.setStringPref("network.proxy.socks", "127.0.0.1");
        prefs.setIntPref("network.proxy.socks_port", 9050);
        prefs.setIntPref("network.proxy.socks_version", 5);
        prefs.setBoolPref("network.proxy.socks_remote_dns", true);
      }
      prefs.setIntPref("network.proxy.type", v ? 1 : 5);
    }],
];
const BROWSING = [
  ["Show bookmarks bar", "Under the address bar, on every page",
    () => prefs.getStringPref("browser.toolbars.bookmarks.visibility", "newtab") == "always",
    (v) => prefs.setStringPref("browser.toolbars.bookmarks.visibility", v ? "always" : "newtab")],
  ["Show full addresses", "Keep https:// and www. in the address bar",
    () => !prefs.getBoolPref("browser.urlbar.trimURLs", true),
    (v) => { prefs.setBoolPref("browser.urlbar.trimURLs", !v); prefs.setBoolPref("browser.urlbar.trimHttps", !v); }],
  ["Double-click closes a tab", "",
    () => prefs.getBoolPref("browser.tabs.closeTabByDblclick", false),
    (v) => prefs.setBoolPref("browser.tabs.closeTabByDblclick", v)],
  ["Ctrl+Tab goes to the last used tab", "Instead of the next tab on the right",
    () => prefs.getBoolPref("browser.ctrlTab.sortByRecentlyUsed", false),
    (v) => prefs.setBoolPref("browser.ctrlTab.sortByRecentlyUsed", v)],
  ["Keep the window open after the last tab", "",
    () => !prefs.getBoolPref("browser.tabs.closeWindowWithLastTab", true),
    (v) => prefs.setBoolPref("browser.tabs.closeWindowWithLastTab", !v)],
  ["Tab previews on hover", "A small picture of the page",
    () => prefs.getBoolPref("browser.tabs.hoverPreview.showThumbnails", true),
    (v) => { prefs.setBoolPref("browser.tabs.hoverPreview.enabled", true); prefs.setBoolPref("browser.tabs.hoverPreview.showThumbnails", v); }],
  ["Unload tabs you don't use", "Saves memory on older computers",
    () => prefs.getBoolPref("browser.tabs.unloadOnLowMemory", false),
    (v) => prefs.setBoolPref("browser.tabs.unloadOnLowMemory", v)],
  ["Block videos that play by themselves", "Sound and silent videos wait for a click",
    () => prefs.getIntPref("media.autoplay.default", 1) == 5,
    (v) => prefs.setIntPref("media.autoplay.default", v ? 5 : 1)],
  ["Smooth scrolling", "",
    () => prefs.getBoolPref("general.smoothScroll", true),
    (v) => prefs.setBoolPref("general.smoothScroll", v)],
  ["Scroll with the middle mouse button", "Click the wheel, then move the mouse",
    () => prefs.getBoolPref("general.autoScroll", false),
    (v) => prefs.setBoolPref("general.autoScroll", v)],
  ["Ask where to save each download", "",
    () => !prefs.getBoolPref("browser.download.useDownloadDir", true),
    (v) => prefs.setBoolPref("browser.download.useDownloadDir", !v)],
  ["Search suggestions", "Suggestions from your search engine while you type",
    () => prefs.getBoolPref("browser.search.suggest.enabled", true),
    (v) => prefs.setBoolPref("browser.search.suggest.enabled", v)],
  ["Check spelling", "In text boxes on websites",
    () => prefs.getIntPref("layout.spellcheckDefault", 1) > 0,
    (v) => prefs.setIntPref("layout.spellcheckDefault", v ? 1 : 0)],
];
function addToggle(container, [label, desc, get, set]) {
  let input = document.createElement("input");
  input.type = "checkbox";
  input.className = "switch";
  input.checked = get();
  input.setAttribute("aria-label", label);
  input.addEventListener("change", () => set(input.checked));
  let row = document.createElement("label");
  row.className = "toggle-row";
  let text = document.createElement("span");
  text.className = "grow";
  let small = document.createElement("small");
  small.textContent = desc;
  text.append(label, small);
  row.append(text, input);
  container.append(row);
}
for (let t of TOGGLES.filter(Boolean)) {
  addToggle($("toggles"), t);
}
for (let t of BROWSING) {
  addToggle($("toggles-browsing"), t);
}

// Personalize: accent colour, tab shape, corners, theme, zoom
const { LINE_ACCENTS } = ChromeUtils.importESModule("resource:///modules/LineBrowser.sys.mjs");
function radio(el, checked) {
  el.setAttribute("role", "radio");
  el.setAttribute("aria-checked", checked);
}
function segmented(id, options, get, set) {
  let box = $(id);
  let render = () => {
    let current = get();
    box.replaceChildren(...options.map(([value, label]) => {
      let b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      radio(b, String(value) == String(current));
      b.addEventListener("click", async () => { await set(value); render(); });
      return b;
    }));
  };
  render();
}
function renderAccents() {
  let current = prefs.getStringPref("linebrowser.accent", "green");
  $("accents").replaceChildren(...Object.entries(LINE_ACCENTS).map(([key, a]) => {
    let b = document.createElement("button");
    b.type = "button";
    b.className = "swatch";
    b.title = a.name;
    b.setAttribute("aria-label", a.name);
    b.style.background = a.color;
    b.style.setProperty("--swatch", a.color);
    radio(b, key == current);
    b.addEventListener("click", () => { prefs.setStringPref("linebrowser.accent", key); renderAccents(); });
    return b;
  }));
}
renderAccents();
segmented("tab-shape", [["square", "Square"], ["rounded", "Rounded"], ["pill", "Pill"]],
  () => prefs.getStringPref("linebrowser.tabs.shape", "rounded"),
  (v) => prefs.setStringPref("linebrowser.tabs.shape", v));
segmented("roundness", [["sharp", "Sharp"], ["normal", "Normal"], ["soft", "Soft"]],
  () => prefs.getStringPref("linebrowser.ui.roundness", "normal"),
  (v) => prefs.setStringPref("linebrowser.ui.roundness", v));
{
  const { LINE_THEMES } = ChromeUtils.importESModule("resource:///modules/LineBrowser.sys.mjs");
  const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
  let active = "dark";
  let themeIds = Object.entries(LINE_THEMES);
  let draw = () => segmented("theme", [["dark", "Line Dark"], ["light", "Line Light"], ["system", "System"]],
    () => active,
    async (v) => { active = v; await LineBrowser.setTheme(v); });
  AddonManager.getAddonsByTypes(["theme"]).then(list => {
    let on = list.find(a => a.isActive);
    let hit = themeIds.find(([, id]) => id == on?.id);
    active = hit ? hit[0] : "";
    draw();
  });
  draw();
}
{
  const ZOOMS = [[0.9, "90%"], [1, "100%"], [1.1, "110%"], [1.25, "125%"]];
  let cps = Cc["@mozilla.org/content-pref/service;1"].getService(Ci.nsIContentPrefService2);
  let ctx = Cu.createLoadContext();
  let zoom = 1;
  let draw = () => segmented("zoom", ZOOMS, () => zoom, (v) => new Promise(done => {
    zoom = v;
    cps.setGlobal("browser.content.full-zoom", v, ctx, { handleCompletion: done });
  }));
  cps.getGlobal("browser.content.full-zoom", ctx, {
    handleResult: r => { zoom = r.value ?? 1; },
    handleCompletion: () => draw(),
  });
  draw();
}
// New tab wallpapers came with Gecko 128: the Legacy edition (115) has none
if (Services.vc.compare(Services.appinfo.platformVersion, "128") < 0) {
  $("wallpapers").closest(".pick-row").hidden = true;
}
$("wallpapers").addEventListener("click", () => {
  const W = "browser.newtabpage.activity-stream.newtabWallpapers.";
  prefs.setBoolPref(W + "enabled", true);
  prefs.setBoolPref(W + "user.enabled", true);
  if (!prefs.getStringPref(W + "wallpaper", "")) {
    prefs.setStringPref(W + "wallpaper", "lineos-15");
  }
  win.openTrustedLinkIn("about:newtab", "tab");
});

$("setup").addEventListener("click", () => {
  prefs.setBoolPref("linebrowser.setup.done", false);
  prefs.clearUserPref("linebrowser.setup.step");
  window.location.replace("about:linesetup");
});
$("updates").addEventListener("click", () => win.openAboutDialog());
$("burn").addEventListener("click", async () => {
  if (!win.confirm("Burn Data: delete history, cookies, site data and cache, and close every tab?")) {
    return;
  }
  await LineBrowser.burnData(win);
});

// Line account: sign in on lineinc.ro, then Line settings sync (LineAccount.sys.mjs)
const { LineAccount } = ChromeUtils.importESModule("resource:///modules/LineAccount.sys.mjs");
LineAccount.init();
function button(text, onclick) {
  let b = document.createElement("button");
  b.className = "action";
  b.type = "button";
  b.textContent = text;
  b.addEventListener("click", onclick);
  return b;
}
function renderAccount() {
  let info = $("account-info");
  let actions = $("account-actions");
  let p = LineAccount.pending;
  if (LineAccount.signedIn) {
    let when = LineAccount.lastSync ? new Date(LineAccount.lastSync).toLocaleTimeString() : "not yet this session";
    info.textContent = `Signed in as ${LineAccount.account.email}. Theme, search engine, layout and privacy settings sync with your other computers. Last sync: ${when}.`;
    if (LineAccount.lastError == "offline") {
      info.textContent += " (lineinc.ro could not be reached; it will try again.)";
    }
    actions.replaceChildren(
      button("Sync now", async (e) => {
        e.target.disabled = true;
        try { await LineAccount.sync(); } catch (err) { info.textContent = "Sync failed: " + (err.message || err); }
        e.target.disabled = false;
      }),
      button("Manage account", () => win.openTrustedLinkIn("https://lineinc.ro/account.html", "tab")),
      button("Sign out", () => LineAccount.signOut()));
  } else if (p) {
    info.replaceChildren("On lineinc.ro, check that this code is shown, then approve it: ");
    let code = document.createElement("b");
    code.className = "code";
    code.textContent = p.userCode;
    info.append(code, " · Waiting for approval…");
    actions.replaceChildren(
      button("Open the page again", () => win.openTrustedLinkIn(p.url, "tab")),
      button("Cancel", () => LineAccount.cancelSignIn()));
  } else {
    let messages = {
      denied: "The sign-in was denied on lineinc.ro.",
      expired: "The code expired before it was approved. Try again.",
      signed_out: "This browser was signed out from your Line account (on lineinc.ro, or after a password change).",
    };
    info.textContent = (messages[LineAccount.lastError] ? messages[LineAccount.lastError] + " " : "") +
      "Sign in to keep your Line settings the same on every computer and to get Line Inc. support. Your password is only typed on lineinc.ro; bookmarks and passwords are never sent to Line Inc.";
    actions.replaceChildren(button("Sign in with Line account", async (e) => {
      e.target.disabled = true;
      try { await LineAccount.startSignIn(win); }
      catch (err) { info.textContent = "lineinc.ro could not be reached: " + (err.message || err); e.target.disabled = false; }
    }));
  }
}
const accountObserver = { observe: renderAccount };
Services.obs.addObserver(accountObserver, "linebrowser-account-changed");
window.addEventListener("unload", () => Services.obs.removeObserver(accountObserver, "linebrowser-account-changed"));
renderAccount();

// Dash, the Line mascot. Easter egg: poke him a few times and he falls asleep;
// type "dash" anywhere on the page and he cheers.
{
  const dash = $("dash");
  const note = $("dash-note");
  const pose = (name) => {
    dash.src = `chrome://browser/content/linebrowser/dash/dash-${name}.svg`;
    dash.classList.remove("wiggle", "pop");
    void dash.offsetWidth; // restart the animation
    dash.classList.add(name == "happy" ? "pop" : "wiggle");
  };
  let pokes = 0;
  let asleep = false;
  let timer = 0;
  const later = (fn, ms) => {
    clearTimeout(timer);
    timer = setTimeout(fn, ms);
  };
  $("dash-button").addEventListener("click", () => {
    if (asleep) {
      asleep = false;
      pokes = 0;
      note.hidden = true;
      pose("happy");
      later(() => pose("hello"), 1800);
      return;
    }
    pokes++;
    if (pokes < 5) {
      pose(pokes == 3 ? "confused" : "hello");
      later(() => { pokes = 0; pose("hello"); }, 2500);
      return;
    }
    clearTimeout(timer);
    asleep = true;
    pose("sleep");
    note.textContent = "Shh… Dash fell asleep. Click him to wake him up.";
    note.hidden = false;
  });
  let typed = "";
  document.addEventListener("keydown", (e) => {
    if (e.target.closest?.("input, textarea, select")) {
      return;
    }
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed == "dash") {
      asleep = false;
      note.hidden = true;
      pose("happy");
      later(() => pose("hello"), 2200);
    }
  });
}
