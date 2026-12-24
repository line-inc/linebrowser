/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Line Guard in the page (see guard.js). Starts before the page's own scripts.
(() => {
  const host = location.hostname;
  const top = window == window.top;
  const ready = browser.runtime.sendMessage({ type: "settings" }).catch(() => null);

  /** A calm card over the page; the page cannot read or click it. */
  let open = null;
  function card({ title, text, yes, no, onYes, onNo, cover }) {
    // Weekly privacy report: the page was flagged (top frame only, once).
    if (top && !window.__lineGuardCounted) {
      window.__lineGuardCounted = true;
      try { browser.runtime.sendMessage({ type: "report", what: "guards" }); } catch (e) {}
    }
    open?.remove();
    let box = document.createElement("div");
    box.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647";
    let root = box.attachShadow({ mode: "closed" });
    let el = (tag, css, ...kids) => { let e = document.createElement(tag); e.style.cssText = css; e.append(...kids); return e; };
    let font = "font:16px/1.5 'Segoe UI',system-ui,sans-serif;";
    let button = (label, main, run) => {
      let b = el("button", font + `font-weight:600;cursor:pointer;border-radius:999px;padding:11px 22px;border:1px solid ${main ? "#1e7d32" : "#3b4a40"};background:${main ? "#1e7d32" : "transparent"};color:#fff`, label);
      b.addEventListener("click", (e) => { if (!e.isTrusted) return; box.remove(); open = null; run?.(); });
      return b;
    };
    let h = el("h1", "margin:0 0 10px;font:700 24px/1.25 'Segoe UI',system-ui,sans-serif;color:#fff", title);
    h.id = "t";
    let dialog = el("div", font + "box-sizing:border-box;max-width:520px;width:calc(100% - 32px);padding:30px;border-radius:22px;background:#0f1511;color:#dbe7de;border:1px solid #2f7a40;box-shadow:0 30px 80px rgba(0,0,0,.5)",
      el("p", "margin:0 0 12px;font:600 14px 'Segoe UI',system-ui,sans-serif;color:#5ee07a", "Line Guard"), h,
      el("p", "margin:0 0 22px;overflow-wrap:anywhere", text),
      el("div", "display:flex;flex-wrap:wrap;gap:10px", button(yes, true, onYes), button(no, false, onNo)));
    dialog.setAttribute("role", "alertdialog");
    dialog.setAttribute("aria-labelledby", "t");
    root.append(el("div", `position:absolute;inset:0;display:grid;place-items:center;background:${cover ? "#0b0d0c" : "rgba(5,9,6,.72)"}`, dialog));
    const show = () => { document.documentElement.append(box); dialog.querySelector("button").focus({ preventScroll: true }); };
    document.documentElement ? show() : document.addEventListener("readystatechange", show, { once: true });
    open = box;
  }

  // ---------------------------------------------------------- hidden commands in the clipboard
  const squash = (t) => t.replace(/\s+/g, " ").trim();
  const onPage = (t) => squash(document.body?.innerText || "").includes(squash(t).slice(0, 400));
  let allowed = "";
  const caught = (text) => {
    allowed = "";
    card({
      title: L("This page tried to trick you"),
      text: LF("cmd", squash(text).slice(0, 140)),
      yes: L("Good, throw it away"), no: L("Copy it anyway"),
      onNo: () => { allowed = text; navigator.clipboard.writeText(text).catch(() => {}); },
    });
  };
  const bad = (text) => text != allowed && lineRiskyCommand(text) && !onPage(text);
  let on = true;
  ready.then(s => { on = !!s?.guard; });

  const page = window.wrappedJSObject;
  try {
    let clip = page.navigator.clipboard;
    if (clip) {
      let proto = Object.getPrototypeOf(clip);
      let write = proto.writeText;
      exportFunction(function (text) {
        text = String(text);
        if (on && bad(text)) {
          caught(text);
          return page.Promise.resolve();
        }
        return write.call(clip, text);
      }, proto, { defineAs: "writeText" });
      if (proto.write) {
        let writeItems = proto.write;
        exportFunction(function (items) {
          let done = writeItems.call(clip, items);
          // the text is inside the items: look at it once it is in the clipboard
          done.then(exportFunction(async () => {
            let text = on ? await browser.runtime.sendMessage({ type: "clipboard" }) : "";
            if (text && bad(text)) {
              await browser.runtime.sendMessage({ type: "clipboard", clear: true });
              caught(text);
            }
          }, page), exportFunction(() => {}, page));
          return done;
        }, proto, { defineAs: "write" });
      }
    }
  } catch (e) {
    console.error("Line Guard", e);
  }
  // the older way: document.execCommand("copy")
  window.addEventListener("copy", (e) => {
    if (!on) return;
    let a = document.activeElement;
    let field = a && /^(TEXTAREA|INPUT)$/.test(a.tagName) ? a.value.slice(a.selectionStart ?? 0, a.selectionEnd ?? undefined) : "";
    let text = e.clipboardData?.getData("text/plain") || field || String(getSelection());
    if (bad(text)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      e.clipboardData.setData("text/plain", "");
      caught(text);
    }
  });

  if (!top) return;

  ready.then(s => {
    if (!s) return;
    // ---------------------------------------------------------- a name that only looks right
    if (s.guard && !s.trusted.includes(host)) {
      browser.runtime.sendMessage({ type: "realSite", host }).then(real => {
        if (!real) return;
        card({
          cover: true,
          title: LF("notReal", real),
          text: LF("fake", host),
          yes: LF("goReal", real), no: L("I know this site"),
          onYes: () => location.replace("https://" + real + "/"),
          onNo: () => browser.runtime.sendMessage({ type: "trust", host }),
        });
      });
    }
    // ---------------------------------------------------------- a daily limit for this site
    const tick = async (secs) => {
      let over = await browser.runtime.sendMessage({ type: "time", host, secs }).catch(() => false);
      if (over && !open) {
        for (let v of document.querySelectorAll("video, audio")) v.pause();
        card({
          cover: true,
          title: L("That is enough for today"),
          text: LF("limit", over),
          yes: L("Close this tab"), no: L("5 more minutes"),
          onYes: () => browser.runtime.sendMessage({ type: "closeMe" }),
          onNo: () => browser.runtime.sendMessage({ type: "moreTime", host }),
        });
      }
    };
    if (s.limits[host]) tick(0);
    let last = Date.now();
    setInterval(() => {
      let secs = Math.min(20, Math.round((Date.now() - last) / 1000)); // asleep does not count
      last = Date.now();
      if (document.visibilityState == "visible" && limited) tick(secs);
    }, 10000);
    let limited = !!s.limits[host];
    browser.storage.onChanged.addListener((c) => {
      if (c.limits) {
        limited = !!c.limits.newValue?.[host];
        limited ? tick(0) : undefined;
      }
    });
  });
})();
