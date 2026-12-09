/*
 * Service worker for the whole DM Screen site: the table of contents at the root and
 * every adventure under it (the-last-resort/, reach-for-the-stars/, …).
 *
 * - Everything needed at the table is cached on install, so the screen works offline
 *   once it has been opened once.
 * - Pages, campaign files, maps and portraits are network-first: when online you always
 *   get the latest version, and the cached copy is the fallback. Requests skip the
 *   browser's HTTP cache (GitHub Pages lets it keep images for hours), so a replaced
 *   picture shows up on the next load.
 * - An encrypted adventure lists its files in <adventure>/enc/files.json; they're cached
 *   from that list, so a rebuild needs no change here.
 * - Fonts and the markdown library (other sites) are served from cache and refreshed in
 *   the background.
 * - The archived Wild Sheep Chase site under /archive/ is left alone.
 *
 * Bump VERSION when adding or renaming a file of The Last Resort, or adding an adventure.
 */
const VERSION = "dm-screen-v1";

// ---------- The Last Resort (plain files) ----------
const LR = "the-last-resort/";
const LR_CONTENT = [
  "00_README.md", "01_Story_Bible.md", "02_Session1_Millhaven.md", "03_Session2_Undercroft.md",
  "04_Session3_ShangriLa.md", "05_NPCs.md", "06_Monsters.md", "07_Puzzles.md", "08_Roll_Tables.md",
  "09_Table_Guide.md", "10_Handouts.md", "11_Prep_Timeline.md", "12_Player_Screen.md",
].map(f => LR + "content/" + f);
// Battlemaps and handout art for its Maps page (keep in step with MAPS and MAP_V in the-last-resort/index.html).
const LR_MAP_V = 7;
const LR_MAPS = [
  "scn2-fish-toss-fight", "rm02-bullywug-hollow", "rm03-fishfolk-camp", "rm04-three-oaks-steam-hall",
  "rm05-toll-bridge", "rm06-mothers-grave", "rm07-grotto-portal", "rm08-hall-of-five-doors",
  "rm09-welcome-hall-seers-floor", "scn5-gilded-hand-fight",
  "sla1-the-vale", "sla2-vale-revealed", "sla3-heart-beneath", "sla4-escape-across",
  "ho01-millhaven", "ho02-undercroft", "ho03-shangri-la", "ho04-seers-floor-key",
  "lodge-book", "lodge-spiral", "lodge-eye", "lodge-wave", "lodge-heart", "lodge-sun",
].flatMap(f => [LR + "maps/" + f + ".jpg?v=" + LR_MAP_V, LR + "maps/thumbs/" + f + ".jpg?v=" + LR_MAP_V]);
// NPC and monster portraits, with their wide 960x480 cuts for the Echo's player screen.
const LR_PORTRAIT_NAMES = [
  "gorian-dray", "auntie-fratelli", "baby-mimic", "truck", "jacques-vanordoh",
  "bullywugs", "content-guests", "biff-aurelio", "feast-mimics", "fishfolk",
  "gilded-hand-crew", "gorm", "groundskeepers", "heart-of-shangri-la", "ilsabet-quill", "king-chudley",
  "lantern-imps", "little-fessrik", "mira-fratelli", "old-bogwhistle-mossback", "oldmin-paulus",
  "renard-belloque", "snik", "the-luggage", "mister-grady", "tidy-hands",
  "sose-aurelio", "towel-golems", "wren", "ladies-of-the-hot-spring",
];
const LR_PORTRAITS = LR_PORTRAIT_NAMES.flatMap(f => [LR + "portraits/" + f + ".jpg", LR + "portraits/wide/" + f + ".jpg"]);

// ---------- Encrypted adventures ----------
const ENCRYPTED = ["reach-for-the-stars/"];

const SHELL = [
  "./", "index.html", "manifest.webmanifest", "enc.js", "keywrap.json",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-192.png", "icons/icon-maskable-512.png",
  LR, LR + "index.html", ...LR_CONTENT, ...LR_MAPS, ...LR_PORTRAITS,
  ...ENCRYPTED.flatMap(a => [a, a + "index.html", a + "enc/files.json"]),
];

async function precache() {
  const cache = await caches.open(VERSION);
  // One missing file (keywrap.json before the password is set, say) mustn't stop the rest.
  const add = u => cache.add(new Request(u, { cache: "reload" })).catch(() => {});
  await Promise.all(SHELL.map(add));
  for (const a of ENCRYPTED) {
    try {
      const list = await (await fetch(a + "enc/files.json", { cache: "reload" })).json();
      await Promise.all(list.files.map(f => add(a + "enc/" + f)));
    } catch (e) { /* not built yet */ }
  }
}

self.addEventListener("install", event => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(VERSION);
  try {
    // "no-cache" revalidates with the server (a cheap 304 when nothing changed) instead of trusting the HTTP cache.
    const response = await fetch(request, { cache: "no-cache" });
    if (response.ok) {
      cache.put(request, response.clone());
      // A new list of encrypted files: fetch any we don't have yet, so the next offline session has them.
      const m = new URL(request.url).pathname.match(/^(.*\/)enc\/files\.json$/);
      if (m) response.clone().json().then(list => Promise.all(list.files.map(async f => {
        const u = m[1] + "enc/" + f;
        if (!(await cache.match(u))) await cache.add(u).catch(() => {});
      }))).catch(() => {});
    }
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === "navigate") {
      const path = new URL(request.url).pathname;
      const page = path.endsWith("/") ? path + "index.html" : path;
      return (await cache.match(page)) || (await cache.match("index.html")) || Response.error();
    }
    return Response.error();
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(request);
  const fresh = fetch(request)
    .then(response => {
      if (response.ok || response.type === "opaque") cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);
  return cached || fresh;
}

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.includes("/archive/")) return; // the old site manages itself
    event.respondWith(networkFirst(request));
    return;
  }
  if (/(^|\.)fonts\.(googleapis|gstatic)\.com$|^cdnjs\.cloudflare\.com$/.test(url.hostname)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
