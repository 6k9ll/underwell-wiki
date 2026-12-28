// pnpm check: finds pictures that do not exist and lists the texts that still have no translation.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { parse } from 'yaml';
const SKIP = new Set(['img', 'icon', 'scene', 'image', 'npc', 'with', 'place', 'zone', 'zones', 'half', 'kind', 'group', 'status', 'rarity', 'source', 'material', 'form', 'effect', 'beasts', 'sells', 'levels', 'page', 'by', 'odds', 'breaksWith', 'drops', 'refine', 'to', 'race', 'color']);
const PROPER = ['npcs', 'races', 'gear']; // Their names stay in English
const texts = new Set(); let broken = 0;
const walk = (v, key, type, file) => {
  if (typeof v === 'string') {
    if (v.startsWith('/img/')) { if (!existsSync(`public${v}`)) { console.error(`${file}: missing picture ${v}`); broken++; } } else if (!SKIP.has(key) && !(key === 'name' && PROPER.includes(type)) && /[a-z]/i.test(v)) texts.add(v);
  } else if (Array.isArray(v)) v.forEach((x) => walk(x, key, type, file));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!SKIP.has(k) || typeof x === 'string') walk(x, k, type, file);
};
for (const type of readdirSync('src/data', { withFileTypes: true }).filter((d) => d.isDirectory() && !['contributions', 'team'].includes(d.name)).map((d) => d.name)) for (const f of readdirSync(`src/data/${type}`)) walk(parse(readFileSync(`src/data/${type}/${f}`, 'utf8')), '', type, `${type}/${f}`);
const en = Object.keys(JSON.parse(readFileSync('src/i18n/en.json')));
for (const f of readdirSync('src/i18n/data')) {
  const dict = JSON.parse(readFileSync(`src/i18n/data/${f}`)), ui = JSON.parse(readFileSync(`src/i18n/${f}`));
  const missing = [...[...texts].filter((s) => !(s in dict)), ...en.filter((k) => !(k in ui))];
  if (missing.length) console.log(`${f}: ${missing.length} without translation${process.argv.includes('--list') ? `\n  ${missing.join('\n  ')}` : ''}`);
}
console.log(broken ? `${broken} broken pictures` : 'Pictures: all there'); process.exit(broken ? 1 : 0);
