// The editor on /contribute/edit/: draws the form from forms.js, keeps a draft on the device, shows a preview and sends
// the changes to api/propose.js.
import { FORMS, LIMITS, clean, Wrong } from './forms.js';

type Field = { key: string; kind: string; label: string; from?: string; required?: boolean; max?: number; items?: number; square?: boolean; on?: boolean; object?: boolean };
type Step = { text?: string; tip?: string; xyz?: (number | string)[]; img?: any };
const h = (tag: string, attrs: Record<string, any> = {}, ...kids: any[]) => {
  const el = document.createElement(tag) as any;
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== false) k === 'value' ? (el.value = v) : k.startsWith('on') ? el.addEventListener(k.slice(2), v) : k in el && typeof v !== 'string' ? (el[k] = v) : el.setAttribute(k, v === true ? '' : v);
  el.append(...kids.flat().filter((x: any) => x !== undefined && x !== null && x !== false));
  return el as HTMLElement;
};
const src = (img: any) => (typeof img === 'string' ? img : img.data);
const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v ?? null));

// Pictures are made smaller in the browser before they are sent.
async function shrink(file: Blob, side = 1280, quality = 0.82) {
  const bitmap = await createImageBitmap(file), k = Math.min(1, side / Math.max(bitmap.width, bitmap.height)), canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * k)); canvas.height = Math.max(1, Math.round(bitmap.height * k));
  const c = canvas.getContext('2d')!; c.fillStyle = '#0c1114'; c.fillRect(0, 0, canvas.width, canvas.height); c.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  const out = canvas.toDataURL('image/webp', quality);
  return { data: out.startsWith('data:image/webp') ? out : canvas.toDataURL('image/jpeg', quality) };
}

let stop: AbortController | undefined;
async function open() {
  stop?.abort();
  const root = document.getElementById('editor'); if (!root) return;
  stop = new AbortController(); const { signal } = stop;
  const { names, options, t } = JSON.parse(document.getElementById('editor-data')!.textContent!);
  const query = new URLSearchParams(location.search), began = Date.now();
  const type = (Object.hasOwn(FORMS, query.get('type') ?? '') ? query.get('type') : 'quests') as keyof typeof FORMS;
  const form = FORMS[type] as Field[];
  const entries: Record<string, any> = await fetch(`/data/${type}.json`).then((r) => r.json()).catch(() => ({}));
  if (signal.aborted) return;
  const id = Object.hasOwn(entries, query.get('id') ?? '') ? query.get('id')! : '';
  const start: Record<string, any> = id ? copy(entries[id]) : Object.fromEntries(form.filter((f) => f.on).map((f) => [f.key, true]));
  if (!id && query.get('npc') && type === 'quests') start.npc = query.get('npc');
  const drafts = `uw-edit:${type}:${id || (start.npc ?? '')}`;
  let kept: any; try { kept = JSON.parse(localStorage.getItem(drafts)!); } catch {}
  let data: Record<string, any> = kept?.data ?? copy(start), extra: { nick: string; note: string; roblox?: string } = kept?.extra ?? { nick: '', note: '' }, timer = 0;
  try { extra.nick ||= localStorage.getItem('uw-nick') ?? ''; extra.roblox ||= localStorage.getItem('uw-roblox') ?? ''; } catch {}
  const save = () => { clearTimeout(timer); timer = window.setTimeout(() => { try { localStorage.setItem(drafts, JSON.stringify({ data, extra })); } catch { try { localStorage.setItem(drafts, JSON.stringify({ data: JSON.parse(JSON.stringify(data, (_, v) => (v?.data ? undefined : v))), extra })); } catch {} } }, 400); };
  const forget = () => { clearTimeout(timer); try { localStorage.removeItem(drafts); } catch {} };
  const status = h('p', { class: 'status', role: 'status' });
  const say = (s: string) => { status.textContent = s; };

  const spot = (get: () => any[] | undefined, set: (v: any[] | undefined) => void) => h('div', { class: 'xyz' }, ['x', 'y', 'z'].map((k, i) => h('label', { class: k }, h('b', {}, k), h('input', { inputmode: 'text', maxlength: '6', 'aria-label': k, value: String(get()?.[i] ?? ''), oninput: (e: any) => { const v = [...(get() ?? ['', '', ''])]; v[i] = e.target.value.trim(); set(v.every((n) => n === '') ? undefined : v); save(); } }))));
  const take = async (files: Iterable<File>, use: (img: any) => void) => { for (const f of files) try { use(await shrink(f)); say(''); } catch { say(t.eBadShot); } save(); };
  const upload = (label: string, many: boolean, use: (img: any) => void, done: () => void) => h('label', { class: 'btn quiet up' }, label, h('input', { type: 'file', accept: 'image/*', multiple: many, onchange: async (e: any) => { await take(e.target.files, use); done(); } }));
  function shot(get: () => any, set: (v: any) => void) {
    const box = h('div', { class: 'shot-in' });
    const draw = () => box.replaceChildren(...(get() ? [h('img', { src: src(get()), alt: '' }), h('button', { type: 'button', class: 'btn quiet', onclick: () => { set(undefined); save(); draw(); } }, t.eRemove)] : [upload(t.eAddShot, false, set, draw)]));
    (box as any).put = async (f: File) => { await take([f], set); draw(); };
    draw(); return box;
  }

  function steps(f: Field) {
    const list = h('ol', { class: 'step-list' });
    const all = (): Step[] => (data[f.key] ??= []);
    const move = (i: number, by: number) => { const a = all(); [a[i], a[i + by]] = [a[i + by], a[i]]; save(); draw(i + by); };
    const draw = (focus?: number) => {
      list.replaceChildren(...all().map((s, i) => h('li', {},
        h('div', { class: 'step-head' }, h('b', {}, t.eStep.replace('{n}', i + 1)),
          h('button', { type: 'button', 'aria-label': t.eUp, title: t.eUp, disabled: i === 0, onclick: () => move(i, -1) }, '↑'), h('button', { type: 'button', 'aria-label': t.eDown, title: t.eDown, disabled: i === all().length - 1, onclick: () => move(i, 1) }, '↓'),
          h('button', { type: 'button', 'aria-label': t.eRemove, title: t.eRemove, onclick: () => { all().splice(i, 1); save(); draw(); } }, '×')),
        h('label', {}, h('span', {}, t.eWhat), h('textarea', { rows: '3', maxlength: String(f.max), value: s.text ?? '', oninput: (e: any) => { s.text = e.target.value; save(); } })),
        shot(() => s.img, (v) => { s.img = v; }),
        h('div', { class: 'two' }, h('fieldset', {}, h('legend', {}, t.coords, ' ', h('em', {}, t.cOptional)), spot(() => s.xyz, (v) => { s.xyz = v; })), h('label', {}, h('span', {}, t.eTip, ' ', h('em', {}, t.cOptional)), h('input', { maxlength: '300', value: s.tip ?? '', oninput: (e: any) => { s.tip = e.target.value; save(); } }))))));
      if (focus !== undefined) list.children[focus]?.querySelector('textarea')?.focus();
    };
    const add = (s: Step) => { if (all().length < f.items!) all().push(s); };
    (list as any).add = async (file: File) => { await take([file], (img) => add({ img })); draw(all().length - 1); };
    draw();
    return h('div', {}, list, h('div', { class: 'acts' }, h('button', { type: 'button', class: 'btn quiet', onclick: () => { add({}); save(); draw(all().length - 1); } }, t.eAddStep), upload(t.eAddShots, true, (img) => add({ img }), () => draw())), h('p', { class: 'note' }, t.eShotsHelp, ' ', t.eShotRule));
  }

  function field(f: Field) {
    const put = (v: any) => { data[f.key] = v === '' ? undefined : v; save(); }, value = data[f.key];
    const title = [t[f.label], !f.required && !['flag', 'steps'].includes(f.kind) && h('em', {}, ` ${t.cOptional}`)];
    const wrap = (inner: HTMLElement, wide = false, group = false) => h(group ? 'fieldset' : 'label', { class: wide ? 'wide' : '', 'data-key': f.key }, h(group ? 'legend' : 'span', {}, title), inner);
    const input = (more = {}) => h('input', { value: String(value ?? ''), maxlength: String(f.max ?? 200), autocomplete: 'off', oninput: (e: any) => put(e.target.value), ...more });
    switch (f.kind) {
      case 'text': return wrap(h('textarea', { rows: '4', maxlength: String(f.max), value: value ?? '', oninput: (e: any) => put(e.target.value) }), true);
      case 'lines': return wrap(h('textarea', { rows: '3', value: (value ?? []).join('\n'), oninput: (e: any) => put(e.target.value.split('\n')) }), true);
      case 'number': return wrap(input({ inputmode: 'numeric', maxlength: '9' }));
      case 'code': return id ? undefined : wrap(input({ autocapitalize: 'characters' }));
      case 'flag': return h('label', { class: 'check wide', 'data-key': f.key }, h('input', { type: 'checkbox', checked: value === true, onchange: (e: any) => put(e.target.checked) }), h('span', {}, t[f.label]));
      case 'pick': return wrap(h('select', { onchange: (e: any) => put(e.target.value) }, h('option', { value: '' }, '–'), options[f.from!].map(([v, l]: string[]) => h('option', { value: v, selected: v === value }, l))));
      case 'xyz': return wrap(spot(() => data[f.key], (v) => { data[f.key] = v; }), false, true);
      case 'depth': {
        const now = Array.isArray(value) ? [...value] : [value?.from, value?.to];
        const one = (i: number, label: string) => h('label', {}, h('span', {}, label), h('input', { inputmode: 'text', maxlength: '6', value: now[i] ? `-${now[i]}` : String(now[i] ?? ''), oninput: (e: any) => { now[i] = e.target.value.trim(); data[f.key] = [...now]; save(); } }));
        return wrap(h('div', { class: 'two' }, one(0, t.fFrom), one(1, t.fTo)), false, true);
      }
      case 'image': return wrap(shot(() => data[f.key], (v) => { data[f.key] = v; }), true, true);
      case 'steps': return wrap(steps(f), true, true);
      default: return wrap(input(), ['asks', 'reward'].includes(f.key));
    }
  }

  // Checks everything and returns only what changed
  function changes() {
    const out: Record<string, any> = {};
    let bad: Element | undefined;
    root!.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad'));
    let why = '';
    for (const f of form) {
      if (id && (f.key === 'id' || JSON.stringify(data[f.key]) === JSON.stringify(start[f.key]))) continue;
      try {
        const v = clean(f as any, data[f.key]);
        let was: any; try { was = id ? clean(f as any, start[f.key]) : undefined; } catch {}
        if (!id || JSON.stringify(v) !== JSON.stringify(was)) out[f.key] = v ?? null;
      } catch (e) { if (!(e instanceof Wrong)) throw e; const el = root!.querySelector(`[data-key="${f.key}"]`)!; el?.classList.add('bad'); bad ??= el; why ||= (e as any).why; }
    }
    if (bad) { say(why === 'links' ? t.eLinks : t.eCheck); (bad.querySelector('input, textarea, select') as HTMLElement)?.focus(); return; }
    if (!Object.keys(out).length) { say(t.eNothing); return; }
    return out;
  }

  // The name and picture that will be shown, looked up while the profile is written
  const card = h('div', { class: 'meet', role: 'status' });
  let found: any, wait = 0, member: { id: number; name: string } | null = null;
  // A collaborator proves once that the profile is theirs. From then on their changes go live without waiting (api/verify.js).
  const proof = h('div', { class: 'proof' });
  const ask = async (body?: any) => { try { const res = await fetch('/api/verify', body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: res.status, ...(await res.json()) }; } catch { return { status: 0 }; } };
  const act = (label: string, run: () => Promise<void>, cls = 'btn') => h('button', { type: 'button', class: cls, onclick: async (e: any) => { const b = e.currentTarget; b.disabled = true; await run(); b.disabled = false; } }, label);
  function prove() {
    fields.hidden = Boolean(member); card.hidden = Boolean(member);
    if (member) return proof.replaceChildren(h('p', { class: 'ok' }, t.tMe.replace('{n}', member.name)), h('div', { class: 'acts' }, act(t.tOut, async () => { await ask({ step: 'out' }); member = null; prove(); find(0); }, 'btn quiet')));
    if (!found?.trusted) return proof.replaceChildren();
    proof.replaceChildren(h('p', {}, t.tAsk), h('div', { class: 'acts' }, act(t.tStart, async () => {
      const id = found.id, c = await ask({ step: 'start', id }), note = h('p', { role: 'status' }); if (!c.ticket) return void proof.append(h('p', {}, t.eFailed));
      const words = h('code', {}, c.words), copy = act(t.copy, async () => { try { await navigator.clipboard.writeText(c.words); copy.textContent = t.copied; } catch { getSelection()?.selectAllChildren(words); } }, 'btn quiet');
      proof.replaceChildren(h('p', {}, t.tHow), h('p', { class: 'words' }, words, copy), h('div', { class: 'acts' }, act(t.tCheck, async () => {
        const a = await ask({ step: 'check', ticket: c.ticket }); if (a.who) { member = a.who; return prove(); }
        note.textContent = a.status === 409 ? t.tNo : a.status === 400 ? t.tOld : t.eFailed;
      }), h('a', { class: 'btn quiet', href: `https://www.roblox.com/users/${id}/profile`, target: '_blank', rel: 'noopener' }, t.tOpen)), note);
    })));
  }
  const draft = () => {
    const name = extra.nick.trim() || found?.name;
    card.replaceChildren(...(found === null ? [h('span', {}, t.cNoProfile)] : name ? [h('span', { class: 'avatar', style: '--f:44px' }, found?.picture ? h('img', { src: found.picture, alt: '' }) : [...name][0].toUpperCase()), h('span', {}, h('b', {}, name), h('small', {}, found?.name ? `@${found.name}` : ''))] : []));
  };
  function find(ms = 500) {
    clearTimeout(wait); const profile = extra.roblox?.trim(); found = undefined; prove();
    if (!profile || profile.length < 3) return draft();
    wait = window.setTimeout(async () => {
      let res: Response | undefined, ans: any; try { res = await fetch('/api/roblox', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profile }) }); ans = await res.json(); } catch {}
      if (extra.roblox?.trim() !== profile) return;
      found = res?.ok ? ans : res && [400, 404].includes(res.status) ? null : undefined; draft(); prove();
    }, ms);
  }
  let fields: HTMLElement = h('div');
  ask().then((a) => { member = a.who ?? null; prove(); });
  find(0);

  async function post(body: any, btn: HTMLButtonElement) {
    const label = btn.textContent; btn.disabled = true; btn.textContent = t.cSending; say('');
    let res: Response | undefined, ans: any = {};
    try { res = await fetch('/api/propose', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, id, ...body, nick: extra.nick, roblox: extra.roblox?.trim(), website: (root!.querySelector('[name=website]') as HTMLInputElement).value, seconds: (Date.now() - began) / 1e3 }) }); ans = await res.json(); } catch {}
    btn.disabled = false; btn.textContent = label;
    if (res?.ok && ans.ok) {
      forget(); try { localStorage.setItem('uw-nick', extra.nick); localStorage.setItem('uw-roblox', extra.roblox ?? ''); } catch {}
      const done = h('div', { class: 'sent', tabindex: '-1' }, h('p', {}, ans.live ? t.tLive : t.eSent), h('div', { class: 'acts' }, ans.url && h('a', { class: 'btn', href: ans.url, target: '_blank', rel: 'noopener' }, t.eSee), h('button', { type: 'button', class: 'btn quiet', onclick: () => open() }, t.cMore)));
      root!.replaceChildren(done); done.focus(); return;
    }
    if (ans.field) root!.querySelector(`[data-key="${ans.field}"]`)?.classList.add('bad');
    say(({ 'not-configured': t.eClosed, big: t.eBig, full: t.eFull, exists: t.eExists, links: t.eLinks, picture: t.eBadShot, profile: t.cNoProfile } as any)[ans.error] ?? (res?.status === 413 ? t.eBig : ans.field ? t.eCheck : t.eFailed));
  }
  // Keeps the message under the server's limit: smaller pictures first, then ask for fewer
  async function fit(out: Record<string, any>) {
    const found: { data: string }[] = []; JSON.stringify(out, (_, v) => (v?.data ? (found.push(v), undefined) : v));
    const size = () => found.reduce((n, p) => n + p.data.length * 0.75, 0);
    for (const [side, q] of [[1024, 0.75], [800, 0.65]]) if (size() > LIMITS.bytes) for (const p of found) p.data = (await shrink(await (await fetch(p.data)).blob(), side, q)).data;
    return found.length <= LIMITS.images && size() <= LIMITS.bytes;
  }

  function preview(out: Record<string, any>) {
    const v: any = { ...start, ...data, ...out }, name = v.name ?? v.id, label = (from: string, key: string) => options[from].find((o: string[]) => o[0] === key)?.[1];
    const coords = (p: any) => p && h('p', { class: 'coords-line' }, ['x', 'y', 'z'].map((k, i) => h('span', {}, h('b', {}, k), ` ${p[i]} `)));
    const facts = form.filter((f) => ['pick', 'number', 'depth'].includes(f.kind) || ['reward', 'needs'].includes(f.key)).map((f) => { const x = v[f.key]; if (!x) return; const d = Array.isArray(x) ? x : [x.from, x.to]; return h('div', {}, h('dt', {}, t[f.label]), h('dd', {}, f.kind === 'pick' ? label(f.from!, x) ?? x : f.kind === 'depth' ? d.filter((n: any) => n !== undefined).map((n: any) => (Number(n) ? `-${Math.abs(n)}` : '0')).join(' → ') : String(x))); });
    return h('div', { class: 'entry' },
      h('div', { class: 'card' }, v.img && h('div', { class: 'portrait photo' }, h('img', { src: src(v.img), alt: '' })), h('dl', { class: 'stats' }, facts), coords(v.xyz)),
      h('div', { class: 'prose' }, h('h2', { class: 'entry-name' }, name), ['asks', 'text', 'about', 'survive'].filter((k) => v[k]).map((k) => h('p', { class: 'lead' }, v[k])),
        v.tips?.length ? [h('h2', {}, t.goodToKnow), h('ul', {}, v.tips.filter((x: string) => x.trim()).map((x: string) => h('li', {}, x)))] : undefined,
        v.steps?.length ? [h('h2', {}, t.fSteps), h('ol', { class: 'steps' }, v.steps.map((s: Step) => h('li', {}, h('p', {}, s.text ?? ''), s.tip && h('p', { class: 'hint' }, s.tip), coords(s.xyz), s.img && h('img', { src: src(s.img), alt: '' }))))] : undefined));
  }

  function draw() {
    const go = (to: string) => { location.href = `${location.pathname}?type=${type}${to ? `&id=${to}` : ''}`; };
    const which = h('label', { class: 'which' }, h('span', {}, t.eWhich), h('select', { onchange: (e: any) => go(e.target.value) }, h('option', { value: '' }, t.eNew), Object.keys(entries).map((k) => h('option', { value: k, selected: k === id }, entries[k].name ?? (type === 'places' ? options.places.find((o: string[]) => o[0] === k)?.[1] : k) ?? k))));
    const kinds = h('div', { class: 'picks kinds' }, Object.entries(names).map(([k, l]) => h('a', { href: `?type=${k}`, 'aria-current': k === type ? 'true' : undefined }, l as string)));
    const show = h('div', { hidden: true });
    const body = h('form', { class: 'send editor', novalidate: true, onsubmit: async (e: Event) => { e.preventDefault(); const out = changes(); if (!out) return; if (!(await fit(out))) return say(t.eBig); post({ data: out, note: extra.note }, body.querySelector('[type=submit]')!); } },
      form.map(field),
      h('label', { class: 'wide' }, h('span', {}, t.eNote, h('em', {}, ` ${t.cOptional}`)), h('textarea', { rows: '2', maxlength: '1000', value: extra.note, oninput: (e: any) => { extra.note = e.target.value; save(); } })),
      h('fieldset', { class: 'wide me' }, h('legend', {}, t.cMe, h('em', {}, ` ${t.cOptional}`)), h('p', {}, t.cMeHelp),
        fields = h('div', { class: 'two' },
          h('label', {}, h('span', {}, t.cRoblox), h('input', { maxlength: '200', autocomplete: 'off', placeholder: 'https://www.roblox.com/users/…', value: extra.roblox ?? '', oninput: (e: any) => { extra.roblox = e.target.value; save(); find(); } })),
          h('label', {}, h('span', {}, t.cShow), h('input', { maxlength: '40', autocomplete: 'off', value: extra.nick, oninput: (e: any) => { extra.nick = e.target.value; save(); draft(); } }))),
        card, proof),
      h('label', { class: 'trap', 'aria-hidden': 'true' }, 'Website', h('input', { name: 'website', tabindex: '-1', autocomplete: 'off' })),
      h('p', { class: 'note wide' }, t.cPublic),
      h('div', { class: 'wide acts bar' }, h('button', { type: 'submit', class: 'btn' }, t.cSend), h('button', { type: 'button', class: 'btn quiet', onclick: () => { const out = changes(); if (!out) return; say(''); show.replaceChildren(preview(out), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'btn', onclick: () => { show.hidden = true; body.hidden = false; } }, t.eBack))); show.hidden = false; body.hidden = true; show.scrollIntoView({ block: 'start' }); scrollBy(0, -90); } }, t.ePreview), status)) as HTMLFormElement;
    const why = h('textarea', { rows: '2', maxlength: '1000', required: true, minlength: '5' }) as HTMLTextAreaElement;
    const drop = id && h('details', { class: 'drop' }, h('summary', {}, t.eDelete), h('form', { class: 'send', onsubmit: (e: any) => { e.preventDefault(); post({ action: 'delete', note: why.value }, e.target.querySelector('button')); } }, h('label', { class: 'wide' }, h('span', {}, t.eWhy), why), h('p', { class: 'wide acts' }, h('button', { type: 'submit', class: 'btn quiet' }, t.cSend))));
    fields.hidden = card.hidden = Boolean(member);
    root!.replaceChildren(kinds, which, ...(kept ? [h('p', { class: 'kept' }, t.eDraft, ' ', h('button', { type: 'button', class: 'btn quiet', onclick: () => { forget(); open(); } }, t.eDiscard))] : []), body, show, ...(drop ? [drop] : []));
  }
  draw();
  // Ctrl + V puts a screenshot in the step being written, or in a new step, or in the entry's picture
  document.addEventListener('paste', (e) => {
    const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/')); if (!file) return;
    e.preventDefault();
    const here = document.activeElement?.closest('.step-list li')?.querySelector('.shot-in') as any, list = root!.querySelector('.step-list') as any, box = root!.querySelector('.shot-in') as any;
    here && !here.querySelector('img') ? here.put(file) : list ? list.add(file) : box?.put(file);
  }, { signal });
}
document.addEventListener('astro:page-load', open);
