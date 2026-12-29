// The English texts of the data and their translation: [[english, translation or null, where it is used]].
import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { LANGS } from '../../../lib/forms.js';
import { texts } from '../../../lib/texts.js';
export const getStaticPaths = () => LANGS.map((lang) => ({ params: { lang } }));
export const GET: APIRoute = ({ params }) => {
  const dict = JSON.parse(readFileSync(`src/i18n/data/${params.lang}.json`, 'utf8'));
  return new Response(JSON.stringify([...texts()].map(([s, at]) => [s, dict[s] ?? null, at])), { headers: { 'Content-Type': 'application/json' } });
};
