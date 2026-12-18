/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Line Tools (built into Line Browser) - in-page features.
(async () => {
  const host = location.hostname;
  const s = await browser.runtime.sendMessage({ type: "settings" });
  if (!s) {
    return;
  }

  function addStyle(css) {
    let style = document.createElement("style");
    style.textContent = css;
    (document.head || document.documentElement).append(style);
    return style;
  }

  // ---------------------------------------------------------- Universal Copy
  // Sites stop selecting, copying and right-click with event handlers and
  // user-select:none. On sites the user turned it on for, those handlers
  // never see the events (the browser's own copy and menu still work).
  if (s.copySites.includes(host)) {
    for (let type of ["copy", "cut", "paste", "selectstart", "contextmenu", "dragstart", "beforecopy"]) {
      window.addEventListener(type, e => e.stopImmediatePropagation(), true);
    }
    window.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && ["c", "x", "a", "v"].includes(e.key.toLowerCase())) {
        e.stopImmediatePropagation();
      }
    }, true);
    addStyle("*, *::before, *::after { -moz-user-select: text !important; user-select: text !important; }");
  }

  // ---------------------------------------------------------- AI Overview Blocker
  const AI_HOSTS = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.brave\.com)$/;
  // Headings of AI answer boxes (several languages)
  const AI_TITLE = /^(AI Overview|AI Mode|Prezentare generală (generată de|cu) AI|Resumen creado con IA|Vue d'ensemble (par|générée par) IA|Übersicht mit KI|Panoramica (creata con|AI)|Visão geral criada por IA|Search Assist|Copilot( Answer)?|Copilot Search|Answer with AI|Summarizer|Brave AI)$/i;
  if (s.aiBlocker && AI_HOSTS.test(host)) {
    addStyle(`
      /* Bing Copilot answers */ #b_genserp_container, .b_genserp_container, #b_copilot_answer, .b_ai_answer, cib-serp { display: none !important; }
      /* DuckDuckGo AI assist */ [data-testid="ai-assist"], [data-testid="assist-answer"], [data-area="aiAnswer"] { display: none !important; }
      /* Brave summarizer */ #summarizer, .summarizer { display: none !important; }
      /* Google AI overview */ [data-mcpr], div[jsname][data-al] > [aria-label="AI Overview"], #m-x-content { display: none !important; }
    `);
    const hideBoxes = () => {
      for (let el of document.querySelectorAll('h1, h2, h3, [role="heading"], strong')) {
        if (el.childElementCount > 3 || !AI_TITLE.test(el.textContent.trim())) {
          continue;
        }
        // The answer box: the outermost block under the results column
        let box = el;
        while (box.parentElement && !/^(rso|center_col|rcnt|search|b_results|react-layout|results)$/.test(box.parentElement.id) && box.parentElement != document.body) {
          box = box.parentElement;
        }
        if (box != document.body && box.offsetHeight < innerHeight * 3) {
          box.style.setProperty("display", "none", "important");
        }
      }
    };
    new MutationObserver(hideBoxes).observe(document, { childList: true, subtree: true });
  }

  // ---------------------------------------------------------- Dark pages
  if (s.darkSites.includes(host) && window == window.top) {
    addStyle(`
      html { filter: invert(0.92) hue-rotate(180deg) !important; background: #fff !important; }
      img, video, picture, canvas, svg image, iframe, embed, object,
      [style*="background-image"] { filter: invert(1) hue-rotate(180deg) !important; }
    `);
  }

  // ---------------------------------------------------------- Video speed
  if (s.videoSpeed) {
    let badge = null;
    let hideTimer = 0;
    const show = (video) => {
      if (!badge) {
        badge = document.createElement("div");
        badge.style.cssText = "position:fixed;z-index:2147483647;top:16px;left:16px;padding:6px 12px;border-radius:999px;background:#0b0d0c;color:#5ee07a;font:600 14px system-ui,sans-serif;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.4)";
        document.documentElement.append(badge);
      }
      badge.textContent = `▶ ${video.playbackRate.toFixed(2).replace(/\.?0+$/, "")}×`;
      badge.hidden = false;
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => (badge.hidden = true), 1200);
    };
    window.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) {
        return;
      }
      let t = e.target;
      if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) {
        return;
      }
      let key = e.key.toLowerCase();
      if (!["s", "d", "r"].includes(key)) {
        return;
      }
      let videos = [...document.querySelectorAll("video")].filter(v => v.readyState > 0);
      let video = videos.find(v => !v.paused) || videos[0];
      if (!video) {
        return;
      }
      let rate = key == "r" ? 1 : video.playbackRate + (key == "d" ? 0.25 : -0.25);
      video.playbackRate = Math.min(16, Math.max(0.25, rate));
      show(video);
      e.stopPropagation();
    }, true);
  }
})();
