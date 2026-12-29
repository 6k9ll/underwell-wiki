// The workshop on /contribute/edit/: every entry of the wiki in one list, a form for each one, a table to change many at once
// and a tray where the changes wait, on this device, until they are sent together to api/propose.js.
import { refs, usedBy, pictures, LIMITS } from '../forms.js';
import { h, into, btn, tool, copy, fill, pictureIn, type Kid } from './dom';
import { load, all, setup, t, work, extra, fields, form, change, add, touch, undo, diff, save, merged, blank, ready, nameOf, picOf, gaps, options, published, onchange, type Change, type Data, type Field, type Setup } from './store';
import { row, type Where } from './fields';
import { changesOf, compare, preview } from './show';
import { sheet, words } from './sheet';

const GROUPS: Record<string, string> = { main: 'gMain', where: 'gWhere', stats: 'gStats', more: 'gMore' };
const KIND: Record<string, string> = { gear: 'kind', ores: 'kind', npcs: 'half', places: 'half' };
let stop: AbortController | undefined, member: { id: number; name: string; owner?: boolean } | null = null;

async function start() {
  stop?.abort(); const root = document.getElementById('workshop'); if (!root) return;
  stop = new AbortController(); const { signal } = stop, began = Date.now(), lang = root.dataset.lang!;
  try { await load(JSON.parse(document.getElementById('workshop-data')!.textContent!) as Setup); } catch (e) { console.error(e); into(root, h('p', {}, JSON.parse(document.getElementById('workshop-data')!.textContent!).t.eLoad)); return; }
  if (signal.aborted) return;
  const q = () => new URLSearchParams(location.search), first = q();
  let type = '', id = '', view = '', kind = '', find = '', gapsOnly = false, shownNow = '';
  const go = (to: Record<string, string>, replace = false) => { const s = new URLSearchParams(Object.entries(to).filter(([, v]) => v)); history[replace ? 'replaceState' : 'pushState'](history.state && replace ? history.state : null, '', `${location.pathname}?${s}`); show(); };
  const openIt = (x: string, y: string) => go({ type: x, id: y });
  const status = h('p', { class: 'status', role: 'status' }), say = (s: string) => { status.textContent = s; };

  // --- Left: what can be changed
  const typesBox = h('nav', { class: 'ws-types', 'aria-label': t.eAddWhat }), listBox = h('div', { class: 'ws-list' }), main = h('section', { class: 'ws-main' }), tray = h('div', { class: 'ws-tray' }), proof = h('div', { class: 'proof', id: 'me' });
  const search = h('input', { type: 'search', placeholder: t.wSearch, 'aria-label': t.wSearch, oninput: () => { find = search.value.trim().toLowerCase(); drawList(); } }) as HTMLInputElement;
  // One tab for each type; gear has one for pickaxes, one for lanterns and so on.
  function drawTypes() {
    const tab = (l: string, i: string, on: boolean, n: number, to: Record<string, string>) => h('button', { type: 'button', 'aria-current': on ? 'true' : undefined, onclick: () => { search.value = find = ''; kind = ''; go(to); } }, h('img', { src: i, alt: '', width: 24, height: 24 }), l, n ? h('b', {}, n) : false), mine = [...work.values()];
    into(typesBox, ...setup.types.flatMap(([k, l, i]) => (k === 'gear' ? setup.gear.map(([name, pic, ks]) => tab(name, pic, type === k && ks.includes(kind), mine.filter((c) => c.type === k && ks.includes(c.data.kind)).length, { type: k, kind: ks[0] })) : [tab(l, i, k === type, mine.filter((c) => c.type === k).length, { type: k })])));
  }
  const item = (ty: string, x: string) => {
    const c = work.get(x.startsWith('~') ? x : `${ty}/${x}`), miss = gaps(ty, c?.data ?? all[ty][x] ?? {}), pic = picOf(ty, x), state = c && (c.action === 'add' ? t.wNew : c.action === 'delete' ? t.wGone : t.wEdited);
    return h('button', { type: 'button', class: `ws-item${c?.action === 'delete' ? ' gone' : ''}`, 'data-at': `${ty}/${x}`, 'aria-current': ty === type && x === id ? 'true' : undefined, onclick: () => openIt(ty, x) }, pic || ['npcs', 'places', 'quests', 'creatures', 'gear'].includes(ty) ? h('span', { class: 'pic' }, pic ? h('img', { src: pic, alt: '', loading: 'lazy' }) : false) : false, h('span', { class: 'ws-what' }, h('b', {}, nameOf(ty, x)), (find && ty !== type) || !miss.length ? h('small', {}, find ? setup.types.find((s) => s[0] === ty)![1] : sub(ty, c?.data ?? all[ty][x])) : h('small', { class: 'gap' }, fill(t.wMissing, { n: miss.join(', ') }))), state ? h('em', {}, state) : false);
  };
  const sub = (ty: string, d: Data = {}) => (ty === 'gear' ? options('gearKinds').find((o) => o[0] === d.kind)?.[1] : ty === 'quests' ? nameOf('npcs', d.npc ?? '') : ty === 'unlocks' ? `${d.who ?? ''}, ${d.level ?? ''}` : ty === 'codes' ? d.reward : '') ?? '';
  const idsOf = (ty: string) => [...[...work.values()].filter((c) => c.type === ty && c.action === 'add').map((c) => c.id), ...Object.keys(all[ty] ?? {})];
  const shown = () => { const f = KIND[type], g = f ? form(type).find((x) => x.key === f)!.from! : ''; return idsOf(type).filter((x) => { const d = work.get(x.startsWith('~') ? x : `${type}/${x}`)?.data ?? all[type][x]; return (!kind || !g || d?.[f] === kind) && (!gapsOnly || gaps(type, d).length); }); };
  function drawList() {
    if (find) { const hits = setup.types.filter((s) => s[0] !== 'words').flatMap(([ty]) => idsOf(ty).filter((x) => { const c = work.get(x.startsWith('~') ? x : `${ty}/${x}`); return `${nameOf(ty, x)} ${x} ${all[ty][x]?.name ?? ''} ${c?.data.name ?? ''}`.toLowerCase().includes(find); }).map((x) => [ty, x])); into(listBox, ...(hits.length ? hits.slice(0, 60).map(([ty, x]) => item(ty, x)) : [h('p', { class: 'note' }, t.noResults)])); return; }
    if (!type || type === 'words') return into(listBox, );
    const f = KIND[type], own = type === 'gear' ? setup.gear.find((x) => x[2].includes(kind))?.[2] : undefined, g = f ? options(form(type).find((x) => x.key === f)!.from!).filter((o) => !own || own.includes(o[0])) : [], ids = shown(), can = idsOf(type).some((x) => gaps(type, all[type][x] ?? {}).length);
    into(listBox, h('div', { class: 'ws-tools' }, type !== 'pages' && h('button', { type: 'button', class: 'btn', onclick: () => fresh(type, kind ? { [f]: kind } : {}) }, `+ ${t.wAdd}`), type !== 'pages' && h('button', { type: 'button', class: 'btn quiet', 'aria-pressed': String(view === 'table'), onclick: () => go(view === 'table' ? { type, kind } : { type, view: 'table', kind }) }, t.table)),
      g.length > 1 ? h('select', { 'aria-label': t.type, onchange: (e: any) => { kind = e.target.value; view === 'table' ? go({ type, view, kind }) : own ? go({ type, kind }) : drawList(); } }, own ? false : h('option', { value: '' }, t.all), g.map((o) => h('option', { value: o[0], selected: o[0] === kind }, o[1]))) : false,
      can && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: gapsOnly, onchange: (e: any) => { gapsOnly = e.target.checked; drawList(); } }), h('span', {}, t.wOnlyGaps)), h('div', { class: 'ws-items' }, ids.map((x) => item(type, x)), !ids.length && h('p', { class: 'note' }, t.noResults)));
    listBox.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }
  const fresh = (ty: string, data: Data = {}) => { const c = add(ty, data); go({ type: ty, id: c.id }); (main.querySelector('.ws-form input:not([type=file]), .ws-form select') as HTMLElement)?.focus(); };

  // --- Right: the form of one entry
  function entry(ty: string, x: string) {
    const c = x.startsWith('~') ? work.get(x)! : change(ty, x), title = h('h2'), marks = h('span', { class: 'state' }), form_ = h('div', { class: 'ws-form' }), side = h('div', { class: 'ws-side', hidden: true });
    let panel = '';
    const at: Where = { type: ty, id: x, data: c.data, say }, errors: Record<string, string> = { links: t.eLinks, exists: t.eExists, required: t.wNeeded, long: t.wLong, number: t.wNumber, coords: t.wCoords };
    const mark = (strict = false) => {
      const d = diff(c); title.textContent = nameOf(ty, x); into(marks, ...(c.action === 'add' ? [t.wNew] : Object.keys(d.set).length || d.bad.length ? [t.wEdited] : [])); back.hidden = c.action === 'edit' && !work.has(c.key);
      form_.querySelectorAll(':scope > .ws-group > .grid > [data-key]').forEach((el) => { const k = (el as HTMLElement).dataset.key!, bad = d.bad.find((b) => b.key === k), had = c.data[k] !== undefined && c.data[k] !== ''; el.classList.toggle('changed', c.action === 'edit' && k in d.set); el.classList.toggle('bad', Boolean(bad && (strict || c.action === 'edit' || had))); let why = el.querySelector(':scope > .why'); if (bad && el.classList.contains('bad')) { why ??= el.appendChild(h('p', { class: 'why' })); why.textContent = errors[bad.why] ?? t.eCheck; } else why?.remove(); });
      if (panel === 'preview') into(side, preview(ty, c.data, nameOf(ty, x)));
    };
    const set = (f: Field) => (v: any) => { v === undefined ? delete c.data[f.key] : (c.data[f.key] = v); touch(c); mark(); if (['kind', 'half'].includes(f.key)) draw(); };
    const draw = () => {
      const now = fields(ty, c.data).filter((f) => !(f.key === 'id' && c.action === 'edit'));
      into(form_, ...Object.keys(GROUPS).map((g) => { const some = now.filter((f) => (f.group ?? 'main') === g); return some.length ? h('section', { class: `ws-group g-${g}` }, ty === 'pages' || some.length === now.length ? false : h('h3', {}, t[GROUPS[g]]), h('div', { class: 'grid' }, some.map((f) => row(f, c.data[f.key], set(f), at, tool('↶', t.wUndoOne, (e) => { e.preventDefault(); c.base[f.key] === undefined ? delete c.data[f.key] : (c.data[f.key] = copy(c.base[f.key])); touch(c); draw(); }, { class: 'tool back' }))))) : ''; }).filter(Boolean) as Node[]);
      mark();
    };
    const back = btn(c.action === 'add' ? t.wDropNew : t.wUndo, () => { undo(c); c.action === 'add' ? go({ type: ty }) : show(); });
    const toggle = (name: string, fillIt: () => void) => (e: any) => { panel = panel === name ? '' : name; e.target.closest('.acts').querySelectorAll('[aria-pressed]').forEach((b: Element) => b.setAttribute('aria-pressed', String(b === e.target && Boolean(panel)))); side.hidden = !panel; if (panel) fillIt(); };
    async function past() {
      into(side, h('p', { class: 'note' }, '…'));
      let ans: any; try { ans = await (await fetch(`/api/history?type=${ty}&id=${encodeURIComponent(x)}`)).json(); } catch {}
      if (!ans?.list) return into(side, h('p', {}, t.eLoad)); if (ans.list.length < 1) return into(side, h('p', {}, t.wNoHistory));
      const day = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' });
      into(side, h('h3', {}, t.wHistory), h('ol', { class: 'past' }, ans.list.map((v: any, i: number) => { const out = h('div'); return h('li', {}, h('button', { type: 'button', onclick: async () => { if (out.firstChild) return into(out, ); into(out, '…'); try { const old = (await (await fetch(`/api/history?type=${ty}&id=${encodeURIComponent(x)}&at=${v.at}`)).json()).data, ch = { ...c, action: 'edit' as const, base: c.data, data: { ...Object.fromEntries(form(ty).filter((f) => f.kind === 'flag' && f.on && !(f.key in old)).map((f) => [f.key, false])), ...old } }, d = diff(ch); if (!Object.keys(d.set).length) return into(out, h('p', { class: 'note' }, t.wSame)); into(out, changesOf(ch), btn(t.wRestore, () => { for (const k of Object.keys(c.data)) delete c.data[k]; Object.assign(c.data, copy(ch.data)); touch(c); draw(); say(''); scrollTo({ top: 0 }); })); } catch { into(out, t.eLoad); } } }, h('time', {}, day.format(new Date(v.date))), h('b', {}, v.who || t.wTeam), i === 0 ? h('em', {}, t.wNow) : false), out); })));
    }
    const siblings = shown(), pos = siblings.indexOf(x), where = c.action === 'edit' && ({ quests: `quests/${x}`, npcs: `npcs/${x}`, places: `${all[ty][x]?.half}/${x}`, creatures: `creatures/${x}`, ores: `ores/${x}`, races: `races/${x}`, pages: x, codes: 'codes', unlocks: 'jobs' } as Record<string, string>)[ty];
    into(main, h('div', { class: 'ws-head' }, h('button', { type: 'button', class: 'to-list', onclick: () => go({ type: ty }) }, '←'), picOf(ty, x) ? h('img', { src: picOf(ty, x), alt: '' }) : false, h('div', {}, title, marks), h('div', { class: 'ws-step' }, tool('‹', t.prev, () => openIt(ty, siblings[pos - 1]), { disabled: pos < 1 }), tool('›', t.next, () => openIt(ty, siblings[pos + 1]), { disabled: pos < 0 || pos === siblings.length - 1 }))),
      h('div', { class: 'acts ws-acts' }, h('button', { type: 'button', class: 'btn quiet', 'aria-pressed': 'false', onclick: toggle('preview', () => into(side, preview(ty, c.data, nameOf(ty, x)))) }, t.ePreview), c.action === 'edit' && h('button', { type: 'button', class: 'btn quiet', 'aria-pressed': 'false', onclick: toggle('past', past) }, t.wHistory),
        !['pages', 'codes'].includes(ty) && btn(t.wCopy, () => { const d = copy(c.data); delete d.order; if (d.name) d.name = `${d.name} 2`; fresh(ty, d); }), where ? h('a', { class: 'btn quiet', href: `/${lang}/${where}/`, target: '_blank' }, t.openPage) : false, back),
      side, form_, h('div', { class: 'ws-end' }, c.action === 'add' && btn(`+ ${t.wAddAnother}`, () => fresh(ty, KIND[ty] ? { [KIND[ty]]: c.data[KIND[ty]] } : {})), c.action === 'edit' && ty !== 'pages' && removal(c)));
    draw();
  }
  // Removing asks why, and first shows what points to the entry
  function removal(c: Change) {
    const box = h('details', { class: 'ws-drop' }), why = h('textarea', { rows: '2', maxlength: '500' }) as HTMLTextAreaElement, body = h('div'), note = h('p', { class: 'status' });
    const draw = () => {
      const left = usedBy(c.type, c.id, merged()) as [string, string, boolean][], hard = left.filter((x) => x[2]), links = (l: [string, string, boolean][]) => l.map(([ty, x], i) => [i ? ', ' : '', h('button', { type: 'button', class: 'ws-link', onclick: () => openIt(ty, x) }, nameOf(ty, x))]);
      into(body, ...[left.length > 0 && h('p', {}, `${t.wUsed} `, links(left)), hard.length > 0 && h('p', { class: 'why' }, `${t.wUsedHard} `, links(hard)),
        left.length > 0 && !hard.length ? btn(t.wUnlink, () => { for (const [ty, x] of left) { const o = x.startsWith('~') ? work.get(x)! : change(ty, x); refs(ty, o.data, (a: string, b: string) => (a === c.type && b === c.id ? undefined : b)); for (const k of Object.keys(o.data)) if (o.data[k] === undefined) delete o.data[k]; touch(o); } draw(); }) : false,
        !left.length && [h('label', {}, h('span', {}, t.eWhy, member ? h('em', {}, ` ${t.cOptional}`) : ''), why), note, btn(t.wDelete, () => { if (!member && why.value.trim().length < 5) { note.textContent = t.cShort; why.focus(); return; } work.set(c.key, { ...c, action: 'delete', data: copy(c.base), why: why.value.trim(), at: Date.now() }); save(c.key); show(); })]].flat().filter(Boolean) as Node[]);
    };
    box.addEventListener('toggle', () => (box as HTMLDetailsElement).open && draw()); box.append(h('summary', {}, t.wDelete), body); return box;
  }
  const gone = (c: Change) => into(main, h('div', { class: 'ws-head' }, h('button', { type: 'button', class: 'to-list', onclick: () => go({ type: c.type }) }, '←'), h('div', {}, h('h2', {}, nameOf(c.type, c.id)), h('span', { class: 'state' }, t.wGone))), h('p', {}, c.why || ''), btn(t.wKeep, () => { undo(c); show(); }));

  // --- The review, where everything is sent at once
  let conflicts: { at: string; field: string; now: any }[] = [], problem: { at: string; text: string } | null = null;
  function review() {
    const list = ready().sort((a, b) => a.at - b.at), bar = h('progress', { max: '1', value: '0', hidden: true }) as HTMLProgressElement, note = h('textarea', { rows: '2', maxlength: '1000', value: extra.note, oninput: (e: any) => { extra.note = e.target.value; save(); } });
    if (!list.length) return into(main, h('h2', {}, t.wReview), h('p', {}, t.eNothing));
    const card = (c: Change) => {
      const d = diff(c), clash = conflicts.filter((x) => x.at === c.key), bad = d.bad.length > 0 || problem?.at === c.key;
      return h('li', { class: bad || clash.length ? 'bad' : '' }, h('div', { class: 'card-head' }, picOf(c.type, c.id) ? h('img', { src: picOf(c.type, c.id), alt: '' }) : false, h('b', {}, h('button', { type: 'button', class: 'ws-link', onclick: () => openIt(c.type, c.id) }, nameOf(c.type, c.id)), h('small', {}, `${setup.types.find((s) => s[0] === c.type)![1]}. ${c.action === 'add' ? t.wNew : c.action === 'delete' ? t.wGone : t.wEdited}`)), btn(c.action === 'delete' ? t.wKeep : c.action === 'add' ? t.wDropNew : t.wUndo, () => { undo(c); conflicts = conflicts.filter((x) => x.at !== c.key); show(); })),
        d.bad.length > 0 && h('p', { class: 'why' }, t.eCheck, ' ', d.bad.map((b) => t[form(c.type).find((f) => f.key === b.key)!.label]).join(', ')), problem?.at === c.key && h('p', { class: 'why' }, problem.text),
        clash.map((x) => { const f = form(c.type).find((y) => y.key === x.field)!; return h('div', { class: 'clash' }, h('p', {}, h('b', {}, t[f.label]), ' ', t.wConflict), compare(f, x.now, c.data[x.field]), h('div', { class: 'acts' }, btn(t.wTheirs, () => { settle(c, x, x.now); }), btn(t.wForce, () => { settle(c, x); }))); }),
        c.action === 'delete' ? h('p', {}, c.why || '') : h('details', { open: list.length < 8 }, h('summary', {}, t.wSee), changesOf(c)));
    };
    const settle = (c: Change, x: { field: string; now: any }, mine?: any) => { c.base[x.field] = x.now ?? undefined; if (mine !== undefined) c.data[x.field] = copy(mine ?? undefined); conflicts = conflicts.filter((y) => !(y.at === c.key && y.field === x.field)); touch(c); show(); };
    const fieldsMe = !member && h('fieldset', { class: 'wide me' }, h('legend', {}, t.cMe, h('em', {}, ` ${t.cOptional}`)), h('p', {}, t.cMeHelp), h('div', { class: 'two' }, h('label', {}, h('span', {}, t.cRoblox), h('input', { maxlength: '200', autocomplete: 'off', placeholder: 'https://www.roblox.com/users/…', value: extra.roblox, oninput: (e: any) => { extra.roblox = e.target.value; save(); find_(); } })), h('label', {}, h('span', {}, t.cShow), h('input', { maxlength: '40', autocomplete: 'off', value: extra.nick, oninput: (e: any) => { extra.nick = e.target.value; save(); face(); } }))), card_);
    const send = h('form', { class: 'send', novalidate: true, onsubmit: (e: Event) => { e.preventDefault(); submit(send.querySelector('[type=submit]')!, bar); } }, h('label', { class: 'wide' }, h('span', {}, t.eNote, h('em', {}, ` ${t.cOptional}`)), note), fieldsMe, h('label', { class: 'trap', 'aria-hidden': 'true' }, 'Website', h('input', { name: 'website', tabindex: '-1', autocomplete: 'off' })), h('p', { class: 'note wide' }, t.cPublic), member && !member.owner && list.some((c) => c.action === 'delete') && h('p', { class: 'wide' }, t.wWaits), h('div', { class: 'wide acts' }, h('button', { type: 'submit', class: 'btn' }, member ? t.wPublish : t.cSend), bar, status));
    into(main, h('div', { class: 'ws-head' }, h('button', { type: 'button', class: 'to-list', onclick: () => history.back() }, '←'), h('div', {}, h('h2', {}, t.wReview))), h('ol', { class: 'cards-in review' }, list.map(card)), send); find_(0);
  }
  // The name and picture that will be shown, looked up while the profile is written
  const card_ = h('div', { class: 'meet', role: 'status' }); let person: any, wait = 0;
  const face = () => { const name = extra.nick.trim() || person?.name; into(card_, ...(person === null ? [h('span', {}, t.cNoProfile)] : name ? [h('span', { class: 'avatar', style: '--f:44px' }, person?.picture ? h('img', { src: person.picture, alt: '' }) : [...name][0].toUpperCase()), h('span', {}, h('b', {}, name), h('small', {}, person?.name ? `@${person.name}` : ''))] : [])); };
  function find_(ms = 500) { clearTimeout(wait); const profile = extra.roblox.trim(); person = undefined; if (member || profile.length < 3) return face(); wait = window.setTimeout(async () => { let res: Response | undefined, ans: any; try { res = await fetch('/api/roblox', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profile }) }); ans = await res.json(); } catch {} if (extra.roblox.trim() !== profile) return; person = res?.ok ? ans : res && [400, 404].includes(res.status) ? null : undefined; face(); }, ms); }

  const post = (url: string, body: any) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  async function submit(button: HTMLButtonElement, bar: HTMLProgressElement) {
    const list = ready(); problem = null; conflicts = [];
    if (list.length > LIMITS.changes) return say(fill(t.wMany, { n: LIMITS.changes }));
    if (list.some((c) => diff(c).bad.length)) { say(t.eCheck); main.querySelector('.review .bad')?.scrollIntoView({ block: 'center' }); return; }
    button.disabled = true; bar.hidden = false; bar.value = 0; const end = (s: string) => { button.disabled = false; bar.hidden = true; say(s); };
    // Pictures go first, one by one: a message can carry many without being too big. Each is sent only once, even after an error.
    const todo: [any, Field, string][] = [], day = Date.now() - 6e7;
    for (const c of list) if (c.action !== 'delete' && c.type !== 'words') await pictures(c.type, c.data, async (v: any, f: Field) => { if (v?.data && !(v.up && v.sent > day)) todo.push([v, f, nameOf(c.type, c.id)]); return v; });
    if (todo.length > LIMITS.images) return end(t.eBig);
    let done = 0, failed = ''; const total = todo.length, tell = () => { bar.value = done / (total + 1); say(done < total ? fill(t.wUploading, { a: done + 1, b: total }) : t.cSending); }; tell();
    await Promise.all([0, 1, 2].map(async () => { for (let x = todo.shift(); x && !failed; x = todo.shift()) { const [v, f, name] = x; try { const r = await post('/api/picture', { data: v.data, square: f.square, clear: f.clear, name }), a = await r.json(); if (!r.ok) throw new Error(a.error); v.up = a.up; v.path = a.path; v.sent = Date.now(); } catch (e: any) { failed = e.message === 'picture' ? t.eBadShot : e.message === 'not-configured' ? t.eClosed : t.eFailed; } done++; tell(); } }));
    save(); if (failed) return end(failed);
    say(t.cSending);
    const body = { changes: list.map((c) => { const d = diff(c); return { key: c.key, type: c.type, id: c.id, action: c.action, data: d.set, was: d.was, why: c.why }; }), note: extra.note, nick: extra.nick, roblox: extra.roblox.trim(), website: (main.querySelector('[name=website]') as HTMLInputElement).value, seconds: (Date.now() - began) / 1e3 };
    let res: Response | undefined, ans: any = {}; try { res = await post('/api/propose', body); ans = await res.json(); } catch {}
    if (res?.ok && ans.ok) return finish(list, ans);
    end('');
    if (ans.error === 'conflict') { conflicts = ans.conflicts; show(); say(t.wConflicts); return; }
    const texts: Record<string, string> = { 'not-configured': t.eClosed, big: t.eBig, full: t.eFull, exists: t.eExists, links: t.eLinks, picture: t.eBadShot, profile: t.cNoProfile, 'too-many': t.wSlow, gone: t.wAlreadyGone, missing: fill(t.wMissingRef, { n: ans.name ?? '' }), used: `${t.wUsedHard} ${(ans.by ?? []).map((x: string) => nameOf(x.split('/')[0], x.split('/')[1])).join(', ')}` };
    const why = texts[ans.error] ?? (ans.at ? t.eCheck : t.eFailed); if (ans.at) { problem = { at: ans.at, text: why }; show(); main.querySelector('.review .bad')?.scrollIntoView({ block: 'center' }); } say(why);
  }
  async function finish(list: Change[], ans: any) {
    const items: [string, string, Data | null][] = [], links: Kid[] = [];
    for (const c of list) {
      const at = ans.saved?.find((s: any) => s.key === c.key);
      if (ans.live && at && c.type !== 'words') { if (c.action === 'delete') items.push([c.type, c.id, null]); else { const d = await pictures(c.type, copy(c.data), async (v: any) => v?.path ?? v); items.push([c.type, at.id, refs(c.type, d, (_: string, b: string) => ans.saved.find((s: any) => s.key === b)?.id ?? b)]); } }
      if (c.action !== 'delete') links.push(h('li', {}, nameOf(c.type, c.id)));
      work.delete(c.key);
    }
    published(items); extra.note = ''; save(); try { localStorage.setItem('uw-nick', extra.nick); localStorage.setItem('uw-roblox', extra.roblox); } catch {}
    history.replaceState(history.state, '', `${location.pathname}?type=${type || 'quests'}`); type ||= 'quests'; id = view = ''; frame();
    const box = h('div', { class: 'sent', tabindex: '-1' }, h('p', {}, ans.live ? t.tLive : ans.saved?.length ? t.eSent : t.wWaits), ans.live && ans.waiting > 0 && h('small', {}, t.wWaits), h('ul', {}, links), h('div', { class: 'acts' }, !ans.live && ans.url && h('a', { class: 'btn', href: ans.url, target: '_blank', rel: 'noopener' }, t.eSee), btn(t.wGoOn, () => show())));
    into(main, box); box.focus(); root!.classList.add('has-main');
  }

  // --- Whoever is signed in with Discord publishes without waiting
  let access: any = {}; const result = first.get('discord');
  function prove() {
    member = access.who ?? null; proof.classList.toggle('signed', Boolean(member)); const lead = document.querySelector<HTMLElement>('.intro-line'); if (lead) lead.hidden = Boolean(member);
    if (member) return into(proof, h('p', { class: 'ok' }, fill(member.owner ? t.tMeOwner : t.tMe, { n: member.name })), btn(t.tOut, async () => { try { await fetch('/api/verify', { method: 'POST' }); } catch {} access.who = null; prove(); show(); }));
    if (!access.discord) return into(proof, ); const here = q(); here.delete('discord');
    into(proof, ...[result === 'no' && access.denied ? h('p', { role: 'status' }, t.tNot, ' ', h('code', {}, access.denied)) : h('p', {}, t.tAsk), result === 'error' && h('p', { role: 'status' }, t.tFail), h('a', { class: 'btn quiet', href: `/api/discord?back=${encodeURIComponent(`${location.pathname}?${here}`)}`, 'data-astro-reload': true }, t.tDiscord)].filter(Boolean) as Node[]);
  }
  fetch('/api/verify').then((r) => r.json()).then((a) => { access = a; prove(); if (view === 'review') show(); drawTray(); if (result) { scrollTo(0, 0); proof.tabIndex = -1; proof.focus({ preventScroll: true }); } }).catch(() => {});

  function drawTray() { const n = ready().length; tray.hidden = !n || view === 'review'; if (n) into(tray, h('p', {}, h('b', {}, fill(t.wChanges, { n })), h('small', {}, t.wAuto)), h('button', { type: 'button', class: 'btn', onclick: () => go({ view: 'review' }) }, member ? t.wPublish : t.wReview)); }
  const frame = () => { drawTypes(); drawList(); drawTray(); };
  function welcome() { into(main, h('div', { class: 'ws-empty' }, h('p', {}, t.wPick), h('p', { class: 'note' }, t.wAuto))); }
  function show() {
    const s = q(); type = s.get('type') ?? ''; id = s.get('id') ?? ''; view = s.get('view') ?? ''; if (s.get('kind') !== null) kind = s.get('kind')!; if (type && !setup.types.some((x) => x[0] === type)) type = 'quests'; if (!type && view !== 'review') type = 'quests';
    if (type === 'gear') kind = (work.get(id.startsWith('~') ? id : `gear/${id}`)?.data ?? all.gear[id])?.kind || kind || setup.gear[0][2][0];
    for (const c of [...work.values()]) if (blank(c) && c.id !== id && view !== 'table') work.delete(c.key); // A new entry left empty
    root!.classList.toggle('has-main', Boolean(id || view || type === 'words')); root!.classList.toggle('is-wide', Boolean(view) || type === 'words'); say('');
    if (view === 'review') review(); else if (type === 'words') { const to = id || (lang === 'en' ? 'es' : lang); into(main, h('p', { class: 'note' }, '…')); words(to, (l) => go({ type, id: l }), openIt).then((el) => { if (type === 'words' && (id || (lang === 'en' ? 'es' : lang)) === to) into(main, el); }).catch(() => into(main, h('p', {}, t.eLoad))); }
    else if (view === 'table' && type !== 'pages') into(main, sheet(type, kind, (x) => openIt(type, x))); else if (id && (id.startsWith('~') ? work.has(id) : all[type][id])) { const c = work.get(id.startsWith('~') ? id : `${type}/${id}`); c?.action === 'delete' ? gone(c) : entry(type, id); } else { id = ''; root!.classList.toggle('has-main', false); welcome(); }
    frame();
    // A long form may have been left far below: the new view starts at its top
    const now = `${type} ${id} ${view}`; if (shownNow && now !== shownNow) { const top = main.getBoundingClientRect().top; if (top < 70 || innerWidth < 861) scrollBy(0, top - 84); } shownNow = now;
  }
  into(root, proof, h('div', { class: 'ws-top' }, search), typesBox, h('div', { class: 'ws-body' }, h('aside', {}, listBox), main), tray);
  onchange(() => { drawTray(); const at = listBox.querySelector(`[data-at="${type}/${id}"]`); if (at && id) at.replaceWith(item(type, id)); });
  if (first.get('new') || (first.get('npc') && !first.get('id'))) { const ty = setup.types.some((x) => x[0] === first.get('type')) && !['words', 'pages'].includes(first.get('type')!) ? first.get('type')! : 'quests', d: Data = {}; if (first.get('npc')) d.npc = first.get('npc'); if (first.get('race')) { d.race = first.get('race'); d.tier = Number(first.get('tier')) || undefined; } const c = add(ty, d); history.replaceState(history.state, '', `${location.pathname}?type=${ty}&id=${c.id}`); }
  show();
  addEventListener('popstate', () => document.getElementById('workshop') && show(), { signal });
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); if (ready().length) go({ view: 'review' }); } }, { signal });
  // Ctrl + V puts a screenshot in the empty picture being looked at, or in a new step or block
  document.addEventListener('paste', (e) => {
    const files = pictureIn(e.clipboardData); if (!files.length) return; e.preventDefault(); const near = document.activeElement;
    const here = (near?.closest('.cards-in > li, .block')?.querySelector('.ws-shot') ?? near?.closest('.ws-shot')) as any, list = (near?.closest('.brings') ?? main.querySelector('.g-main .brings')) as any, one = [...main.querySelectorAll('.ws-form .ws-shot')].find((x: any) => x.free()) as any;
    here?.free() ? here.put(files[0]) : one && !list ? one.put(files[0]) : list ? list.bring(files) : one?.put(files[0]);
  }, { signal });
}
document.addEventListener('astro:page-load', start);
