
// ---- Legacy edition (Windows 7, 8, 8.1): light on old computers -------------------------
// Added after linebrowser.js by prepare.sh for the Legacy edition only. Old PCs have
// 2-4 GB of memory and a hard disk, so Line Browser Legacy keeps fewer processes, frees
// tabs you are not using before Windows runs short, and writes to the disk less often.
// Every site still runs in its own sandboxed process (site isolation stays on).

// Many tabs of the same site (say ten YouTube tabs) share one process instead of four.
pref("dom.ipc.processCount.webIsolated", 1);
// Unload tabs left in the background when memory gets low, sooner than Firefox does
// (when less than 15% / 600 MB is free), and after 5 minutes of not being looked at.
pref("browser.tabs.unloadOnLowMemory", true);
pref("browser.low_commit_space_threshold_mb", 600);
pref("browser.low_commit_space_threshold_percent", 15);
pref("browser.tabs.min_inactive_duration_before_unload", 300000);
// Keep fewer old pages ready in memory for Back/Forward.
pref("browser.sessionhistory.max_total_viewers", 2);
// Save the open tabs every 30 s instead of 15 s, and remember 10 closed tabs, not 25.
pref("browser.sessionstore.interval", 30000);
pref("browser.sessionstore.max_tabs_undo", 10);
pref("browser.sessionstore.max_windows_undo", 1);
// Restore only the tab you look at after a restart; the others load when you open them.
pref("browser.sessionstore.restore_on_demand", true);
pref("browser.sessionstore.restore_pinned_tabs_on_demand", true);
// Nothing working in the background that you did not ask for.
pref("browser.discovery.enabled", false);
pref("extensions.htmlaboutaddons.recommendations.enabled", false);
pref("extensions.getAddons.showPane", false);
pref("browser.ping-centre.telemetry", false);
pref("app.shield.optoutstudies.enabled", false);
pref("browser.newtabpage.activity-stream.feeds.snippets", false);
pref("browser.newtabpage.activity-stream.showSponsored", false);
pref("browser.newtabpage.activity-stream.showSponsoredTopSites", false);
pref("browser.vpn_promo.enabled", false);
