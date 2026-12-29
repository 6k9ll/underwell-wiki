// Who wrote what. src/data/contributions has one file per accepted change; src/data/team has the people who run the wiki.
import { getCollection } from 'astro:content';
import sharp from 'sharp';
import { languages, ui, type Lang } from '../i18n/ui';
import { faces, picture } from './roblox.js';
import { link, pick, sections, races, gear, editor, npcs, places, quests, creatures, ores, placeName, placeLink } from './wiki';

export interface Person { name: string; id?: number; face?: string; team: boolean; n: number; entries: string[] }
export interface Change { person: Person; entry: string; did: 'add' | 'edit'; date: Date }
export const team = (await getCollection('team')).sort((a, b) => a.data.order - b.data.order);
const log = (await getCollection('contributions')).map((c) => c.data).sort((a, b) => +b.date - +a.date);

// The same Roblox profile is the same person, even under another name. Without a profile, the name decides.
const people: Person[] = [], members = new Map<string, Person>();
const low = (s: string) => s.toLowerCase();
for (const { id, data } of team) { const p: Person = { name: data.name, id: data.roblox, team: true, n: 0, entries: [] }; people.push(p); members.set(id, p); }
function person(c: { name: string; roblox?: number }) {
  let p = people.find((x) => (c.roblox && x.id ? x.id === c.roblox : low(x.name) === low(c.name) && !(c.roblox && x.id)));
  if (!p) people.push((p = { name: c.name, team: false, n: 0, entries: [] }));
  p.id ??= c.roblox; return p;
}
export const changes: Change[] = log.map((c) => { const p = person(c); p.n++; if (!p.entries.includes(c.entry)) p.entries.push(c.entry); return { person: p, entry: c.entry, did: c.did, date: c.date }; });
export const member = (id: string) => members.get(id)!;
export const community = people.filter((p) => !p.team && p.n).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
export const of = (entry: string) => changes.filter((c) => c.entry === entry);

// Pictures are fetched once per build and kept inside the pages: visitors never call Roblox. Without one, the first letter is shown.
const ids = people.flatMap((p) => p.id ?? []);
for (let i = 0; i < ids.length; i += 50) try {
  const urls = await faces(ids.slice(i, i + 50));
  await Promise.all(Object.entries(urls).map(async ([id, url]) => { people.find((p) => p.id === +id)!.face = `data:image/webp;base64,${(await sharp(await picture(url as string)).resize(150, 150).webp({ quality: 78 }).toBuffer()).toString('base64')}`; }));
} catch (e) { console.warn(`Roblox pictures: ${(e as Error).message}`); }

// 'npcs/duke' or 'guides' as [address, name]; undefined when the entry is no longer there.
export function page(entry: string, lang: Lang): [string, string] | undefined {
  const [kind, id] = entry.split('/'), section = sections.find((s) => s.id === kind);
  if (kind === 'places') { const p = places.find((x) => x.id === id); return p && [placeLink(p, lang), placeName(p, lang)]; }
  const at = (id: string, name?: string): [string, string] | undefined => { const s = sections.find((x) => x.id === id); return s && [link(lang, id), name ?? pick(s.data.name, lang)]; };
  if (kind === 'gear') { const g = gear.find((x) => x.id === id); return g && at(({ pack: 'backpacks', schematic: 'pickaxes', drill: 'drill', relic: 'relics', helmet: 'helmets', outfit: 'outfits', alter: 'helmets', hold: 'pickaxes', item: 'items', shipitem: 'items', eventitem: 'items', consumable: 'items', lantern: 'lanterns', eventlantern: 'lanterns', burlpick: 'pickaxes', eventpick: 'pickaxes', eventpack: 'backpacks' } as Record<string, string>)[g.data.kind] ?? 'shop', g.data.name); }
  if (kind === 'unlocks') return at('jobs'); if (kind === 'items') return at('ores');
  if (kind === 'words') return [editor(lang, 'words', `&id=${id}`), `${ui[lang].tWords}: ${languages[id as Lang] ?? id}`];
  if (!id || kind === 'codes') return section && [link(lang, kind), pick(section.data.name, lang)];
  const found = ({ npcs, quests, creatures, ores, races } as Record<string, { id: string; data: { name: any } }[]>)[kind]?.find((x) => x.id === id);
  return found && [link(lang, entry), pick(found.data.name, lang)];
}
