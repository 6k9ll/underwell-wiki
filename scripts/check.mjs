// pnpm check: finds pictures that do not exist and lists the texts that still have no translation (--list shows them).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { texts } from '../src/lib/texts.js';
let broken = 0;
const all = texts((img, at) => { if (!existsSync(`public${img}`)) { console.error(`${at}: missing picture ${img}`); broken++; } });
const en = Object.keys(JSON.parse(readFileSync('src/i18n/en.json')));
for (const f of readdirSync('src/i18n/data')) {
  const dict = JSON.parse(readFileSync(`src/i18n/data/${f}`)), ui = JSON.parse(readFileSync(`src/i18n/${f}`));
  const missing = [...[...all.keys()].filter((s) => !(s in dict)), ...en.filter((k) => !(k in ui))];
  if (missing.length) console.log(`${f}: ${missing.length} without translation${process.argv.includes('--list') ? `\n  ${missing.join('\n  ')}` : ''}`);
}
console.log(broken ? `${broken} broken pictures` : 'Pictures: all there'); process.exit(broken ? 1 : 0);
