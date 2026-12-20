/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Line Browser defaults - Line Inc. (https://lineinc.ro)
// Appended to the branding prefs (firefox-branding.js) by scripts/prepare.sh.
// Users can still change every one of these in Settings or about:config.

// ---- Line Browser updates -------------------------------------------------------
// Updates come from GitHub (desktop releases of line-inc/linebrowser), signed with
// the Line Browser key; the feed URL is built into application.ini.
pref("app.update.url.manual", "https://github.com/line-inc/linebrowser/releases");
pref("app.update.url.details", "https://github.com/line-inc/linebrowser/releases");
pref("app.update.interval", 43200); // check every 12 hours, like Line Browser for Android
pref("app.update.promptWaitTime", 43200);
pref("app.update.badgeWaitTime", 0);
pref("app.update.checkInstallTime.days", 2);
pref("startup.homepage_override_url", "");
pref("startup.homepage_welcome_url", "");
pref("startup.homepage_welcome_url.additional", "");
pref("devtools.selfxss.count", 5);
// "Learn more" and Help links open the LineBrowser page of Line Support, not Mozilla's
// (the topic name becomes the #anchor on the page)
pref("app.support.baseURL", "https://support.lineinc.ro/linebrowser/#");
// Feedback goes to Line Browser's GitHub issues
pref("app.feedback.baseURL", "https://github.com/line-inc/linebrowser/issues");

// ---- No telemetry, studies or crash reports ---------------------------------------
pref("datareporting.healthreport.uploadEnabled", false);
pref("datareporting.policy.dataSubmissionEnabled", false);
pref("datareporting.usage.uploadEnabled", false);
pref("toolkit.telemetry.enabled", false);
pref("toolkit.telemetry.unified", false);
pref("toolkit.telemetry.archive.enabled", false);
pref("toolkit.telemetry.newProfilePing.enabled", false);
pref("toolkit.telemetry.shutdownPingSender.enabled", false);
pref("toolkit.telemetry.updatePing.enabled", false);
pref("toolkit.telemetry.bhrPing.enabled", false);
pref("toolkit.telemetry.firstShutdownPing.enabled", false);
pref("toolkit.telemetry.coverage.opt-out", true);
pref("toolkit.coverage.opt-out", true);
pref("toolkit.coverage.endpoint.base", "");
pref("app.shield.optoutstudies.enabled", false);
pref("app.normandy.enabled", false);
pref("app.normandy.api_url", "");
pref("messaging-system.rsexperimentloader.enabled", false);
pref("nimbus.rollouts.enabled", false);
pref("browser.discovery.enabled", false);
pref("breakpad.reportURL", "");
pref("browser.tabs.crashReporting.sendReport", false);
pref("browser.crashReports.unsubmittedCheck.autoSubmit2", false);
pref("browser.newtabpage.activity-stream.feeds.telemetry", false);
pref("browser.newtabpage.activity-stream.telemetry", false);
pref("dom.private-attribution.submission.enabled", false);
pref("browser.attribution.enabled", false);

// ---- No ads, sponsored content or Mozilla promotions -------------------------------
pref("browser.newtabpage.activity-stream.showSponsored", false);
pref("browser.newtabpage.activity-stream.showSponsoredTopSites", false);
pref("browser.newtabpage.activity-stream.showSponsoredCheckboxes", false);
pref("browser.newtabpage.activity-stream.system.showSponsored", false);
pref("browser.newtabpage.activity-stream.feeds.section.topstories", false);
pref("browser.newtabpage.activity-stream.feeds.topsites", true);
pref("browser.newtabpage.activity-stream.improvesearch.topSiteSearchShortcuts", false);
pref("browser.newtabpage.activity-stream.showWeather", false);
// Line's own shortcuts instead of the list Mozilla sends per country
pref("browser.topsites.useRemoteSetting", false);
pref("browser.newtabpage.activity-stream.default.sites", "https://lineinc.ro/,https://github.com/line-inc,https://duckduckgo.com/,https://www.wikipedia.org/,https://www.youtube.com/");
pref("browser.newtabpage.activity-stream.asrouter.userprefs.cfr.addons", false);
pref("browser.newtabpage.activity-stream.asrouter.userprefs.cfr.features", false);
pref("extensions.pocket.enabled", false);
pref("browser.urlbar.quicksuggest.enabled", false);
pref("browser.urlbar.suggest.quicksuggest.sponsored", false);
pref("browser.urlbar.suggest.quicksuggest.nonsponsored", false);
pref("browser.urlbar.sponsoredTopSites", false);
pref("browser.vpn_promo.enabled", false);
pref("browser.promo.focus.enabled", false);
pref("browser.promo.pin.enabled", false);
pref("browser.contentblocking.report.vpn.enabled", false);
pref("browser.contentblocking.report.monitor.enabled", false);
pref("browser.contentblocking.report.lockwise.enabled", false);
pref("browser.preferences.moreFromMozilla", false);
pref("browser.settings-redesign.promo.dismissed", true);
pref("extensions.getAddons.showPane", false);
pref("extensions.htmlaboutaddons.recommendations.enabled", false);
pref("browser.ipProtection.enabled", false);
pref("identity.fxaccounts.toolbar.pxiToolbarEnabled", false);
// The Line account takes its place (LineAccountButton.sys.mjs, which keeps it on
// for people who already sync with it)
pref("identity.fxaccounts.enabled", false);

// ---- Privacy: strict tracking protection, HTTPS-only, Global Privacy Control -------
// ("strict" itself is switched on at the first start, in LineBrowser.sys.mjs)
pref("privacy.trackingprotection.enabled", true);
pref("privacy.trackingprotection.socialtracking.enabled", true);
pref("privacy.query_stripping.enabled", true);
pref("privacy.query_stripping.enabled.pbmode", true);
pref("privacy.globalprivacycontrol.enabled", true);
pref("privacy.globalprivacycontrol.functionality.enabled", true);
pref("dom.security.https_only_mode", true);
pref("dom.security.https_only_mode_ever_enabled", true);
pref("network.http.referer.XOriginTrimmingPolicy", 2);
pref("browser.urlbar.trimHttps", true);

// ---- Line Browser features ----------------------------------------------------------
// Restore the last session (tabs, windows) at every start.
pref("browser.startup.page", 3);
// Split view, tab groups (with suggestions), tab notes, hover previews.
pref("browser.tabs.splitView.enabled", true);
pref("browser.tabs.groups.enabled", true);
pref("browser.tabs.groups.smart.enabled", true);
pref("browser.tabs.notes.enabled", true);
pref("browser.tabs.hoverPreview.enabled", true);
pref("browser.tabs.hoverPreview.showThumbnails", true);
pref("browser.tabs.unloadTabInContextMenu", true);
// The new sidebar (vertical tabs are one click away in the sidebar settings).
pref("sidebar.revamp", true);
pref("sidebar.main.tools", "aichat,syncedtabs,history,bookmarks");
// Compact layout offered in Customize; smooth scrolling.
pref("browser.compactmode.show", true);
pref("general.smoothScroll.msdPhysics.enabled", true);
// Picture-in-picture on every video, offline page translation.
pref("media.videocontrols.picture-in-picture.video-toggle.enabled", true);
pref("media.videocontrols.picture-in-picture.enable-when-switching-tabs.enabled", true);
pref("browser.translations.enable", true);
// Open links from other apps in a new tab, not a new window; no warning in about:config.
pref("browser.link.open_newwindow.override.external", 3);
pref("browser.aboutConfig.showWarning", false);
// Pre-installed add-ons (Line Shield = uBlock Origin) are installed from the
// distribution folder on the first start.
pref("extensions.installDistroAddons", true);
// Line Browser's own startup work (LineBrowser.sys.mjs).
pref("linebrowser.firstrun.done", false);

// ---- No Firefox onboarding, pop-ups or promo animations ------------------------------
// Line Browser has its own first-run setup (about:linesetup), so Firefox's welcome
// pages, "make Firefox default" spotlights and feature tours are switched off.
pref("browser.aboutwelcome.enabled", false);
pref("browser.shell.checkDefaultBrowser", false);
pref("browser.shell.didSkipDefaultBrowserCheckOnFirstRun", true);
pref("browser.startup.upgradeDialog.enabled", false);
pref("browser.messaging-system.whatsNewPanel.enabled", false);
pref("browser.newtabpage.activity-stream.asrouter.providers.onboarding", "{\"id\":\"onboarding\",\"type\":\"local\",\"localProvider\":\"OnboardingMessageProvider\",\"enabled\":false,\"exclude\":[]}");
pref("browser.newtabpage.activity-stream.asrouter.providers.cfr", "{\"id\":\"cfr\",\"enabled\":false,\"type\":\"remote-settings\",\"collection\":\"cfr\",\"updateCycleInMs\":3600000}");
pref("browser.newtabpage.activity-stream.asrouter.providers.message-groups", "{\"id\":\"message-groups\",\"enabled\":false,\"type\":\"remote-settings\",\"collection\":\"message-groups\",\"updateCycleInMs\":3600000}");
pref("browser.newtabpage.activity-stream.asrouter.providers.messaging-experiments", "{\"id\":\"messaging-experiments\",\"enabled\":false,\"type\":\"remote-experiments\",\"updateCycleInMs\":3600000}");
pref("browser.newtabpage.activity-stream.feeds.asrouterfeed", false);
pref("browser.newtabpage.activity-stream.logowordmark.alwaysVisible", true);
pref("browser.newtabpage.activity-stream.newtabWallpapers.enabled", true);
pref("browser.newtabpage.activity-stream.discoverystream.enabled", false);
pref("browser.privatebrowsing.vpnpromourl", "");
pref("browser.privatebrowsing.promoEnabled", false);
pref("browser.firefox-view.feature-tour", "{\"screen\":\"\",\"complete\":true}");
pref("browser.migrate.content-modal.enabled", false);
pref("browser.backup.preferences.ui.enabled", false);
pref("browser.profiles.enabled", true);
pref("trailhead.firstrun.didSeeAboutWelcome", true);
// Websites that look for "Firefox" in the browser name must accept Line Browser:
// "... Gecko/20100101 Firefox/153.0 LineBrowser/..."
pref("general.useragent.compatMode.firefox", true);
// Line green focus rings and checkboxes in web forms too
pref("ui.accentcolor", "#1e7d32");
// Reject cookie banners automatically (can be changed in about:line or the setup)
pref("cookiebanners.service.mode", 1);
pref("cookiebanners.service.mode.privateBrowsing", 1);
// Line Tools button stays visible in the toolbar
pref("extensions.unifiedExtensions.enabled", true);
// Personalization in about:line (applied by LineBrowser.sys.mjs)
pref("linebrowser.accent", "green");
pref("linebrowser.tabs.shape", "rounded");
pref("linebrowser.ui.roundness", "normal");
// The Line look (content/look.css) and Line Home (about:linehome) in new tabs
pref("linebrowser.look", "line");
pref("linebrowser.home.enabled", true);
// No "drag tabs here" advert over the side tabs
pref("sidebar.verticalTabs.dragToPinPromo.dismissed", true);
// Sums and units (12*7, 5 km in miles) are worked out in the address bar
pref("browser.urlbar.suggest.calculator", true);
pref("browser.urlbar.unitConversion.enabled", true);
