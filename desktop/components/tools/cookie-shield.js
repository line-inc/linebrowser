/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Line Tools - Cookie Shield: refuses cookie banners automatically on first
// load. Looks for the known consent frameworks first (OneTrust, Didomi,
// CookieBot, TCF v2, Quantcast, Cookie Information, Usercentrics,
// Osano, Sourcepoint, Iubenda) and, if none is found, scans the page for a
// button that reads "Reject", "Refuza", "Nu accept", "Only necessary" etc.
// A banner that comes back after a click is left alone the second time, so the
// page stays usable. Everything happens on this computer; no address is sent.

/* exported lineCookieShield */

(function () {
  "use strict";

  // Text patterns of "reject all" buttons in multiple languages (lowercased).
  // Ordered: most specific first ("reject all") to avoid clicking "accept".
  const REJECT = [
    /^\s*(reject|refuse|deny|decline)\s+(all|everything|non[- ]essential|optional|everything else)\s*$/,
    /^\s*(nu\s+accept|refuza|refuză|resping)(\s+(tot|toate|optionale|opționale))?\s*$/,
    /^\s*(nur\s+)?(notwendige|erforderliche)\s+(cookies?)?\s*(akzeptieren|zulassen)?\s*$/,
    /^\s*(ablehnen|alle\s+ablehnen|nicht\s+akzeptieren)\s*$/,
    /^\s*(tout\s+refuser|refuser\s+tout|refuser|rejeter\s+tout)\s*$/,
    /^\s*(rifiuta|rifiutare)(\s+tutto|\s+tutti)?\s*$/,
    /^\s*(rechazar|rechazar\s+todo|solo\s+necesarias)\s*$/,
    /^\s*(reject\s+optional|reject\s+non[- ]essential|only\s+(essential|necessary|required))\s*$/,
    /^\s*(use\s+necessary\s+cookies\s+only|strictly\s+necessary\s+only)\s*$/,
    /^\s*(continue\s+without\s+accepting|continuer\s+sans\s+accepter)\s*$/,
    /^\s*(disagree|do\s+not\s+accept|opt[- ]out)\s*$/,
    /^\s*(do\s+not\s+consent|withdraw\s+consent|manage\s+→\s+save)\s*$/,
  ];

  // Framework-specific selectors, tried first (one click, no scan needed).
  const KNOWN = [
    // OneTrust
    "#onetrust-reject-all-handler",
    "button.ot-pc-refuse-all-handler",
    // CookieBot
    "#CybotCookiebotDialogBodyButtonDecline",
    "#CybotCookiebotDialogBodyLevelButtonCustomize + button",
    // Didomi
    "#didomi-notice-disagree-button",
    "button.didomi-dismiss-button",
    // Quantcast (TCF v2)
    ".qc-cmp2-summary-buttons button[mode='secondary']",
    // Cookie Information
    "#declineButton",
    // Usercentrics
    "button[data-testid='uc-deny-all-button']",
    // Osano
    ".osano-cm-denyAll",
    // Sourcepoint
    "button.sp_choice_type_REJECT_ALL",
    "button[title='Reject All']",
    // Iubenda
    ".iubenda-cs-reject-btn",
    // Complianz
    ".cmplz-deny",
    // Cookie Consent (Osano's open-source)
    "button.cc-deny, button.cc-dismiss",
    // Generic data-attribute reject
    "button[data-cookie='reject'], button[data-action='reject']",
  ];

  const PAGE_HOST = location.hostname;
  let tried = 0;
  const MAX_TRIES = 3;

  function visible(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    const st = getComputedStyle(el);
    return st.visibility !== "hidden" && st.display !== "none" && parseFloat(st.opacity || "1") > 0;
  }

  function clickReject(root = document) {
    // Framework-specific selectors first
    for (const sel of KNOWN) {
      const btns = root.querySelectorAll(sel);
      for (const b of btns) {
        if (visible(b)) {
          b.click();
          return b;
        }
      }
    }
    // Generic scan: buttons and links whose visible text matches a reject pattern.
    const nodes = root.querySelectorAll("button, [role='button'], a[href='#']");
    for (const n of nodes) {
      const t = (n.innerText || n.textContent || "").trim().toLowerCase();
      if (!t || t.length > 60) continue;
      for (const re of REJECT) {
        if (re.test(t) && visible(n)) {
          n.click();
          return n;
        }
      }
    }
    return null;
  }

  async function run() {
    tried++;
    if (tried > MAX_TRIES) return;
    const clicked = clickReject();
    if (clicked) {
      // One more sweep after the banner's own dismiss animation (often 500ms),
      // for frameworks that layer a second banner for "analytics" cookies.
      setTimeout(() => clickReject(), 800);
      // Count the refuse in the weekly privacy report, once per top frame.
      if (!window.__lineCookieCounted && window.top === window) {
        window.__lineCookieCounted = true;
        try { browser.runtime.sendMessage({ type: "report", what: "cookies" }); } catch (e) {}
      }
    }
  }

  function start() {
    // Try once now, once after DOM ready, once after full load.
    run();
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", run, { once: true });
    }
    window.addEventListener("load", () => setTimeout(run, 400), { once: true });
    // Many banners mount late; watch for them for 10s.
    const obs = new MutationObserver(() => {
      if (tried >= MAX_TRIES) {
        obs.disconnect();
        return;
      }
      run();
    });
    obs.observe(document.documentElement || document, { childList: true, subtree: true });
    setTimeout(() => obs.disconnect(), 10000);
  }

  // Export for content.js to gate behind the user's preference.
  if (typeof window !== "undefined") {
    window.lineCookieShield = { start, clickReject };
  }
})();
