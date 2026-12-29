// Everything the search, the cards that open over a link and the links inside texts need to know.
import type { APIRoute } from 'astro';
import { getCollection, render } from 'astro:content';
import { ui, tr, type Lang } from '../../i18n/ui';
import { langPaths, link, ores, creatures, sections, races, gear, raceIcon, pick, icon, cut, places, placeName, placeLink, placeDepth, npcs, face, quests, pays, depthShort, breaks, oreName, term, fill } from '../../lib/wiki';
export const getStaticPaths = langPaths;
const where = { pack: 'backpacks', schematic: 'pickaxes', drill: 'drill', pickbox: 'shop', packbox: 'shop', relic: 'relics', card: 'shop', helmet: 'helmets', outfit: 'outfits', alter: 'helmets', hold: 'pickaxes', item: 'items', shipitem: 'items', eventitem: 'items', consumable: 'items', lantern: 'lanterns', eventlantern: 'lanterns', burlpick: 'pickaxes', eventpick: 'pickaxes', eventpack: 'backpacks' } as const;
export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang as Lang, t = ui[lang];
  const of = (id: string) => pick(sections.find((s) => s.id === id.split('/')[0])!.data.name, lang);
  const upper = (s: string) => s.charAt(0).toLocaleUpperCase(lang) + s.slice(1);
  const pages = await getCollection('pages'), codes = (await getCollection('codes')).filter((c) => c.data.active);
  const page = (id: string) => pages.find((p) => p.id === `${lang}/${id}`);
  const plain = (s = '') => s.replace(/^\d+\. |^- |^## .*$|^[|\- ]*$/gm, '').replace(/<[^>]+>/g, '').replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const heads = (await Promise.all(sections.map(async (s) => { const e = page(s.id); return !e || ['updates', 'credits', 'codes'].includes(s.id) ? [] : (await render(e)).headings.filter((h) => h.depth === 2).map((h) => [h.text, h.text, of(s.id), `${link(lang, s.id)}#${h.slug}`, icon(s.id)]); }))).flat();
  // [name, English name, section, link, picture, facts, description, short name used in texts]
  const rows = [
    ...sections.map((s) => [pick(s.data.name, lang), s.data.name, t[s.data.group], link(lang, s.id), icon(s.id), [], s.id === 'updates' ? '' : plain(page(s.id)?.body)]),
    ...npcs.map((n) => { const p = places.find((x) => x.id === n.data.place); return [n.data.name, n.data.name, of('npcs'), link(lang, `npcs/${n.id}`), face(n), [p && placeName(p, lang), n.data.xyz?.join(' ')].filter(Boolean), tr(n.data.text, lang)]; }),
    ...quests.map((q) => [pick(q.data.name, lang), q.data.name, of('quests'), link(lang, `quests/${q.id}`), icon('quests'), [npcs.find((n) => n.id === q.data.npc)?.data.name, pays(q, lang)].filter(Boolean), tr(q.data.asks, lang)]),
    ...places.map((p) => [placeName(p, lang), placeName(p, 'en'), of(p.data.half), placeLink(p, lang), p.data.img ?? icon(p.data.half), [p.data.depth ? placeDepth(p, lang) : p.data.xyz?.join(' ')].filter(Boolean), tr(p.data.text, lang)]),
    ...creatures.map((c) => [pick(c.data.name, lang), c.data.name, of('creatures'), link(lang, `creatures/${c.id}`), cut(c.id), [c.data.effect && term(c.data.effect, lang), c.data.zones.map((z) => term(z, lang)).join(', ')].filter(Boolean), pick(c.data.about, lang)]),
    ...ores.filter((o) => o.data.kind !== 'unknown').map((o) => [pick(o.data.name, lang), o.data.name, of('ores'), link(lang, `ores/${o.id}`), cut(o.id), [depthShort(o.data.depth), upper(breaks(o.data, lang)), o.data.price && fill(t.coins, { n: o.data.price })].filter(Boolean), '', oreName(o.data, lang)]),
    ...races.map((r) => [r.data.name, r.data.name, of('races'), link(lang, `races/${r.id}`), raceIcon(r), [t[`q-${r.data.rarity}`]], r.data.gives.map((x) => tr(x, lang)).join('. ')]),
    ...gear.map((g) => [g.data.name, g.data.name, of(where[g.data.kind]), link(lang, where[g.data.kind]), g.data.img ?? icon(where[g.data.kind].split('/')[0]), [g.data.price && fill(t.coins, { n: g.data.price.toLocaleString(lang) }), g.data.level && fill(t.level, { n: g.data.level })].filter(Boolean), g.data.note ? tr(g.data.note, lang) : '']),
    ...codes.map((c) => [c.id, c.id, of('codes'), link(lang, 'codes'), icon('codes'), [pick(c.data.reward, lang)]]),
    ...heads,
  ];
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};
