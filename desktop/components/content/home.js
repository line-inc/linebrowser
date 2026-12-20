/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Line Home (about:linehome) - Line Inc.
// Everything here stays on this computer, in line-home.json of the profile.
const { LineBrowser, LINE_ACCENTS, getSearchService, engineIcon } = ChromeUtils.importESModule(
  "resource:///modules/LineBrowser.sys.mjs"
);
const prefs = Services.prefs;
const win = window.browsingContext.topChromeWindow;
const $ = (id) => document.getElementById(id);
const lang = (Services.locale.appLocaleAsBCP47 || "en").split("-")[0];

const STRINGS = {
  en: {
    morning: "Good morning", day: "Good afternoon", evening: "Good evening", night: "Good night",
    search: (n) => `Search with ${n} or type an address`, go: "Search", engine: "Choose the search engine",
    add: "Add site", edit: (n) => `Edit ${n}`, newSite: "Add a site", editSite: "Edit site",
    name: "Name", url: "Address", badUrl: "Type a web address, for example lineinc.ro", save: "Save", cancel: "Cancel", remove: "Remove",
    recent: "Recently closed", noRecent: "Tabs you close appear here.",
    todo: "To do", todoNew: "Add something to do", notes: "Notes", notesHint: "Write anything. It is saved as you type.",
    focus: "Focus timer", start: "Start", pause: "Pause", reset: "Reset", minutes: (n) => `${n} min`, over: "Time is up. Take a break.",
    blocked: ["", " trackers blocked"], hint: ["Press ", " for everything else"],
    customize: "Customize", wallpaper: "Wallpaper", own: "Your own picture…", more: "All Line features", close: "Done",
    s_clock: "Clock and greeting", s_sites: "Sites", s_recent: "Recently closed", s_todo: "To do", s_notes: "Notes", s_focus: "Focus timer",
    none: "No wallpaper", wall: (n) => `Wallpaper ${n}`, badPic: "Use a JPG, PNG or WebP picture of at most 8 MB.",
  },
  ro: {
    morning: "Bună dimineața", day: "Bună ziua", evening: "Bună seara", night: "Noapte bună",
    search: (n) => `Caută cu ${n} sau scrie o adresă`, go: "Caută", engine: "Alege motorul de căutare",
    add: "Adaugă", edit: (n) => `Modifică ${n}`, newSite: "Adaugă un site", editSite: "Modifică site-ul",
    name: "Nume", url: "Adresă", badUrl: "Scrie o adresă web, de exemplu lineinc.ro", save: "Salvează", cancel: "Anulează", remove: "Scoate",
    recent: "Închise recent", noRecent: "Aici apar filele pe care le închizi.",
    todo: "De făcut", todoNew: "Adaugă ceva de făcut", notes: "Notițe", notesHint: "Scrie orice. Se salvează în timp ce scrii.",
    focus: "Cronometru", start: "Pornește", pause: "Pauză", reset: "De la capăt", minutes: (n) => `${n} min`, over: "Gata timpul. Ia o pauză.",
    blocked: ["", " de urmăritori blocați"], hint: ["Apasă ", " pentru orice altceva"],
    customize: "Personalizează", wallpaper: "Fundal", own: "Poza ta…", more: "Toate funcțiile Line", close: "Gata",
    s_clock: "Ceas și salut", s_sites: "Site-uri", s_recent: "Închise recent", s_todo: "De făcut", s_notes: "Notițe", s_focus: "Cronometru",
    none: "Fără fundal", wall: (n) => `Fundalul ${n}`, badPic: "Folosește o poză JPG, PNG sau WebP de cel mult 8 MB.",
  },
};
const T = STRINGS[lang] || STRINGS.en;
document.documentElement.lang = STRINGS[lang] ? lang : "en";

function h(tag, attrs = {}, ...children) {
  let el = document.createElement(tag);
  for (let [k, v] of Object.entries(attrs)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, "");
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...children.flat().filter(c => c != null));
  return el;
}
/** A picture, or the first letter when there is none. */
function pic(src, name) {
  let letter = () => h("span", { class: "letter" }, (name.trim()[0] || "?").toUpperCase());
  if (!src) return letter();
  let img = h("img", { src, alt: "" });
  img.addEventListener("error", () => img.replaceWith(letter()), { once: true });
  return img;
}

/** The icon of a site you have visited; the first letter of its name until then. */
function siteIcon(url, name) {
  if (/^https:\/\/([a-z]+\.)?lineinc\.ro\//.test(url)) return pic("chrome://branding/content/icon64.png", name);
  let el = pic(null, name);
  let found = (uri) => { if (uri) el.replaceWith(pic("page-icon:" + url, name)); };
  try {
    let icons = PlacesUtils.favicons, page = Services.io.newURI(url);
    if (icons.getFaviconForPage) icons.getFaviconForPage(page).then(i => found(i?.uri), () => {});
    else icons.getFaviconURLForPage(page, found);
  } catch (e) {}
  return el;
}

// ------------------------------------------------------------------ storage
const FILE = PathUtils.join(PathUtils.profileDir, "line-home.json");
const WALLPAPERS = Services.vc.compare(Services.appinfo.platformVersion, "120") >= 0 ? 17 : 0;
const WALL = (n, thumb) =>
  `chrome://newtab/content/data/content/assets/lineos-wallpaper-${String(n).padStart(2, "0")}${thumb ? "-thumb" : ""}.jpg`;
const DEFAULTS = {
  sites: [
    { name: "Line Inc.", url: "https://lineinc.ro/" },
    { name: "Community", url: "https://community.lineinc.ro/" },
    { name: "YouTube", url: "https://www.youtube.com/" },
    { name: "Wikipedia", url: "https://www.wikipedia.org/" },
    { name: "GitHub", url: "https://github.com/" },
  ],
  todo: [], notes: "", minutes: 25, wallpaper: WALLPAPERS ? 13 : 0, ownPicture: "",
  show: { clock: true, sites: true, recent: true, todo: true, notes: true, focus: false },
};
const me = {}; // marks the changes made by this page
let data = structuredClone(DEFAULTS);

async function load() {
  try {
    let saved = await IOUtils.readJSON(FILE);
    data = { ...structuredClone(DEFAULTS), ...saved, show: { ...DEFAULTS.show, ...saved.show } };
  } catch (e) {
    data = structuredClone(DEFAULTS);
    if (e.name != "NotFoundError") {
      console.error("Line Home", e);
    }
  }
}
let writing = Promise.resolve();
/** Only the changed keys are written, so two open Line Homes do not undo each other. */
function save(change) {
  Object.assign(data, change);
  writing = writing.then(async () => {
    let saved = {};
    try { saved = await IOUtils.readJSON(FILE); } catch (e) {}
    await IOUtils.writeJSON(FILE, { ...saved, ...change }, { tmpPath: FILE + ".tmp" });
    Services.obs.notifyObservers({ wrappedJSObject: me }, "linebrowser-home-changed");
  }).catch(e => console.error("Line Home", e));
  return writing;
}

// -------------------------------------------------------------------- clock
function tick() {
  let now = new Date();
  $("clock").textContent = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  let hour = now.getHours();
  $("greeting").textContent =
    (hour < 5 ? T.night : hour < 12 ? T.morning : hour < 18 ? T.day : T.evening) + " · " +
    now.toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long" });
  setTimeout(tick, 60100 - (now % 60000));
}

// ------------------------------------------------------------------- search
let search, engine;
async function setEngine(e) {
  engine = e;
  let logo = pic(await engineIcon(e), e.name);
  logo.id = "engine-logo";
  $("engine").replaceChildren(logo);
  $("engine").setAttribute("aria-label", `${T.engine}: ${e.name}`);
  $("engine").title = T.engine;
  $("q").placeholder = T.search(e.name);
  $("q").setAttribute("aria-label", T.search(e.name));
}
function showEngines(open) {
  $("engines").hidden = !open;
  $("engine").setAttribute("aria-expanded", String(open));
}
async function engineMenu() {
  if (!$("engines").hidden) {
    showEngines(false);
    return;
  }
  let list = await search.getVisibleEngines();
  let rows = await Promise.all(list.map(async (e) => h("button", {
    type: "button", role: "menuitemradio", "aria-checked": String(e.name == engine.name),
    onclick: () => { setEngine(e); showEngines(false); $("q").focus(); },
  }, pic(await engineIcon(e), e.name), e.name)));
  $("engines").replaceChildren(...rows);
  showEngines(true);
  rows[0]?.focus();
}
/** "lineinc.ro", "https://…" and "localhost:8000" are addresses; the rest is searched. */
function asAddress(text) {
  if (/^(https?|about|file|ftp|view-source|moz-extension):/i.test(text)) return text;
  if (/\s/.test(text)) return null;
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3}|[^\s/?#:]+\.[\p{L}]{2,})(:\d+)?([/?#].*)?$/iu.test(text)) {
    return (/^(localhost|\d)/.test(text) ? "http://" : "https://") + text;
  }
  return null;
}
function open(url, e) {
  let where = e && (e.ctrlKey || e.metaKey || e.button == 1) ? "tab" : e?.shiftKey ? "window" : "current";
  if (/^(javascript|data):/i.test(url)) return;
  win.openTrustedLinkIn(url, where);
}
function submit(e) {
  e.preventDefault();
  let text = $("q").value.trim();
  if (!text || !engine) return;
  let url = asAddress(text);
  if (url) {
    open(url);
    return;
  }
  let submission = engine.getSubmission(text);
  win.openTrustedLinkIn(submission.uri.spec, "current", { postData: submission.postData });
}

// -------------------------------------------------------------------- sites
let editing = -1;
function renderSites() {
  $("sites").replaceChildren(...data.sites.map((s, i) => {
    let a = h("a", { href: s.url, onclick: (e) => { e.preventDefault(); open(s.url, e); }, onauxclick: (e) => { if (e.button == 1) { e.preventDefault(); open(s.url, e); } } },
      h("span", { class: "tile" }, siteIcon(s.url, s.name)), h("span", { class: "name" }, s.name));
    return h("div", { class: "site" }, a,
      h("button", { class: "edit", type: "button", "aria-label": T.edit(s.name), title: T.edit(s.name), onclick: () => editSite(i) }, "⋯"));
  }), data.sites.length < 16 ? h("div", { class: "site" },
    h("button", { class: "add", type: "button", onclick: () => editSite(-1) }, h("span", { class: "tile" }, "+"), h("span", { class: "name" }, T.add))) : "");
}
function editSite(i) {
  editing = i;
  let s = data.sites[i] || { name: "", url: "" };
  $("site-title").textContent = i < 0 ? T.newSite : T.editSite;
  $("site-name").value = s.name;
  $("site-url").value = s.url;
  $("site-delete").hidden = i < 0;
  $("site-error").textContent = "";
  $("site-dialog").showModal();
  $(i < 0 ? "site-url" : "site-name").focus();
}
function saveSite(e) {
  e.preventDefault();
  let url = asAddress($("site-url").value.trim());
  try {
    url = new URL(url).href;
  } catch (err) {
    $("site-error").textContent = T.badUrl;
    $("site-url").focus();
    return;
  }
  let site = { name: $("site-name").value.trim() || new URL(url).hostname.replace(/^www\./, "") || url, url };
  let sites = [...data.sites];
  editing < 0 ? sites.push(site) : (sites[editing] = site);
  save({ sites });
  renderSites();
  $("site-dialog").close();
}

// ---------------------------------------------------------- recently closed
function renderRecent() {
  const { SessionStore } = ChromeUtils.importESModule("resource:///modules/sessionstore/SessionStore.sys.mjs");
  let closed = [];
  try {
    closed = SessionStore.getClosedTabDataForWindow?.(win) ?? SessionStore.getClosedTabData(win);
  } catch (e) {}
  let seen = new Set();
  let rows = [];
  closed.forEach((t, i) => {
    let entry = t.state.entries[(t.state.index || t.state.entries.length) - 1];
    if (!entry || !/^https?:/.test(entry.url) || seen.has(entry.url) || rows.length >= 5) return;
    seen.add(entry.url);
    let title = t.title || entry.url;
    rows.push(h("button", { type: "button", title: entry.url, onclick: () => { win.undoCloseTab(i); renderRecent(); } },
      siteIcon(entry.url, title), h("span", {}, title)));
  });
  $("recent").replaceChildren(...(rows.length ? rows : [h("p", { class: "empty" }, T.noRecent)]));
}

// -------------------------------------------------------------- to do, notes
function renderTodo() {
  $("todo").replaceChildren(...data.todo.map((t, i) => {
    let box = h("input", { type: "checkbox", id: `todo-${i}`, checked: !!t.done });
    box.addEventListener("change", () => { save({ todo: data.todo.map((x, n) => n == i ? { ...x, done: box.checked } : x) }); renderTodo(); $(`todo-${i}`)?.focus(); });
    return h("li", { class: t.done ? "done" : null }, box, h("label", { for: `todo-${i}` }, t.text),
      h("button", { type: "button", "aria-label": `${T.remove}: ${t.text}`, onclick: () => { save({ todo: data.todo.filter((_, n) => n != i) }); renderTodo(); } }, "✕"));
  }));
}
let noteTimer = 0;
function saveNotes() {
  clearTimeout(noteTimer);
  if ($("notes").value != data.notes) save({ notes: $("notes").value });
}

// -------------------------------------------------------------- focus timer
let left = 0, endsAt = 0, timerId = 0;
function drawTimer() {
  if (endsAt) left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  let running = !!endsAt && left > 0;
  if (endsAt && !left) {
    endsAt = 0;
    clearInterval(timerId);
    $("card-focus").classList.add("over");
    document.title = T.over;
  } else if (running) {
    document.title = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} · Line Home`;
  }
  $("timer").textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  $("timer-start").textContent = running ? T.pause : left ? T.start : T.reset;
  $("timer-length").textContent = T.minutes(data.minutes);
}
function resetTimer() {
  clearInterval(timerId);
  endsAt = 0;
  left = data.minutes * 60;
  $("card-focus").classList.remove("over");
  document.title = "Line Home";
  drawTimer();
}
function toggleTimer() {
  if (!endsAt && !left) {
    resetTimer();
  } else if (endsAt) {
    left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
    endsAt = 0;
    clearInterval(timerId);
    document.title = "Line Home";
    drawTimer();
  } else {
    endsAt = Date.now() + left * 1000;
    timerId = setInterval(drawTimer, 500);
    drawTimer();
  }
}

// ---------------------------------------------------------------- customize
function applyWallpaper() {
  let url = data.wallpaper == "own" && data.ownPicture ? data.ownPicture
    : WALLPAPERS && data.wallpaper > 0 ? WALL(data.wallpaper) : "";
  $("wallpaper").style.backgroundImage = url ? `url("${url}")` : "radial-gradient(70rem 40rem at 50% 0%, rgba(57,198,83,.22), transparent 70%)";
}
function applyShow() {
  for (let [id, key] of [["sites", "sites"], ["card-recent", "recent"], ["card-todo", "todo"], ["card-notes", "notes"], ["card-focus", "focus"]]) {
    $(id).hidden = !data.show[key];
  }
  $("clock").parentNode.hidden = !data.show.clock;
}
function renderCustomize() {
  $("switches").replaceChildren(...Object.keys(DEFAULTS.show).map(key => {
    let box = h("input", { type: "checkbox", checked: data.show[key] });
    box.addEventListener("change", () => { save({ show: { ...data.show, [key]: box.checked } }); applyShow(); });
    return h("label", {}, T["s_" + key], box);
  }));
  let choice = (value, name, image) => {
    let b = h("button", { type: "button", role: "radio", "aria-checked": String(data.wallpaper == value), "aria-label": name, title: name,
      onclick: () => { save({ wallpaper: value }); applyWallpaper(); renderCustomize(); } });
    if (image) b.style.backgroundImage = `url("${image}")`;
    return b;
  };
  $("walls").replaceChildren(choice(0, T.none, ""),
    ...(data.ownPicture ? [choice("own", T.own, data.ownPicture)] : []),
    ...Array.from({ length: WALLPAPERS }, (_, i) => choice(i + 1, T.wall(i + 1), WALL(i + 1, true))));
}
/** The picture is made at most 2560 px wide, so line-home.json stays small. */
async function ownPicture(file) {
  $("custom-error").textContent = "";
  try {
    if (!file || file.size > 8 * 1024 * 1024) throw new Error("size");
    let bitmap = await createImageBitmap(file);
    let scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
    let canvas = h("canvas", { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    save({ ownPicture: canvas.toDataURL("image/jpeg", 0.86), wallpaper: "own" });
    applyWallpaper();
    renderCustomize();
  } catch (e) {
    $("custom-error").textContent = T.badPic;
  }
}

// ---------------------------------------------------------------- the rest
async function renderBlocked() {
  try {
    let db = Cc["@mozilla.org/tracking-db-service;1"].getService(Ci.nsITrackingDBService);
    let n = await db.sumAllEvents();
    if (n > 0) {
      let b = h("b", {}, Number(n).toLocaleString(lang));
      $("blocked").replaceChildren(T.blocked[0], b, T.blocked[1]);
    }
  } catch (e) {
    console.warn("Line Home", e);
  }
}
function renderAll() {
  applyShow();
  applyWallpaper();
  renderSites();
  renderTodo();
  if (document.activeElement != $("notes")) $("notes").value = data.notes;
  if (!endsAt) { left = data.minutes * 60; drawTimer(); }
}
function setText() {
  for (let [sel, text] of [["#card-recent h2", T.recent], ["#card-todo h2", T.todo], ["#card-notes h2", T.notes], ["#card-focus h2", T.focus],
    ["#customize", T.customize], ["#custom-title", T.customize], ["#wall-title", T.wallpaper], ["#wall-own", T.own], ["#custom-more", T.more], ["#custom-close", T.close],
    ["#l-name", T.name], ["#l-url", T.url], ["#site-delete", T.remove], ["#site-cancel", T.cancel], ["#site-save", T.save]]) {
    document.querySelector(sel).textContent = text;
  }
  $("hint").replaceChildren(T.hint[0], h("kbd", {}, "Alt"), " ", h("kbd", {}, "L"), T.hint[1]);
  $("go").setAttribute("aria-label", T.go);
  $("todo-new").placeholder = T.todoNew;
  $("todo-new").setAttribute("aria-label", T.todoNew);
  $("notes").placeholder = T.notesHint;
  $("notes").setAttribute("aria-label", T.notes);
}

setText();
tick();
{
  let accent = LINE_ACCENTS[prefs.getStringPref("linebrowser.accent", "green")] || LINE_ACCENTS.green;
  document.documentElement.style.setProperty("--line-accent", accent.color);
}
await load();
renderAll();
renderRecent();
renderBlocked();
try {
  search = await getSearchService();
  await setEngine(await search.getDefault());
} catch (e) {
  console.error("Line Home search", e);
}

$("search").addEventListener("submit", submit);
$("engine").addEventListener("click", engineMenu);
$("search").addEventListener("keydown", (e) => {
  if ($("engines").hidden) return;
  let rows = [...$("engines").children];
  let at = rows.indexOf(document.activeElement);
  if (e.key == "Escape") { showEngines(false); $("engine").focus(); e.preventDefault(); }
  else if (e.key == "ArrowDown" || e.key == "ArrowUp") { rows[(at + (e.key == "ArrowDown" ? 1 : -1) + rows.length) % rows.length].focus(); e.preventDefault(); }
});
document.addEventListener("click", (e) => { if (!e.target.closest("#search")) showEngines(false); });
$("site-form").addEventListener("submit", saveSite);
$("site-cancel").addEventListener("click", () => $("site-dialog").close());
$("site-delete").addEventListener("click", () => { save({ sites: data.sites.filter((_, i) => i != editing) }); renderSites(); $("site-dialog").close(); });
$("todo-form").addEventListener("submit", (e) => {
  e.preventDefault();
  let text = $("todo-new").value.trim();
  if (!text) return;
  save({ todo: [...data.todo, { text, done: false }] });
  $("todo-new").value = "";
  renderTodo();
});
$("notes").addEventListener("input", () => { clearTimeout(noteTimer); noteTimer = setTimeout(saveNotes, 600); });
$("notes").addEventListener("blur", saveNotes);
window.addEventListener("pagehide", saveNotes);
$("timer-start").addEventListener("click", toggleTimer);
$("timer-length").addEventListener("click", () => {
  let steps = [5, 10, 15, 25, 45, 60];
  save({ minutes: steps[(steps.indexOf(data.minutes) + 1) % steps.length] });
  resetTimer();
});
const customize = () => { renderCustomize(); $("custom-error").textContent = ""; $("custom-dialog").showModal(); };
$("customize").addEventListener("click", customize);
if (location.hash == "#customize") customize();
$("custom-close").addEventListener("click", () => $("custom-dialog").close());
$("custom-more").addEventListener("click", () => open("about:line"));
$("wall-own").addEventListener("click", () => $("wall-file").click());
$("wall-file").addEventListener("change", () => { ownPicture($("wall-file").files[0]); $("wall-file").value = ""; });

const changed = {
  async observe(subject) {
    if (subject?.wrappedJSObject === me) return;
    await load();
    renderAll();
  },
};
Services.obs.addObserver(changed, "linebrowser-home-changed");
window.addEventListener("unload", () => Services.obs.removeObserver(changed, "linebrowser-home-changed"));
document.addEventListener("visibilitychange", () => { if (!document.hidden) { renderRecent(); renderBlocked(); } });
document.documentElement.dataset.ready = "1"; // for the tests
