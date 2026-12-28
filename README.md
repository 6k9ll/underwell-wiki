# Underwell Wiki

**Read the wiki: [underwell-wiki.vercel.app](https://underwell-wiki.vercel.app/en/)**

Unofficial fan wiki for [Underwell](https://underwell-wiki.vercel.app/en/), the cave mining game on Roblox, in 14 languages: [codes](https://underwell-wiki.vercel.app/en/codes/), [ores by depth](https://underwell-wiki.vercel.app/en/ores/), [maps](https://underwell-wiki.vercel.app/en/sunwell/), [NPCs](https://underwell-wiki.vercel.app/en/npcs/), [races](https://underwell-wiki.vercel.app/en/races/) and [quests](https://underwell-wiki.vercel.app/en/quests/).

This repository holds its source, built with [Astro](https://astro.build).

## Run it on your computer
1. Install [Node.js](https://nodejs.org) LTS (22.23.4 or newer).
2. Double-click `START-WIKI.bat`. The first run takes longer because it downloads the dependencies.
3. The project uses [pnpm](https://pnpm.io); the file gets it for you. By hand: `pnpm install` and `pnpm dev`.
4. It opens at `http://localhost:4321`. Saved changes show up right away.

## Where things live
Every entry is one file, `src/data/<collection>/<id>.yaml`, and its name is part of the page's address. Delete the file and the entry is gone.

| To change | Edit |
|---|---|
| Quests and their steps | `src/data/quests/` |
| People | `src/data/npcs/` |
| Places, their pin and their coordinates | `src/data/places/` |
| Ores and blocks, creatures, races | `src/data/ores/`, `creatures/`, `races/` |
| Codes (the file name is the code) | `src/data/codes/` |
| Packs, schematics, drills, relics, boxes | `src/data/gear/` |
| Level unlocks | `src/data/unlocks/` |
| Item names; zones, rarities and effects | `src/data/items/`, `src/data/terms/` |
| Menu: names, icons and top pictures | `src/data/sections/` |
| Text of each section (English) | `src/content/pages/en/<section>.md` |
| Translations of texts and data | `src/i18n/data/<language>.json` |
| Interface text | `src/i18n/<language>.json` |
| Pictures | `public/img/`: `wiki/` portraits, `wiki/sent/` sent by players, `art/`, `scenes/`, `icons/`, `cut/` cut-outs without background |
| The two maps | `public/img/scenes/plan.webp` (Sunwell), `public/img/scenes/underwell.webp`; the icon of each place is `public/img/icons/map/<id>.webp` |
| Colour of each ore, creature and section | `src/data/colors.json` |
| Colours and layout; interactive parts | `src/styles/wiki.css`, `public/wiki.js` |
| Fields of the public editor | `src/lib/forms.js` (used by the form and by `api/propose.js`) |
| Fields of the owner panel | `.pages.yml` |

`pnpm check` finds missing pictures and says what has no translation yet (`pnpm check --list` shows each text).

## Notes on some fields
- Pictures are written as an address: `/img/wiki/duke.webp`. Without one, ores and creatures use `public/img/cut/<id>.webp`.
- `xyz: [-88, 1808, 51]` are the coordinates from the game's screen. In Sunwell the pin moves there by itself. `rough: true` means approximate.
- Depths are written without the minus sign; the pages add it.
- `at` puts a place's sign (or a person, when the drawing needs it) on its map: `[x, z]` in Sunwell, `[position across the drawing, depth]` in Underwell. One pixel of the drawing is one unit of the game.
- `left: true` puts the label on the left of the pin. `visitor: true` means that person comes and goes. `players: true` shows "From player guides". `by` is the list of people to thank.
- `sells` lists kinds from `gear`, or `from:<name>` for relics that come from someone. `levels` is the name used in `unlocks`.

## Add an update
Add it at the top of `src/content/pages/en/updates.md`.

## Winter event
The countdown date is `data-until` in `src/pages/[lang]/index.astro`.

## Languages
- English is the default and the base. Anything missing elsewhere is shown in English.
- Write in English, then add the translation in `src/i18n/data/<language>.json`: the English sentence, list item or table cell on the left, its translation on the right.
- If you change an English sentence, change it there too, or that sentence goes back to English.
- Race, gear and character names stay as they are in the game.
- To add a language, follow the steps at the top of `src/i18n/ui.ts`.

## Publish
The site is built with `pnpm build` into `dist`. Any static host works: import this repository and it is rebuilt after every push. Set your address in `astro.config.mjs`.

## Contributions
- **Editor for everyone** (`/contribute/edit/`): quests with steps and screenshots, NPCs, places, creatures, ores and codes, with no account. `api/propose.js` checks what arrives, saves the pictures again as WebP and opens a pull request. **Merge** publishes it and **Close** discards it.
- **Trusted collaborators**: the people in `api/_lib/trust.js` sign in with Discord in the editor (`api/discord.js`). Their changes are then merged at once; removing an entry still waits for the owner. Take someone out of that list to stop it. Needs `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` in Vercel, and `https://underwell-wiki.vercel.app/api/discord` as redirect in the Discord application.
- **Credits**: a proposal with a name or a Roblox profile carries a small file in `src/data/contributions/`. Merging it shows that person on the page they changed and on the credits page. For help that came another way, add a file there by hand. The people who run the wiki are in `src/data/team/`. Pictures come from Roblox on each build (`src/lib/people.ts`).
- **Short message** (`/contribute/`): `api/report.js` opens an issue with the label `info`.
- Both need `REPORT_TOKEN` in Vercel (Settings, Environment Variables): a fine-grained GitHub token limited to this repository, with Contents, Issues and Pull requests set to read and write. Never put it in a file. Until it is set, the editor keeps the draft on the reader's device.
- **Owner panel**: [Pages CMS](https://app.pagescms.org) with `.pages.yml`. It saves straight to `main`, so invite only people you trust.
- `.github/workflows/check.yml` builds every proposal before you accept it. If a build fails, the last good version stays online.

## Visits
Vercel Web Analytics counts visits (`<Analytics />` in `src/layouts/Base.astro`). See them in the Analytics tab of the project on Vercel.

## Search engines
- After checking the codes, change `CHECKED` in `src/lib/wiki.ts` to that day. The month in the title of the codes page and the date in its text come from there. Update `codesDate` in `src/i18n/*.json` too.
- `sitemap.xml` and `robots.txt` are made on every build.
- `GOOGLE` in `src/lib/wiki.ts` holds the Google Search Console code.
- `scripts/indexnow.mjs` tells Bing and others which pages changed; it runs by itself after each change (`.github/workflows/indexnow.yml`).
