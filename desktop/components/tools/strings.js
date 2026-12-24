/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Line Tools texts: English, and Romanian when the browser is in Romanian.
const LINE_RO = {
  "This site": "Acest site", "Video": "Video", "Tabs": "File", "Everywhere": "Peste tot", "Privacy": "Confidențialitate",
  "Universal Copy": "Copiere universală", "Copy & right-click where they are blocked": "Copiere și clic dreapta unde sunt blocate",
  "Dark page": "Pagină întunecată", "Make this site dark": "Site-ul devine întunecat",
  "Easy reading": "Citire ușoară", "Bigger spacing and a clear font": "Spații mai mari și un font clar",
  "Hide something…": "Ascunde ceva…", "Click on it; it stays hidden": "Dă clic pe el; rămâne ascuns",
  "Show again": "Arată din nou", "Read aloud": "Citește cu voce", "Stop reading": "Oprește citirea",
  "Note for this site": "Notiță pentru acest site",
  "Loop": "Repetă", "Louder ×2": "Mai tare ×2", "Save picture": "Salvează cadrul", "Small window": "Fereastră mică",
  "Close doubles": "Închide dublurile", "Sort by site": "Sortează pe site-uri", "Mute others": "Oprește sunetul la celelalte",
  "Copy all links": "Copiază toate linkurile", "Save for later": "Salvează pentru mai târziu",
  "AI Overview Blocker": "Blocare rezumate AI", "Google, Bing, DuckDuckGo, Brave": "Google, Bing, DuckDuckGo, Brave",
  "Hide YouTube Shorts": "Ascunde YouTube Shorts", "Also from search and the menu": "Și din căutare, și din meniu",
  "Video speed keys": "Taste pentru viteza video", "S slower · D faster · R reset": "S mai încet · D mai repede · R normal",
  "Warm screen": "Ecran cald", "Less blue light on every page": "Mai puțină lumină albastră pe orice pagină",
  "Forget this site": "Uită acest site", "🔥 Burn Data": "🔥 Șterge tot",
  "Delete history, cookies, site data and cache, and close every tab?": "Ștergi istoricul, cookie-urile, datele site-urilor și memoria cache și închizi toate filele?",
  "Delete the cookies, data and history of this site? You will be signed out of it.": "Ștergi cookie-urile, datele și istoricul acestui site? Vei fi deconectat de pe el.",
  "Delete": "Șterge", "Cancel": "Anulează", "This week": "Săptămâna aceasta",
  "Refuses cookie banners automatically on first load": "Refuză automat bannerele de cookie-uri la prima deschidere",
  "Cookie Shield": "Scut cookie-uri",
  "Open page in Wayback Machine": "Deschide pagina în Wayback Machine",
  "More Line features: about:line · Alt+L finds everything": "Mai multe funcții Line: about:line · Alt+L găsește orice",
  "Copy clean link": "Copiază linkul curat", "Copy clean page address": "Copiază adresa curată a paginii",
  "Copy text with its source": "Copiază textul cu sursa",
  "Click what you want to hide · Esc to stop": "Dă clic pe ce vrei să ascunzi · Esc pentru oprire",
  "No video on this page": "Nu e niciun video pe pagină", "Looping": "Se repetă", "Loop off": "Repetarea e oprită",
  "Sound ×2": "Sunet ×2", "Normal sound": "Sunet normal",
  "Click the video, then try again": "Dă clic pe video, apoi încearcă din nou",
  "This site does not allow it": "Site-ul nu permite asta", "Nothing to read here": "Nu e nimic de citit aici",
  "This computer has no reading voice installed": "Calculatorul nu are instalată o voce pentru citire",
  "Picture saved in Downloads": "Cadrul e salvat în Descărcări",
  "Line Guard": "Line Guard", "Warns about fake sites, tricks and fake documents": "Avertizează la site-uri false, trucuri și documente false",
  "Daily limit for this site": "Limită pe zi pentru acest site", "No limit": "Fără limită",
  "This page tried to trick you": "Pagina a încercat să te păcălească",
  "Good, throw it away": "Bine, arunc-o", "Copy it anyway": "Copiaz-o totuși", "I know this site": "Cunosc site-ul",
  "That is enough for today": "Ajunge pe ziua de azi", "Close this tab": "Închide fila", "5 more minutes": "Încă 5 minute",
  "Line Guard stopped a download": "Line Guard a oprit o descărcare",
  "Line Tools does not work on this page.": "Line Tools nu merge pe această pagină.",
};
const LINE_IS_RO = browser.i18n.getUILanguage().startsWith("ro");
const L = (text) => (LINE_IS_RO && LINE_RO[text]) || text;
/** "3 tabs closed" / "3 file închise", "1 tab closed" / "o filă închisă" */
const LINE_COUNT = {
  closed: [(n) => `${n} ${n == 1 ? "tab" : "tabs"} closed`, (n) => n == 1 ? "O filă închisă" : `${n}${n % 100 > 19 || (n && n % 100 == 0) ? " de" : ""} file închise`],
  copied: [(n) => `${n} ${n == 1 ? "link" : "links"} copied`, (n) => n == 1 ? "Un link copiat" : `${n}${n % 100 > 19 || (n && n % 100 == 0) ? " de" : ""} linkuri copiate`],
  saved: [(n) => `${n} ${n == 1 ? "tab" : "tabs"} saved in Bookmarks`, (n) => n == 1 ? "O filă salvată în Marcaje" : `${n}${n % 100 > 19 || (n && n % 100 == 0) ? " de" : ""} file salvate în Marcaje`],
  muted: [(n) => `${n} ${n == 1 ? "tab" : "tabs"} muted`, (n) => n == 1 ? "Sunet oprit la o filă" : `Sunet oprit la ${n}${n % 100 > 19 || (n && n % 100 == 0) ? " de" : ""} file`],
  sorted: [() => "Tabs sorted", () => "File sortate"],
};
const LINE_FILL = {
  cmd: ["It put a hidden command in your clipboard. If a page asks you to press Windows+R or open a terminal and paste, it wants to install a virus. The command: {x}",
    "Ți-a pus în clipboard o comandă ascunsă. Dacă o pagină îți cere să apeși Windows+R sau să deschizi un terminal și să lipești, vrea să-ți instaleze un virus. Comanda: {x}"],
  notReal: ["This is probably not {x}", "Probabil nu ești pe {x}"],
  fake: ["The address is {x}. It looks like a site you may know, but it is another one. Do not type a password, a card number or a code from an SMS here.",
    "Adresa este {x}. Seamănă cu un site cunoscut, dar este altul. Nu scrie aici parola, numărul cardului sau un cod primit prin SMS."],
  goReal: ["Go to {x}", "Mergi pe {x}"],
  limit: ["You set a limit of {x} minutes a day for this site.", "Ai pus pentru acest site o limită de {x} minute pe zi."],
  doc: ["“{x}” is a program that pretends to be a document. It was not saved.", "„{x}” este un program care se dă drept document. Nu a fost salvat."],
  minutes: ["{x} min a day", "{x} min pe zi"],
  cookie1: ["{x} cookie banner refused", "{x} banner de cookie-uri refuzat"],
  cookieN: ["{x} cookie banners refused", "{x} bannere de cookie-uri refuzate"],
  guard1: ["{x} risky page caught", "{x} pagină riscantă oprită"],
  guardN: ["{x} risky pages caught", "{x} pagini riscante oprite"],
};
const LF = (kind, x) => LINE_FILL[kind][LINE_IS_RO ? 1 : 0].replace("{x}", () => x);
const LC = (kind, n) => LINE_COUNT[kind][LINE_IS_RO ? 1 : 0](n);
