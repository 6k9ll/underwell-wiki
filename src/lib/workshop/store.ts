// What is published, what has been changed on this device and has not been sent yet, and what each change is made of.
import { FORMS, LISTS, clean, lacks, newId, Wrong } from '../forms.js';
import { copy } from './dom';

export type Field = { key: string; kind: string; label: string; group?: string; from?: string; hints?: string; required?: boolean; max?: number; min?: number; items?: number; exact?: number; square?: boolean; clear?: boolean; on?: boolean; object?: boolean; dec?: boolean; step?: boolean; when?: string[]; of?: Field[]; unless?: string; must?: boolean };
export type Data = Record<string, any>;
export interface Change { key: string; type: string; id: string; action: 'add' | 'edit' | 'delete'; base: Data; data: Data; why?: string; at: number }
export type Option = [id: string, label: string, pic?: string];
export interface Setup { types: [string, string, string][]; gear: [string, string, string[]][]; options: Record<string, [string, string][]>; maps: Record<string, { img: string; w: number; h: number; x: number; y: number }>; langs: [string, string][]; icons: Record<string, string>; t: Record<string, string> }

export let all: Record<string, Record<string, Data>> = {}, pics: Record<string, Record<string, string>> = {}, setup: Setup, t: Record<string, string>;
export const work = new Map<string, Change>();
export const extra: { nick: string; roblox: string; note: string } = { nick: '', roblox: '', note: '' };
let sent: { time: number; items: [string, string, Data | null][] }[] = [], listen = () => {};
export const onchange = (f: () => void) => { listen = f; };

// Pictures do not fit in localStorage, so the changes are kept in the browser's own database.
let opened: Promise<IDBDatabase> | undefined;
const base = () => (opened ??= new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('underwell-workshop', 1); r.onupgradeneeded = () => r.result.createObjectStore('kept'); r.onsuccess = () => ok(r.result); r.onerror = () => { opened = undefined; no(r.error); }; }));
const kept = async (mode: IDBTransactionMode, use: (s: IDBObjectStore) => IDBRequest) => { const db = await base(); return new Promise<any>((ok, no) => { const r = use(db.transaction('kept', mode).objectStore('kept')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
let timer = 0, last = 0;
const write = () => { clearTimeout(timer); timer = 0; last = Date.now(); const time = last; kept('readwrite', (s) => s.put({ work: [...work.values()], extra, sent }, 'v1')).then(() => { if (fresh.time <= time) { fresh = { time: 0, items: {} }; try { localStorage.removeItem('uw-last'); } catch {} } }).catch(() => {}); };
// What was written in the last moment, noted at once: the database does not finish if the page is closed right then.
let fresh: { time: number; items: Record<string, Change | null> } = { time: 0, items: {} };
const jot = (key: string) => { fresh.time = Date.now(); fresh.items[key] = work.get(key) ?? null; try { localStorage.setItem('uw-last', JSON.stringify(fresh.items)); } catch {} };
// At once after a pause, and at most twice a second while someone writes
export const save = (key?: string) => { if (key) jot(key); if (Date.now() - last > 500) write(); else timer ||= window.setTimeout(write, 500); listen(); };
addEventListener('pagehide', () => timer && write());

export async function load(s: Setup) {
  setup = s; t = s.t; work.clear();
  const [site, mine] = await Promise.all([fetch('/data/all.json', { cache: 'no-cache' }).then((r) => r.json()), kept('readonly', (x) => x.get('v1')).catch(() => null)]);
  all = site.data; pics = site.pics; Object.assign(extra, mine?.extra);
  // What was published a moment ago is not in the site's data until the next build.
  sent = (mine?.sent ?? []).filter((x: any) => x.time > site.built);
  for (const { items } of sent) for (const [type, id, data] of items) data ? (all[type][id] = data) : delete all[type][id];
  for (const c of mine?.work ?? []) if (c.action === 'add' || c.type === 'words' || all[c.type]?.[c.id]) work.set(c.key, c);
  try { for (const [key, c] of Object.entries(JSON.parse(localStorage.getItem('uw-last') ?? '{}')) as [string, Change | null][]) c ? (c.action === 'add' || c.type === 'words' || all[c.type]?.[c.id]) && work.set(key, c) : work.delete(key); } catch {}
  try { extra.nick ||= localStorage.getItem('uw-nick') ?? ''; extra.roblox ||= localStorage.getItem('uw-roblox') ?? ''; } catch {}
}
export function published(items: [string, string, Data | null][]) { sent.push({ time: Date.now(), items }); for (const [type, id, data] of items) data ? (all[type][id] = data) : delete all[type][id]; }

export const form = (type: string) => FORMS[type as keyof typeof FORMS] as Field[];
/** The fields that make sense for this entry: a pack has no damage, a relic has no space. */
export const fields = (type: string, d: Data) => form(type).filter((f) => !f.when || f.when.includes(d.kind) || d[f.key] !== undefined);
export const change = (type: string, id: string): Change => work.get(`${type}/${id}`) ?? { key: `${type}/${id}`, type, id, action: 'edit', base: copy(all[type]?.[id] ?? {}), data: copy(all[type]?.[id] ?? {}), at: 0 };
export function add(type: string, data: Data = {}): Change {
  const id = `~${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, c: Change = { key: id, type, id, action: 'add', base: {}, data: { ...Object.fromEntries(form(type).filter((f) => f.on).map((f) => [f.key, true])), ...data }, at: Date.now() };
  work.set(id, c); save(id); return c;
}
/** Keeps a change after editing it, or forgets it when everything is back as it was. */
export function touch(c: Change) {
  c.at = Date.now();
  if (c.action === 'edit' && !Object.keys(diff(c).set).length && !diff(c).bad.length) work.delete(c.key); else work.set(c.key, c);
  save(c.key);
}
/** A new entry with nothing written in it yet. */
export const blank = (c: Change) => c.action === 'add' && !Object.entries(c.data).some(([k, v]) => !['kind', 'half', 'npc', 'active', 'race', 'tier'].includes(k) && v !== undefined && v !== '');
export const ready = () => [...work.values()].filter((c) => !blank(c));
export const undo = (c: Change) => { work.delete(c.key); save(c.key); };

const tidy = (f: Field, v: any) => { try { return clean(f as any, v); } catch { return undefined; } };
export const same = (a: any, b: any) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
/** set: what changed, was: how it was, bad: what cannot be sent yet. */
export function diff(c: Change): { set: Data; was: Data; bad: { key: string; why: string }[] } {
  const set: Data = {}, was: Data = {}, bad: { key: string; why: string }[] = [];
  if (c.action === 'delete') return { set, was, bad };
  if (c.type === 'words') { for (const [k, v] of Object.entries(c.data)) if (v?.trim() && v !== c.base[k]) { set[k] = v; was[k] = c.base[k] ?? null; } return { set, was, bad }; }
  for (const f of form(c.type)) {
    if (c.action === 'edit' && (f.key === 'id' || same(c.data[f.key], c.base[f.key]))) continue;
    try { const v = clean(f as any, c.data[f.key]), old = c.action === 'edit' ? tidy(f, c.base[f.key]) : undefined; if (c.action === 'add' ? v !== undefined : !same(v, old)) { set[f.key] = v ?? null; was[f.key] = old ?? null; } } catch (e) { if (!(e instanceof Wrong)) throw e; bad.push({ key: f.key, why: (e as any).why }); }
  }
  if (!bad.length) { const miss = lacks(c.type, c.data); if (miss) bad.push({ key: miss, why: 'required' }); }
  if (!bad.length && c.action === 'add') { const id = newId(c.type, c.data); if (!id) bad.push({ key: form(c.type)[0].key, why: 'required' }); else if (Object.keys(all[c.type]).some((x) => x.toLowerCase() === id.toLowerCase()) || [...work.values()].some((x) => x !== c && x.type === c.type && x.action === 'add' && newId(x.type, x.data) === id)) bad.push({ key: form(c.type)[0].key, why: 'exists' }); }
  return { set, was, bad };
}
/** Everything as it would be with the changes of this device. */
export function merged() {
  const out: typeof all = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, { ...v }]));
  for (const c of work.values()) if (c.type !== 'words') c.action === 'delete' ? delete out[c.type][c.id] : (out[c.type][c.id] = c.data);
  return out;
}
export const nameOf = (type: string, id: string): string => {
  const c = work.get(id.startsWith('~') ? id : `${type}/${id}`), d = c?.data ?? all[type]?.[id];
  if (type === 'words') return setup.langs.find((l) => l[0] === id)?.[1] ?? id;
  if (type === 'unlocks') return d?.what || t.eNew;
  if (type === 'codes') return d?.id || t.eNew;
  if (c && c.data.name && c.data.name !== c.base.name) return c.data.name;
  return setup.options[type]?.find((o) => o[0] === id)?.[1] ?? d?.name ?? (id.startsWith('~') ? t.eNew : id);
};
export const picOf = (type: string, id: string): string => { const d = work.get(id.startsWith('~') ? id : `${type}/${id}`)?.data ?? all[type]?.[id]; if (type === 'quests' && d?.npc) return picOf('npcs', d.npc); const v = d?.img ?? d?.icon; return (typeof v === 'object' ? v?.data : v) || pics[type]?.[id] || ''; };
/** Options of a list, with the new entries of this device and without the removed ones. */
export function options(from: string): Option[] {
  if (LISTS[from as keyof typeof LISTS]) return (setup.options[from] ?? (LISTS as any)[from].map((x: string) => [x, x])) as Option[];
  const fresh = [...work.values()].filter((c) => c.type === from && c.action === 'add' && c.data.name).map((c) => [c.id, c.data.name, picOf(from, c.id)] as Option);
  return [...fresh, ...Object.keys(all[from] ?? {}).filter((id) => work.get(`${from}/${id}`)?.action !== 'delete').map((id) => [id, nameOf(from, id), picOf(from, id)] as Option).sort((a, b) => a[1].localeCompare(b[1]))];
}
export const hints = (list: string): string[] => [...new Set(list === 'whos' ? [...Object.values(all.unlocks).map((u) => u.who), ...Object.values(all.npcs).map((n) => n.name)] : list === 'events' ? Object.values(all.gear).map((g) => g.event) : [...Object.values(all.gear).map((g) => g.from), ...Object.values(all.npcs).map((n) => n.name)])].filter(Boolean).sort();
// What a visitor would miss on the page
export function gaps(type: string, d: Data): string[] {
  const no = (k: string, label: string) => (d[k] === undefined || d[k] === '' || (Array.isArray(d[k]) && !d[k].length)) && label;
  return ({ npcs: () => [no('img', t.portrait), no('xyz', t.coords)], places: () => [no('img', t.picture), d.half === 'underwell' ? no('depth', t.depth) : no('xyz', t.coords)], quests: () => [no('steps', t.fSteps)],
    ores: () => [no('rarity', t.rarity), no('toughness', t.toughness), no('xp', t.xp), no('price', t.price)], gear: () => [!['pickbox', 'packbox'].includes(d.kind) && no('img', t.picture), d.kind === 'relic' && no('note', t.fNote), !['card', 'pickbox', 'packbox'].includes(d.kind) && !d.quest && !d.event && no('from', t.gFrom), !['card', 'pickbox', 'packbox', 'relic'].includes(d.kind) && !d.trade && !d.ginger && !d.robux && !d.cost && !d.quest && no('price', t.gPrice)] } as Record<string, () => (string | false)[]>)[type]?.().filter(Boolean) as string[] ?? [];
}
// Entries of these types can have a picture; a question mark stands in for it until then.
export const BLANK = '/img/icons/question.webp', pictured = (type: string) => type === 'quests' || form(type).some((f) => f.kind === 'image');
