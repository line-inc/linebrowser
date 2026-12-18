/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Line Browser first-run setup (about:linesetup) - Line Inc.
// Privileged page (like about:preferences): it changes settings directly.

const { LineBrowser, getSearchService } = ChromeUtils.importESModule(
  "resource:///modules/LineBrowser.sys.mjs"
);
const { AddonManager } = ChromeUtils.importESModule(
  "resource://gre/modules/AddonManager.sys.mjs"
);

/** Modules move between Gecko versions (resource:///modules -> moz-src:///). */
function importModule(name, mozSrcDir) {
  try {
    return ChromeUtils.importESModule(`moz-src:///${mozSrcDir}/${name}`);
  } catch (e) {
    return ChromeUtils.importESModule(`resource:///modules/${name}`);
  }
}

const PREF_STEP = "linebrowser.setup.step";
const prefs = Services.prefs;
const win = window.browsingContext.topChromeWindow;

// ---------------------------------------------------------------- strings
const STRINGS = {
  en: {
    step: (n, t) => `Step ${n} of ${t}`, skip: "Skip", back: "Back", next: "Next",
    start: "Start browsing", restart: "Restart in this language",
    langTitle: "Choose your language", langSub: "You can change this later in Settings",
    welcomeTitle: "Browse freely, browse privately",
    welcomeSub: "Zero trackers · No telemetry · Made by Line Inc.",
    f_shield: ["Line Shield", "Ads and trackers blocked on every site (uBlock Origin)"],
    f_copy: ["Universal Copy", "Select and copy text on sites that block copying"],
    f_ai: ["AI Overview Blocker", "Hide forced AI answers on Google, Bing and DuckDuckGo"],
    f_burn: ["Burn Data", "One click wipes history, cookies and cache, and closes every tab"],
    f_split: ["Split view & tab groups", "Two sites side by side, tabs grouped by topic"],
    themeTitle: "Personalize your look", themeSub: "Line green, your way",
    t_dark: "Line Dark", t_light: "Line Light", t_system: "Follow system",
    searchTitle: "Choose your search engine", searchSub: (n) => `Selected: ${n}`,
    layoutTitle: "Choose your tab layout", layoutSub: "Change it any time in Settings → General",
    l_top: ["Tabs on top", "Classic horizontal tabs"],
    l_side: ["Vertical tabs", "Tabs in the sidebar, great for many tabs"],
    l_compact: ["Compact", "Tabs on top, smaller toolbars"],
    privTitle: "Choose your privacy mode", privSub: "Direct is fastest. A proxy hides your address.",
    p_strict: ["Strict protection", "Blocks trackers, cross-site cookies and fingerprinters"],
    p_https: ["HTTPS-only", "Always use secure connections"],
    p_cookies: ["Reject cookie banners", "Says no to cookie pop-ups for you"],
    p_burn: ["Clear data when Line closes", "History, cookies and cache are wiped on exit"],
    netTitle: "Network routing",
    n_direct: ["Direct connection", "Fastest. Your internet provider sees which sites you visit."],
    n_tor: ["Tor", "Uses Tor running on this computer (127.0.0.1:9050). Slower, hides your address."],
    n_socks: ["Custom SOCKS5 proxy", "Your own proxy or VPN port"],
    host: "Host", port: "Port",
    rec: "Recommended", priv: "Private", adv: "Advanced",
    extTitle: "Real extensions, real protection", extSub: "Firefox add-ons work in Line Browser",
    installed: "Installed", install: "Install", installing: "Installing…", failed: "Failed, try again",
    x_shield: ["Line Shield (uBlock Origin)", "Already installed and on"],
    x_dark: ["Dark Reader", "Dark mode for every website"],
    x_sponsor: ["SponsorBlock", "Skip sponsor segments on YouTube"],
    x_bitwarden: ["Bitwarden", "Free, open-source password manager"],
    x_ublacklist: ["uBlacklist", "Hide sites you choose from search results"],
    updTitle: "Updates and account", updSub: "Line updates itself, signed by Line Inc.",
    u_auto: ["Install updates automatically", "Recommended"],
    u_ask: ["Ask me before installing", "You decide when"],
    checkNow: "Check for updates now", checking: "Checking…",
    upToDate: "Line Browser is up to date", updFound: (v) => `Update ${v} found — it installs on restart`,
    updError: "Could not check for updates (no internet or no release yet)",
    acctTitle: "Account",
    a_moz: ["Mozilla account", "Sync bookmarks, passwords, history and tabs (end-to-end encrypted by Mozilla)"],
    a_line: ["Line account", "Your Line settings (theme, search, layout, privacy) on every computer, and Line Inc. support"],
    signIn: "Sign in", lineCode: "On lineinc.ro, check that this code is shown and approve it:", lineWait: "Waiting for approval…",
    lineDone: "Signed in as {email}", lineFail: "Sign-in was not approved. Try again.", cancel: "Cancel",
    doneTitle: "Set Line as your default browser", doneSub: "Fast · Private · Secure every day",
    importBtn: "Import from another browser", defaultBtn: "Set as default browser",
    isDefault: "Line Browser is your default browser",
  },
  ro: {
    step: (n, t) => `Pasul ${n} din ${t}`, skip: "Sari peste", back: "Înapoi", next: "Înainte",
    start: "Începe navigarea", restart: "Repornește în această limbă",
    langTitle: "Alege limba", langSub: "O poți schimba oricând din Setări",
    welcomeTitle: "Navighează liber, navighează privat",
    welcomeSub: "Zero urmăritori · Fără telemetrie · Făcut de Line Inc.",
    f_shield: ["Line Shield", "Reclame și urmăritori blocați pe orice site (uBlock Origin)"],
    f_copy: ["Universal Copy", "Selectezi și copiezi text pe site-urile care blochează copierea"],
    f_ai: ["Blocare AI Overview", "Ascunde răspunsurile AI forțate pe Google, Bing și DuckDuckGo"],
    f_burn: ["Burn Data", "Un clic șterge istoricul, cookie-urile și cache-ul și închide toate filele"],
    f_split: ["Ecran împărțit și grupuri de file", "Două site-uri unul lângă altul, file grupate pe teme"],
    themeTitle: "Personalizează aspectul", themeSub: "Verdele Line, cum îți place",
    t_dark: "Line întunecat", t_light: "Line luminos", t_system: "Ca sistemul",
    searchTitle: "Alege motorul de căutare", searchSub: (n) => `Selectat: ${n}`,
    layoutTitle: "Alege aranjarea filelor", layoutSub: "O poți schimba oricând din Setări → General",
    l_top: ["File sus", "File orizontale clasice"],
    l_side: ["File verticale", "File în bara laterală, bune pentru multe file"],
    l_compact: ["Compact", "File sus, bare mai mici"],
    privTitle: "Alege modul de confidențialitate", privSub: "Direct e cel mai rapid. Un proxy îți ascunde adresa.",
    p_strict: ["Protecție strictă", "Blochează urmăritorii, cookie-urile între site-uri și amprentarea"],
    p_https: ["Doar HTTPS", "Folosește mereu conexiuni securizate"],
    p_cookies: ["Refuză bannerele de cookie", "Spune nu în locul tău la ferestrele de cookie"],
    p_burn: ["Șterge datele la închidere", "Istoricul, cookie-urile și cache-ul se șterg la ieșire"],
    netTitle: "Rutarea rețelei",
    n_direct: ["Conexiune directă", "Cea mai rapidă. Furnizorul de internet vede ce site-uri vizitezi."],
    n_tor: ["Tor", "Folosește Tor pornit pe acest calculator (127.0.0.1:9050). Mai lent, îți ascunde adresa."],
    n_socks: ["Proxy SOCKS5 propriu", "Proxy-ul tău sau portul VPN-ului"],
    host: "Gazdă", port: "Port",
    rec: "Recomandat", priv: "Privat", adv: "Avansat",
    extTitle: "Extensii reale, protecție reală", extSub: "Suplimentele Firefox merg în Line Browser",
    installed: "Instalat", install: "Instalează", installing: "Se instalează…", failed: "Eșuat, încearcă iar",
    x_shield: ["Line Shield (uBlock Origin)", "Deja instalat și pornit"],
    x_dark: ["Dark Reader", "Mod întunecat pentru orice site"],
    x_sponsor: ["SponsorBlock", "Sare peste reclamele sponsorilor pe YouTube"],
    x_bitwarden: ["Bitwarden", "Manager de parole gratuit, open-source"],
    x_ublacklist: ["uBlacklist", "Ascunde din căutări site-urile alese de tine"],
    updTitle: "Actualizări și cont", updSub: "Line se actualizează singur, semnat de Line Inc.",
    u_auto: ["Instalează actualizările automat", "Recomandat"],
    u_ask: ["Întreabă-mă înainte", "Tu decizi când"],
    checkNow: "Verifică acum actualizările", checking: "Se verifică…",
    upToDate: "Line Browser este la zi", updFound: (v) => `Actualizarea ${v} a fost găsită — se instalează la repornire`,
    updError: "Nu am putut verifica (fără internet sau nicio versiune publicată încă)",
    acctTitle: "Cont",
    a_moz: ["Cont Mozilla", "Sincronizează marcaje, parole, istoric și file (criptate integral de Mozilla)"],
    a_line: ["Cont Line", "Setările Line (temă, căutare, aspect, confidențialitate) pe fiecare calculator, și suport Line Inc."],
    signIn: "Conectare", lineCode: "Pe lineinc.ro, verifică dacă apare acest cod și aprobă-l:", lineWait: "Se așteaptă aprobarea…",
    lineDone: "Conectat ca {email}", lineFail: "Conectarea nu a fost aprobată. Încearcă din nou.", cancel: "Anulează",
    doneTitle: "Fă din Line browserul implicit", doneSub: "Rapid · Privat · Sigur în fiecare zi",
    importBtn: "Importă din alt browser", defaultBtn: "Setează ca browser implicit",
    isDefault: "Line Browser este browserul implicit",
  },
};
const lang = (Services.locale.appLocaleAsBCP47 || "en").split("-")[0];
const T = { ...STRINGS.en, ...(STRINGS[lang] || {}) };

// ---------------------------------------------------------------- helpers
const $ = (id) => document.getElementById(id);
function h(tag, attrs = {}, ...children) {
  let el = document.createElement(tag);
  for (let [k, v] of Object.entries(attrs)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, "");
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (let c of children.flat()) {
    if (c != null) el.append(c);
  }
  return el;
}

/** A single-choice list; returns the container. */
function choices(items, selected, onPick, { row = false, cls = "" } = {}) {
  let box = h("div", { class: `choices ${row ? "row" : ""} ${cls}`, role: "radiogroup" });
  for (let it of items) {
    let btn = h("button", {
      class: "choice", type: "button", role: "radio",
      "aria-checked": String(it.id === selected),
      onclick: () => {
        for (let b of box.children) b.setAttribute("aria-checked", String(b === btn));
        onPick(it.id);
      },
    },
      it.icon ? (it.icon.startsWith?.("<") ? null : h("span", { class: "big" }, it.icon)) : null,
      it.img ? h("img", { src: it.img, alt: "" }) : null,
      h("span", { class: "grow" }, it.label, it.tag ? h("span", { class: "tag" }, it.tag) : null,
        it.desc ? h("small", {}, it.desc) : null),
      row ? null : h("span", { class: "check" }, "✓"));
    box.append(btn);
  }
  return box;
}

function toggle([label, desc], checked, onChange) {
  let input = h("input", { type: "checkbox", class: "switch", "aria-label": label });
  input.checked = checked;
  input.addEventListener("change", () => onChange(input.checked));
  return h("label", { class: "toggle-row" },
    h("span", { class: "grow" }, label, h("small", {}, desc)), input);
}

function feature(icon, [title, desc]) {
  return h("div", { class: "card feature" },
    h("span", { class: "icon" }, icon), h("div", {}, h("b", {}, title), h("span", {}, desc)));
}

// ---------------------------------------------------------------- steps
// Line account row: sign in by approving a code on lineinc.ro (LineAccount.sys.mjs)
function lineAccountRow() {
  const { LineAccount } = ChromeUtils.importESModule("resource:///modules/LineAccount.sys.mjs");
  LineAccount.init();
  let side = h("div", { class: "inline" });
  let info = h("span", {}, T.a_line[1]);
  let row = h("div", { class: "feature", style: "margin-top:0.75rem" }, h("span", { class: "icon" }, "▣"),
    h("div", { style: "flex:1" }, h("b", {}, T.a_line[0]), info), side);
  const render = () => {
    let p = LineAccount.pending;
    if (LineAccount.signedIn) {
      info.textContent = T.lineDone.replace("{email}", LineAccount.account.email);
      side.replaceChildren();
    } else if (p) {
      info.replaceChildren(T.lineCode, " ", h("b", { class: "code" }, p.userCode), " · " + T.lineWait);
      side.replaceChildren(h("button", { class: "action", type: "button", onclick: () => LineAccount.cancelSignIn() }, T.cancel));
    } else {
      info.textContent = LineAccount.lastError == "denied" || LineAccount.lastError == "expired" ? T.lineFail : T.a_line[1];
      side.replaceChildren(h("button", { class: "action", type: "button", onclick: async (e) => {
        e.target.disabled = true;
        try { await LineAccount.startSignIn(win); } catch (err) { info.textContent = String(err.message || err); e.target.disabled = false; }
      } }, T.signIn));
    }
  };
  const observer = { observe: render };
  Services.obs.addObserver(observer, "linebrowser-account-changed");
  window.addEventListener("unload", () => Services.obs.removeObserver(observer, "linebrowser-account-changed"));
  render();
  return row;
}

let pendingLocale = null;

const STEPS = [
  // 1. Language
  async () => {
    let list = await (await fetch("chrome://browser/content/linebrowser/locales.json")).json();
    let current = prefs.getStringPref("linebrowser.language", Services.locale.appLocaleAsBCP47);
    if (!list.some(l => l.code == current)) current = "en-US";
    pendingLocale = null;
    return {
      title: T.langTitle, sub: T.langSub,
      body: choices(list.map(l => ({ id: l.code, label: l.name, desc: l.english != l.name ? l.english : null })),
        current, (code) => {
          pendingLocale = code == current ? null : code;
          $("next").textContent = pendingLocale ? T.restart : T.next;
        }, { cls: "list" }),
      next: async () => {
        if (!pendingLocale) return true;
        $("next").disabled = true;
        $("next").textContent = T.installing;
        try {
          await LineBrowser.installLanguage(pendingLocale);
        } catch (e) {
          console.error(e);
          $("next").disabled = false;
          $("next").textContent = T.failed;
          return false;
        }
        prefs.setIntPref(PREF_STEP, 1);
        Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit | Ci.nsIAppStartup.eRestart);
        return false;
      },
    };
  },
  // 2. Welcome
  async () => ({
    title: T.welcomeTitle, sub: T.welcomeSub,
    body: [feature("🛡️", T.f_shield), feature("📋", T.f_copy), feature("🚫", T.f_ai),
      feature("🔥", T.f_burn), feature("◫", T.f_split)],
  }),
  // 3. Theme
  async () => {
    let active = (await AddonManager.getAddonsByTypes(["theme"])).find(a => a.isActive)?.id;
    let current = Object.entries({ dark: "line-dark@lineinc.ro", light: "line-light@lineinc.ro" })
      .find(([, id]) => id == active)?.[0] || "system";
    return {
      title: T.themeTitle, sub: T.themeSub,
      body: choices([
        { id: "dark", icon: "🌙", label: T.t_dark },
        { id: "light", icon: "☀️", label: T.t_light },
        { id: "system", icon: "🖥️", label: T.t_system },
      ], current, (t) => LineBrowser.setTheme(t), { row: true }),
    };
  },
  // 4. Search engine
  async () => {
    let search = await getSearchService();
    let engines = await search.getVisibleEngines();
    let extra = [
      { name: "Brave Search", url: "https://search.brave.com/search?q={searchTerms}", suggestUrl: "https://search.brave.com/api/suggest?q={searchTerms}" },
      { name: "Startpage", url: "https://www.startpage.com/sp/search?query={searchTerms}" },
      { name: "Qwant", url: "https://www.qwant.com/?q={searchTerms}", suggestUrl: "https://api.qwant.com/v3/suggest?q={searchTerms}&client=opensearch" },
      { name: "Ecosia", url: "https://www.ecosia.org/search?q={searchTerms}" },
    ].filter(x => !engines.some(e => e.name.toLowerCase().startsWith(x.name.split(" ")[0].toLowerCase())));
    let def = await search.getDefault();
    let items = [];
    for (let e of engines) {
      let img = null;
      try { img = (await e.getIconURL?.()) || e.iconURI?.spec; } catch (err) {}
      items.push({ id: "engine:" + e.name, label: e.name, img: img || null });
    }
    for (let x of extra) items.push({ id: "extra:" + x.name, label: x.name, icon: "🔎" });
    let sub = h("span", {}, T.searchSub(def.name));
    return {
      title: T.searchTitle, sub,
      body: choices(items, "engine:" + def.name, async (id) => {
        let [kind, name] = [id.slice(0, id.indexOf(":")), id.slice(id.indexOf(":") + 1)];
        let engine = search.getEngineByName(name);
        if (!engine && kind == "extra") {
          let x = extra.find(e => e.name == name);
          // Gecko 115: addUserEngine(name, url, alias); newer: addUserEngine(formInfo)
          let impl = search.wrappedJSObject || search;
          engine = impl.addUserEngine.length >= 2
            ? await impl.addUserEngine(x.name, x.url, "")
            : await impl.addUserEngine({ name: x.name, url: x.url, suggestUrl: x.suggestUrl });
        }
        let reason = search.CHANGE_REASON?.USER ?? 0;
        await search.setDefault(engine, reason);
        await search.setDefaultPrivate(engine, reason);
        sub.textContent = T.searchSub(name);
      }, { cls: "list" }),
    };
  },
  // 5. Layout
  async () => {
    let current = prefs.getBoolPref("sidebar.verticalTabs", false) ? "side"
      : prefs.getIntPref("browser.uidensity", 0) == 1 ? "compact" : "top";
    return {
      title: T.layoutTitle, sub: T.layoutSub,
      body: choices([
        { id: "top", icon: "▭", label: T.l_top[0], desc: T.l_top[1] },
        // vertical tabs exist from Gecko 130 on (not in the Legacy edition)
        ...(Services.vc.compare(Services.appinfo.platformVersion, "130") >= 0
          ? [{ id: "side", icon: "▯", label: T.l_side[0], desc: T.l_side[1] }] : []),
        { id: "compact", icon: "▬", label: T.l_compact[0], desc: T.l_compact[1] },
      ], current, (l) => {
        prefs.setBoolPref("sidebar.revamp", true);
        prefs.setBoolPref("sidebar.verticalTabs", l == "side");
        prefs.setIntPref("browser.uidensity", l == "compact" ? 1 : 0);
      }, { row: true }),
    };
  },
  // 6. Privacy + network
  async () => {
    let strict = prefs.getStringPref("browser.contentblocking.category", "standard") == "strict";
    let socksHost = prefs.getStringPref("network.proxy.socks", "");
    let socksPort = prefs.getIntPref("network.proxy.socks_port", 0);
    let mode = prefs.getIntPref("network.proxy.type", 5) != 1 ? "direct"
      : socksHost == "127.0.0.1" && socksPort == 9050 ? "tor" : "socks";
    let host = h("input", { type: "text", placeholder: T.host, value: mode == "socks" ? socksHost : "" });
    let port = h("input", { type: "number", placeholder: T.port, min: 1, max: 65535, value: mode == "socks" ? socksPort : "" });
    let custom = h("div", { class: "inline", hidden: mode != "socks" }, host, port);
    let setProxy = (m) => {
      custom.hidden = m != "socks";
      if (m == "direct") {
        prefs.setIntPref("network.proxy.type", 5);
        return;
      }
      let [ph, pp] = m == "tor" ? ["127.0.0.1", 9050] : [host.value.trim(), parseInt(port.value, 10)];
      if (!ph || !(pp > 0 && pp < 65536)) return;
      prefs.setIntPref("network.proxy.type", 1);
      prefs.setStringPref("network.proxy.socks", ph);
      prefs.setIntPref("network.proxy.socks_port", pp);
      prefs.setIntPref("network.proxy.socks_version", 5);
      prefs.setBoolPref("network.proxy.socks_remote_dns", true);
    };
    host.addEventListener("change", () => setProxy("socks"));
    port.addEventListener("change", () => setProxy("socks"));
    return {
      title: T.privTitle, sub: T.privSub,
      body: [
        h("div", { class: "card" },
          toggle(T.p_strict, strict, v => prefs.setStringPref("browser.contentblocking.category", v ? "strict" : "standard")),
          toggle(T.p_https, prefs.getBoolPref("dom.security.https_only_mode", false), v => prefs.setBoolPref("dom.security.https_only_mode", v)),
          toggle(T.p_cookies, prefs.getIntPref("cookiebanners.service.mode", 0) > 0, v => {
            prefs.setIntPref("cookiebanners.service.mode", v ? 1 : 0);
            prefs.setIntPref("cookiebanners.service.mode.privateBrowsing", v ? 1 : 0);
          }),
          toggle(T.p_burn, prefs.getBoolPref("privacy.sanitize.sanitizeOnShutdown", false), v => {
            prefs.setBoolPref("privacy.sanitize.sanitizeOnShutdown", v);
            prefs.setBoolPref("privacy.clearOnShutdown_v2.historyFormDataAndDownloads", v);
            prefs.setBoolPref("privacy.clearOnShutdown_v2.cookiesAndStorage", v);
            prefs.setBoolPref("privacy.clearOnShutdown_v2.cache", v);
            for (let k of ["history", "formdata", "downloads", "cookies", "cache", "sessions", "offlineApps"]) {
              prefs.setBoolPref("privacy.clearOnShutdown." + k, v); // Gecko 115 names
            }
          })),
        h("div", { class: "card" }, h("h2", {}, T.netTitle),
          choices([
            { id: "direct", label: T.n_direct[0], tag: T.rec, desc: T.n_direct[1] },
            { id: "tor", label: T.n_tor[0], tag: T.priv, desc: T.n_tor[1] },
            { id: "socks", label: T.n_socks[0], tag: T.adv, desc: T.n_socks[1] },
          ], mode, setProxy),
          custom),
      ],
    };
  },
  // 7. Extensions
  async () => {
    const ADDONS = [
      { id: "uBlock0@raymondhill.net", text: T.x_shield, icon: "🛡️" },
      { id: "addon@darkreader.org", slug: "darkreader", text: T.x_dark, icon: "🌗" },
      { id: "sponsorBlocker@ajay.app", slug: "sponsorblock", text: T.x_sponsor, icon: "⏭️" },
      { id: "{446900e4-71c2-419f-a6a7-df9c091e268b}", slug: "bitwarden-password-manager", text: T.x_bitwarden, icon: "🔐" },
      { id: "@ublacklist", slug: "ublacklist", text: T.x_ublacklist, icon: "🚷" },
    ];
    let rows = [];
    for (let a of ADDONS) {
      let have = await AddonManager.getAddonByID(a.id);
      let status = h("button", { class: "action", type: "button", disabled: !!have || !a.slug },
        have || !a.slug ? T.installed : T.install);
      status.addEventListener("click", async () => {
        status.disabled = true;
        status.textContent = T.installing;
        try {
          let install = await AddonManager.getInstallForURL(
            `https://addons.mozilla.org/firefox/downloads/latest/${a.slug}/latest.xpi`,
            { telemetryInfo: { source: "linebrowser-setup" } });
          await install.install();
          status.textContent = T.installed;
        } catch (e) {
          console.error(e);
          status.disabled = false;
          status.textContent = T.failed;
        }
      });
      rows.push(h("div", { class: "card feature" }, h("span", { class: "icon" }, a.icon),
        h("div", { class: "grow", style: "flex:1" }, h("b", {}, a.text[0]), h("span", {}, a.text[1])), status));
    }
    return { title: T.extTitle, sub: T.extSub, body: rows };
  },
  // 8. Updates + account
  async () => {
    const { UpdateUtils } = ChromeUtils.importESModule("resource://gre/modules/UpdateUtils.sys.mjs");
    let auto = true;
    try { auto = await UpdateUtils.getAppUpdateAutoEnabled(); } catch (e) {}
    let status = h("div", { class: "status" });
    let check = h("button", { class: "action", type: "button" }, T.checkNow);
    check.addEventListener("click", () => checkForUpdates(check, status));
    return {
      title: T.updTitle, sub: T.updSub,
      body: [
        h("div", { class: "card" },
          choices([
            { id: "auto", label: T.u_auto[0], desc: T.u_auto[1] },
            { id: "ask", label: T.u_ask[0], desc: T.u_ask[1] },
          ], auto ? "auto" : "ask", (m) => UpdateUtils.setAppUpdateAutoEnabled(m == "auto").catch(console.error)),
          h("div", { class: "inline" }, check), status),
        h("div", { class: "card" }, h("h2", {}, T.acctTitle),
          h("div", { class: "feature" }, h("span", { class: "icon" }, "☁"),
            h("div", { style: "flex:1" }, h("b", {}, T.a_moz[0]), h("span", {}, T.a_moz[1])),
            h("button", { class: "action", type: "button", onclick: () => win.gSync?.openFxAEmailFirstPage?.("linesetup") ?? win.openPreferences("paneSync") }, T.signIn)),
          lineAccountRow()),
      ],
    };
  },
  // 9. Import + default browser
  async () => {
    const { ShellService } = importModule("ShellService.sys.mjs", "browser/components/shell");
    let status = h("div", { class: "status" });
    let isDefault = () => { try { return ShellService.isDefaultBrowser(false, false); } catch (e) { return false; } };
    if (isDefault()) { status.textContent = T.isDefault; status.className = "status ok"; }
    let setDefault = h("button", { class: "action wide", type: "button" }, T.defaultBtn);
    setDefault.addEventListener("click", async () => {
      try {
        await ShellService.setDefaultBrowser(false);
      } catch (e) {
        console.error(e);
      }
      setTimeout(() => {
        if (isDefault()) { status.textContent = T.isDefault; status.className = "status ok"; }
      }, 1500);
    });
    let importBtn = h("button", { class: "action wide", type: "button" }, T.importBtn);
    importBtn.addEventListener("click", () => {
      const { MigrationUtils } = importModule("MigrationUtils.sys.mjs", "browser/components/migration");
      MigrationUtils.showMigrationWizard(win, { entrypoint: MigrationUtils.MIGRATION_ENTRYPOINTS?.FIRSTRUN });
    });
    return {
      title: T.doneTitle, sub: T.doneSub,
      body: [h("div", { class: "card" }, importBtn), h("div", { class: "card" }, setDefault, status),
        feature("🛡️", T.f_shield), feature("⚡", [T.p_https[0], T.p_https[1]])],
      last: true,
    };
  },
];

async function checkForUpdates(button, status) {
  button.disabled = true;
  status.className = "status";
  status.textContent = T.checking;
  try {
    const { AppUpdater } = ChromeUtils.importESModule("resource://gre/modules/AppUpdater.sys.mjs");
    let updater = new AppUpdater();
    let done = new Promise(resolve => {
      updater.addListener((st, ...args) => {
        let S = AppUpdater.STATUS;
        if (st == S.NO_UPDATES_FOUND) resolve(["ok", T.upToDate]);
        else if (st == S.READY_FOR_RESTART || st == S.DOWNLOADING || st == S.DOWNLOAD_AND_INSTALL)
          resolve(["ok", T.updFound(updater.update?.displayVersion || "")]);
        else if (S.isTerminalFailure?.(st) || st == S.CHECKING_FAILED || st == S.DOWNLOAD_FAILED || st == S.INTERNAL_ERROR)
          resolve(["err", T.updError]);
      });
    });
    updater.check();
    let [cls, text] = await Promise.race([done, new Promise(r => setTimeout(() => r(["err", T.updError]), 60000))]);
    status.className = "status " + cls;
    status.textContent = text;
  } catch (e) {
    console.error(e);
    status.className = "status err";
    status.textContent = T.updError;
  }
  button.disabled = false;
}

// ---------------------------------------------------------------- flow
let index = Math.min(prefs.getIntPref(PREF_STEP, 0), STEPS.length - 1);
let current = null;

function finish() {
  prefs.setBoolPref("linebrowser.setup.done", true);
  prefs.clearUserPref(PREF_STEP);
  window.location.replace("about:home");
}

async function show(i) {
  index = i;
  prefs.setIntPref(PREF_STEP, i);
  current = await STEPS[i]();
  $("step-pill").textContent = T.step(i + 1, STEPS.length);
  let pose = i == 0 ? "hello" : current.last ? "happy" : "laptop";
  let dash = $("dash");
  if (!dash.src.endsWith(`dash-${pose}.svg`)) {
    dash.src = `chrome://browser/content/linebrowser/dash/dash-${pose}.svg`;
    dash.classList.remove("pop");
    void dash.offsetWidth; // restart the animation
    dash.classList.add("pop");
  }
  $("title").textContent = current.title;
  $("subtitle").replaceChildren(current.sub);
  $("body").replaceChildren(...[current.body].flat());
  $("dots").replaceChildren(...STEPS.map((_, j) => h("i", { class: j == i ? "on" : "" })));
  $("back").hidden = i == 0;
  $("skip").hidden = !!current.last;
  $("next").disabled = false;
  $("next").textContent = current.last ? T.start : T.next;
  document.documentElement.lang = lang;
  $("title").focus?.();
}

$("skip").textContent = T.skip;
$("back").textContent = T.back;
$("skip").addEventListener("click", finish);
$("back").addEventListener("click", () => index > 0 && show(index - 1));
$("next").addEventListener("click", async () => {
  if (current.next && !(await current.next())) return;
  if (current.last) finish();
  else show(index + 1);
});
document.addEventListener("keydown", (e) => {
  if (e.key == "Escape") finish();
});
show(index);
