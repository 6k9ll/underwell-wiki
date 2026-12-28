import { existsSync } from 'node:fs';
import { getCollection } from 'astro:content';
import { ui, langs, tr, type Lang } from '../i18n/ui';
import colors from '../data/colors.json';

export const GAME = 'https://www.roblox.com/games/92696620593560/Underwell';
export const GROUP = 'https://www.roblox.com/communities/734359111';
// Date of the last check of the codes, shown in titles and texts for search engines.
export const CHECKED = '2026-12-27';
// Code from Google Search Console (Settings, Ownership, HTML tag). Leave empty until you have it.
// Creator of the wiki, shown in the credits. discord: user name; empty hides it.
export const OWNER = { name: 'klaus', discord: '', github: 'https://github.com/6k9ll' };
export const GOOGLE = '';
export const DISCORD = 'https://discord.com/invite/QbVfGwMvwM';
export const REPO = 'https://github.com/6k9ll/underwell-wiki';
// Entries that have their own form on /contribute/edit/ (see forms.js).
export const formOf = (path: string) => {
  const [top, id] = path.split('/'), type = ({ sunwell: 'places', underwell: 'places' } as Record<string, string>)[top] ?? top;
  return ['quests', 'npcs', 'places', 'creatures', 'ores'].includes(type) && id ? { type, id } : undefined;
};
export const editor = (lang: Lang, type: string, more = '') => `/${lang}/contribute/edit/?type=${type}${more}`;
// Where "send info or a fix" goes: the entry's form, or the short message with the page filled in.
export const report = (path: string) => {
  const [, lang, ...rest] = path.split('/'), f = formOf(rest.join('/'));
  return f ? editor(lang as Lang, f.type, `&id=${f.id}`) : `/${lang}/contribute/?page=${path}#send`;
};
// The file behind each page, to edit it on GitHub.
export const source = (path: string) => {
  const [top, id] = path.split('/'), type = formOf(path)?.type ?? (top === 'races' && id ? 'races' : '');
  if (type) return `${REPO}/edit/main/src/data/${type}/${id}.yaml`;
  return top === 'codes' ? `${REPO}/tree/main/src/data/codes` : top && !['contribute', 'npcs', 'ores', 'creatures', 'sunwell', 'underwell'].includes(top) ? `${REPO}/edit/main/src/content/pages/en/${top}.md` : `${REPO}/blob/main/CONTRIBUTING.md`;
};
export const pick = tr;
export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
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
export const groups = ['world', 'gear', 'progress', 'news'] as const;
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
  sunwell: { img: scene('plan'), w: 390, h: 378, spot: ([x, z]: number[]) => [((x + 290) / 390) * 100, ((z + 228) / 378) * 100] },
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
