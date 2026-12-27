// Loads src/content/pages/en/*.md once per language. Each sentence, list item, heading and table cell
// is looked up in src/i18n/data/<lang>.json; anything missing stays in English.
import { readdir, readFile } from 'node:fs/promises';
import type { Loader } from 'astro/loaders';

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

export const pagesLoader = (langs: string[]): Loader => ({
  name: 'translated-pages',
  async load({ store, renderMarkdown, watcher }) {
    const run = async () => {
      store.clear();
      for (const lang of langs) {
        const dict = lang === 'en' ? {} : JSON.parse(await readFile(`src/i18n/data/${lang}.json`, 'utf8').catch(() => '{}'));
        for (const f of await readdir(DIR)) {
          const body = translate((await readFile(DIR + f, 'utf8')).replace(/\r/g, ''), lang === 'en' ? 'en-GB' : lang, dict);
          store.set({ id: `${lang}/${f.replace('.md', '')}`, data: {}, body, rendered: await renderMarkdown(body) });
        }
      }
    };
    await run();
    watcher?.on('change', (p) => /pages[\\/]en|i18n[\\/]data/.test(p) && run());
  },
});
