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

// ---------------------------------------------------------------- Romanian
// about:line is written in English; in Romanian every text on the page is
// swapped as it appears (also the rows and messages made later by this script).
const RO = {
  "Personalize": "Personalizare", "Accent colour": "Culoare de accent",
  "Tabs, address bar, buttons and Settings": "Taburi, bara de adrese, butoane și Setări",
  "Tab shape": "Forma taburilor", "Square": "Pătrate", "Rounded": "Rotunjite", "Pill": "Pastilă",
  "Corners": "Colțuri", "Buttons and the address bar": "Butoanele și bara de adrese",
  "Sharp": "Drepte", "Normal": "Normale", "Soft": "Moi",
  "Theme": "Temă", "Line Dark": "Line întunecat", "Line Light": "Line luminos", "System": "Ca sistemul",
  "Simple view": "Vedere simplă", "Big text and only the buttons you need: for parents and grandparents": "Text mare și doar butoanele necesare: pentru părinți și bunici",
  "Line Guard": "Line Guard", "Warns about sites that copy a bank, a courier or a big service, stops hidden commands in the clipboard and programs that pretend to be documents. On by default.": "Avertizează la site-uri care copiază o bancă, un curier sau un serviciu cunoscut și oprește comenzile ascunse din clipboard și programele care se dau drept documente. Pornit de la început.",
  "Daily time limit": "Limită de timp pe zi", "15 minutes to 2 hours a day for the sites that eat your time.": "Între 15 minute și 2 ore pe zi pentru site-urile care îți mănâncă timpul.",
  "Page zoom": "Mărimea paginilor", "Default size of every website": "Mărimea implicită a fiecărui site",
  "New tab wallpaper": "Fundal pentru fila nouă",
  "Choose…": "Alege…",
  "Quick settings": "Setări rapide", "Tabs and browsing": "Taburi și navigare", "Line account": "Cont Line",
  "toolbar button ▣": "buton în bara de unelte ▣",
  "Universal Copy": "Copiere universală",
  "AI Overview Blocker": "Blocare rezumate AI",
  "Dark pages": "Pagini întunecate", "Make any website dark, per site.": "Orice site devine întunecat, pe fiecare site în parte.",
  "Clean links": "Linkuri curate",
  "Look": "Aspect",
  "Line: the page is a card and Dash opens the menu": "Line: pagina e un card, iar Dash deschide meniul",
  "Line": "Line",
  "Classic": "Clasic",
  "New tab": "Fila nouă",
  "Line Home has sites, notes, a to-do list and a timer": "Line Home are site-uri, notițe, listă de făcut și cronometru",
  "Simple": "Simplă",
  "Choose a LineOS wallpaper or your own picture": "Alege un fundal LineOS sau poza ta",
  "One box for everything": "O casetă pentru orice",
  "Finds open tabs, bookmarks, history and every action of the browser.": "Găsește filele deschise, marcajele, istoricul și orice acțiune a browserului.",
  "Open": "Deschide",
  "Copy text and use right-click on sites that block it.": "Copiezi text și folosești clic dreapta pe site-urile care le blochează.",
  "Hide something": "Ascunde ceva",
  "Click a part of a page and it stays hidden on that site.": "Dai clic pe o parte din pagină și rămâne ascunsă pe acel site.",
  "Easy reading": "Citire ușoară",
  "Bigger spacing and a clear font, per site.": "Spații mai mari și un font clar, pe fiecare site în parte.",
  "Read aloud": "Citește cu voce",
  "Reads the selected text, or the whole article.": "Citește textul selectat sau tot articolul.",
  "Notes for a site": "Notițe pentru un site",
  "Write a note that you see again only on that site.": "Scrii o notiță pe care o revezi doar pe acel site.",
  "Video tools": "Unelte video",
  "Loop, louder ×2 and save a frame as a picture. Keys: S slower, D faster, R reset.": "Repetare, sunet ×2 și salvarea unui cadru ca poză. Taste: S mai încet, D mai repede, R normal.",
  "Tab tools": "Unelte pentru file",
  "Close doubles, sort by site, mute the others, copy all links, save all for later.": "Închide dublurile, sortează pe site-uri, oprește sunetul la celelalte, copiază toate linkurile, salvează tot pentru mai târziu.",
  "Hides AI answers on Google, Bing, DuckDuckGo and Brave. On by default.": "Ascunde răspunsurile AI pe Google, Bing, DuckDuckGo și Brave. Pornită din start.",
  "Hide YouTube Shorts": "Ascunde YouTube Shorts",
  "Takes Shorts out of the home page, search and menu.": "Scoate Shorts din prima pagină, căutare și meniu.",
  "Warm screen": "Ecran cald",
  "Less blue light on every page.": "Mai puțină lumină albastră pe orice pagină.",
  "Right-click a link to copy it without trackers, or selected text with its source.": "Clic dreapta pe un link ca să-l copiezi fără urmăritori sau pe un text selectat ca să-l copiezi cu sursa.",
  "Forget this site": "Uită un site",
  "Deletes the cookies, data and history of one site.": "Șterge cookie-urile, datele și istoricul unui singur site.",
  "Add-ons worth having": "Extensii recomandate",
  "Free add-ons made by other people, from the Mozilla add-ons site. Install only what you need.": "Extensii gratuite făcute de alți oameni, de pe site-ul de extensii Mozilla. Instalează doar ce îți trebuie.",
  "Install": "Instalează",
  "Installing…": "Se instalează…",
  "Installed": "Instalat",
  "Not available, try again": "Nu merge, încearcă din nou",
  "Actions": "Acțiuni", "Run Line setup again": "Pornește din nou configurarea Line",
  "Check for updates": "Caută actualizări", "🔥 Burn Data": "🔥 Șterge tot",
  "About": "Despre", "Privacy Policy": "Politica de confidențialitate", "Terms of Use": "Condiții de utilizare",
  "Source code": "Cod sursă", "Report a problem": "Raportează o problemă",
  "Line Browser is made by Line Inc. on the Gecko engine by Mozilla, under the Mozilla Public License 2.0. Firefox is a trademark of the Mozilla Foundation; Line Browser is not made or endorsed by Mozilla.":
    "Line Browser este făcut de Line Inc. pe motorul Gecko de la Mozilla, sub licența Mozilla Public License 2.0. Firefox este marcă a Mozilla Foundation; Line Browser nu este făcut sau susținut de Mozilla.",
  "Dash, the Line mascot": "Dash, mascota Line",
  "Vertical tabs": "Taburi verticale", "Tabs in the sidebar": "Taburile în bara laterală",
  "Compact layout": "Aspect compact", "Smaller toolbars and tabs": "Bare și taburi mai mici",
  "Strict protection": "Protecție strictă", "Blocks trackers, cross-site cookies, fingerprinters": "Blochează urmăritorii, cookie-urile între site-uri și amprentarea",
  "HTTPS-only": "Doar HTTPS", "Always use secure connections": "Folosește mereu conexiuni securizate",
  "Reject cookie banners": "Refuză bannerele de cookie-uri", "Says no to cookie pop-ups for you": "Spune „nu” în locul tău la ferestrele cu cookie-uri",
  "Clear data when Line closes": "Șterge datele când închizi Line", "History, cookies and cache are wiped on exit": "Istoricul, cookie-urile și memoria cache se șterg la ieșire",
  "Route traffic through Tor running on this computer (127.0.0.1:9050)": "Trimite traficul prin Tor, pornit pe acest calculator (127.0.0.1:9050)",
  "Show bookmarks bar": "Arată bara de marcaje", "Under the address bar, on every page": "Sub bara de adrese, pe fiecare pagină",
  "Show full addresses": "Arată adresele întregi", "Keep https:// and www. in the address bar": "Păstrează https:// și www. în bara de adrese",
  "Double-click closes a tab": "Dublu clic închide tabul",
  "Ctrl+Tab goes to the last used tab": "Ctrl+Tab merge la ultimul tab folosit", "Instead of the next tab on the right": "În loc de tabul următor din dreapta",
  "Keep the window open after the last tab": "Fereastra rămâne deschisă după ultimul tab",
  "Tab previews on hover": "Previzualizare tab la trecerea mouse-ului", "A small picture of the page": "O imagine mică a paginii",
  "Unload tabs you don't use": "Descarcă taburile nefolosite", "Saves memory on older computers": "Economisește memorie pe calculatoarele mai vechi",
  "Block videos that play by themselves": "Blochează videoclipurile care pornesc singure", "Sound and silent videos wait for a click": "Și cele cu sunet, și cele fără așteaptă un clic",
  "Smooth scrolling": "Derulare lină",
  "Scroll with the middle mouse button": "Derulare cu butonul din mijloc", "Click the wheel, then move the mouse": "Apasă rotița, apoi mișcă mouse-ul",
  "Ask where to save each download": "Întreabă unde salvezi fiecare descărcare",
  "Search suggestions": "Sugestii de căutare", "Suggestions from your search engine while you type": "Sugestii de la motorul de căutare în timp ce scrii",
  "Check spelling": "Verificare ortografică", "In text boxes on websites": "În casetele de text de pe site-uri",
  "Cancel": "Anulează", "Manage account": "Gestionează contul", "Open the page again": "Deschide din nou pagina",
  "On lineinc.ro, check that this code is shown, then approve it: ": "Pe lineinc.ro, verifică dacă apare acest cod și aprobă-l: ",
  "Profile picture": "Poza de profil", "Change picture": "Schimbă poza", "Choose from folder…": "Alege din folder…",
  "Remove picture": "Scoate poza", "Close": "Închide", "LineOS pictures": "Poze LineOS",
  "The same picture on lineinc.ro, Line Community and LineOS.": "Aceeași poză pe lineinc.ro, Line Community și LineOS.",
  "2-step verification is on.": "Verificarea în doi pași este pornită.",
  "Line Inc. staff": "Echipa Line Inc.",
  "2-step verification is off. Turn it on so that a password alone is not enough to sign in.":
    "Verificarea în doi pași este oprită. Pornește-o ca parola singură să nu fie de ajuns pentru conectare.",
  "Security": "Securitate", "Turn on 2-step verification": "Pornește verificarea în doi pași",
  "That file is not a picture Line can use. Use JPG, PNG or WebP.": "Fișierul nu e o poză pe care Line o poate folosi. Folosește JPG, PNG sau WebP.",
  "The picture is too big (more than 8 MB).": "Poza este prea mare (peste 8 MB).",
  "Help and community": "Ajutor și comunitate", "Line Support": "Line Support", "Line Community": "Line Community",
  "LINE error codes": "Coduri de eroare LINE", "Contact Line Support": "Contactează Line Support",
  "Report a bug on GitHub": "Raportează o eroare pe GitHub",
  "Guides for LineBrowser, LineOS and your Line account, and what every LINE-XXXX error code means. Ask other people and the Line Inc. team on Line Community.":
    "Ghiduri pentru LineBrowser, LineOS și contul Line, plus ce înseamnă fiecare cod de eroare LINE-XXXX. Întreabă alți utilizatori și echipa Line Inc. pe Line Community.",
  "Sign in with Line account": "Conectare cu contul Line", "Sign out": "Deconectare", "Sync now": "Sincronizează acum",
  "Shh… Dash fell asleep. Click him to wake him up.": "Ssst… Dash a adormit. Dă clic pe el ca să-l trezești.",
  "Burn Data: delete history, cookies, site data and cache, and close every tab?":
    "Șterge tot: istoricul, cookie-urile, datele site-urilor și memoria cache, și închide toate taburile?",
};
const RO_PATTERNS = [
  [/^Version (.+) \((\d+)-bit\) · built on Mozilla Gecko$/, "Versiunea $1 ($2 biți) · făcut pe Mozilla Gecko"],
  [/^Signed in as (.+?)\. Theme, search engine, layout and privacy settings sync with your other computers\. Last sync: (.+)\.$/,
   "Conectat ca $1. Tema, motorul de căutare, aspectul și setările de confidențialitate se sincronizează cu celelalte calculatoare. Ultima sincronizare: $2."],
  [/^Sync failed: /, "Sincronizarea a eșuat: "],
  [/^The picture could not be changed: /, "Poza nu a putut fi schimbată: "],
  [/^lineinc\.ro could not be reached: /, "lineinc.ro nu răspunde: "],
  [/^The sign-in was denied on lineinc\.ro\. ?/, "Conectarea a fost refuzată pe lineinc.ro. "],
  [/^The code expired before it was approved\. Try again\. ?/, "Codul a expirat înainte să fie aprobat. Încearcă din nou. "],
  [/^This browser was signed out from your Line account \(on lineinc\.ro, or after a password change\)\. ?/,
   "Acest browser a fost deconectat de la contul Line (pe lineinc.ro sau după o schimbare de parolă). "],
  [/Sign in to keep your Line settings the same on every computer and to get Line Inc\. support\. Your password is only typed on lineinc\.ro; bookmarks and passwords are never sent to Line Inc\.$/,
   "Conectează-te ca setările Line să fie la fel pe fiecare calculator și ca să primești suport de la Line Inc. Parola o scrii doar pe lineinc.ro; marcajele și parolele nu ajung niciodată la Line Inc."],
];
const IS_RO = (Services.locale.appLocaleAsBCP47 || "en").split("-")[0] == "ro";
function tr(text) {
  if (!IS_RO || !text) {
    return text;
  }
  let key = text.trim();
  if (RO[key]) {
    return text.replace(key, RO[key]);
  }
  let out = text;
  for (let [re, ro] of RO_PATTERNS) {
    out = out.replace(re, ro);
  }
  return out;
}
function translate(root) {
  let walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.currentNode; n; n = walker.nextNode()) {
    if (n.nodeType == Node.TEXT_NODE) {
      let t = tr(n.data);
      if (t != n.data) {
        n.data = t;
      }
    }
  }
  if (root.querySelectorAll) {
    for (let el of [root, ...root.querySelectorAll("[aria-label]")]) {
      let a = el.getAttribute?.("aria-label");
      if (a && tr(a) != a) {
        el.setAttribute("aria-label", tr(a));
      }
    }
  }
}
if (IS_RO) {
  document.documentElement.lang = "ro";
  new MutationObserver(records => {
    for (let r of records) {
      if (r.type == "characterData") {
        translate(r.target);
      }
      for (let n of r.addedNodes) {
        translate(n);
      }
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  translate(document.body);
}

$("version").textContent =
  `Version ${LineBrowser.version || "?"} (${Services.appinfo.is64Bit ? 64 : 32}-bit) · built on Mozilla Gecko`;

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
  ["Simple view", "Big text and only the buttons you need: for parents and grandparents",
    () => prefs.getBoolPref("linebrowser.simple", false),
    (v) => LineBrowser.setSimpleView(v)],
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
segmented("look", [["line", "Line"], ["classic", "Classic"]],
  () => prefs.getStringPref("linebrowser.look", "line"),
  (v) => prefs.setStringPref("linebrowser.look", v));
segmented("newtab", [["true", "Line Home"], ["false", "Simple"]],
  () => prefs.getBoolPref("linebrowser.home.enabled", true),
  (v) => prefs.setBoolPref("linebrowser.home.enabled", v == "true"));
$("open-bar").addEventListener("click", () => ChromeUtils.importESModule("resource:///modules/LineBar.sys.mjs").LineBar.toggle(win));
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
  let show = () => { $("wallpapers").closest(".pick-row").hidden = !prefs.getBoolPref("linebrowser.home.enabled", true); };
  prefs.addObserver("linebrowser.home.enabled", show);
  window.addEventListener("unload", () => prefs.removeObserver("linebrowser.home.enabled", show));
  show();
}
$("wallpapers").addEventListener("click", () => {
  if (prefs.getBoolPref("linebrowser.home.enabled", true)) {
    win.openTrustedLinkIn("about:linehome#customize", "tab");
    return;
  }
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
  if (!win.confirm(tr("Burn Data: delete history, cookies, site data and cache, and close every tab?"))) {
    return;
  }
  await LineBrowser.burnData(win);
});

// Line account: sign in on lineinc.ro, then Line settings sync (LineAccount.sys.mjs)
const { LineAccount } = ChromeUtils.importESModule("resource:///modules/LineAccount.sys.mjs");
LineAccount.checkNow();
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
    renderProfile();
    actions.replaceChildren(
      button("Sync now", async (e) => {
        e.target.disabled = true;
        try { await LineAccount.sync(); } catch (err) { info.textContent = "Sync failed: " + (err.message || err); }
        e.target.disabled = false;
      }),
      button("Manage account", () => win.openTrustedLinkIn("https://lineinc.ro/account.html", "tab")),
      button("Sign out", () => LineAccount.signOut()));
  } else if (p) {
    $("profile").hidden = true;
    info.replaceChildren("On lineinc.ro, check that this code is shown, then approve it: ");
    let code = document.createElement("b");
    code.className = "code";
    code.textContent = p.userCode;
    info.append(code, " · Waiting for approval…");
    actions.replaceChildren(
      button("Open the page again", () => win.openTrustedLinkIn(p.url, "tab")),
      button("Cancel", () => LineAccount.cancelSignIn()));
  } else {
    $("profile").hidden = true;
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
// Profile picture: the same on lineinc.ro, Line Community and LineOS
function initials(a) {
  return ((a.name || a.email || "L").trim()[0] || "L").toUpperCase();
}
function renderProfile() {
  let a = LineAccount.account;
  let box = $("profile");
  box.hidden = false;
  let pic = $("profile-pic");
  if (a.avatar) {
    let img = document.createElement("img");
    img.src = a.avatar;
    img.alt = "";
    img.addEventListener("error", () => pic.replaceChildren(initials(a)));
    pic.replaceChildren(img);
  } else {
    pic.replaceChildren(initials(a));
  }
  $("profile-name").textContent = a.name || a.email;
  $("profile-email").textContent = a.email;
  $("profile-staff").hidden = !a.staff;
  $("profile-staff-title").textContent = a.staffTitle || tr("Line Inc. staff");
  $("twofa-text").textContent = tr(a.twofa ? "2-step verification is on." :
    "2-step verification is off. Turn it on so that a password alone is not enough to sign in.");
  $("twofa-button").textContent = tr(a.twofa ? "Security" : "Turn on 2-step verification");
}
async function changeAvatar(what) {
  let status = $("picker-status");
  status.textContent = "";
  status.className = "status";
  $("picker").inert = true;
  try {
    await LineAccount.setAvatar(what);
    $("picker").hidden = true;
  } catch (err) {
    let known = { bad_image: "That file is not a picture Line can use. Use JPG, PNG or WebP.",
                  too_large: "The picture is too big (more than 8 MB)." };
    status.textContent = tr(known[err.message] || "The picture could not be changed: " + (err.message || err));
    status.className = "status err";
  }
  $("picker").inert = false;
}
async function openPicker() {
  let picker = $("picker");
  picker.hidden = !picker.hidden;
  if (picker.hidden || $("presets").childElementCount) {
    return;
  }
  for (let p of await LineAccount.avatarPresets().catch(() => [])) {
    let b = document.createElement("button");
    b.type = "button";
    b.className = "preset";
    b.title = p.id[0].toUpperCase() + p.id.slice(1);
    b.setAttribute("aria-label", b.title);
    let img = document.createElement("img");
    img.src = p.url;
    img.alt = "";
    b.append(img);
    b.addEventListener("click", () => changeAvatar({ preset: p.id }));
    $("presets").append(b);
  }
}
$("change-pic").addEventListener("click", openPicker);
$("profile-pic").addEventListener("click", openPicker);
$("pick-file").addEventListener("click", () => $("pic-file").click());
$("pic-file").addEventListener("change", async (e) => {
  let f = e.target.files[0];
  e.target.value = "";
  if (!f) {
    return;
  }
  if (f.size > 8 * 1024 * 1024) {
    $("picker-status").textContent = tr("The picture is too big (more than 8 MB).");
    $("picker-status").className = "status err";
    return;
  }
  changeAvatar({ file: { bytes: new Uint8Array(await f.arrayBuffer()), type: f.type || "image/jpeg" } });
});
$("remove-pic").addEventListener("click", () => changeAvatar({ remove: true }));
$("close-picker").addEventListener("click", () => { $("picker").hidden = true; });
$("twofa-button").addEventListener("click", () => win.openTrustedLinkIn("https://lineinc.ro/account.html#security", "tab"));
LineAccount.refreshProfile().catch(() => {});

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

// Add-ons worth having (the list is in LineBrowser.sys.mjs)
{
  const { LINE_ADDONS } = ChromeUtils.importESModule("resource:///modules/LineBrowser.sys.mjs");
  const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
  for (let a of LINE_ADDONS) {
    let row = document.createElement("div");
    row.className = "feature";
    let icon = Object.assign(document.createElement("span"), { className: "icon", textContent: a.icon });
    let text = document.createElement("div");
    text.append(Object.assign(document.createElement("b"), { textContent: a.name }),
      Object.assign(document.createElement("span"), { textContent: IS_RO ? a.ro : a.en }));
    let button = Object.assign(document.createElement("button"), { className: "action", type: "button", textContent: "Install" });
    button.setAttribute("aria-describedby", text.id = "addon-" + a.icon.codePointAt(0));
    row.append(icon, text, button);
    $("addon-list").append(row);
    AddonManager.getAddonByID(a.id).then(have => {
      if (have || !a.slug) {
        button.disabled = true;
        button.textContent = "Installed";
      }
    });
    button.addEventListener("click", async () => {
      button.disabled = true;
      button.textContent = "Installing…";
      try {
        let install = await AddonManager.getInstallForURL(
          `https://addons.mozilla.org/firefox/downloads/latest/${a.slug}/latest.xpi`,
          { telemetryInfo: { source: "linebrowser-features" } });
        await install.install();
        button.textContent = "Installed";
      } catch (e) {
        console.error(e);
        button.disabled = false;
        button.textContent = "Not available, try again";
      }
    });
  }
}

// about:line#account (the account button): the page is built by now
if (location.hash == "#account") {
  $("account").scrollIntoView({ block: "center" });
}
