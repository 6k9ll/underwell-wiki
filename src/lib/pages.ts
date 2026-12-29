// Loads src/content/pages/en/*.md once per language. Each sentence, list item, heading and table cell
// is looked up in src/i18n/data/<lang>.json; anything missing stays in English.
import { readdir, readFile } from 'node:fs/promises';
import type { Loader } from 'astro/loaders';
import { things } from './things';

const DIR = 'src/content/pages/en/';
const MONTHS = 'January February March April May June July August September October November December'.split(' ');

export function translate(md: string, lang: string, dict: Record<string, string>) {
  const one = (s: string) => {
    const d = s.match(/^(\d+) ([A-Z][a-z]+) (\d{4})$/);
    if (d) return new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(Date.UTC(+d[3], MONTHS.indexOf(d[2]), +d[1]));
    return dict[s] ?? s;
  };
  return md
    .split('\n')
    .map((line) => {
      if (/^[|\- ]*$/.test(line)) return line;
      const [, mark, text] = line.match(/^(## |- |\d+\. |)(.*)$/)!;
      return mark + (text.startsWith('|') ? `| ${text.replace(/^\||\|$/g, '').split('|').map((c) => one(c.trim())).join(' | ')} |` : one(text));
    })
    .join('\n')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

// Tables whose rows are things show a picture in the first column. Their first heading, in English, says which ones they are.
const PICTURED = ['Fuel', 'Material', 'Potion', 'Pass', 'What', 'Item', 'Lantern', 'Pickaxe', 'Backpack', 'Helmet', 'Relic', 'Ore', 'Block'];
function pictured(body: string, english: string, of: (name: string, sort: string) => string) {
  const en = english.split('\n'); let sort = '';
  return body.split('\n').map((line, i) => {
    if (!en[i]?.startsWith('|')) { sort = ''; return line; }
    const first = en[i].split('|')[1].trim();
    if (!en[i - 1]?.startsWith('|')) { sort = PICTURED.includes(first) ? first : ''; return line; }
    return sort && !/^[-: ]*$/.test(first) ? line.replace(/^\| /, `| <img class="thing" src="${of(first, sort)}" alt="" width="32" height="32" loading="lazy">`) : line;
  }).join('\n');
}

export const pagesLoader = (langs: string[]): Loader => ({
  name: 'translated-pages',
  async load({ store, renderMarkdown, watcher }) {
    const run = async () => {
      store.clear(); const { of } = things();
      for (const lang of langs) {
        const dict = lang === 'en' ? {} : JSON.parse(await readFile(`src/i18n/data/${lang}.json`, 'utf8').catch(() => '{}'));
        for (const f of await readdir(DIR)) {
          const english = (await readFile(DIR + f, 'utf8')).replace(/\r/g, ''), body = translate(english, lang === 'en' ? 'en-GB' : lang, dict);
          store.set({ id: `${lang}/${f.replace('.md', '')}`, data: {}, body, rendered: await renderMarkdown(pictured(body, english, of)) });
        }
      }
    };
    await run();
    watcher?.on('change', (p) => /pages[\\/]en|i18n[\\/]data/.test(p) && run());
  },
});
