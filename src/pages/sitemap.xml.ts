// Every page in every language, for search engines.
import type { APIRoute } from 'astro';
import { langs } from '../i18n/ui';
import { sections, ores, creatures, races, npcs, places, quests, link } from '../lib/wiki';
export const GET: APIRoute = ({ site }) => {
  const paths = ['', ...sections.map((s) => s.id), ...ores.map((o) => `ores/${o.id}`), ...creatures.map((c) => `creatures/${c.id}`), ...races.map((r) => `races/${r.id}`), ...npcs.map((n) => `npcs/${n.id}`), ...quests.map((q) => `quests/${q.id}`), ...places.map((p) => `${p.data.half}/${p.id}`)];
  const urls = langs.flatMap((l) => paths.map((p) => `<url><loc>${new URL(link(l, p), site)}</loc></url>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
};
