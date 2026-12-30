// Every English text that has a translation in src/i18n/data, with the entry it comes from. Used by scripts/check.mjs and by the workshop.
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
const SKIP = new Set(['quest', 'img', 'icon', 'scene', 'npc', 'with', 'place', 'zone', 'zones', 'half', 'kind', 'group', 'rarity', 'source', 'material', 'form', 'effect', 'beasts', 'sells', 'levels', 'page', 'odds', 'breaksWith', 'drops', 'refine', 'to', 'race', 'color', 'who', 'related']);
const PROPER = ['npcs', 'races', 'gear']; // Their names stay in English
/** Map of text → 'type/id'. pictures: called with each address found. */
export function texts(pictures = () => {}) {
  const out = new Map(), add = (s, at) => { if (/[a-z]{3}/i.test(s) && !out.has(s)) out.set(s, at); };
  const walk = (v, key, type, at) => {
    if (typeof v === 'string') v.startsWith('/img/') ? pictures(v, at) : !SKIP.has(key) && !(key === 'name' && PROPER.includes(type)) && add(v, at);
    else if (Array.isArray(v)) v.forEach((x) => walk(x, key, type, at));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!SKIP.has(k) || typeof x === 'string') walk(x, k, type, at);
  };
  for (const d of readdirSync('src/data', { withFileTypes: true })) if (d.isDirectory() && !['contributions', 'team', 'arts'].includes(d.name)) for (const f of readdirSync(`src/data/${d.name}`)) walk(parse(readFileSync(`src/data/${d.name}/${f}`, 'utf8')), '', d.name, `${d.name}/${f.slice(0, -5)}`);
  for (const f of readdirSync('src/content/pages/en')) for (const line of readFileSync(`src/content/pages/en/${f}`, 'utf8').replace(/\r/g, '').split('\n')) {
    if (/^[|\- ]*$/.test(line)) continue;
    const text = line.replace(/^(## |- |\d+\. )/, '');
    for (const s of text.startsWith('|') ? text.replace(/^\||\|$/g, '').split('|') : [text]) if (!/^\d+ [A-Z][a-z]+ \d{4}$/.test(s.trim())) add(s.trim(), `pages/${f.slice(0, -3)}`);
  }
  return out;
}
