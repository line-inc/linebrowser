/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Line Tools (built into Line Browser) - in-page features.
(async () => {
  const host = location.hostname;
  // listens before the settings arrive: a switch used while the page loads counts too
  let warm = null;
  let warmNow;
  browser.storage.onChanged.addListener((c) => {
    if (c.warm) {
      warmNow = c.warm.newValue;
      warm?.(warmNow);
    }
  });
  const s = await browser.runtime.sendMessage({ type: "settings" });
  if (!s) {
    return;
  }

  // ---------------------------------------------------------- Cookie Shield
  // Refuse cookie banners automatically, so the page stays quiet.
  // The site can opt out of this per-domain, like the other shields.
  if (s.cookieShield !== false && !(s.cookieAccept || []).includes(host) &&
      typeof window.lineCookieShield !== "undefined") {
    window.lineCookieShield.start();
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

  // ---------------------------------------------------------- Easy reading
  if (s.readSites.includes(host)) {
    addStyle(`
      :is(p, li, dd, dt, blockquote, td, th, figcaption, h1, h2, h3, h4, h5, h6, article, main):not([class*="icon"]) {
        font-family: "Atkinson Hyperlegible", Verdana, "DejaVu Sans", sans-serif !important;
        letter-spacing: 0.03em !important; word-spacing: 0.1em !important;
      }
      :is(p, li, dd, blockquote) { line-height: 1.8 !important; font-size: max(1em, 17px) !important; }
    `);
  }

  // ---------------------------------------------------------- Hidden parts
  for (let selector of s.hidden[host] || []) {
    try {
      document.createDocumentFragment().querySelector(selector); // a broken one must not break the others
      addStyle(`${selector} { display: none !important; }`);
    } catch (e) {}
  }

  // ---------------------------------------------------------- YouTube Shorts
  if (s.noShorts && /(^|\.)youtube\.com$/.test(host)) {
    addStyle(`
      ytd-reel-shelf-renderer, ytd-rich-shelf-renderer[is-shorts], ytd-mini-guide-entry-renderer[aria-label="Shorts"],
      yt-tab-shape[tab-title="Shorts"], ytm-reel-shelf-renderer, ytm-shorts-lockup-view-model { display: none !important; }
    `);
    // one rule each: an engine without :has() (Legacy edition) then still uses the ones above
    for (let item of ["grid-shelf-view-model", "ytd-video-renderer", "ytd-grid-video-renderer", "ytd-rich-item-renderer"]) {
      addStyle(`${item}:has(a[href^="/shorts/"]) { display: none !important; }`);
    }
    addStyle('ytd-guide-entry-renderer:has(a[title="Shorts"]) { display: none !important; }');
  }

  if (window != window.top) {
    return; // the rest is for the page itself, not for frames inside it
  }

  // ---------------------------------------------------------- Warm screen
  let warmLayer = null;
  warm = (on) => {
    warmLayer?.remove();
    warmLayer = null;
    if (on) {
      warmLayer = document.createElement("div");
      warmLayer.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483646;pointer-events:none;background:rgb(255,196,120);mix-blend-mode:multiply;opacity:.55";
      document.documentElement.append(warmLayer);
    }
  };
  warm(warmNow ?? s.warm);

  // ---------------------------------------------------------- tools started from the popup
  let note = null;
  let noteTimer = 0;
  const say = (text) => {
    if (!note) {
      note = document.createElement("div");
      note.setAttribute("role", "status");
      note.style.cssText = "all:initial;position:fixed;z-index:2147483647;top:18px;left:50%;transform:translateX(-50%);padding:10px 18px;border-radius:999px;background:#0b0d0c;color:#5ee07a;font:600 15px system-ui,sans-serif;pointer-events:none;box-shadow:0 4px 20px rgba(0,0,0,.45)";
    }
    document.documentElement.append(note);
    note.textContent = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => note.remove(), 2600);
  };

  /** A short selector that fits this element and as few others as possible. */
  const selectorOf = (el) => {
    let parts = [];
    for (let e = el; e && e != document.body && e != document.documentElement; e = e.parentElement) {
      if (e.id && !/\d{3,}/.test(e.id) && document.querySelectorAll("#" + CSS.escape(e.id)).length == 1) {
        parts.unshift("#" + CSS.escape(e.id));
        return parts.join(" > ");
      }
      let twins = [...e.parentElement.children].filter(x => x.localName == e.localName);
      parts.unshift(CSS.escape(e.localName) + (twins.length > 1 ? `:nth-of-type(${twins.indexOf(e) + 1})` : ""));
    }
    return ["body", ...parts].join(" > ");
  };
  const pick = () => {
    let box = document.createElement("div");
    box.style.cssText = "all:initial;position:fixed;z-index:2147483647;pointer-events:none;border:3px solid #39c653;background:rgba(57,198,83,.22);border-radius:6px;box-sizing:border-box";
    document.documentElement.append(box);
    let target = null;
    const move = (e) => {
      target = e.target;
      let r = target.getBoundingClientRect();
      Object.assign(box.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    };
    const stop = () => {
      box.remove();
      for (let t of ["mousemove", "mousedown", "mouseup", "click", "keydown"]) window.removeEventListener(t, handlers[t], true);
    };
    const eat = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
    const handlers = {
      mousemove: move, mousedown: eat, mouseup: eat,
      click: async (e) => {
        eat(e);
        move(e);
        stop();
        if (target && target != document.body && target != document.documentElement) {
          let selector = selectorOf(target);
          addStyle(`${selector} { display: none !important; }`);
          await browser.runtime.sendMessage({ type: "hide", host, selector });
        }
      },
      keydown: (e) => { if (e.key == "Escape") { eat(e); stop(); } },
    };
    for (let t of Object.keys(handlers)) window.addEventListener(t, handlers[t], true);
    say(L("Click what you want to hide · Esc to stop"));
  };

  const theVideo = () => {
    let all = [...document.querySelectorAll("video")].filter(v => v.readyState > 0);
    return all.find(v => !v.paused) || all.sort((a, b) => b.offsetWidth - a.offsetWidth)[0];
  };
  const louder = new WeakMap();
  const video = async (what) => {
    let v = theVideo();
    if (!v) return say(L("No video on this page"));
    if (what == "loop") {
      v.loop = !v.loop;
      say(L(v.loop ? "Looping" : "Loop off"));
    } else if (what == "loud") {
      let gain = louder.get(v);
      if (!gain) {
        // sound from another site stays silent in an audio graph: leave those videos alone
        let src = v.currentSrc || "";
        if (v.mozSrcObject || v.srcObject || !(src.startsWith("blob:") || new URL(src, location.href).origin == location.origin)) return say(L("This site does not allow it"));
        let audio = new AudioContext();
        // a page you have not clicked yet may not start sound, and the video would then go silent
        await Promise.race([audio.resume(), new Promise(r => setTimeout(r, 5000))]);
        if (audio.state != "running") {
          audio.close();
          return say(L("Click the video, then try again"));
        }
        gain = audio.createGain();
        audio.createMediaElementSource(v).connect(gain);
        gain.connect(audio.destination);
        louder.set(v, gain);
        gain.gain.value = 1;
      }
      gain.gain.value = gain.gain.value > 1 ? 1 : 2;
      say(L(gain.gain.value > 1 ? "Sound ×2" : "Normal sound"));
    } else if (what == "picture") {
      let canvas = document.createElement("canvas");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      canvas.getContext("2d").drawImage(v, 0, 0);
      try {
        let data = canvas.toDataURL("image/png");
        let t = Math.floor(v.currentTime);
        await browser.runtime.sendMessage({ type: "savePicture", data, name: `video-${host}-${Math.floor(t / 60)}m${String(t % 60).padStart(2, "0")}s.png` });
        say(L("Picture saved in Downloads"));
      } catch (e) {
        say(L("This site does not allow it"));
      }
    }
  };

  const read = () => {
    let speech = window.speechSynthesis;
    if (!speech) return say(L("This computer has no reading voice installed"));
    if (speech.speaking || speech.pending) {
      speech.cancel();
      return undefined;
    }
    let text = String(getSelection()).trim();
    if (!text) {
      let root = document.querySelector("article") || document.querySelector("main, [role=main]") || document.body;
      text = [...root.querySelectorAll("h1, h2, h3, p, li, blockquote")].filter(e => e.offsetHeight && !e.closest("nav, footer, aside, header nav")).map(e => e.innerText.trim()).filter(t => t.length > 1).join("\n");
    }
    if (!text) return say(L("Nothing to read here"));
    const start = () => {
      let voices = speech.getVoices();
      if (!voices.length) return say(L("This computer has no reading voice installed"));
      let lang = (document.documentElement.lang || navigator.language).toLowerCase();
      let voice = voices.find(v => v.lang.toLowerCase().replace("_", "-").startsWith(lang.split("-")[0]));
      // long texts in pieces: some voices stop after a few hundred characters
      for (let piece of text.match(/[^.!?\n]+[.!?\n]*/g) || [text]) {
        let u = new SpeechSynthesisUtterance(piece);
        if (voice) { u.voice = voice; u.lang = voice.lang; }
        speech.speak(u);
      }
      return undefined;
    };
    if (speech.getVoices().length) return start();
    let started = false;
    const once = () => { if (!started) { started = true; start(); } };
    speech.addEventListener("voiceschanged", once, { once: true });
    setTimeout(once, 1500);
    return undefined;
  };
  window.addEventListener("pagehide", () => window.speechSynthesis?.cancel());

  browser.runtime.onMessage.addListener((msg) => {
    if (msg.type == "ping") return Promise.resolve({ reading: !!window.speechSynthesis?.speaking, video: !!theVideo() });
    if (msg.type == "pick") pick();
    if (msg.type == "wipe") {
      try {
        localStorage.clear();
        sessionStorage.clear();
      } catch (e) {}
      return Promise.resolve(true);
    }
    if (msg.type == "video") video(msg.what).catch(() => say(L("This site does not allow it")));
    if (msg.type == "read") read();
    return undefined;
  });
})();
