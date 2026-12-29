// Every page in every language, for search engines.
import type { APIRoute } from 'astro';
import { langs } from '../i18n/ui';
import { changes, page } from '../lib/people';
import { sections, ores, creatures, races, npcs, places, quests, arts, gear, gearPath, link, cut, raceIcon, CHECKED } from '../lib/wiki';
export const GET: APIRoute = ({ site }) => {
  const paths = ['', ...sections.map((s) => s.id), ...ores.map((o) => `ores/${o.id}`), ...creatures.map((c) => `creatures/${c.id}`), ...races.map((r) => `races/${r.id}`), ...npcs.map((n) => `npcs/${n.id}`), ...quests.map((q) => `quests/${q.id}`), ...places.map((p) => `${p.data.half}/${p.id}`), ...gear.map(gearPath), ...arts.map((a) => `fanart/${a.id}`)];
  const shots = new Map<string, string | undefined>([...ores.map((o) => [`ores/${o.id}`, cut(o.id)] as const), ...creatures.map((c) => [`creatures/${c.id}`, cut(c.id)] as const), ...races.map((r) => [`races/${r.id}`, raceIcon(r)] as const), ...npcs.map((n) => [`npcs/${n.id}`, n.data.img] as const), ...gear.map((g) => [gearPath(g), g.data.img] as const), ...arts.map((a) => [`fanart/${a.id}`, a.data.img] as const), ...places.map((p) => [`${p.data.half}/${p.id}`, p.data.img] as const)]);
  const edited = new Map<string, string>([['', CHECKED], ['codes', CHECKED]]); // Last accepted change of each page
  for (const c of changes) { const to = page(c.entry, 'en')?.[0].slice(4, -1); if (to && (edited.get(to) ?? '') < c.date.toISOString().slice(0, 10)) edited.set(to, c.date.toISOString().slice(0, 10)); }
  const urls = langs.flatMap((l) => paths.map((p) => `<url><loc>${new URL(link(l, p), site)}</loc>${edited.has(p) ? `<lastmod>${edited.get(p)}</lastmod>` : ''}${shots.get(p) ? `<image:image><image:loc>${new URL(shots.get(p)!, site)}</image:loc></image:image>` : ''}</url>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
};
