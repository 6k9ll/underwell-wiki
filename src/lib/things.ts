// The picture of anything that has a name: its own, or the ore it comes from, or a question mark until somebody adds one.
// It reads the files itself because the page loader runs before the collections exist.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';

export const UNKNOWN = '/img/icons/question.webp';
type Entry = { id: string; [key: string]: any };
const read = (type: string): Entry[] => readdirSync(`src/data/${type}`).filter((f) => f.endsWith('.yaml')).map((f) => ({ ...parse(readFileSync(`src/data/${type}/${f}`, 'utf8')), id: f.slice(0, -5) }));
const key = (s: string) => s.toLowerCase().replace(/,.*$|\(\d+\)$/g, '').trim();
// Rows of the section tables that are not things but have an icon that explains them.
const ALSO: Record<string, string> = { "your lantern or a teammate's": '/img/icons/lanterns.webp', 'going back to the surface': '/img/icons/sunwell.webp', 'a member of your clan nearby': '/img/icons/clans.webp', 'driving the shade away': '/img/cut/shade.webp' };

export function things() {
  const ores = read('ores'), items = read('items'), cut = (o?: Entry) => o && (o.img ?? (existsSync(`public/img/cut/${o.id}.webp`) ? `/img/cut/${o.id}.webp` : undefined));
  const ofItem = (i: Entry): string | undefined => i.img ?? cut(ores.find((o) => o.id === i.id || o.material === i.id) ?? ores.find((o) => o.drops?.item === i.id || o.refine?.into === i.id));
  const named = new Map<string, string>();
  for (const [name, pic] of [...items.map((i) => [i.name, ofItem(i)]), ...ores.map((o) => [o.name, cut(o)]), ...read('gear').map((g) => [g.name, g.img])]) if (pic && !named.has(key(name))) named.set(key(name), pic);
  return {
    items: Object.fromEntries(items.map((i) => [i.id, ofItem(i) ?? UNKNOWN])),
    // The name in English. The second word helps with short ones: "Calm" in a table of potions is the calm potion.
    of: (name: string, sort = '') => named.get(key(name)) ?? named.get(`${key(name)} ${key(sort)}`) ?? ALSO[key(name)] ?? UNKNOWN,
  };
}
