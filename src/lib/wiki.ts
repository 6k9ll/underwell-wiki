import { existsSync } from 'node:fs';
import { getCollection } from 'astro:content';
import { ui, langs, tr, type Lang } from '../i18n/ui';
import colors from '../data/colors.json';
import { FIXED_PAGES } from './forms.js';

export const GAME = 'https://www.roblox.com/games/92696620593560/Underwell';
export const GROUP = 'https://www.roblox.com/communities/734359111';
// Day the codes and the data were last checked. Every date of that kind on the site comes from here.
export const CHECKED = '2027-01-02';
// Code from Google Search Console (Settings, Ownership, HTML tag). Leave empty until you have it.
export const GOOGLE = '';
export const DISCORD = 'https://discord.com/invite/QbVfGwMvwM';
// What the workshop (/contribute/edit/) opens for each page: the entry, the text of a section or, when it has no text, its list.
const ENTRIES: Record<string, string> = { fanart: 'arts', quests: 'quests', npcs: 'npcs', sunwell: 'places', underwell: 'places', creatures: 'creatures', ores: 'ores', races: 'races' };
const LISTED: Record<string, [string, string?]> = { fanart: ['arts'], quests: ['quests'], npcs: ['npcs'], sunwell: ['places', 'sunwell'], underwell: ['places', 'underwell'], creatures: ['creatures'], ores: ['ores'], races: ['races'], codes: ['codes'], jobs: ['unlocks'], backpacks: ['gear', 'pack'], drill: ['gear', 'drill'], pickaxes: ['gear', 'schematic'], relics: ['gear', 'relic'], helmets: ['gear', 'helmet'], outfits: ['gear', 'outfit'], items: ['gear', 'item'], lanterns: ['gear', 'lantern'], shop: ['gear', 'pass'] };
export const editor = (lang: Lang, type: string, more = '') => `/${lang}/contribute/edit/?type=${type}${more}`;
/** Address of the form of a page, or undefined when it cannot be changed (credits, contribute). */
export const editOf = (path: string, lang: Lang) => {
  const [top, id] = path.split('/');
  const own = id && gear.find((g) => gearPath(g) === path); if (own) return editor(lang, 'gear', `&id=${own.id}`);
  if (id) return ENTRIES[top] && editor(lang, ENTRIES[top], `&id=${id}`);
  return existsSync(`src/content/pages/en/${top}.md`) && !FIXED_PAGES.includes(top) ? editor(lang, 'pages', `&id=${top}`) : undefined;
};
/** Address of the table with everything a section lists. */
export const listOf = (path: string, lang: Lang) => { const l = LISTED[path]; return l && editor(lang, l[0], `&view=table${l[1] ? `&kind=${l[1]}` : ''}`); };
// Where "send info or a fix" goes: the form of the page, or the short message with the page filled in.
export const report = (path: string) => { const [, lang, ...rest] = path.split('/'); return editOf(rest.join('/').replace(/\/$/, ''), lang as Lang) ?? `/${lang}/contribute/?page=${path}#send`; };
export const pick = tr;
export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
// Puts the date of the last check into a text that has {d}.
export const checked = (s: string, lang: Lang) => fill(s, { d: new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(CHECKED)) });
export const link = (lang: Lang, path = '') => `/${lang}/${path ? path + '/' : ''}`;
export const langPaths = () => langs.map((lang) => ({ params: { lang } }));

const byId = (list: { id: string; data: { name: string } }[]) => new Map(list.map((x) => [x.id, x.data.name]));
const items = byId(await getCollection('items'));
const terms = byId(await getCollection('terms'));
const label = (map: Map<string, string>, id: string, lang: Lang) => {
  const t = map.get(id);
  if (!t) throw new Error(`Missing "${id}" in src/data/items or src/data/terms`);
  return pick(t, lang);
};
export const item = (id: string, lang: Lang) => label(items, id, lang);
export const term = (id: string, lang: Lang) => label(terms, id, lang);

// From the easiest layer to the hardest; plain ground comes last.
const rock = (o: { data: { kind: string } }) => Number(o.data.kind === 'ground');
export const ores = (await getCollection('ores')).sort((a, b) => rock(a) - rock(b) || a.data.depth.from - b.data.depth.from || (a.data.toughness ?? 0) - (b.data.toughness ?? 0));
export const creatures = (await getCollection('creatures')).sort((a, b) => a.data.order - b.data.order);
export const sections = (await getCollection('sections')).sort((a, b) => a.data.order - b.data.order);
export const groups = ['start', 'world', 'gear', 'progress', 'news', 'wiki'] as const;
export const tint = (id: string) => (colors as Record<string, string>)[id] ?? '#f0dcae';
export const icon = (id: string) => sections.find((s) => s.id === id)?.data.icon ?? `/img/icons/${id}.webp`;
// Cut-out of an ore or a creature: its own picture, or img/cut/<id>.webp, or the "unknown" icon.
export const cut = (id: string) => {
  const own = ores.find((o) => o.id === id)?.data.img ?? creatures.find((c) => c.id === id)?.data.img;
  return own ?? (existsSync(`public/img/cut/${id}.webp`) ? `/img/cut/${id}.webp` : icon('unknown'));
};
// Pixel art lives in img/scenes and full pictures in img/art (written as art/<name>).
export const scene = (id: string) => (id.startsWith('art/') ? `/img/${id}.webp` : `/img/scenes/${id}.webp`);
export const pixel = (src: string) => src.includes('/scenes/');
export const MAX_DEPTH = 820;
type Ore = (typeof ores)[number]['data'];

// German nouns keep their capital letter.
export const low = (s: string, lang: Lang) => (lang === 'de' ? s : s.toLocaleLowerCase(lang));
const cap = (s: string, lang: Lang) => s.charAt(0).toLocaleUpperCase(lang) + s.slice(1);
// Depths are stored as positive numbers and shown below zero, as in the game: -70 → -170.
export const below = (n: number) => (n > 0 ? `-${n}` : '0');
export const depthShort = (d: Ore['depth']) => (d.to ? `${below(d.from)} → ${below(d.to)}` : `${below(d.from)} ↓`);
export const depthText = (d: Ore['depth'], lang: Lang) => (d.to ? depthShort(d) : fill(ui[lang].deeper, { a: below(d.from) }));
export const breaks = (o: Ore, lang: Lang) =>
  o.breaksWith ? fill(ui[lang].pickOr, { a: low(item(o.breaksWith[0], lang), lang), b: low(item(o.breaksWith[1], lang), lang) }) : ui[lang].anyPick;
export const oreId = (material: string) => ores.find((o) => o.data.material === material)?.id;

export const oreName = (o: Ore, lang: Lang) => (o.material ? item(o.material, lang) : pick(o.name, lang));
// Ores that a pickaxe made of this material is the first to break.
export const opens = (material?: string) => (material ? ores.filter((o) => o.data.breaksWith?.includes(material)) : []);
export const overlaps = (a: Ore, b: Ore) => a.depth.from <= (b.depth.to ?? MAX_DEPTH) && b.depth.from <= (a.depth.to ?? MAX_DEPTH);

export const races = (await getCollection('races')).sort((a, b) => a.data.order - b.data.order);
export const gear = (await getCollection('gear')).sort((a, b) => a.data.order - b.data.order);
// The section that lists each kind of gear. Every piece has its own page inside it: /helmets/jinglejacks-cap/
export const GEAR_AT = { pack: 'backpacks', packbox: 'backpacks', eventpack: 'backpacks', schematic: 'pickaxes', hold: 'pickaxes', pickbox: 'pickaxes', burlpick: 'pickaxes', eventpick: 'pickaxes', drill: 'drill', lantern: 'lanterns', eventlantern: 'lanterns', helmet: 'helmets', alter: 'helmets', outfit: 'outfits', item: 'items', shipitem: 'items', eventitem: 'items', consumable: 'items', relic: 'relics', card: 'shop', pass: 'shop', potion: 'shop' } as const;
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const paths = new Map<string, string>();
for (const g of gear) { const p = `${GEAR_AT[g.data.kind]}/${slug(g.data.name)}`; paths.set(g.id, !slug(g.data.name) || [...paths.values()].includes(p) ? `${GEAR_AT[g.data.kind]}/${g.id}` : p); }
export const gearPath = (g: { id: string }) => paths.get(g.id)!;
/** Its currency when it has a picture: coins, trade coins or gingerbread. */
export const moneyOf = (g: { price?: number; trade?: number; ginger?: number }) => (g.price ? 'coins' : g.trade ? 'trade' : g.ginger ? 'ginger' : undefined);
/** What it costs, in words; empty when nobody has written it. */
export const paid = (g: (typeof gear)[number]['data'], lang: Lang) => { const t = ui[lang]; return g.price ? fill(t.coins, { n: g.price.toLocaleString(lang) }) : g.trade ? fill(t.tradeCoins, { n: g.trade.toLocaleString(lang) }) : g.ginger ? fill(t.ginger, { n: g.ginger.toLocaleString(lang) }) : g.robux ? fill(t.robux, { n: g.robux.toLocaleString(lang) }) : g.cost ? tr(g.cost, lang) : g.kind === 'card' ? fill(t.robux, { n: 5 }) : g.kind.endsWith('box') ? fill(t.robux, { n: 50 }) : ''; };
// Newest first
export const arts = (await getCollection('arts')).sort((a, b) => Number(b.data.date ?? 0) - Number(a.data.date ?? 0));
export const raceIcon = (r: (typeof races)[number]) => r.data.icon;

export function stats(o: Ore, lang: Lang): [string, string][] {
  const t = ui[lang];
  const rows: [string, string | undefined | false][] = [
    [t.depth, depthText(o.depth, lang)],
    [t.foundIn, o.zones.map((z) => term(z, lang)).join(', ')],
    [t.form, o.form && term(o.form, lang)],
    [t.breaksWith, cap(breaks(o, lang), lang)],
    [t.rarity, o.rarity && term(o.rarity, lang)],
    [t.toughness, o.toughness?.toString()],
    [t.xp, o.xp?.toString()],
    [t.drops, o.drops && `${item(o.drops.item, lang)} ×${o.drops.qty.replace('-', '–')}`],
    [o.refine?.by === 'cut' ? t.cut : t.smelt, o.refine && `${item(o.refine.into, lang)} (${fill(t.needs, { n: o.refine.needs })})`],
    [t.fuel, o.fuel && fill(t.secs, { n: o.fuel })],
    [t.head, o.head && fill(t.tierPower, { t: o.head.tier, p: o.head.power })],
    [t.handle, o.handle && fill(t.swing, { n: o.handle.toFixed(2) })],
    [t.price, o.price && fill(t.coins, { n: o.price })],
  ];
  return rows.filter((r): r is [string, string] => Boolean(r[1]));
}

export const places = (await getCollection('places')).sort((a, b) => a.data.order - b.data.order);
export const npcs = (await getCollection('npcs')).sort((a, b) => a.data.order - b.data.order);
export type Place = (typeof places)[number];
export type Npc = (typeof npcs)[number];
// Everyone once per place where they stand.
export const standing: Npc[] = npcs.flatMap((n) => [n, ...n.data.also.flatMap((a) => { const p = places.find((x) => x.id === a.place); return p ? [{ ...n, data: { ...n.data, half: p.data.half, place: p.id, xyz: a.xyz, rough: a.rough, at: undefined } }] : []; })]);
export const placeName = (p: Place, lang: Lang) => (p.data.name ? tr(p.data.name, lang) : term(p.data.zone!, lang));
export const placeLink = (p: Place, lang: Lang) => link(lang, `${p.data.half}/${p.id}`);
export const face = (n: Npc) => n.data.img ?? icon('unknown');
export const faceKind = (n: Npc) => (n.data.img?.includes('/cut/') ? 'whole' : n.data.img ? 'photo' : 'blank');

// The two maps. Pins are placed in % of the drawing.
export const MAPS = {
  sunwell: { img: scene('plan'), w: 390, h: 446, spot: ([x, z]: number[]) => [((x + 290) / 390) * 100, ((z + 228) / 446) * 100] },
  underwell: { img: scene('underwell'), w: 480, h: 1020, spot: ([x, d]: number[]) => [(x / 480) * 100, (d / 1020) * 100] },
};
export const mapIcon = (p: Place) => `/img/icons/map/${existsSync(`public/img/icons/map/${p.id}.webp`) ? p.id : 'spot'}.webp`;
export const placeSpot = (p?: Place) => p?.data.at && MAPS[p.data.half].spot(p.data.at);
// People stand where `at` says, on their own coordinates, or with the place they belong to.
export const npcSpot = (n: Npc) => (n.data.at ? MAPS[n.data.half].spot(n.data.at) : n.data.half === 'sunwell' && n.data.xyz ? MAPS.sunwell.spot([n.data.xyz[0], n.data.xyz[2]]) : placeSpot(places.find((p) => p.id === n.data.place)));
export const placeDepth = (p: Place, lang: Lang) => (p.data.depth ? depthText({ from: p.data.depth[0], to: p.data.depth[1] }, lang) : ui[lang].noDepth);
export const oresIn = (p: Place) => ores.filter((o) => p.data.zone && o.data.zones.includes(p.data.zone));

export const quests = (await getCollection('quests')).sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
export type Quest = (typeof quests)[number];
export const questsOf = (npc: string) => quests.filter((q) => q.data.npc === npc || q.data.with.includes(npc));
export const pays = (q: Quest, lang: Lang) => [q.data.coins && fill(ui[lang].coins, { n: q.data.coins }), q.data.xp && `${q.data.xp} XP`, q.data.reward && tr(q.data.reward, lang)].filter(Boolean).join(', ');

/** Name, address and picture of another page of the wiki: a section, a place or a person. */
export const pageOf = (path: string, lang: Lang) => {
  const [top, id] = path.split('/'), place = places.find((p) => p.id === id), npc = top === 'npcs' ? npcs.find((n) => n.id === id) : undefined, section = sections.find((s) => s.id === top);
  if (npc) return { href: link(lang, path), name: npc.data.name, img: face(npc), kind: `face ${faceKind(npc)}` };
  if (id && place) return { href: placeLink(place, lang), name: placeName(place, lang), img: place.data.img ?? icon(top), kind: place.data.img ? 'face photo' : 'face' };
  if (id || !section) throw new Error(`No page "${path}" (related)`);
  return { href: link(lang, top), name: pick(section.data.name, lang), img: section.data.icon, kind: 'face icon' };
};

/** Description for search results: the facts of one entry in a line, cut at a word. */
export const brief = (name: string, lang: Lang, ...parts: (string | false | undefined)[]) => {
  const s = [`${name}, Underwell (Roblox)`, ...parts].filter(Boolean).map((x) => String(x).trim().replace(/[.。]$/, '')).join('. ') + '.', max = ['ja', 'ko', 'zh'].includes(lang) ? 110 : 160;
  return s.length > max ? `${s.slice(0, max - 1).replace(/[\s,.:;]+\S*$/, '')}…` : s;
};

/** Whether a piece belongs to a list: always there, from the circus or from another event. */
export type When = 'always' | 'circus' | 'events';
export const isCircus = (event: string) => /^circus$/i.test(event.trim());
export const inEvent = (g: { event?: string }, when?: When) => !when || when === (!g.event ? 'always' : isCircus(g.event) ? 'circus' : 'events');
export const eventIcon = (event: string) => (isCircus(event) ? '/img/icons/map/circus.webp' : icon('events'));
/** The event somebody comes with: the one of the things they sell. */
export const eventOf = (n: Npc) => gear.find((g) => g.data.from === n.data.name && g.data.event)?.data.event;
// The event going on now. Its countdown shows at the top of every page and on the home page, and leaves the top strip on its own when it ends.
export const NOW = { event: 'Winter event 2026', ends: '2027-01-01T00:00:00Z' };
/** Pages are built after the event ended: home stops announcing it and its things say so. */
export const OVER = Date.now() > Date.parse(NOW.ends);

/** How to get a piece of gear: who has it, where, and the event or quest it belongs to. Names of people and places become links. */
export function getting(g: (typeof gear)[number]['data'], lang: Lang) {
  const t = ui[lang], who = npcs.find((n) => n.data.name === g.from?.replace(/'s quests$/, '')), beast = creatures.find((c) => c.data.name.toLowerCase() === g.from?.toLowerCase()), spot = places.find((p) => p.id === (g.place ?? who?.data.place)) ?? (g.from ? places.find((p) => p.data.name === g.from) : undefined), quest = quests.find((q) => q.id === g.quest);
  const rows: { label: string; name: string; href?: string }[] = [];
  if (g.from && !(spot && spot.data.name === g.from)) rows.push({ label: who && g.from === who.data.name && g.kind !== 'relic' ? t.gFrom : t.rFrom, name: tr(g.from, lang), href: who ? link(lang, `npcs/${who.id}`) : g.from === 'Robux shop' ? link(lang, 'shop') : beast ? link(lang, `creatures/${beast.id}`) : g.from === 'Advent calendar' ? link(lang, 'events') : undefined });
  if (spot) rows.push({ label: t.gPlace, name: placeName(spot, lang), href: placeLink(spot, lang) });
  if (g.event) rows.push({ label: t.gEvent, name: tr(g.event, lang), href: link(lang, 'events') });
  if (quest) rows.push({ label: t.gQuest, name: tr(quest.data.name, lang), href: link(lang, `quests/${quest.id}`) });
  return rows.length ? rows : [{ label: t.rFrom, name: '?' }];
}
