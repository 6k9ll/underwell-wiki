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
| Collaborators whose changes go live at once | `api/_lib/trust.js` |
| People and changes on the credits page | `src/data/team/`, `src/data/contributions/` |

`pnpm check` finds missing pictures and says what has no translation yet (`pnpm check --list` shows each text).

## Notes on some fields
- Pictures are written as an address: `/img/wiki/duke.webp`. Without one, ores and creatures use `public/img/cut/<id>.webp`.
- `xyz: [-88, 1808, 51]` are the coordinates from the game's screen. In Sunwell the pin moves there by itself. `rough: true` means approximate.
- Depths are written without the minus sign; the pages add it.
- `at` puts a place's sign (or a person, when the drawing needs it) on its map: `[x, z]` in Sunwell, `[position across the drawing, depth]` in Underwell. One pixel of the drawing is one unit of the game.
- `left: true` puts the label on the left of the pin. `visitor: true` means that person comes and goes. `players: true` shows "From player guides".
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
Vercel builds the site from `main` after every push, in about two minutes. If a build fails, the last good version stays online. The address is in `astro.config.mjs`; change it there if the wiki moves to a domain of its own.

## Contributions
Everything is sent from the wiki itself; nobody needs a GitHub account.
- **Workshop** (`/contribute/edit/`, code in `src/lib/workshop/`): add, change or remove any entry, the text of a section or a translation. Changes wait on the visitor's device, with their pictures, and are sent together. There is a form for each entry, a table to change many at once (it accepts rows copied from a spreadsheet), earlier versions, and a review with before and after.
  - `src/lib/forms.js` says which fields each kind of entry has. The form, the table and the server all read it: a new field goes there and in `src/content.config.ts`.
  - `api/picture.js` saves each picture again as WebP; `api/propose.js` checks everything and opens one pull request for all the changes; `api/history.js` gives earlier versions. **Merge** publishes a proposal and **Close** discards it.
  - Nothing can be removed while another entry points to it, and if two people change the same field the second one chooses which version stays.
- **Short message** (`/contribute/`): `api/report.js` opens an issue with the label `info`.
- **Fan art**: each drawing is a file in `src/data/arts/` and arrives like any other proposal. Votes (`api/vote.js`) are kept in this repository under `refs/votes/fanart`, outside the branches, so they never start a deployment. Whoever votes signs in with Discord; only a scrambled number is stored. Changing `DISCORD_CLIENT_SECRET` changes those numbers, and people could then vote again.
- **Collaborators**: the people in `api/_lib/trust.js` sign in with Discord (`api/discord.js`) and their changes are published at once. What they remove still waits for the owner (`owner: true` in that file). Take someone out of that list to stop it.
- **Credits**: a proposal with a name or a Roblox profile carries a small file in `src/data/contributions/`. Once published, that person appears on the page they changed and on the credits page. For help that came another way, add a file there by hand. Pictures come from Roblox on each build (`src/lib/people.ts`).
- `.github/workflows/check.yml` builds every proposal before you accept it.

Settings in Vercel (Settings, Environment Variables). Never put them in a file:

| Name | What it is |
|---|---|
| `REPORT_TOKEN` | Fine-grained GitHub token limited to this repository, with Contents, Issues and Pull requests set to read and write |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | From the Discord application, with `https://underwell-wiki.vercel.app/api/discord` as redirect |

## Visits
Vercel Web Analytics counts visits (`<Analytics />` in `src/layouts/Base.astro`). See them in the Analytics tab of the project on Vercel.

## Search engines
- After checking the codes, change `CHECKED` in `src/lib/wiki.ts` to that day. Every "last checked" date on the site, in all languages, comes from there.
- `sitemap.xml` and `robots.txt` are made on every build.
- `GOOGLE` in `src/lib/wiki.ts` holds the Google Search Console code.
- `scripts/indexnow.mjs` tells Bing and others which pages changed; it runs by itself after each change (`.github/workflows/indexnow.yml`).
