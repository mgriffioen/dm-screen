# DM Screen

Tablet DM screens for an ongoing D&D 5e campaign, one page per adventure, behind a launcher. The site installs as one app, **DM Screen**, on the tablet's home screen and works offline once each adventure has been opened.

Live at **https://dm.mgriffioen.com/** (GitHub Pages; the domain is set by `CNAME`).

| Adventure | Path | Status |
|---|---|---|
| Keys from the Golden Vault: **Reach for the Stars** | [`reach-for-the-stars/`](reach-for-the-stars/) | Up next |
| Shangri-La: **The Last Resort** | [`the-last-resort/`](the-last-resort/) ([README](the-last-resort/README.md)) | Completed |
| *A Wild Sheep Chase* | [`archive/the-wild-sheep-chase/`](archive/the-wild-sheep-chase/) | Archived, not on the launcher |

## Install on the tablet

1. Open https://dm.mgriffioen.com/ in Chrome.
2. Menu (⋮) → **Install app** (or **Add to Home screen**).
3. Launch it from the home screen. It opens to the adventure list; **‹ DM Screen** in each adventure's top bar goes back to it.

If the tablet already has the old "Last Resort" app installed, it keeps the old name and icon until it's removed and reinstalled. Its party, initiative, notes and Echo address are kept either way: they're saved per adventure in the browser (`lr-…` and `rfs-…` keys in `localStorage`).

Open the app once while online, and open each adventure once, so everything is cached for offline play. After an update, close the app fully and reopen it.

## Password and the encrypted book text

Every page opens on the same password screen; each device asks once. `LOCK_HASH` (the SHA-256 of the password) is near the top of `index.html` and of each adventure's `index.html`; change all three together.

Reach for the Stars shows the full text of the published adventure, so its content, maps and art are **encrypted** in `reach-for-the-stars/enc/`. Only the site password unlocks them:

- The readable Markdown and images live in the private repo **mgriffioen/dm-screen-source**, with the tools.
- Each file is encrypted with AES-256-GCM under a random content key; file names are hashed, and `enc/files.json` lists them.
- `keywrap.json` holds that content key wrapped with the password (PBKDF2-SHA256, 600,000 rounds). `enc.js` unwraps it when the password is entered and keeps the key on the device.

To change the Reach for the Stars text: edit it in dm-screen-source, then run `python3 tools/build.py reach-for-the-stars ../dm-screen` there and commit `reach-for-the-stars/enc/` here. To change the password: update `LOCK_HASH` in the three pages, run `python3 tools/set_password.py` in dm-screen-source, and commit the new `keywrap.json`.

The Last Resort's files are not encrypted; anyone who knows their address can open them.

## Files

| Path | What it is |
|---|---|
| `index.html` | The launcher: the adventure list. Also forwards old Last Resort links (`/#s1` etc.) to `the-last-resort/` |
| `enc.js` | Unlocks and decrypts encrypted adventure files (`DMEnc`) |
| `keywrap.json` | The content key, wrapped with the password |
| `sw.js` | One service worker for the whole site: precaches every adventure (and each `enc/files.json` listing), network-first |
| `manifest.webmanifest`, `icons/` | Home-screen install |
| `the-last-resort/` | The Last Resort's page, content, maps and portraits |
| `reach-for-the-stars/index.html` | Reach for the Stars' page |
| `reach-for-the-stars/enc/` | Its encrypted content, maps and art (built from dm-screen-source) |
| `archive/the-wild-sheep-chase/` | The first DM screen, kept as it was. Live at https://dm.mgriffioen.com/archive/the-wild-sheep-chase/ |
| `CNAME`, `.nojekyll` | GitHub Pages domain; serve files as-is |

## Reach for the Stars

Same engine as The Last Resort (stat blocks, tap-to-roll, initiative and party, the Echo Show link, the player screen, SpellMaster printing), with:

- **Story pages by floor**: The Job, Ground Floor, Upper Floors, Below, Conclusion. The book's text plus the falling star, the gricks in the deadfall, Elra coming along and Vasil's reward; 🎭 marks open slots to fill in. Each floor's at-a-glance table links every area to its section.
- **Drawer trackers**: Eldritch Surge (roll the d4, the 10-minute clock, the statue in D24, a log), the Ritual in D27 (Markos's steps, the four crystals' HP, faltering), Mansion rooms visited and flags, and Elra's hints.
- **Skins**: *Manor* (candlelit gothic) for the house and *Far Realm* (violet and sick green) for Below. The other skins are still in 🎨.
- The Echo link uses the same address as The Last Resort. The Echo's Sound tab is still The Last Resort's for now.
