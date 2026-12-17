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
for (let [label, desc, get, set] of TOGGLES.filter(Boolean)) {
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
  $("toggles").append(row);
}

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
