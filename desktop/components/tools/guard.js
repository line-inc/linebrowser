/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Line Guard (part of Line Tools): the tricks people lose money and accounts to.
//  - a site whose name only looks like a bank, a courier or a big service
//  - a page that secretly puts a command in the clipboard ("press Win+R, paste")
//  - a program that calls itself a document (factura.pdf.exe), see background.js
//  - a daily time limit for the sites you choose
// Everything is decided on this computer; no address is ever sent anywhere.

/* exported lineFakeSite, lineRiskyCommand, lineFakeDocument */

// name → its real sites. fuzzy: the name is unusual enough to also catch one wrong letter.
const LINE_REAL = [
  ["bancatransilvania", ["bancatransilvania.ro", "btrl.ro"], true], ["bcr", ["bcr.ro"]], ["brd", ["brd.ro"]],
  ["raiffeisen", ["raiffeisen.ro", "raiffeisen.com", "raiffeisen.at"], true], ["unicredit", ["unicredit.ro", "unicredit.it", "unicreditgroup.eu"], true],
  ["cec", ["cec.ro"]], ["ing", ["ing.ro", "ing.com"]], ["revolut", ["revolut.com", "revolut.me"], true],
  ["anaf", ["anaf.ro"]], ["ghiseul", ["ghiseul.ro"], true], ["posta-romana", ["posta-romana.ro"], true], ["postaromana", ["posta-romana.ro"], true],
  ["fancourier", ["fancourier.ro", "fancourier.com"], true], ["sameday", ["sameday.ro"], true], ["cargus", ["cargus.ro"]], ["dpd", ["dpd.com", "dpd.ro"]],
  ["dhl", ["dhl.com", "dhl.ro"]], ["ups", ["ups.com"]], ["usps", ["usps.com"]], ["fedex", ["fedex.com"]],
  ["emag", ["emag.ro"]], ["olx", ["olx.ro"]], ["vinted", ["vinted.ro", "vinted.com"]], ["paypal", ["paypal.com", "paypal.me"], true],
  ["google", ["google.com", "google.ro", "withgoogle.com"], true], ["facebook", ["facebook.com", "fb.com"], true], ["instagram", ["instagram.com"], true],
  ["whatsapp", ["whatsapp.com", "whatsapp.net"], true], ["microsoft", ["microsoft.com", "microsoftonline.com"], true], ["apple", ["apple.com", "icloud.com"]],
  ["icloud", ["icloud.com", "apple.com"]], ["amazon", ["amazon.com", "amazon.de", "amazon.co.uk"], true], ["netflix", ["netflix.com"], true],
  ["steam", ["steampowered.com", "steamcommunity.com"]], ["steamcommunity", ["steamcommunity.com"], true], ["steampowered", ["steampowered.com"], true],
  ["roblox", ["roblox.com"], true], ["discord", ["discord.com", "discord.gg", "discordapp.com"], true], ["youtube", ["youtube.com", "youtu.be"], true],
  ["tiktok", ["tiktok.com"], true], ["binance", ["binance.com"], true], ["coinbase", ["coinbase.com"], true], ["metamask", ["metamask.io"], true],
  ["booking", ["booking.com"]], ["lineinc", ["lineinc.ro"]],
];
const LINE_BAIT = /^(log-?in|signin|auth|secure|security|securitate|verify|verification|verificare|confirm|confirmare|account|cont|contul|update|actualizare|support|suport|livrare|colet|colete|delivery|parcel|track|tracking|awb|plata|plati|payment|pay|premiu|premii|bonus|gift|free|wallet|recover|unlock|deblocare|taxa|amenda|ramburs|banking|online)$/;
// ordinary words one letter away from a name above
const LINE_WORDS = new Set(["finance", "goggle", "boogle", "doodle", "noodle", "poodle"]);
const LINE_SECOND = new Set(["co", "com", "org", "net", "gov", "ac", "edu"]);

/** The letters people mistake for others: 0→o, 1→l, rn→m, accents off. */
function linePlain(name) {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/0/g, "o").replace(/[1|]/g, "l").replace(/3/g, "e").replace(/5/g, "s")
    .replace(/rn/g, "m").replace(/vv/g, "w")
    .replace(/[\u0430\u0435\u043e\u0440\u0441\u0443\u0445\u0456]/g, c => "aeopcyxi"["\u0430\u0435\u043e\u0440\u0441\u0443\u0445\u0456".indexOf(c)]); // Cyrillic twins
}

/** One letter more, less, changed or two swapped. */
function lineOneOff(a, b) {
  if (a == b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] == b[i]) i++;
  let x = a.slice(i), y = b.slice(i);
  return x.slice(1) == y.slice(1) || x.slice(1) == y || x == y.slice(1) || (x[0] == y[1] && x[1] == y[0] && x.slice(2) == y.slice(2));
}

/** null, or the real site this address seems to copy. `host` may be punycode; `shown` is how it reads. */
function lineFakeSite(host, shown = host) {
  host = host.toLowerCase().replace(/\.$/, "");
  if (!host.includes(".") || /^[\d.]+$|:/.test(host)) return null;
  let labels = shown.toLowerCase().replace(/\.$/, "").split(".");
  let cut = labels.length > 2 && LINE_SECOND.has(labels[labels.length - 2]) && labels[labels.length - 1].length == 2 ? 3 : 2;
  let name = labels[labels.length - cut] || "";
  let words = labels.slice(0, 1 - cut).flatMap(l => [l, ...l.split("-")]);
  let bait = words.some(w => LINE_BAIT.test(w));
  for (let [brand, sites, fuzzy] of LINE_REAL) {
    if (sites.some(d => host == d || host.endsWith("." + d))) return null;
  }
  for (let [brand, sites, fuzzy] of LINE_REAL) {
    if (name == brand) continue; // the same name in another country is most often the real one
    if (brand.length > 4 && linePlain(name) == linePlain(brand)) return sites[0];
    if (fuzzy && !LINE_WORDS.has(name) && lineOneOff(name, brand)) return sites[0];
    if (bait && (words.includes(brand) || words.some(w => brand.length > 4 && linePlain(w) == linePlain(brand)))) return sites[0];
  }
  return null;
}

/** Commands that download or run something, the kind a page has no reason to hand you in secret. */
function lineRiskyCommand(text) {
  return /\b(powershell|pwsh|mshta|wscript|cscript|rundll32|regsvr32|certutil|bitsadmin|msiexec)(\.exe)?\b/i.test(text) ||
    /\bcmd(\.exe)?\s+\/[ckr]\b/i.test(text) ||
    /\b(iex|iwr|irm|invoke-(expression|webrequest|restmethod))\b/i.test(text) ||
    /\b(curl|wget|base64)\b[^\n]*\|\s*(sudo\s+)?(ba|z|da)?sh\b/i.test(text) ||
    /\b(ba|z)?sh\s+(-c\s+)?["'<]?[$(<]+\s*(curl|wget)\b/i.test(text) || /\bosascript\s+-e\b/i.test(text);
}

/** "factura.pdf.exe", also with many spaces or a reversed name. */
function lineFakeDocument(path) {
  let name = path.split(/[\\/]/).pop();
  return /\.(pdf|docx?|xlsx?|pptx?|txt|rtf|jpe?g|png|gif|mp[34]|zip)[\s._-]*\.(exe|scr|com|pif|bat|cmd|js|jse|vbs|vbe|wsf|hta|msi|lnk|ps1|jar|apk|desktop)$/i.test(name) ||
    /[\u202a-\u202e\u2066-\u2069]/.test(name);
}
