// One control for each kind of field of forms.js. set() is called with the new value on every change.
import { h, into, copy, src, btn, tool, area, shrink, pictureIn, cells, fill, type Kid } from './dom';
import { options, hints, all, setup, t, nameOf, type Field, type Option } from './store';

type Set = (v: any) => void;
export interface Where { type: string; id: string; data: Record<string, any>; say: (s: string) => void }
let serial = 0;

/** A list to choose from, with a box to filter it. Used for one option or for several. */
export function chooser(list: () => Option[], now: string[], set: (ids: string[]) => void, { many = false, max = 99, required = false, label = '' } = {}) {
  let chosen = [...now], at = -1, shown: Option[] = [];
  const id = `list-${++serial}`, labelOf = (x: string) => list().find((o) => o[0] === x)?.[1] ?? x;
  const input = h('input', { role: 'combobox', 'aria-expanded': 'false', 'aria-controls': id, 'aria-label': label || undefined, autocomplete: 'off', placeholder: t.wChoose, onfocus: () => { if (!many) (input as any).select(); open(); }, oninput: () => open(input.value), onkeydown: (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (menu.hidden) open(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % Math.max(1, shown.length); mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (!menu.hidden && shown[Math.max(0, at)]) take(shown[Math.max(0, at)][0]); }
    else if (e.key === 'Escape' && !menu.hidden) { e.stopPropagation(); close(); }
    else if (e.key === 'Backspace' && many && !input.value && chosen.length) { chosen.pop(); done(); }
  } }) as HTMLInputElement;
  const menu = h('ul', { id, role: 'listbox', hidden: true, onmousedown: (e: Event) => e.preventDefault() }), chips = h('div', { class: 'ws-chips' });
  const mark = () => { [...menu.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === at))); menu.children[at]?.scrollIntoView({ block: 'nearest' }); };
  const open = (q = '') => {
    const find = q.trim().toLowerCase(); at = find ? 0 : -1;
    shown = list().filter((o) => (!many || !chosen.includes(o[0])) && (!find || o[1].toLowerCase().includes(find) || o[0].includes(find)));
    into(menu, ...shown.map((o) => h('li', { role: 'option', onclick: () => take(o[0]) }, o[2] ? h('img', { src: o[2], alt: '', loading: 'lazy' }) : false, o[1])), ...(shown.length ? [] : [h('li', { class: 'none' }, t.noResults)]));
    menu.hidden = false; input.setAttribute('aria-expanded', 'true'); mark();
  };
  const close = () => { menu.hidden = true; input.setAttribute('aria-expanded', 'false'); input.value = many ? '' : chosen[0] ? labelOf(chosen[0]) : ''; };
  const take = (x: string) => { chosen = many ? [...chosen, x].slice(0, max) : [x]; done(); if (!many) (input as any).blur(); };
  const done = () => { set([...chosen]); draw(); close(); };
  const draw = () => { into(chips, ...(many ? chosen.map((x) => h('button', { type: 'button', class: 'chip', title: t.eRemove, onclick: () => { chosen = chosen.filter((y) => y !== x); done(); } }, labelOf(x), h('i', { 'aria-label': t.eRemove }, '×'))) : [])); off.hidden = many || required || !chosen.length; };
  const off = tool('×', t.eRemove, () => { chosen = []; done(); });
  input.addEventListener('blur', () => setTimeout(close, 120));
  draw(); close();
  return h('div', { class: 'choose' }, chips, h('div', { class: 'choose-in' }, input, off), menu);
}

/** A picture: choose it, drop it or paste it. */
export function shot(f: Field, value: any, set: Set, say: (s: string) => void) {
  let now = value;
  const box = h('div', { class: 'ws-shot', tabindex: '-1' }) as any;
  const file = (label: string) => h('label', { class: 'btn quiet up' }, label, h('input', { type: 'file', accept: 'image/*', onchange: (e: any) => box.put(e.target.files[0]) }));
  const draw = () => into(box, ...(now ? [h('img', { src: src(now), alt: '' }), h('div', { class: 'acts' }, file(t.wReplace), !f.required && btn(t.eRemove, () => { now = undefined; set(undefined); draw(); }))] : [h('p', {}, t.wDrop), file(t.eAddShot)]).filter(Boolean));
  box.put = async (x?: File) => { if (!x) return; try { now = await shrink(x, f.clear); say(''); set(now); draw(); } catch { say(t.eBadShot); } };
  box.free = () => !now;
  box.addEventListener('dragover', (e: DragEvent) => { e.preventDefault(); box.classList.add('over'); }); box.addEventListener('dragleave', () => box.classList.remove('over'));
  box.addEventListener('drop', (e: DragEvent) => { const x = pictureIn(e.dataTransfer)[0]; box.classList.remove('over'); if (x) { e.preventDefault(); e.stopPropagation(); box.put(x); } });
  draw(); return box as HTMLElement;
}

const xyz = (value: any[] | undefined, set: Set) => { const now = [...(value ?? ['', '', ''])]; return h('div', { class: 'xyz', onpaste: (e: ClipboardEvent) => { const n = e.clipboardData?.getData('text').match(/-?\d+(?:\.\d+)?/g); if (n?.length === 3) { e.preventDefault(); n.forEach((x, i) => { now[i] = String(Math.round(+x)); }); set([...now]); (e.currentTarget as HTMLElement).querySelectorAll('input').forEach((x, i) => { x.value = now[i]; }); } } }, ['x', 'y', 'z'].map((k, i) => h('label', { class: k }, h('b', {}, k), h('input', { inputmode: 'text', maxlength: '6', 'aria-label': k, value: String(now[i] ?? ''), oninput: (e: any) => { now[i] = e.target.value.trim(); set(now.every((n) => n === '') ? undefined : [...now]); } })))); };

/** Lines of text: Enter adds the next one, and a pasted list becomes several. */
function lines(f: Field, value: string[] | undefined, set: Set) {
  const now = value?.length ? [...value] : [''], box = h('div', { class: 'lines' });
  const put = () => set(now.filter((x) => x.trim()).length ? [...now] : f.exact || value ? [] : undefined);
  const draw = (focus?: number) => {
    into(box, ...now.map((x, i) => h('div', {}, area(x, (s) => { now[i] = s; put(); }, { maxlength: String(f.max), 'aria-label': `${t[f.label]} ${i + 1}`, onkeydown: (e: KeyboardEvent) => {
      if (e.key === 'Enter') { e.preventDefault(); if (now.length < f.items!) { now.splice(i + 1, 0, ''); draw(i + 1); } } else if (e.key === 'Backspace' && !now[i] && now.length > 1) { e.preventDefault(); now.splice(i, 1); put(); draw(Math.max(0, i - 1)); }
    }, onpaste: (e: ClipboardEvent) => { const rows = cells(e.clipboardData); if (rows && rows.length > 1) { e.preventDefault(); now.splice(i, now[i] ? 0 : 1, ...rows.map((r) => r.join(' ').replace(/^[-•*]\s*/, '')).filter(Boolean)); now.length = Math.min(now.length, f.items!); put(); draw(); } } }),
      i > 0 && tool('↑', t.eUp, () => { [now[i - 1], now[i]] = [now[i], now[i - 1]]; put(); draw(i - 1); }), (now.length > 1 || now[0]) && tool('×', t.eRemove, () => { now.splice(i, 1); if (!now.length) now.push(''); put(); draw(); }))), now.length < f.items! && btn(t.wAddItem, () => { now.push(''); draw(now.length - 1); }) || '');
    if (focus !== undefined) box.children[focus]?.querySelector('textarea')?.focus();
  };
  draw(); return box;
}

/** Groups of fields that repeat: steps, answers, more pictures. */
function list(f: Field, value: any[] | undefined, set: Set, at: Where) {
  const now: any[] = copy(value) ?? [], box = h('ol', { class: 'cards-in' }) as any, pic = f.of!.find((x) => x.kind === 'image');
  const put = () => set(now.length ? [...now] : undefined), move = (i: number, by: number) => { [now[i], now[i + by]] = [now[i + by], now[i]]; put(); draw(i + by); };
  const draw = (focus?: number) => {
    into(box, ...now.map((x, i) => h('li', {}, h('div', { class: 'card-head' }, h('b', {}, f.step ? fill(t.eStep, { n: i + 1 }) : i + 1), tool('↑', t.eUp, () => move(i, -1), { disabled: i === 0 }), tool('↓', t.eDown, () => move(i, 1), { disabled: i === now.length - 1 }), tool('×', t.eRemove, () => { now.splice(i, 1); put(); draw(); })),
      h('div', { class: 'grid' }, f.of!.map((s) => row(s, x[s.key], (v) => { v === undefined ? delete x[s.key] : (x[s.key] = v); put(); }, at))))));
    box.hidden = !now.length;
    if (focus !== undefined) (box.children[focus]?.querySelector('textarea, input') as HTMLElement)?.focus();
  };
  const bring = async (files: File[]) => { for (const x of files) if (now.length < f.items!) try { now.push({ [pic!.key]: await shrink(x, pic!.clear) }); } catch { at.say(t.eBadShot); } put(); draw(); };
  const out = h('div', { class: 'repeat' }, box, h('div', { class: 'acts' }, btn(f.step ? t.eAddStep : t.wAddItem, () => { if (now.length < f.items!) { now.push({}); draw(now.length - 1); } }),
    pic && h('label', { class: 'btn quiet up' }, t.eAddShots, h('input', { type: 'file', accept: 'image/*', multiple: true, onchange: (e: any) => bring([...e.target.files]) }))), f.step && h('p', { class: 'note' }, t.eShotsHelp, ' ', t.eShotRule)) as any;
  if (pic) { out.bring = bring; out.classList.add('brings'); out.addEventListener('dragover', (e: Event) => e.preventDefault()); out.addEventListener('drop', (e: DragEvent) => { const x = pictureIn(e.dataTransfer); if (x.length) { e.preventDefault(); bring(x); } }); }
  draw(); return out;
}

function pin(value: number[] | undefined, set: Set, at: Where) {
  const map = setup.maps[at.data.half ?? 'underwell'], dot = h('i', { class: 'ws-dot' }), off = btn(t.wPinOff, () => { value = undefined; set(undefined); draw(); });
  const draw = () => { dot.hidden = off.hidden = !value; if (value) { dot.style.left = `${((value[0] + map.x) / map.w) * 100}%`; dot.style.top = `${((value[1] + map.y) / map.h) * 100}%`; } };
  const image = h('div', { class: 'pin-map', onclick: (e: MouseEvent) => { const r = image.getBoundingClientRect(); value = [Math.round(((e.clientX - r.left) / r.width) * map.w - map.x), Math.round(((e.clientY - r.top) / r.height) * map.h - map.y)]; set(value); draw(); } }, h('img', { class: 'px', src: map.img, alt: '', loading: 'lazy' }), dot);
  draw(); return h('div', { class: 'ws-pin' }, h('p', { class: 'note' }, t.wPinHelp), h('div', { class: 'pin-scroll' }, image), off);
}

// The place in the list is saved as a number between its neighbours
function order(value: number | undefined, set: Set, at: Where) {
  const near = Object.entries(all[at.type]).filter(([id, d]) => id !== at.id && (at.type !== 'gear' || d.kind === at.data.kind) && (!['npcs', 'places'].includes(at.type) || d.half === at.data.half)).sort((a, b) => (a[1].order ?? 999) - (b[1].order ?? 999));
  const n = (i: number) => near[i]?.[1].order ?? 999, now = value === undefined ? near.length - 1 : near.findLastIndex(([, d]) => (d.order ?? 999) < value || ((d.order ?? 999) === value));
  return h('select', { onchange: (e: any) => { const i = +e.target.value; set(i < 0 ? n(0) - 1 : i === near.length - 1 ? n(i) + 1 : Math.round(((n(i) + n(i + 1)) / 2) * 1000) / 1000); } }, h('option', { value: '-1', selected: now < 0 }, t.wFirst), near.map(([id], i) => h('option', { value: String(i), selected: i === now }, nameOf(at.type, id))));
}

/** Section texts: blocks that can be written, moved and inserted, with tables that accept a paste from a spreadsheet. */
function blocks(f: Field, value: any[] | undefined, set: Set, at: Where) {
  const now: any[] = copy(value) ?? [], box = h('div', { class: 'blocks' }) as any, put = () => set([...now]);
  const names: [string, string][] = [['p', t.bText], ['h', t.bHead], ['ul', t.bList], ['ol', t.bSteps], ['table', t.table], ['img', t.picture]];
  const fresh = (kind: string): any => (kind === 'table' ? { kind, rows: [['', ''], ['', '']] } : kind === 'ul' || kind === 'ol' ? { kind, items: [''] } : { kind, text: '' });
  const insert = (i: number) => h('div', { class: 'insert' }, h('span', {}, '+'), names.map(([k, l]) => h('button', { type: 'button', onclick: () => { now.splice(i, 0, fresh(k)); put(); draw(i); } }, l)));
  const bold = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); const x = e.target as HTMLTextAreaElement, [a, b] = [x.selectionStart, x.selectionEnd]; x.setRangeText(`**${x.value.slice(a, b)}**`, a, b, 'end'); x.dispatchEvent(new Event('input')); } };
  const edit = (b: any): HTMLElement => {
    if (b.kind === 'p' || b.kind === 'h') return area(b.text, (s) => { b.text = s.replace(/\n+/g, ' '); put(); }, { class: b.kind === 'h' ? 'ws-h' : '', maxlength: String(f.max), onkeydown: bold, 'aria-label': names.find((n) => n[0] === b.kind)![1] });
    if (b.kind === 'img') return h('div', { class: 'grid' }, shot({ key: 'img', kind: 'image', label: 'picture', required: true }, b.img, (v) => { b.img = v; put(); }, at.say), h('label', {}, h('span', {}, t.fCaption), h('input', { value: b.text ?? '', maxlength: '200', oninput: (e: any) => { b.text = e.target.value; put(); } })));
    if (b.kind === 'table') return table(b, put);
    const box = lines({ key: 'items', kind: 'lines', label: b.kind === 'ul' ? 'bList' : 'bSteps', max: f.max, items: 100 }, b.items, (v) => { b.items = v ?? []; put(); }); box.addEventListener('keydown', bold); return box;
  };
  const draw = (focus?: number) => {
    into(box, insert(0), ...now.flatMap((b, i) => [h('div', { class: `block is-${b.kind}` }, h('div', { class: 'card-head' }, h('b', {}, names.find((n) => n[0] === b.kind)![1]), tool('↑', t.eUp, () => { [now[i - 1], now[i]] = [now[i], now[i - 1]]; put(); draw(i - 1); }, { disabled: i === 0 }), tool('↓', t.eDown, () => { [now[i + 1], now[i]] = [now[i], now[i + 1]]; put(); draw(i + 1); }, { disabled: i === now.length - 1 }), tool('×', t.eRemove, () => { now.splice(i, 1); put(); draw(); })), edit(b)), insert(i + 1)]));
    if (focus !== undefined) (box.querySelectorAll('.block')[focus]?.querySelector('textarea, input') as HTMLElement)?.focus();
  };
  box.bring = async (files: File[]) => { for (const x of files) try { now.push({ kind: 'img', text: '', img: await shrink(x) }); } catch { at.say(t.eBadShot); } put(); draw(); }; box.classList.add('brings');
  draw(); return h('div', {}, h('p', { class: 'note' }, t.bHelp), box);
}
function table(b: any, put: () => void) {
  const box = h('div', { class: 'cells' });
  const draw = () => into(box, h('table', {}, h('tbody', {}, b.rows.map((r: string[], i: number) => h('tr', {}, r.map((c, j) => h(i ? 'td' : 'th', {}, area(c, (s) => { r[j] = s.replace(/\n+/g, ' '); put(); }, { 'aria-label': `${i + 1}, ${j + 1}`, onpaste: (e: ClipboardEvent) => { const rows = cells(e.clipboardData); if (!rows) return; e.preventDefault(); rows.forEach((x, y) => x.forEach((v, z) => { while (b.rows.length <= i + y) b.rows.push(b.rows[0].map(() => '')); while (b.rows[0].length <= j + z) b.rows.forEach((q: string[]) => q.push('')); b.rows[i + y][j + z] = v; })); put(); draw(); } }))),
    h('td', { class: 'tools' }, b.rows.length > 1 && i > 0 && tool('×', t.eRemove, () => { b.rows.splice(i, 1); put(); draw(); })))), h('tr', {}, b.rows[0].map((_: any, j: number) => h('td', { class: 'tools' }, b.rows[0].length > 1 && tool('×', t.bColOff, () => { b.rows.forEach((r: string[]) => r.splice(j, 1)); put(); draw(); })))))), h('div', { class: 'acts' }, btn(t.bRow, () => { b.rows.push(b.rows[0].map(() => '')); put(); draw(); }), btn(t.bCol, () => { b.rows.forEach((r: string[]) => r.push('')); put(); draw(); })));
  draw(); return box;
}

export function control(f: Field, value: any, set: Set, at: Where): HTMLElement {
  const text = (more = {}) => h('input', { value: String(value ?? ''), maxlength: String(f.max && f.kind !== 'number' ? f.max : 200), autocomplete: 'off', oninput: (e: any) => set(e.target.value === '' ? undefined : e.target.value), ...more });
  switch (f.kind) {
    case 'text': return area(value ?? '', (s) => set(s || undefined), { rows: '3', maxlength: String(f.max) });
    case 'lines': return lines(f, value, set);
    case 'number': return text({ inputmode: f.dec ? 'decimal' : 'numeric', maxlength: '9' });
    case 'code': return text({ autocapitalize: 'characters' });
    case 'color': { const box = text({ maxlength: '7', placeholder: '#7baaff' }) as HTMLInputElement, dot = h('input', { type: 'color', 'aria-label': t[f.label], value: value ?? '#c3c8d0', oninput: (e: any) => { box.value = e.target.value; set(e.target.value); } }); return h('div', { class: 'color' }, dot, box); }
    case 'line': { if (!f.hints) return text(); const id = `hints-${++serial}`; return h('div', {}, text({ list: id }), h('datalist', { id }, hints(f.hints).map((x) => h('option', { value: x })))); }
    case 'pick': { const o = options(f.from!); return o.length > 10 ? chooser(() => options(f.from!), value ? [value] : [], (v) => set(v[0]), { required: f.required, label: t[f.label] }) : h('select', { onchange: (e: any) => set(e.target.value || undefined) }, h('option', { value: '' }, '–'), o.map(([v, l]) => h('option', { value: v, selected: v === value }, l))); }
    case 'many': return chooser(() => options(f.from!), value ?? [], (v) => set(v.length ? v : undefined), { many: true, max: f.exact ?? f.items, label: t[f.label] });
    case 'xyz': return xyz(value, set);
    case 'depth': { const now = Array.isArray(value) ? [...value] : [value?.from, value?.to]; return h('div', { class: 'two' }, [t.fFrom, t.fTo].map((l, i) => h('label', {}, h('small', {}, l), h('input', { inputmode: 'text', maxlength: '6', value: now[i] ? `-${Math.abs(now[i])}` : String(now[i] ?? ''), oninput: (e: any) => { now[i] = e.target.value.trim(); set(now.every((n) => n === undefined || n === '') ? undefined : [...now]); } })))); }
    case 'image': return shot(f, value, set, at.say);
    case 'set': { const now = { ...value }; return h('div', { class: 'grid set' }, f.of!.map((s) => row(s, now[s.key], (v) => { v === undefined ? delete now[s.key] : (now[s.key] = v); set(Object.keys(now).length ? { ...now } : undefined); }, at))); }
    case 'list': return list(f, value, set, at);
    case 'pin': return pin(value, set, at);
    case 'order': return order(value, set, at);
    case 'blocks': return blocks(f, value, set, at);
    default: return text();
  }
}
const WIDE = ['text', 'lines', 'list', 'blocks', 'image', 'pin', 'set', 'many'], GROUP = ['lines', 'list', 'set', 'image', 'xyz', 'depth', 'pin', 'blocks', 'many', 'pick', 'color'];
/** A control with its name. top: buttons beside the name. */
export function row(f: Field, value: any, set: Set, at: Where, top?: Kid) {
  if (f.kind === 'flag') return h('label', { class: 'check', 'data-key': f.key }, h('input', { type: 'checkbox', checked: value === true, onchange: (e: any) => set(e.target.checked || (f.on ? false : undefined)) }), h('span', {}, t[f.label]), top);
  const group = GROUP.includes(f.kind), wide = WIDE.includes(f.kind) || (f.max ?? 0) > 100 && f.kind === 'line';
  return h(group ? 'fieldset' : 'label', { class: wide ? 'wide' : '', 'data-key': f.key }, h(group ? 'legend' : 'span', {}, t[f.label], !f.required && f.kind !== 'blocks' && h('em', {}, ` ${t.cOptional}`), top), control(f, value, set, at));
}
