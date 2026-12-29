// Two ways to change a lot at once: the entries as a spreadsheet, and the translations of a language.
import { h, into, btn, area, cells, fill } from './dom';
import { add, all, change, fields, form, nameOf, options, picOf, pictured, BLANK, setup, t, touch, work, diff, save, type Change, type Field } from './store';
const FLAT = ['line', 'number', 'code', 'pick', 'flag', 'text'];

export function sheet(type: string, kind: string, open: (id: string) => void) {
  const mine = [...work.values()].filter((c) => c.type === type && c.action === 'add').map((c) => c.id), ids = [...mine, ...Object.keys(all[type])].filter((id) => work.get(`${type}/${id}`)?.action !== 'delete' && (!kind || (change0(type, id).data.kind ?? change0(type, id).data.half) === kind));
  const rows: Change[] = ids.map((id) => change0(type, id)), cols = form(type).filter((f) => FLAT.includes(f.kind) && (!f.when || rows.some((r) => fields(type, r.data).includes(f))));
  const body = h('tbody'), lists = new Map(cols.filter((f) => f.kind === 'pick').map((f) => [f.key, options(f.from!)]));
  const read = (f: Field, s: string) => { if (!s) return undefined; if (f.kind === 'flag') return /^(1|x|✓|true|yes|sí|si)$/i.test(s) || undefined; if (f.kind === 'pick') return lists.get(f.key)!.find((o) => o[0] === s || o[1].toLowerCase() === s.toLowerCase())?.[0] ?? s; return f.kind === 'number' ? s.replace(/[^\d.,-]/g, '') || undefined : s; };
  const mark = (tr: Element, c: Change) => { const d = diff(c); cols.forEach((f, j) => { const td = tr.children[j + 1]; td.classList.toggle('new', f.key in d.set); td.classList.toggle('bad', d.bad.some((b) => b.key === f.key) && (c.action === 'edit' || Object.keys(d.set).length > 1)); }); };
  const put = (c: Change, f: Field, v: any, tr: Element) => { v === undefined ? delete c.data[f.key] : (c.data[f.key] = v); if (f.on && v === undefined) c.data[f.key] = false; touch(c); mark(tr, c); };
  const focus = (i: number, j: number) => (body.children[i]?.children[j]?.querySelector('input, select, textarea') as HTMLElement)?.focus();
  function line(c: Change) {
    const tr = h('tr');
    const cell = (f: Field, j: number) => {
      if (!fields(type, c.data).includes(f) || (f.key === 'id' && c.action === 'edit')) return h('td', { class: 'off' }, f.key === 'id' ? c.id : '');
      const v = c.data[f.key], keys = { 'aria-label': `${nameOf(type, c.id)}, ${t[f.label]}`, onkeydown: (e: KeyboardEvent) => { const by = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' || e.key === 'Enter' ? 1 : 0; if (by && !((e.target as HTMLElement).tagName === 'SELECT' && e.key !== 'Enter')) { e.preventDefault(); focus([...body.children].indexOf(tr) + by, j + 1); } } };
      if (f.kind === 'flag') return h('td', { class: 'tick' }, h('input', { type: 'checkbox', checked: v === true, ...keys, onchange: (e: any) => put(c, f, e.target.checked || undefined, tr) }));
      if (f.kind === 'pick') return h('td', {}, h('select', { ...keys, onchange: (e: any) => put(c, f, e.target.value || undefined, tr) }, h('option', { value: '' }, ''), lists.get(f.key)!.map((o) => h('option', { value: o[0], selected: o[0] === v }, o[1]))));
      return h('td', { class: f.kind === 'number' ? 'num' : (f.max ?? 0) > 100 ? 'long' : '' }, h('input', { value: String(v ?? ''), maxlength: String(f.kind === 'number' ? 9 : f.max), inputmode: f.kind === 'number' ? 'decimal' : undefined, ...keys, oninput: (e: any) => put(c, f, e.target.value === '' ? undefined : e.target.value, tr) }));
    };
    tr.append(h('th', {}, h('button', { type: 'button', onclick: () => open(c.id) }, picOf(type, c.id) || pictured(type) ? h('img', { src: picOf(type, c.id) || BLANK, alt: '', loading: 'lazy' }) : false, h('span', {}, nameOf(type, c.id)))), ...cols.map(cell));
    // A block copied from a spreadsheet fills the cells to the right and below; extra rows become new entries.
    tr.addEventListener('paste', (e) => {
      const data = cells(e.clipboardData), td = (e.target as Element).closest('td'); if (!data || !td) return; e.preventDefault();
      const i = [...body.children].indexOf(tr), j = [...tr.children].indexOf(td) - 1;
      data.forEach((r, y) => { if (!rows[i + y]) { const n = add(type, kind ? { [type === 'gear' || type === 'ores' ? 'kind' : 'half']: kind } : {}); rows.push(n); body.append(line(n)); } const to = rows[i + y]; r.forEach((s, x) => { const f = cols[j + x]; if (f && fields(type, to.data).includes(f) && !(f.key === 'id' && to.action === 'edit')) { const v = read(f, s); v === undefined ? delete to.data[f.key] : (to.data[f.key] = v); } }); touch(to); body.children[i + y].replaceWith(line(to)); });
    });
    mark(tr, c); return tr;
  }
  body.append(...rows.map(line));
  return h('div', { class: 'ws-sheet' }, h('p', { class: 'note' }, t.wTableHelp), h('div', { class: 'sheet-scroll' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, t.name), cols.map((f) => h('th', {}, t[f.label])))), body)), h('div', { class: 'acts' }, type !== 'pages' && btn(`+ ${t.wAdd}`, () => { const c = add(type, kind ? { [type === 'gear' || type === 'ores' ? 'kind' : 'half']: kind } : {}); rows.push(c); body.append(line(c)); focus(rows.length - 1, 1); })));
}
const change0 = (type: string, id: string) => work.get(id) ?? change(type, id);

/** The texts of the wiki in one language, with the ones that are missing first. */
export async function words(lang: string, go: (lang: string) => void, open: (type: string, id: string) => void) {
  const list: [string, string | null, string][] = await fetch(`/data/words/${lang}.json`, { cache: 'no-cache' }).then((r) => r.json());
  const c: Change = work.get(`words/${lang}`) ?? { key: `words/${lang}`, type: 'words', id: lang, action: 'edit', base: {}, data: {}, at: 0 };
  for (const [en, to] of list) if (to !== null) c.base[en] = to;
  const missing = list.filter((x) => x[1] === null); let only = missing.length > 0, q = '', most = 60;
  const box = h('div', { class: 'ws-words' }), foot = h('div', { class: 'acts' });
  const draw = () => {
    const show = list.filter(([en, to]) => (!only || to === null || en in c.data) && (!q || en.toLowerCase().includes(q) || (c.data[en] ?? to ?? '').toLowerCase().includes(q)));
    into(box, ...show.slice(0, most).map(([en, to, at]) => { const li = h('div', { class: 'word' }), mark = () => li.classList.toggle('new', Boolean(c.data[en]?.trim() && c.data[en] !== to)); const [type, id] = at.split('/');
      li.append(h('div', {}, h('p', { lang: 'en' }, en), h('button', { type: 'button', class: 'ws-link', onclick: () => open(type, id) }, setup.types.find((x) => x[0] === type) ? `${setup.types.find((x) => x[0] === type)![1]}: ${nameOf(type, id)}` : '')), area(c.data[en] ?? to ?? '', (s) => { s === (to ?? '') ? delete c.data[en] : (c.data[en] = s.replace(/\n+/g, ' ')); Object.keys(c.data).length ? (work.set(c.key, c), (c.at = Date.now())) : work.delete(c.key); save(c.key); mark(); }, { lang, 'aria-label': en.slice(0, 80), placeholder: t.wYours })); mark(); return li; }));
    if (!show.length) box.append(h('p', {}, only && !q ? t.wAllDone : t.noResults));
    into(foot, ...(show.length > most ? [btn(`+ ${show.length - most}`, () => { most += 120; draw(); })] : []));
  };
  draw();
  return h('div', {}, h('p', {}, t.wWordsHelp), h('div', { class: 'tools-row' }, h('label', {}, h('span', {}, t.language), h('select', { onchange: (e: any) => go(e.target.value) }, setup.langs.filter((l) => l[0] !== 'en').map(([k, l]) => h('option', { value: k, selected: k === lang }, l)))), h('label', { class: 'ws-grow' }, h('span', {}, t.wSearchText), h('input', { type: 'search', oninput: (e: any) => { q = e.target.value.trim().toLowerCase(); most = 60; draw(); } })), h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: only, onchange: (e: any) => { only = e.target.checked; draw(); } }), h('span', {}, fill(t.wOnlyWords, { n: missing.length })))), box, foot);
}
