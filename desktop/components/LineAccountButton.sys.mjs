/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The Line account in the toolbar and at the top of the main menu (Line Inc.).
 * It takes the place of the engine's own account, whose sign-in page belongs to
 * another company. That one stays only in profiles that already use it, so
 * that nobody loses the sync they have.
 */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  LineAccount: "resource:///modules/LineAccount.sys.mjs",
});

const ENGINE_ACCOUNT = "identity.fxaccounts.enabled";
const BUTTON = "line-account-button";
const MENU_ITEM = "line-account-menu-item";
const ICON = "chrome://browser/content/linebrowser/icons/person.svg";
const isRo = () => (Services.locale.appLocaleAsBCP47 || "en").startsWith("ro");

const open = win => win.switchToTabHavingURI("about:line#account", true, {
  ignoreFragment: "whenComparingAndReplace",
  triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
});

function menuText() {
  let a = lazy.LineAccount.signedIn && lazy.LineAccount.account;
  if (a) {
    return a.name || a.email;
  }
  return isRo() ? "Intră în contul Line" : "Sign in to your Line account";
}

export const LineAccountButton = {
  /** Before the first window: the default preference is already off. */
  init() {
    if (Services.prefs.prefHasUserValue("services.sync.username") && !Services.prefs.prefHasUserValue(ENGINE_ACCOUNT)) {
      Services.prefs.setBoolPref(ENGINE_ACCOUNT, true);
    }
    Services.obs.addObserver(win => {
      try {
        this._widget(win);
        this._menu(win);
      } catch (e) {
        console.error("Line account button", e);
      }
    }, "browser-delayed-startup-finished");
  },

  _widget(win) {
    let { CustomizableUI } = win;
    if (CustomizableUI.getWidget(BUTTON)?.provider == CustomizableUI.PROVIDER_API) {
      return;
    }
    CustomizableUI.createWidget({
      id: BUTTON,
      defaultArea: CustomizableUI.AREA_NAVBAR,
      label: isRo() ? "Cont Line" : "Line account",
      tooltiptext: isRo() ? "Contul Line" : "Your Line account",
      localized: false,
      onCreated: node => { node.style.listStyleImage = `url("${ICON}")`; },
      onCommand: event => open(event.target.ownerGlobal || event.target.documentGlobal || event.view),
    });
  },

  _menu(win) {
    let doc = win.document;
    let view = win.PanelUI.mainView;
    let body = view?.querySelector(".panel-subview-body");
    if (!body || doc.getElementById(MENU_ITEM)) {
      return;
    }
    let item = doc.createXULElement("toolbarbutton");
    item.id = MENU_ITEM;
    item.className = "subviewbutton subviewbutton-iconic";
    item.style.listStyleImage = `url("${ICON}")`;
    item.setAttribute("label", menuText());
    item.addEventListener("command", () => open(win));
    let line = doc.createXULElement("toolbarseparator");
    let before = view.querySelector("#appMenu-new-tab-button2");
    before ? before.before(item, line) : body.prepend(item, line);
    view.addEventListener("ViewShowing", () => item.setAttribute("label", menuText()));
  },
};
