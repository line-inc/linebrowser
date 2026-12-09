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
pref("extensions.getAddons.showPane", false);
pref("extensions.htmlaboutaddons.recommendations.enabled", false);
pref("browser.ipProtection.enabled", false);
pref("identity.fxaccounts.toolbar.pxiToolbarEnabled", false);

// ---- Privacy: strict tracking protection, HTTPS-only, Global Privacy Control -------
pref("browser.contentblocking.category", "strict");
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
