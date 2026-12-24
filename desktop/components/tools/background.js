/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Line Tools (built into Line Browser) - background: settings, Burn Data,
// clean links. Nothing is sent anywhere; settings stay in this profile.

const DEFAULTS = {
  aiBlocker: true, videoSpeed: true, noShorts: false, warm: false,
  guard: true, cookieShield: true, trusted: [], cookieAccept: [],
  limits: {}, spent: {},
  copySites: [], darkSites: [], readSites: [], hidden: {}, notes: {},
  // Weekly privacy report: how many times the shields fired in the past 7 days.
  // Everything stays on this profile; nothing is sent anywhere.
  report: { weekStart: 0, cookies: 0, guards: 0, dismissed: 0 },
};

function weekStartNow() {
  // Monday 00:00 of the current week, in local time.
  let d = new Date();
  d.setHours(0, 0, 0, 0);
  let w = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - w);
  return d.getTime();
}

async function bumpReport(key) {
  let s = await settings();
  let r = s.report || { weekStart: 0, cookies: 0, guards: 0, dismissed: 0 };
  let w = weekStartNow();
  if (r.weekStart !== w) {
    r = { weekStart: w, cookies: 0, guards: 0, dismissed: 0 };
  }
  r[key] = (r[key] || 0) + 1;
  await browser.storage.local.set({ report: r });
  return r;
}

async function settings() {
  return { ...DEFAULTS, ...(await browser.storage.local.get(Object.keys(DEFAULTS))) };
}

async function burnData() {
  await browser.browsingData.remove({}, {
    cache: true, cookies: true, downloads: true, formData: true, history: true,
    indexedDB: true, localStorage: true, serviceWorkers: true, pluginData: true,
  });
  let fresh = await browser.tabs.create({ active: true });
  let tabs = await browser.tabs.query({});
  await browser.tabs.remove(tabs.filter(t => t.id != fresh.id).map(t => t.id));
  await browser.browsingData.remove({}, { history: true });
}

async function toggleSite(listName, host) {
  let s = await settings();
  let list = new Set(s[listName]);
  list.has(host) ? list.delete(host) : list.add(host);
  await browser.storage.local.set({ [listName]: [...list] });
  return list.has(host);
}

/** xn--pypal-4ve.com → pаypal.com (RFC 3492), so that twin letters can be seen. */
function decodeHost(host) {
  return host.split(".").map(label => {
    if (!label.startsWith("xn--")) return label;
    let s = label.slice(4), cut = s.lastIndexOf("-");
    let out = cut > 0 ? [...s.slice(0, cut)] : [], rest = s.slice(cut > 0 ? cut + 1 : 0);
    let n = 128, i = 0, bias = 72, pos = 0;
    while (pos < rest.length) {
      let old = i;
      for (let w = 1, k = 36; ; k += 36) {
        let c = rest.charCodeAt(pos++), digit = c < 58 ? c - 22 : c - 97;
        i += digit * w;
        let t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
        if (!(digit >= t)) break;
        w *= 36 - t;
      }
      let len = out.length + 1, delta = old == 0 ? Math.floor(i / 700) : (i - old) >> 1, k = 0;
      for (delta += Math.floor(delta / len); delta > 455; k += 36) delta = Math.floor(delta / 35);
      bias = k + Math.floor(36 * delta / (delta + 38));
      n += Math.floor(i / len);
      i %= len;
      out.splice(i++, 0, String.fromCodePoint(n));
    }
    return out.join("");
  }).join(".");
}

// Tracking parameters removed by "Copy clean link".
const TRACKING = /^(utm_[a-z_]+|fbclid|gclid|dclid|gbraid|wbraid|msclkid|mc_cid|mc_eid|igshid|yclid|_hsenc|_hsmi|mkt_tok|oly_anon_id|oly_enc_id|vero_id|ref_src|ref_url|si|spm|scm|trk|trkCampaign|sc_cid|s_cid|__twitter_impression|twclid|ttclid)$/i;
function cleanURL(raw) {
  let url = new URL(raw);
  // Unwrap common redirectors (Google, Facebook)
  for (let key of ["url", "q", "u"]) {
    let inner = url.searchParams.get(key);
    if (/^(www\.)?(google\.[a-z.]+|l\.facebook\.com|lm\.facebook\.com)$/.test(url.hostname) && inner && /^https?:\/\//.test(inner)) {
      return cleanURL(inner);
    }
  }
  for (let key of [...url.searchParams.keys()]) {
    if (TRACKING.test(key)) url.searchParams.delete(key);
  }
  return url.href;
}

/** Cookies, storage and history of one site (and its www. twin). */
async function forgetSite(host, tabId) {
  let bare = host.replace(/^www\./, "");
  let hostnames = [...new Set(/^[\d.]+$|:|^[^.]+$/.test(host) ? [host] : [host, bare, "www." + bare])];
  // the page empties its own storage too (the line below misses sites on an unusual port)
  await browser.tabs.sendMessage(tabId, { type: "wipe" }).catch(() => {});
  await browser.browsingData.remove({ hostnames }, { cookies: true, indexedDB: true, localStorage: true, serviceWorkers: true });
  let visits = await browser.history.search({ text: bare, startTime: 0, maxResults: 5000 });
  for (let v of visits) {
    if (hostnames.includes(new URL(v.url).hostname)) await browser.history.deleteUrl({ url: v.url });
  }
  await browser.tabs.reload(tabId, { bypassCache: true });
}

// Tab tools work on the window of the popup; they answer with a short text.
const web = (t) => /^https?:/.test(t.url);
const tabTools = {
  async doubles(tabs) {
    let seen = new Set(tabs.filter(t => t.active || t.pinned).map(t => t.url));
    let extra = tabs.filter(t => {
      if (t.active || t.pinned || !web(t)) return false;
      if (seen.has(t.url)) return true;
      seen.add(t.url);
      return false;
    });
    await browser.tabs.remove(extra.map(t => t.id));
    return LC("closed", extra.length);
  },
  async sort(tabs) {
    let free = tabs.filter(t => !t.pinned);
    let site = (t) => { try { return new URL(t.url).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
    let sorted = [...free].sort((a, b) => site(a).localeCompare(site(b)) || a.index - b.index);
    if (free.length) await browser.tabs.move(sorted.map(t => t.id), { index: free[0].index });
    return LC("sorted", free.length);
  },
  async mute(tabs) {
    let loud = tabs.filter(t => !t.active && !t.mutedInfo.muted);
    await Promise.all(loud.map(t => browser.tabs.update(t.id, { muted: true })));
    return LC("muted", loud.length);
  },
  async links(tabs) {
    let list = tabs.filter(web);
    await navigator.clipboard.writeText(list.map(t => `${t.title}\n${cleanURL(t.url)}`).join("\n\n"));
    return LC("copied", list.length);
  },
  async later(tabs) {
    let list = tabs.filter(web);
    if (list.length) {
      let name = "Line · " + new Date().toLocaleString(browser.i18n.getUILanguage(), { dateStyle: "medium", timeStyle: "short" });
      let folder = await browser.bookmarks.create({ title: name });
      for (let t of list) await browser.bookmarks.create({ parentId: folder.id, title: t.title, url: t.url });
    }
    return LC("saved", list.length);
  },
};

browser.menus.create({ id: "clean-link", title: L("Copy clean link"), contexts: ["link"] });
browser.menus.create({ id: "clean-page", title: L("Copy clean page address"), contexts: ["page"] });
browser.menus.create({ id: "quote", title: L("Copy text with its source"), contexts: ["selection"] });
browser.menus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId == "quote") {
    await navigator.clipboard.writeText(`${LINE_IS_RO ? "„" : "“"}${info.selectionText.trim()}”\n${tab.title}\n${cleanURL(info.pageUrl)}`);
    return;
  }
  let raw = info.menuItemId == "clean-link" ? info.linkUrl : info.pageUrl;
  try {
    await navigator.clipboard.writeText(cleanURL(raw));
  } catch (e) {
    console.error("Line Tools clean link", e);
  }
});

browser.commands.onCommand.addListener(async (name) => {
  if (name == "burn-data") {
    await burnData();
  } else if (name == "universal-copy") {
    let [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    let host = new URL(tab.url).hostname;
    if (host) {
      await toggleSite("copySites", host);
      browser.tabs.reload(tab.id);
    }
  }
});

// ---------------------------------------------------------------- Line Guard
// Programs that call themselves documents: stopped, and said out loud.
browser.downloads.onCreated.addListener(async (d) => {
  if (!(await settings()).guard || !lineFakeDocument(d.filename)) return;
  await browser.downloads.cancel(d.id).catch(() => {});
  await browser.downloads.removeFile(d.id).catch(() => {});
  await browser.notifications.create("line-guard-" + d.id, {
    type: "basic", iconUrl: "icons/line.svg",
    title: L("Line Guard stopped a download"), message: LF("doc", d.filename.split(/[\\/]/).pop()),
  });
});

const today = () => new Date().toDateString();
/** Adds time to a site that has a limit; answers the limit (minutes) once it is used up. */
async function siteTime(host, secs) {
  let { limits, spent } = await settings();
  if (!limits[host]) return false;
  if (spent.day != today()) spent = { day: today(), sites: {}, more: {} };
  spent.sites[host] = (spent.sites[host] || 0) + secs;
  if (secs) await browser.storage.local.set({ spent });
  return spent.sites[host] >= (limits[host] + (spent.more[host] || 0)) * 60 ? limits[host] : false;
}

// ---------------------------------------------------------- Right-click menu
// Two small helpers for pages: "Open in Wayback Machine" (when a page is gone)
// and "Send page to phone (QR)" — the QR is drawn in the Line Tools popup so
// the URL never leaves this computer.
browser.menus.create({
  id: "line-wayback",
  title: L("Open page in Wayback Machine"),
  contexts: ["page", "link"],
});
browser.menus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== "line-wayback") return;
  let url = info.linkUrl || info.pageUrl || tab?.url || "";
  if (!/^https?:/.test(url)) return;
  browser.tabs.create({ url: "https://web.archive.org/web/*/" + url, index: (tab?.index ?? -1) + 1 });
});

browser.runtime.onMessage.addListener(async (msg, sender) => {
  switch (msg.type) {
    case "settings": return settings();
    case "set": await browser.storage.local.set({ [msg.key]: msg.value }); return true;
    case "toggleSite": return toggleSite(msg.list, msg.host);
    case "realSite": {
      let shown = msg.host;
      try { shown = decodeHost(msg.host); } catch (e) {}
      return lineFakeSite(msg.host, shown);
    }
    case "trust": {
      let { trusted } = await settings();
      await browser.storage.local.set({ trusted: [...new Set([...trusted, msg.host])] });
      return true;
    }
    case "clipboard":
      if (msg.clear) return navigator.clipboard.writeText("");
      return navigator.clipboard.readText().catch(() => "");
    case "time": return siteTime(msg.host, msg.secs);
    case "moreTime": {
      let { spent } = await settings();
      spent.more[msg.host] = Math.ceil(spent.sites[msg.host] / 60) - (await settings()).limits[msg.host] + 5;
      await browser.storage.local.set({ spent });
      return true;
    }
    case "limit": {
      let { limits } = await settings();
      msg.minutes ? (limits[msg.host] = msg.minutes) : delete limits[msg.host];
      await browser.storage.local.set({ limits });
      return true;
    }
    case "closeMe": await browser.tabs.remove(sender.tab.id); return true;
    case "burn": await burnData(); return true;
    case "forget": await forgetSite(msg.host, msg.tabId); return true;
    case "tabs": return tabTools[msg.tool](await browser.tabs.query({ windowId: msg.windowId }));
    case "hide": {
      let { hidden } = await settings();
      hidden[msg.host] = msg.selector ? [...new Set([...(hidden[msg.host] || []), msg.selector])] : [];
      if (!hidden[msg.host].length) delete hidden[msg.host];
      await browser.storage.local.set({ hidden });
      return true;
    }
    case "note": {
      let { notes } = await settings();
      msg.text.trim() ? (notes[msg.host] = msg.text) : delete notes[msg.host];
      await browser.storage.local.set({ notes });
      return true;
    }
    case "report": return bumpReport(msg.what);
    case "savePicture": {
      let blob = await (await fetch(msg.data)).blob();
      let url = URL.createObjectURL(blob);
      await browser.downloads.download({ url, filename: msg.name, saveAs: false });
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return true;
    }
  }
  return null;
});
