// Every entry as it is saved, with its picture, so the workshop can open them already filled in.
// api/propose.js reads it too, to know what points to an entry before removing it.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { readFileSync } from 'node:fs';
import { things } from '../../lib/things';
import { FORMS, FIXED_PAGES } from '../../lib/forms.js';
import { toBlocks } from '../../lib/blocks.js';
import { ores, creatures, cut, icon, sections } from '../../lib/wiki';
export const GET: APIRoute = async () => {
  const data: Record<string, Record<string, any>> = {}, pics: Record<string, Record<string, string>> = {};
  for (const type of Object.keys(FORMS)) {
    data[type] = {};
    if (type === 'pages') { for (const s of sections) if (!FIXED_PAGES.includes(s.id)) try { data.pages[s.id] = { body: toBlocks(readFileSync(`src/content/pages/en/${s.id}.md`, 'utf8')) }; } catch {} continue; }
    const keys = (FORMS as any)[type].map((f: any) => f.key), list = (await getCollection(type as any)) as { id: string; data: any }[];
    for (const e of list.sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0) || (a.data.level ?? 0) - (b.data.level ?? 0) || a.id.localeCompare(b.id))) data[type][e.id] = Object.fromEntries(keys.filter((k: string) => e.data[k] !== undefined && e.data[k] !== false && !(Array.isArray(e.data[k]) && !e.data[k].length)).map((k: string) => [k, e.data[k]]).concat(type === 'codes' ? [['id', e.id], ['active', e.data.active]] : []));
  }
  pics.ores = Object.fromEntries(ores.map((o) => [o.id, cut(o.id)])); pics.creatures = Object.fromEntries(creatures.map((c) => [c.id, cut(c.id)])); pics.items = things().items; pics.pages = Object.fromEntries(sections.map((s) => [s.id, icon(s.id)]));
  return new Response(JSON.stringify({ built: Date.now(), data, pics }), { headers: { 'Content-Type': 'application/json' } });
};
