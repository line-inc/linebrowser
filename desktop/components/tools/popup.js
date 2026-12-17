/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
const $ = (id) => document.getElementById(id);
const send = (msg) => browser.runtime.sendMessage(msg);

(async () => {
  let [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  let host = "";
  try { host = /^https?:$/.test(new URL(tab.url).protocol) ? new URL(tab.url).hostname : ""; } catch (e) {}
  $("host").textContent = host || "—";
  let s = await send({ type: "settings" });
  $("copy").checked = s.copySites.includes(host);
  $("dark").checked = s.darkSites.includes(host);
  $("copy").disabled = $("dark").disabled = !host;
  $("ai").checked = s.aiBlocker;
  $("video").checked = s.videoSpeed;

  for (let [id, list] of [["copy", "copySites"], ["dark", "darkSites"]]) {
    $(id).addEventListener("change", async () => {
      await send({ type: "toggleSite", list, host });
      browser.tabs.reload(tab.id);
    });
  }
  $("ai").addEventListener("change", () => send({ type: "set", key: "aiBlocker", value: $("ai").checked }));
  $("video").addEventListener("change", () => send({ type: "set", key: "videoSpeed", value: $("video").checked }));
  $("burn").addEventListener("click", () => { $("confirm").hidden = false; $("yes").focus(); });
  $("no").addEventListener("click", () => { $("confirm").hidden = true; });
  $("yes").addEventListener("click", async () => { await send({ type: "burn" }); window.close(); });
})();
