/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Line Tools (built into Line Browser) - background: settings, Burn Data,
// clean links. Nothing is sent anywhere; settings stay in this profile.

const DEFAULTS = { aiBlocker: true, videoSpeed: true, copySites: [], darkSites: [] };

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

browser.menus.create({ id: "clean-link", title: "Copy clean link", contexts: ["link"] });
browser.menus.create({ id: "clean-page", title: "Copy clean page address", contexts: ["page"] });
browser.menus.onClicked.addListener(async (info) => {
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

browser.runtime.onMessage.addListener(async (msg) => {
  switch (msg.type) {
    case "settings": return settings();
    case "set": await browser.storage.local.set({ [msg.key]: msg.value }); return true;
    case "toggleSite": return toggleSite(msg.list, msg.host);
    case "burn": await burnData(); return true;
  }
  return null;
});
