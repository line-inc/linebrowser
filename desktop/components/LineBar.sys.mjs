/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Line Bar (Line Inc.): Alt+L opens one box in the middle of the window that
 * finds open tabs, bookmarks, history and every Line or browser action.
 * Nothing typed here leaves the computer, except "Search the web" when chosen.
 */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
});

const HTML = "http://www.w3.org/1999/xhtml";
const MAX_ROWS = 9;
const isRo = () => (Services.locale.appLocaleAsBCP47 || "en").startsWith("ro");
const fold = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const cmd = id => win => win.document.getElementById(id)?.doCommand();
const page = url => win => win.switchToTabHavingURI(url, true, {
  triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
});
const line = () => ChromeUtils.importESModule("resource:///modules/LineBrowser.sys.mjs");

// [English, Romanian, extra words to find it by, what it does]
const ACTIONS = [
  ["New tab", "Filă nouă", "tab", cmd("cmd_newNavigatorTab")],
  ["New window", "Fereastră nouă", "window", cmd("cmd_newNavigator")],
  ["New private window", "Fereastră privată nouă", "incognito", cmd("Tools:PrivateBrowsing")],
  ["Reopen the last closed tab", "Redeschide ultima filă închisă", "undo restore", win => win.undoCloseTab()],
  ["Duplicate this tab", "Dublează fila", "copy", win => win.duplicateTabIn(win.gBrowser.selectedTab, "tab")],
  ["Pin or unpin this tab", "Fixează sau eliberează fila", "", win => {
    let t = win.gBrowser.selectedTab;
    t.pinned ? win.gBrowser.unpinTab(t) : win.gBrowser.pinTab(t);
  }],
  ["Mute or unmute this tab", "Oprește sau pornește sunetul filei", "sound volume", win => win.gBrowser.selectedTab.toggleMuteAudio()],
  ["Close the other tabs", "Închide celelalte file", "", win => win.gBrowser.removeAllTabsBut(win.gBrowser.selectedTab)],
  ["Close duplicate tabs", "Închide filele duble", "same", win => {
    let seen = new Set([win.gBrowser.currentURI.spec]);
    for (let t of [...win.gBrowser.tabs]) {
      let url = t.linkedBrowser.currentURI.spec;
      if (t == win.gBrowser.selectedTab || t.pinned) {
        continue;
      }
      seen.has(url) ? win.gBrowser.removeTab(t) : seen.add(url);
    }
  }],
  ["Find in page", "Caută în pagină", "text", win => win.gLazyFindCommand("onFindCommand")],
  ["Take a screenshot", "Fă o captură de ecran", "picture photo poza", cmd("Browser:Screenshot")],
  ["Reader view", "Mod de citire", "read article", cmd("View:ReaderView")],
  ["Print", "Tipărește", "pdf", cmd("cmd_print")],
  ["Save page", "Salvează pagina", "download", cmd("Browser:SavePage")],
  ["Bookmark this page", "Adaugă pagina la marcaje", "star favorite", cmd("Browser:AddBookmarkAs")],
  ["Zoom in", "Mărește pagina", "bigger", cmd("cmd_fullZoomEnlarge")],
  ["Zoom out", "Micșorează pagina", "smaller", cmd("cmd_fullZoomReduce")],
  ["Normal size", "Mărime normală", "zoom reset 100", cmd("cmd_fullZoomReset")],
  ["Full screen", "Ecran complet", "f11", cmd("View:FullScreen")],
  ["Downloads", "Descărcări", "files", cmd("Tools:Downloads")],
  ["History", "Istoric", "", win => win.PlacesCommandHook.showPlacesOrganizer("History")],
  ["All bookmarks", "Toate marcajele", "library", win => win.PlacesCommandHook.showPlacesOrganizer("AllBookmarks")],
  ["Passwords", "Parole", "logins", page("about:logins")],
  ["Add-ons and themes", "Suplimente și teme", "extensions extensii", page("about:addons")],
  ["Settings", "Setări", "preferences options", page("about:preferences")],
  ["All Line features", "Toate funcțiile Line", "about:line personalize accent personalizare", page("about:line")],
  ["Line setup", "Configurarea Line", "first run", page("about:linesetup")],
  ["Tabs on the side or on top", "File în lateral sau sus", "vertical", () => {
    if (Services.vc.compare(Services.appinfo.platformVersion, "130") < 0) {
      return;
    }
    Services.prefs.setBoolPref("sidebar.revamp", true);
    Services.prefs.setBoolPref("sidebar.verticalTabs", !Services.prefs.getBoolPref("sidebar.verticalTabs", false));
  }],
  ["Line look or classic look", "Aspect Line sau clasic", "style theme", () => {
    let now = Services.prefs.getStringPref("linebrowser.look", "line");
    Services.prefs.setStringPref("linebrowser.look", now == "line" ? "classic" : "line");
  }],
  ["Simple view on or off", "Vedere simplă: pornește sau oprește", "big text senior bunici mare", () =>
    line().LineBrowser.setSimpleView(!Services.prefs.getBoolPref("linebrowser.simple", false))],
  ["Line Dark theme", "Tema Line întunecat", "night", () => line().LineBrowser.setTheme("dark")],
  ["Line Light theme", "Tema Line luminos", "day", () => line().LineBrowser.setTheme("light")],
  ["Line Support", "Line Support", "help ajutor", page("https://support.lineinc.ro/")],
  ["Line Community", "Line Community", "forum", page("https://community.lineinc.ro/")],
  ["Burn Data: delete everything and close all tabs", "Șterge tot: datele de navigare și toate filele", "burn clear history cookies sterge", win => {
    let [title, text] = isRo()
      ? ["Șterge tot", "Șterge istoricul, cookie-urile, datele site-urilor și memoria cache, și închide toate filele?"]
      : ["Burn Data", "Delete history, cookies, site data and cache, and close every tab?"];
    if (Services.prompt.confirm(win, title, text)) {
      line().LineBrowser.burnData();
    }
  }],
];

const CSS = `
  :host { all: initial; }
  dialog { margin: 14vh auto auto; width: min(640px, calc(100vw - 40px)); padding: 0; border: 1px solid color-mix(in srgb, var(--line-ac, #39c653) 45%, transparent); border-radius: 20px;
    background: #101511; color: #f2faf4; color-scheme: dark; font: 15px/1.35 Inter, "Segoe UI", system-ui, sans-serif; box-shadow: 0 30px 90px rgba(0,0,0,.55); overflow: hidden; }
  dialog::backdrop { background: rgba(0,0,0,.38); }
  .top { display: flex; align-items: center; gap: 12px; padding: 14px 18px; border-bottom: 1px solid #243028; }
  .top img { width: 26px; height: 26px; border-radius: 8px; }
  input { flex: 1; min-width: 0; font: inherit; font-size: 18px; color: inherit; background: none; border: 0; outline: 0; padding: 4px 0; }
  input::placeholder { color: #a9bcad; opacity: 1; }
  ul { list-style: none; margin: 0; padding: 8px; max-height: 54vh; overflow: auto; }
  li { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; cursor: default; }
  li[aria-selected="true"] { background: color-mix(in srgb, var(--line-ac, #39c653) 22%, #101511); }
  li img { width: 18px; height: 18px; flex: none; object-fit: contain; }
  li .text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  li .kind { color: #a9bcad; font-size: 12px; flex: none; }
  p { margin: 0; padding: 18px; color: #a9bcad; text-align: center; }
`;

class Bar {
  constructor(win) {
    this.win = win;
    let doc = win.document;
    let el = (tag, attrs = {}, ...kids) => {
      let e = doc.createElementNS(HTML, tag);
      for (let [k, v] of Object.entries(attrs)) {
        e.setAttribute(k, v);
      }
      e.append(...kids);
      return e;
    };
    this.el = el;
    let ro = isRo();
    this.host = el("div", { id: "line-bar" });
    let root = this.host.attachShadow({ mode: "open" });
    let hint = ro ? "Caută file, marcaje, istoric sau o acțiune" : "Find tabs, bookmarks, history or an action";
    this.input = el("input", { type: "text", role: "combobox", "aria-expanded": "true", "aria-controls": "list", "aria-label": hint, placeholder: hint, autocomplete: "off", spellcheck: "false" });
    this.list = el("ul", { id: "list", role: "listbox", "aria-label": "Line Bar" });
    this.dialog = el("dialog", { "aria-label": "Line Bar" },
      el("div", { class: "top" }, el("img", { src: "chrome://browser/content/linebrowser/dash/dash-icon.svg", alt: "" }), this.input), this.list);
    let style = el("style");
    style.textContent = CSS;
    root.append(style, this.dialog);
    (doc.body || doc.documentElement).append(this.host);
    this.rows = [];
    this.at = 0;
    this.input.addEventListener("input", () => this.update());
    this.dialog.addEventListener("keydown", e => this.key(e));
    this.dialog.addEventListener("mousedown", e => {
      if (e.target == this.dialog) {
        let r = this.dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
          this.close();
        }
      }
    });
  }

  toggle() {
    this.dialog.open ? this.close() : this.open();
  }

  open() {
    this.before = this.win.document.activeElement;
    this.input.value = "";
    this.dialog.showModal();
    this.input.focus();
    this.update();
  }

  close() {
    this.dialog.close();
    this.before?.focus?.();
  }

  key(e) {
    if (e.key == "ArrowDown" || e.key == "ArrowUp") {
      e.preventDefault();
      if (this.rows.length) {
        this.select((this.at + (e.key == "ArrowDown" ? 1 : -1) + this.rows.length) % this.rows.length);
      }
    } else if (e.key == "Enter") {
      e.preventDefault();
      this.run(this.at);
    } else if (e.key == "Escape") {
      e.preventDefault();
      e.stopPropagation();
      this.close();
    }
  }

  select(n) {
    this.at = n;
    [...this.list.children].forEach((li, i) => li.setAttribute("aria-selected", String(i == n)));
    this.list.children[n]?.scrollIntoView({ block: "nearest" });
    this.input.setAttribute("aria-activedescendant", this.rows.length ? "row-" + n : "");
  }

  run(n) {
    let row = this.rows[n];
    if (!row) {
      return;
    }
    this.close();
    try {
      let done = row.run(this.win);
      done?.catch?.(e => console.error("Line Bar", e));
    } catch (e) {
      console.error("Line Bar", e);
    }
  }

  async update() {
    let text = this.input.value.trim();
    let turn = (this.turn = {});
    let rows = this.local(text);
    this.draw(rows, text);
    if (text.length < 2) {
      return;
    }
    let places = [];
    try {
      places = await this.places(text);
    } catch (e) {
      console.error("Line Bar", e);
    }
    if (turn != this.turn) {
      return; // something newer was typed
    }
    let open = new Set(rows.map(r => r.url).filter(Boolean));
    rows = rows.slice(0, MAX_ROWS).concat(places.filter(p => !open.has(p.url)).slice(0, 5));
    this.draw(rows, text, true);
  }

  /** Open tabs and actions: found at once. */
  local(text) {
    let ro = isRo();
    let words = fold(text).split(/\s+/).filter(Boolean);
    let hit = s => words.every(w => s.includes(w));
    let tabs = [];
    let mine = lazyPrivate(this.win);
    for (let w of Services.wm.getEnumerator("navigator:browser")) {
      if (w.closed || !w.gBrowser || lazyPrivate(w) != mine) {
        continue;
      }
      for (let t of w.gBrowser.tabs) {
        if (w == this.win && t.selected) {
          continue;
        }
        let url = t.linkedBrowser.currentURI?.spec || "";
        if (hit(fold(t.label + " " + url))) {
          tabs.push({ label: t.label, kind: ro ? "filă deschisă" : "open tab", icon: t.getAttribute("image"), url,
            run: () => { w.focus(); w.gBrowser.selectedTab = t; } });
        }
      }
    }
    let actions = ACTIONS.filter(a => hit(fold(a[0] + " " + a[1] + " " + a[2])))
      .map(a => ({ label: ro ? a[1] : a[0], kind: "Line", run: a[3] }));
    if (!words.length) {
      return [...tabs.slice(0, 4), ...actions.slice(0, 8)];
    }
    let first = a => (fold(a.label).startsWith(words[0]) ? 0 : 1);
    actions.sort((a, b) => first(a) - first(b));
    return [...tabs.slice(0, 5), ...actions.slice(0, 6)];
  }

  /** Bookmarks and history, best visited first. */
  async places(text) {
    let ro = isRo();
    let db = await lazy.PlacesUtils.promiseDBConnection();
    let words = text.split(/\s+/).slice(0, 5);
    let where = words.map((_, i) => `(h.title LIKE :w${i} ESCAPE '/' OR b.title LIKE :w${i} ESCAPE '/' OR h.url LIKE :w${i} ESCAPE '/')`).join(" AND ");
    let params = Object.fromEntries(words.map((w, i) => ["w" + i, "%" + w.replace(/[/%_]/g, "/$&") + "%"]));
    let found = await db.executeCached(
      `SELECT h.url AS url, IFNULL(b.title, h.title) AS title, b.id AS bookmark
       FROM moz_places h LEFT JOIN moz_bookmarks b ON b.fk = h.id
       WHERE ${where} AND (b.id IS NOT NULL OR h.visit_count > 0) AND h.hidden = 0 AND h.url LIKE 'http%'
       GROUP BY h.id ORDER BY b.id IS NULL, h.frecency DESC LIMIT 8`, params);
    return found.map(r => {
      let url = r.getResultByName("url");
      return { label: r.getResultByName("title") || url, url, icon: "page-icon:" + url,
        kind: r.getResultByName("bookmark") ? (ro ? "marcaj" : "bookmark") : (ro ? "istoric" : "history"),
        run: win => win.openTrustedLinkIn(url, "tab") };
    });
  }

  draw(rows, text) {
    rows = [...rows];
    if (text) {
      let name = isRo() ? `Caută pe web: ${text}` : `Search the web: ${text}`;
      rows.push({ label: name, kind: "", run: async win => {
        let search = await line().getSearchService();
        let s = (await (lazyPrivate(win) ? search.getDefaultPrivate() : search.getDefault())).getSubmission(text);
        win.openTrustedLinkIn(s.uri.spec, "tab", { postData: s.postData });
      } });
    }
    let same = this.rows[this.at]?.label;
    this.rows = rows;
    this.list.replaceChildren(...rows.map((r, i) => {
      let img = this.el("img", { src: r.icon || "chrome://browser/content/linebrowser/dash/dash-icon.svg", alt: "" });
      img.addEventListener("error", () => { img.src = "chrome://global/skin/icons/defaultFavicon.svg"; }, { once: true });
      let label = this.el("span", { class: "text" });
      label.textContent = r.label;
      let kind = this.el("span", { class: "kind" });
      kind.textContent = r.kind;
      let li = this.el("li", { role: "option", id: "row-" + i }, img, label, kind);
      li.addEventListener("click", () => this.run(i));
      li.addEventListener("mousemove", () => i != this.at && this.select(i));
      return li;
    }));
    let keep = arguments[2] ? rows.findIndex(r => r.label == same) : 0;
    this.select(Math.max(0, keep));
  }
}

function lazyPrivate(win) {
  return win.docShell.QueryInterface(Ci.nsILoadContext).usePrivateBrowsing;
}

export const LineBar = {
  _bars: new WeakMap(),

  init() {
    Services.obs.addObserver(win => {
      try {
        this.attach(win);
      } catch (e) {
        console.error("Line Bar", e);
      }
    }, "browser-delayed-startup-finished");
  },

  /** A reserved <key>, so it also works while a web page has the keyboard. */
  attach(win) {
    let doc = win.document;
    if (doc.getElementById("lineBarKeyset") || !win.toolbar.visible) {
      return;
    }
    let set = doc.createXULElement("keyset");
    set.id = "lineBarKeyset";
    let key = doc.createXULElement("key");
    key.id = "key_lineBar";
    key.setAttribute("modifiers", "alt");
    key.setAttribute("key", "L");
    key.setAttribute("reserved", "true");
    key.addEventListener("command", () => this.toggle(win));
    set.append(key);
    doc.documentElement.append(set);
  },

  toggle(win) {
    let bar = this._bars.get(win);
    if (!bar) {
      bar = new Bar(win);
      this._bars.set(win, bar);
    }
    bar.toggle();
  },
};
