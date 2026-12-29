// How values are read back: in the review, in earlier versions and in the preview.
import { h, src, wordDiff, type Kid } from './dom';
import { LISTS } from '../forms.js';
import { form, nameOf, options, setup, t, type Change, type Data, type Field, diff } from './store';
const label = (from: string, id: string) => (LISTS[from as keyof typeof LISTS] ? options(from).find((o) => o[0] === id)?.[1] ?? id : nameOf(from, id));
const none = (v: any) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
const depth = (v: any) => (Array.isArray(v) ? v : [v.from, v.to]).filter((n: any) => !none(n)).map((n: any) => (Number(n) ? `-${Math.abs(n)}` : '0')).join(' → ');
const block = (b: any): Kid => (b.kind === 'img' ? h('figure', {}, h('img', { src: src(b.img), alt: '' }), h('figcaption', {}, b.text)) : h('p', {}, b.kind === 'table' ? b.rows.map((r: string[]) => r.join(' | ')).join('\n') : b.items ? b.items.map((x: string) => `- ${x}`).join('\n') : b.text));
export function value(f: Field, v: any): Kid {
  if (none(v)) return h('i', {}, t.wEmpty);
  switch (f.kind) {
    case 'flag': return v ? '✓' : '✗'; case 'pick': return label(f.from!, v); case 'many': return v.map((x: string) => label(f.from!, x)).join(', '); case 'image': return h('img', { src: src(v), alt: '', loading: 'lazy' });
    case 'xyz': case 'pin': return v.join(', '); case 'depth': return depth(v); case 'color': return [h('i', { class: 'ink', style: `background:${v}` }), v]; case 'lines': return h('ul', {}, v.map((x: string) => h('li', {}, x)));
    case 'set': return f.of!.filter((s) => !none(v[s.key])).map((s) => h('p', {}, h('small', {}, `${t[s.label]}: `), value(s, v[s.key])));
    case 'list': return h('ol', {}, v.map((x: Data) => h('li', {}, f.of!.filter((s) => !none(x[s.key])).map((s) => h('div', {}, value(s, x[s.key]))))));
    case 'blocks': return v.map(block);
    default: return String(v);
  }
}
/** Before and after of one field. */
export function compare(f: Field, was: any, now: any): HTMLElement {
  if (['line', 'text'].includes(f.kind) && !none(was) && !none(now)) { const words = wordDiff(String(was), String(now)); if (words) return h('div', {}, words); }
  if (['blocks', 'lines'].includes(f.kind) && !none(was) && !none(now)) { // Only the parts that are different
    const A = was.map((x: any) => JSON.stringify({ ...(typeof x === 'string' ? { x } : x), gap: 0 })), B = now.map((x: any) => JSON.stringify({ ...(typeof x === 'string' ? { x } : x), gap: 0 })), show = (x: any): Kid => (typeof x === 'string' ? h('p', {}, x) : block(x));
    return h('div', { class: 'both' }, h('del', {}, was.filter((_: any, i: number) => !B.includes(A[i])).map(show)), h('ins', {}, now.filter((_: any, i: number) => !A.includes(B[i])).map(show)));
  }
  return h('div', { class: 'both' }, !none(was) && h('del', {}, value(f, was)), h('ins', {}, value(f, now)));
}
export const changesOf = (c: Change) => { const { set, was } = diff(c); return h('dl', { class: 'diff' }, c.type === 'words' ? Object.entries(set).map(([k, v]) => [h('dt', {}, k), h('dd', {}, compare({ key: k, kind: 'line', label: '' }, was[k], v))]) : form(c.type).filter((f) => f.key in set).map((f) => [h('dt', {}, t[f.label]), h('dd', {}, c.action === 'add' ? value(f, set[f.key]) : compare(f, was[f.key], set[f.key]))])); };

const rich = (s: string) => s.split(/\*\*(.+?)\*\*/).map((x, i) => (i % 2 ? h('strong', {}, x) : x));
export function preview(type: string, v: Data, title: string) {
  if (type === 'pages') return h('div', { class: 'prose' }, h('h2', { class: 'entry-name' }, title), (v.body ?? []).map((b: any) => (b.kind === 'h' ? h('h2', {}, b.text) : b.kind === 'img' ? (b.img ? h('figure', { class: 'shot-out' }, h('img', { src: src(b.img), alt: '' }), h('figcaption', {}, b.text)) : '') : b.kind === 'table' ? h('table', {}, h('thead', {}, h('tr', {}, b.rows[0].map((c: string) => h('th', {}, rich(c))))), h('tbody', {}, b.rows.slice(1).map((r: string[]) => h('tr', {}, r.map((c) => h('td', {}, rich(c))))))) : b.items ? h(b.kind, { class: 'marks' }, b.items.map((x: string) => h('li', {}, rich(x)))) : h('p', {}, rich(b.text ?? '')))));
  const coords = (p: any) => p && h('p', { class: 'coords-line' }, ['x', 'y', 'z'].map((k, i) => h('span', {}, h('b', {}, k), ` ${p[i]} `))), main = ['asks', 'text', 'about', 'survive', 'what', 'note', 'use'].filter((k) => v[k]);
  const facts = form(type).filter((f) => ['pick', 'number', 'depth', 'many', 'set'].includes(f.kind) || (f.kind === 'line' && !['name', ...main].includes(f.key))).filter((f) => !none(v[f.key])).map((f) => h('div', {}, h('dt', {}, t[f.label]), h('dd', {}, value(f, v[f.key])))), lists = form(type).filter((f) => f.kind === 'lines' && v[f.key]?.some((x: string) => x.trim()));
  return h('div', { class: 'entry' }, h('div', { class: 'card' }, (v.img ?? v.icon) && h('div', { class: 'portrait photo' }, h('img', { src: src(v.img ?? v.icon), alt: '' })), h('dl', { class: 'stats' }, facts), coords(v.xyz)),
    h('div', { class: 'prose' }, h('h2', { class: 'entry-name' }, title), main.map((k) => h('p', { class: 'lead' }, v[k])), lists.map((f) => [h('h2', {}, t[f.label]), h('ul', {}, v[f.key].filter((x: string) => x.trim()).map((x: string) => h('li', {}, x)))]),
      v.steps?.length && [h('h2', {}, t.fSteps), h('ol', { class: 'steps' }, v.steps.map((s: Data) => h('li', {}, h('p', {}, s.text ?? ''), s.tip && h('p', { class: 'hint' }, s.tip), coords(s.xyz), s.img && h('img', { src: src(s.img), alt: '' }))))],
      v.talk?.length && [h('h2', {}, t.talk), v.talk.map((s: Data) => h('details', { open: true }, h('summary', {}, s.ask), h('p', {}, s.says)))], v.shots?.map((s: Data) => s.img && h('figure', { class: 'shot-out' }, h('img', { src: src(s.img), alt: '' }), h('figcaption', {}, s.text))), v.stations?.map((s: Data) => h('p', {}, h('b', {}, s.name), ` ${s.text ?? ''}`)))) ;
}
