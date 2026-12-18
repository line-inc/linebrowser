/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Line Browser (Line Inc.): the Line account card at the top of
// Settings > Account and sync, and the "Line Browser" link in the Settings menu.
const { LineAccount } = ChromeUtils.importESModule("resource:///modules/LineAccount.sys.mjs");

const win = () => window.browsingContext.topChromeWindow;
const openTab = url => win().openTrustedLinkIn(url, "tab");

class LineAccountCard extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) {
      return;
    }
    let root = this.attachShadow({ mode: "open" });
    // built node by node: Settings is an XHTML document (innerHTML would be parsed as XML)
    const H = "http://www.w3.org/1999/xhtml";
    const el = (tag, attrs = {}, ...kids) => {
      let e = document.createElementNS(H, tag);
      for (let [k, v] of Object.entries(attrs)) {
        e.setAttribute(k, v);
      }
      e.append(...kids);
      return e;
    };
    root.append(
      el("link", { rel: "stylesheet", href: "chrome://browser/content/linebrowser/prefs-line.css" }),
      el("section", { class: "card" },
        el("div", { class: "head" },
          el("img", { src: "chrome://branding/content/about-logo.svg", alt: "" }),
          el("div", {}, el("h2", {}, "Line account"), el("p", { class: "info" }))),
        el("div", { class: "actions" }),
        el("p", { class: "note" }, "Bookmarks, passwords and history can also sync with a Mozilla account, below.")));
    this._info = root.querySelector(".info");
    this._actions = root.querySelector(".actions");
    this._observer = { observe: () => this.render() };
    Services.obs.addObserver(this._observer, "linebrowser-account-changed");
    LineAccount.init().catch(() => {}).finally(() => this.render());
    LineAccount.checkNow();
    this.render();
  }

  disconnectedCallback() {
    if (this._observer) {
      Services.obs.removeObserver(this._observer, "linebrowser-account-changed");
      this._observer = null;
    }
  }

  button(text, onclick, primary = false) {
    let b = document.createElementNS("http://www.w3.org/1999/xhtml", "button");
    b.type = "button";
    b.textContent = text;
    if (primary) {
      b.className = "primary";
    }
    b.addEventListener("click", onclick);
    return b;
  }

  render() {
    let info = this._info;
    let p = LineAccount.pending;
    let more = this.button("Line settings and personalization", () => openTab("about:line"));
    if (LineAccount.signedIn) {
      let when = LineAccount.lastSync ? new Date(LineAccount.lastSync).toLocaleString() : "not yet";
      info.textContent = `Signed in as ${LineAccount.account.email}. Theme, search engine, layout and privacy settings sync with your other computers. Last sync: ${when}.`;
      this._actions.replaceChildren(
        this.button("Sync now", async e => {
          e.target.disabled = true;
          try {
            await LineAccount.sync();
          } catch (err) {
            info.textContent = "Sync failed: " + (err.message || err);
          }
          e.target.disabled = false;
        }, true),
        this.button("Manage account", () => openTab("https://lineinc.ro/account.html")),
        this.button("Sign out", () => LineAccount.signOut()),
        more);
    } else if (p) {
      info.textContent = `On lineinc.ro, check that the code ${p.userCode} is shown, then approve it. Waiting for approval…`;
      this._actions.replaceChildren(
        this.button("Open the page again", () => openTab(p.url), true),
        this.button("Cancel", () => LineAccount.cancelSignIn()),
        more);
    } else {
      info.textContent =
        "Sign in to keep your Line Browser settings the same on every computer and to get Line Inc. support. Your password is only typed on lineinc.ro.";
      this._actions.replaceChildren(
        this.button("Sign in with Line account", async e => {
          e.target.disabled = true;
          try {
            await LineAccount.startSignIn(win());
          } catch (err) {
            info.textContent = "lineinc.ro could not be reached: " + (err.message || err);
            e.target.disabled = false;
          }
        }, true),
        this.button("Create account", () => openTab("https://lineinc.ro/login.html#create")),
        more);
    }
  }
}
customElements.define("line-account-card", LineAccountCard);

// "Line Browser" in the Settings menu opens about:line in a tab
function hookNav() {
  let b = document.getElementById("lineBrowserButton");
  if (b && !b._lineHooked) {
    b._lineHooked = true;
    b.addEventListener("click", e => {
      e.preventDefault();
      if (e.button < 2) {
        openTab("about:line");
      }
    });
  }
}
if (document.readyState == "loading") {
  document.addEventListener("DOMContentLoaded", hookNav, { once: true });
} else {
  hookNav();
}
