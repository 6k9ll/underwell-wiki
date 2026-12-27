# Underwell Wiki

Unofficial fan wiki, built with [Astro](https://astro.build).

## Run it on your computer
1. Install [Node.js](https://nodejs.org) LTS (22.23.4 or newer).
2. Double-click `START-WIKI.bat`. The first run takes longer because it downloads the dependencies.
3. It opens at `http://localhost:4321`. Saved changes show up right away.

## Where things live
| To change | Edit |
|---|---|
| Ores and blocks | `src/data/ores.yaml` |
| Creatures | `src/data/creatures.yaml` |
| Codes | `src/data/codes.yaml` |
| Races | `src/data/races.yaml` |
| Packs, schematics, drills, relics, boxes | `src/data/gear.yaml` |
| Level unlocks | `src/data/unlocks.yaml` |
| Item names | `src/data/items.yaml` |
| Zones, rarities, effects | `src/data/terms.yaml` |
| Menu sections, their scene and picture | `src/data/sections.yaml` |
| Text of each section (English) | `src/content/pages/en/<section>.md` |
| Translations of texts and data | `src/i18n/data/<language>.json` |
| People: what they do, sell and ask for, coordinates | `src/data/npcs.yaml` |
| Places, their pin and their coordinates | `src/data/places.yaml` |
| Interface text | `src/i18n/<language>.json` |
| The two maps | `public/img/scenes/plan.webp` (Sunwell), `public/img/scenes/underwell.webp` |
| Portraits | `public/img/wiki/` |
| Full pictures of the game | `public/img/art/` (written as `art/<name>`) |
| Background scenes and icons | `public/img/scenes/`, `public/img/icons/` |
| Ore and creature cut-outs (no background) | `public/img/cut/` |
| Colour of each ore, creature and section | `src/data/colors.json` |
| Colours and layout | `src/styles/wiki.css` |
| Interactive parts | `public/wiki.js` |

## Add an ore
Copy an entry in `ores.yaml`, change its `id` and data, and save the picture as `public/img/cut/<id>.webp`, without a background. Add its colour to `colors.json`. It appears in the list, the descent, the search and every language. New items or zones also need a name in `items.yaml` or `terms.yaml`.

## Add a person or a place
Each entry in `npcs.yaml` and `places.yaml` becomes a page, a card and a pin. Only `id`, `order`, `name`, `half` and `text` are needed. Whatever is missing shows as `?` or "Not recorded yet", so you can fill it in later:

- `xyz: [-88, 1808, 51]` are the coordinates from the game's screen. In Sunwell the pin moves there by itself. Add `rough: true` when they are approximate.
- `place: harbour` puts the person in a place from `places.yaml`.
- `img: rusk` is a square portrait in `public/img/wiki/rusk.webp`.
- `jobs`, `sells`, `levels` and `tips` fill the sections of the page.
- `at` in `places.yaml` puts a place on its map: `[x, z]` in Sunwell, `[position across the drawing, depth]` in Underwell. One pixel of the drawing is one unit of the game.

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
The site is built with `npm run build` into `dist`. Any static host works: import this repository and it is rebuilt after every push. Set your address in `astro.config.mjs`.

## Contributions
- `/contribute/` has a form that needs no account. `api/report.js` turns each message into an issue with the label `info`.
- It needs `REPORT_TOKEN` in Vercel (Settings, Environment Variables): a fine-grained GitHub token limited to this repository, with Issues set to read and write and nothing else. Never put it in a file. Until it is set, the form offers GitHub with the text filled in.
- Every page also links to its file on GitHub. Proposed changes are built by `.github/workflows/check.yml` and wait for your approval.

## Search engines
- After checking the codes, change `CHECKED` in `src/lib/wiki.ts` to that day. The month in the title of the codes page and the date in its text come from there. Update `codesDate` in `src/i18n/*.json` too.
- `sitemap.xml` and `robots.txt` are made on every build.
- `GOOGLE` in `src/lib/wiki.ts` holds the Google Search Console code.
