import type { APIRoute } from 'astro';
import { ui, type Lang } from '../../i18n/ui';
import { langPaths, link, ores, creatures, sections, races, gear, raceIcon, pick, icon, cut, places, placeName, placeLink, npcs, face, quests } from '../../lib/wiki';
export const getStaticPaths = langPaths;
// [name, English name, section, link, picture]
const where = { pack: 'backpacks', schematic: 'pickaxes', drill: 'drill', pickbox: 'shop', packbox: 'shop', relic: 'relics', card: 'shop', helmet: 'npcs/jinglejack', alter: 'npcs/jinglejack', hold: 'npcs/quartermaster' } as const;
export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang as Lang;
  const of = (id: string) => pick(sections.find((s) => s.id === id.split('/')[0])!.data.name, lang);
  const rows = [
    ...sections.map((s) => [pick(s.data.name, lang), s.data.name, ui[lang][s.data.group], link(lang, s.id), icon(s.id)]),
    ...npcs.map((n) => [n.data.name, n.data.name, of('npcs'), link(lang, `npcs/${n.id}`), face(n)]),
    ...quests.map((q) => [pick(q.data.name, lang), q.data.name, of('quests'), link(lang, `quests/${q.id}`), icon('quests')]),
    ...places.map((p) => [placeName(p, lang), placeName(p, 'en'), of(p.data.half), placeLink(p, lang), icon(p.data.half)]),
    ...creatures.map((c) => [pick(c.data.name, lang), c.data.name, of('creatures'), link(lang, `creatures/${c.id}`), cut(c.id)]),
    ...ores.filter((o) => o.data.kind !== 'unknown').map((o) => [pick(o.data.name, lang), o.data.name, of('ores'), link(lang, `ores/${o.id}`), cut(o.id)]),
    ...races.map((r) => [r.data.name, r.data.name, of('races'), link(lang, `races/${r.id}`), raceIcon(r)]),
    ...gear.map((g) => [g.data.name, g.data.name, of(where[g.data.kind]), link(lang, where[g.data.kind]), g.data.img ?? icon(where[g.data.kind].split('/')[0])]),
  ];
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};
