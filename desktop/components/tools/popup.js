/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
const $ = (id) => document.getElementById(id);
const send = (msg) => browser.runtime.sendMessage(msg);

document.documentElement.lang = LINE_IS_RO ? "ro" : "en";
for (let el of document.querySelectorAll("[data-t]")) {
  el.textContent = L(el.textContent);
}
const status = (text) => { $("status").textContent = text; $("status").hidden = !text; };

(async () => {
  let [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  let host = "";
  try { host = /^https?:$/.test(new URL(tab.url).protocol) ? new URL(tab.url).hostname : ""; } catch (e) {}
  $("host").textContent = host || "—";
  let s = await send({ type: "settings" });

  // the page answers only where Line Tools can work (not on about: pages)
  let info = host ? await browser.tabs.sendMessage(tab.id, { type: "ping" }, { frameId: 0 }).catch(() => null) : null;
  $("site").hidden = !info;
  $("forget").hidden = !host;
  if (!info) status(L("Line Tools does not work on this page."));
  $("videos").hidden = !info?.video;
  if (info?.reading) $("read").textContent = L("Stop reading");

  for (let [id, list] of [["copy", "copySites"], ["dark", "darkSites"], ["easy", "readSites"]]) {
    $(id).checked = s[list].includes(host);
    $(id).addEventListener("change", async () => {
      await send({ type: "toggleSite", list, host });
      browser.tabs.reload(tab.id);
    });
  }
  for (let key of ["guard", "cookieShield", "aiBlocker", "noShorts", "videoSpeed", "warm"]) {
    $(key).checked = s[key];
    $(key).addEventListener("change", () => send({ type: "set", key, value: $(key).checked }));
  }

  $("limit").append(...[0, 15, 30, 60, 120].map(m => new Option(m ? LF("minutes", m) : L("No limit"), m, false, (s.limits[host] || 0) == m)));
  $("limit").addEventListener("change", () => send({ type: "limit", host, minutes: Number($("limit").value) }));

  const page = async (msg) => { await browser.tabs.sendMessage(tab.id, msg, { frameId: 0 }); window.close(); };
  $("pick").addEventListener("click", () => page({ type: "pick" }));
  $("read").addEventListener("click", () => page({ type: "read" }));
  for (let b of document.querySelectorAll("[data-video]")) {
    b.addEventListener("click", () => page({ type: "video", what: b.dataset.video }));
  }
  let hidden = (s.hidden[host] || []).length;
  $("unhide").hidden = !hidden;
  $("count").textContent = hidden;
  $("unhide").addEventListener("click", async () => {
    await send({ type: "hide", host, selector: "" });
    browser.tabs.reload(tab.id);
    $("unhide").hidden = true;
  });

  $("note").placeholder = L("Note for this site");
  $("note").setAttribute("aria-label", L("Note for this site"));
  $("note").value = s.notes[host] || "";
  $("note").addEventListener("input", () => send({ type: "note", host, text: $("note").value }));

  for (let b of document.querySelectorAll("[data-tabs]")) {
    b.addEventListener("click", async () => status(await send({ type: "tabs", tool: b.dataset.tabs, windowId: tab.windowId })));
  }

  // ---------------------------------------------------------- Weekly privacy report
  let r = s.report;
  if (r && (r.cookies || r.guards)) {
    let parts = [];
    if (r.cookies) parts.push(LF(r.cookies == 1 ? "cookie1" : "cookieN", r.cookies));
    if (r.guards)  parts.push(LF(r.guards  == 1 ? "guard1"  : "guardN",  r.guards));
    $("report").textContent = parts.join(" · ");
    $("report-box").hidden = false;
  }

  let action = null;
  const ask = (text, run) => { $("question").textContent = L(text); action = run; $("confirm").hidden = false; $("confirm").scrollIntoView(); $("no").focus(); };
  $("burn").addEventListener("click", () => ask("Delete history, cookies, site data and cache, and close every tab?", () => send({ type: "burn" })));
  $("forget").addEventListener("click", () => ask("Delete the cookies, data and history of this site? You will be signed out of it.", () => send({ type: "forget", host, tabId: tab.id })));
  $("no").addEventListener("click", () => { $("confirm").hidden = true; });
  $("yes").addEventListener("click", async () => { await action(); window.close(); });
  document.documentElement.dataset.ready = "1";
})();
