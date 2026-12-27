// The entries as they are saved, so the editor can open them already filled in.
import type { APIRoute } from 'astro';
import { FORMS } from '../../lib/forms.js';
import { quests, npcs, places, creatures, ores } from '../../lib/wiki';
import { getCollection } from 'astro:content';
const lists: Record<string, { id: string; data: any }[]> = { quests, npcs, places, creatures, ores, codes: await getCollection('codes') };
export const getStaticPaths = () => Object.keys(FORMS).map((type) => ({ params: { type } }));
export const GET: APIRoute = ({ params }) => {
  const keys = FORMS[params.type as keyof typeof FORMS].map((f) => f.key);
  return new Response(JSON.stringify(Object.fromEntries(lists[params.type!].map((e) => [e.id, Object.fromEntries(keys.filter((k) => e.data[k] !== undefined).map((k) => [k, e.data[k]]))]))), { headers: { 'Content-Type': 'application/json' } });
};
