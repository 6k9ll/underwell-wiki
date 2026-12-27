// Search, lantern, minecart, descent, world map, creature viewer, races, level planner, collection, filters, codes and language.
(() => {
  const $ = (id) => document.getElementById(id);
  const all = (sel, root = document) => [...root.querySelectorAll(sel)];
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').normalize('NFC');
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  /* Search */
  const cache = {};
  const load = (lang) => (cache[lang] ??= window.UW_INDEX ? Promise.resolve(window.UW_INDEX[lang]) : fetch(`/${lang}/search.json`).then((r) => r.json()));
  async function search() {
    const input = $('q'), box = $('results'), q = norm(input.value.trim());
    const rows = await load(input.dataset.lang);
    if (norm(input.value.trim()) !== q) return;
    const score = (r) => { const a = norm(r[0]), b = norm(r[1]); return a.startsWith(q) ? 0 : a.includes(q) ? 1 : b.includes(q) ? 2 : 9; };
    const hits = rows.map((r) => [score(r), r]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 8);
    box.replaceChildren(...hits.map(([, r], i) => {
      const li = document.createElement('li'), a = document.createElement('a'), img = new Image(), name = document.createElement('span'), s = document.createElement('small');
      a.href = r[3]; a.className = i ? '' : 'on'; img.src = r[4]; img.alt = ''; if (r[4].includes('icons')) img.className = 'ico';
      name.textContent = r[0]; s.textContent = r[2]; a.append(img, name, s); li.append(a); return li;
    }));
    if (!hits.length) { const li = document.createElement('li'); li.textContent = box.dataset.none; box.append(li); }
  }
  const openSearch = () => { const d = $('search'); if (!d.open) { d.showModal(); $('q').value = ''; search(); } };

  /* Everything that moves eases towards its target in one loop, which stops when nothing is left to move */
  const moving = new Map(); let running = 0;
  function ease(key, to, apply, speed = 0.16) {
    const m = moving.get(key);
    if (!m || calm.matches || !m.apply.el?.isConnected) { moving.set(key, { now: to, to, apply, speed }); apply(to); return; }
    m.to = to; m.apply = apply; if (!running) running = requestAnimationFrame(tickAll);
  }
  function tickAll() {
    let busy = false;
    for (const m of moving.values()) {
      const d = m.to - m.now; if (!d) continue;
      m.now = Math.abs(d) < 0.15 ? m.to : m.now + d * m.speed; busy ||= m.now !== m.to; m.apply(m.now);
    }
    running = busy ? requestAnimationFrame(tickAll) : 0;
  }
  const mover = (el, f) => Object.assign(f, { el });

  /* Lantern in the cover scene: follows the pointer */
  function lantern() {
    const hero = $('hero'), lamp = $('lamp'); if (!hero) return;
    const home = matchMedia('(max-width: 1000px)').matches ? [0.7, 0.3] : [0.68, 0.36]; let x = 0, y = 0;
    const paint = () => (lamp.style.transform = `translate3d(${x}px,${y}px,0)`);
    const go = (px, py) => { ease('lamp-x', px, mover(lamp, (v) => { x = v; paint(); }), 0.1); ease('lamp-y', py, mover(lamp, (v) => { y = v; paint(); }), 0.1); };
    const rest = () => go(hero.clientWidth * home[0], hero.clientHeight * home[1]);
    rest(); if (calm.matches) return;
    hero.addEventListener('pointermove', (e) => { const b = hero.getBoundingClientRect(); go(e.clientX - b.left, e.clientY - b.top); });
    hero.addEventListener('pointerleave', rest);
  }

  let hold = false;
  /* Minecart: follows the scroll on every page, and you can drag it */
  function ride() {
    const track = $('track'), max = document.documentElement.scrollHeight - innerHeight;
    if (!track) return;
    track.hidden = max < 200;
    const cart = $('cart'), rope = $('line'), pulley = $('wheel'), lamps = all('.stop', track), run = track.clientHeight - cart.offsetHeight;
    ease('cart', (max > 0 ? Math.min(1, scrollY / max) : 0) * run, mover(cart, (v) => {
      cart.style.transform = `translate3d(0,${v}px,0)`; rope.style.transform = `scaleY(${(v + 6) / track.clientHeight})`; pulley.style.transform = `rotate(${v * 2}deg)`;
      lamps.forEach((l) => l.classList.toggle('lit', +l.dataset.at * run <= v + 6));
    }), hold ? 0.4 : 0.2);
    const d = descent() ?? shaft(), out = $('depth-out'), text = d === undefined ? '' : String(-Math.round(d / 5) * 5); if (out.textContent !== text) out.textContent = text;
  }
  const drive = (y) => { const b = $('track').getBoundingClientRect(), c = $('cart').offsetHeight; scrollTo({ top: Math.max(0, Math.min(1, (y - b.top - c / 2) / (b.height - c))) * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' }); };
  // Depth at the middle of the screen on the home page
  function descent() {
    const box = $('descent'); if (!box) return;
    const layers = all('[data-depth]', box), max = +box.dataset.max, eye = innerHeight * 0.55;
    const tops = layers.map((l) => l.getBoundingClientRect().top), end = box.getBoundingClientRect().bottom;
    if (tops[0] > eye || end < 0) return;
    let n = 0;
    tops.forEach((y, i) => {
      if (y > eye) return;
      const from = +layers[i].dataset.depth, to = i + 1 < layers.length ? +layers[i + 1].dataset.depth : max, h = (tops[i + 1] ?? end) - y;
      n = from + (to - from) * Math.min(1, (eye - y) / h);
    });
    return n;
  }

  /* World map: the elevator goes down with you and the panel names the place you pass */
  let picked = 0;
  const inform = (id) => { all('#panel [data-info]').forEach((a) => (a.hidden = a.dataset.info !== id)); all('[data-pin]').forEach((a) => a.classList.toggle('on', a.dataset.pin === id)); };
  function shaft() {
    const world = $('world'), lift = $('lift'); if (!lift) return;
    const map = world.querySelector('.map').getBoundingClientRect(), max = +world.dataset.depthMax, at = Math.max(0, Math.min(1, (innerHeight * 0.5 - map.top) / map.height));
    const label = lift.firstElementChild, scale = map.height / max, gloom = $('gloom');
    ease('lift', Math.min(at * max, 604) * scale, mover(lift, (v) => { lift.style.transform = `translate3d(0,${v}px,0)`; const n = String(-Math.round(v / scale / 5) * 5); if (label.textContent !== n) label.textContent = n; }), 0.14);
    ease('gloom', (at - 0.5) * map.height, mover(gloom, (v) => (gloom.style.transform = `translate3d(0,${v}px,0)`)), 0.14);
    if (map.top > innerHeight || map.bottom < 0) return;
    if (Math.abs(scrollY - picked) > 160) {
      picked = -1e4;
      const pins = all('.pin[data-from]', world), d = at * max, near = pins.reduce((a, b) => (Math.abs(b.dataset.from - d) < Math.abs(a.dataset.from - d) ? b : a));
      if (!near.classList.contains('on')) inform(near.dataset.pin);
    }
    return at * max;
  }
  /* Town map: zoom, drag, and fly to a pin */
  let view3 = { z: 1, x: 0, y: 0 };
  function place(v, glide = true) {
    const c = $('canvas'), m = $('map'); if (!c) return;
    const z = Math.max(1, Math.min(4, v.z)), w = m.clientWidth, h = m.clientHeight, lim = (n, size) => Math.min(0, Math.max(size - size * z, n));
    view3 = { z, x: lim(v.x, w), y: lim(v.y, h) };
    c.classList.toggle('glide', glide); m.classList.toggle('near', z > 1.35); m.classList.toggle('zoomed', z > 1);
    c.style.transform = `translate3d(${view3.x}px,${view3.y}px,0) scale(${z})`; c.style.setProperty('--z', z);
  }
  function zoom(f) {
    const m = $('map'); if (!f) return place({ z: 1, x: 0, y: 0 });
    const w = m.clientWidth / 2, h = m.clientHeight / 2, z = Math.max(1, Math.min(4, view3.z * f)), k = z / view3.z;
    place({ z, x: w - (w - view3.x) * k, y: h - (h - view3.y) * k });
  }
  function fly(pin) {
    const m = $('map'), spot = pin.closest('.spot'); if (!document.querySelector('.world.sunwell') || !spot) return;
    const z = Math.max(view3.z, 1.8); place({ z, x: m.clientWidth / 2 - spot.offsetLeft * z, y: m.clientHeight / 2 - spot.offsetTop * z });
  }
  // The map opens on the town itself; the library is one button away
  function town() { if (document.querySelector('.world.sunwell')) { const m = $('map'), z = m.clientWidth > 640 ? 1.5 : 1.75; place({ z, x: m.clientWidth * (0.5 - 0.7 * z), y: m.clientHeight * (0.5 - 0.68 * z) }, false); inform('elevator'); } }
  let drag = null, dragged = -1e3;

  function openPin() {
    const id = location.hash.split(/[#~]/).pop(), pin = id && document.querySelector(`[data-pin="${CSS.escape(id)}"]`); if (!pin) return;
    pin.scrollIntoView({ block: 'center' }); picked = scrollY; inform(id); fly(pin);
  }

  /* One steady glide to a heading; the wheel or a finger stops it */
  let gliding = 0;
  function glide(to) {
    const from = scrollY, dist = to - from, time = Math.min(900, 320 + Math.abs(dist) * 0.18), t0 = performance.now(), id = ++gliding;
    if (calm.matches) return scrollTo({ top: to, behavior: 'instant' });
    const step = (t) => {
      if (id !== gliding) return;
      const k = Math.min(1, (t - t0) / time), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      scrollTo({ top: from + dist * e, behavior: 'instant' }); if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, () => gliding++, { passive: true });

  /* A lantern on the track for every heading of the page */
  function stops() {
    const box = $('stops'), track = $('track'), max = document.documentElement.scrollHeight - innerHeight; if (!box) return;
    let prev = -1; const list = [];
    for (const h of max < 200 ? [] : all('main h2')) {
      const r = h.getBoundingClientRect(); if (!r.height || h.closest('.panel, .missing, .onpage, .lost')) continue;
      const at = Math.min(1, Math.max(0, (r.top + scrollY - 90) / max)); if (at - prev < 0.05 || at > 0.985) continue;
      prev = at; const b = document.createElement('button'); b.className = 'stop'; b.tabIndex = -1; b.dataset.at = at; b.dataset.label = h.textContent; b.style.top = `calc(${at} * (100% - 24 * var(--u)) + 8 * var(--u))`; list.push(b);
    }
    box.replaceChildren(...list); moving.delete('cart'); ride();
  }

  /* Choose one of a set: creatures, races */
  function choose(btn, list, panels) {
    all(list).forEach((b) => b.setAttribute('aria-pressed', b === btn));
    all(panels).forEach((p) => (p.hidden = (p.dataset.panel ?? p.id.replace('beast-', '')) !== (btn.dataset.race ?? btn.dataset.beast)));
  }

  /* Relics: picking one wears it, two at most; picking a worn one takes it off */
  function wear(btn) {
    const id = btn.dataset.relic, slots = all('#relics [data-slot]'), worn = slots.map((s) => s.dataset.slot).filter(Boolean);
    const next = worn.includes(id) ? worn.filter((w) => w !== id) : [...worn, id].slice(-2);
    slots.forEach((s, i) => {
      const b = next[i] && document.querySelector(`[data-relic="${next[i]}"]`);
      s.dataset.slot = next[i] ?? ''; s.className = b ? b.className.replace('none', '').trim() : 'q-common empty';
      s.firstElementChild.classList.toggle('none', !b || b.classList.contains('none')); s.querySelector('img').src = b ? b.querySelector('img').src : '/img/icons/relic-unknown.webp'; s.querySelector('b').textContent = b ? b.querySelector('b').textContent : '\u2013';
    });
    all('[data-relic]').forEach((b) => b.setAttribute('aria-pressed', next.includes(b.dataset.relic)));
    all('[data-about]').forEach((a) => { a.hidden = !next.includes(a.dataset.about); a.style.order = next.indexOf(a.dataset.about); });
  }

  /* Level planner */
  function level() {
    const input = $('lvl'); if (!input) return;
    const n = +input.value; input.style.setProperty('--p', `${((n - 1) / 24) * 100}%`); $('lvl-out').textContent = fill($('lvl-out').dataset.tpl, { n });
    for (const k of ['pack', 'schematic', 'drill']) {
      const list = all(`[data-best=${k}]`), ok = list.filter((x) => +x.dataset.level <= n);
      list.forEach((x) => (x.hidden = x !== ok.at(-1)));
    }
    const rows = all('[data-unlock]'), next = rows.filter((r) => +r.dataset.unlock > n), at = next[0]?.dataset.unlock, out = $('lvl-next');
    rows.forEach((r) => (r.hidden = +r.dataset.unlock > n));
    out.textContent = at ? `${fill(out.dataset.tpl, { n: at })}: ${next.filter((r) => r.dataset.unlock === at).map((r) => `${r.querySelector('em').textContent} (${r.querySelector('span').textContent})`).join(', ')}` : out.dataset.none;
  }

  /* On this page */
  function contents() {
    const nav = $('onpage'), heads = all('#article h2'); if (!nav || heads.length < 2) return;
    nav.hidden = false;
    nav.querySelector('ul').replaceChildren(...heads.map((h) => { const li = document.createElement('li'), b = document.createElement('button'); b.textContent = h.textContent; b.onclick = () => glide(h.getBoundingClientRect().top + scrollY - 88); li.append(b); return li; }));
  }

  /* Collection */
  const KEY = 'uw-found';
  function found() {
    const have = new Set(store.get(KEY, []));
    all('[data-found]').forEach((b) => { const on = have.has(b.dataset.found); b.setAttribute('aria-pressed', on); b.textContent = on ? b.dataset.on : b.dataset.off; });
    all('[data-id]').forEach((el) => el.classList.toggle('has', have.has(el.dataset.id)));
    all('[data-tally]').forEach((el) => {
      const a = [...have].filter((k) => k.startsWith(el.dataset.tally + '/')).length, b = +el.dataset.total;
      el.textContent = fill(el.dataset.tpl, { a, b }); el.style.setProperty('--p', `${(a / b) * 100}%`);
    });
  }

  /* Ore list */
  let kind = '';
  function filter() {
    const q = norm($('f-text').value.trim()), d = +$('f-depth').value; let n = 0;
    const shown = d < 0 ? $('f-out').dataset.any : String(-d); $('f-out').textContent = shown; $('f-depth').setAttribute('aria-valuetext', shown);
    for (const el of all('#grid [data-from], #table [data-from]')) {
      const ok = (!kind || el.dataset.kind === kind) && norm(el.dataset.name).includes(q) && (d < 0 || (+el.dataset.from <= d && d <= +el.dataset.to));
      el.hidden = !ok; n += ok;
    }
    all('.tier').forEach((s) => (s.hidden = !s.querySelector('li:not([hidden])')));
    $('f-none').hidden = n > 0;
  }
  function sort(th) {
    const key = th.dataset.key, table = th.closest('table'), body = table.tBodies[0];
    const first = key === 'name' || key === 'depth' ? 'ascending' : 'descending';
    const now = th.getAttribute('aria-sort'), dir = !now ? first : now === 'ascending' ? 'descending' : 'ascending';
    all('th', table).forEach((x) => x.removeAttribute('aria-sort')); th.setAttribute('aria-sort', dir);
    const v = (tr) => tr.dataset[key], s = dir === 'ascending' ? 1 : -1;
    body.append(...[...body.rows].sort((a, b) => s * (key === 'name' ? v(a).localeCompare(v(b), document.documentElement.lang) : v(a) - v(b))));
  }
  const press = (btn) => all('button', btn.parentElement).forEach((b) => b.setAttribute('aria-pressed', b === btn));
  function view(v) {
    if (!$('grid')) return;
    $('grid').hidden = v === 'table'; $('table').hidden = v !== 'table';
    press(document.querySelector(`[data-view=${v}]`)); store.set('uw-view', v);
  }

  /* Event countdown */
  function count() {
    all('[data-until]').forEach((el) => {
      const h = Math.floor((new Date(el.dataset.until) - Date.now()) / 36e5), b = el.querySelector('b');
      if (h < 0) { el.querySelector('span').textContent = el.dataset.over; b.textContent = ''; }
      else b.textContent = `${Math.floor(h / 24)} ${el.dataset.days} ${h % 24} ${el.dataset.hours}`;
    });
  }

  document.addEventListener('input', (e) => {
    if (e.target.id === 'q') search();
    if (e.target.id === 'f-text' || e.target.id === 'f-depth') filter();
    if (e.target.id === 'lvl') level();
    if (e.target.id === 'p-text') { const q = norm(e.target.value.trim()); all('.cast li').forEach((li) => (li.hidden = !norm(li.dataset.name).includes(q))); all('.cast-group').forEach((g) => (g.hidden = !g.querySelector('li:not([hidden])'))); }
  });
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
    if ((e.key === '/' && !typing) || (e.key === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); openSearch(); }
    if (e.target.id === 'q' && ['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) {
      const links = all('#results a'), i = links.findIndex((a) => a.className === 'on'); if (!links.length) return;
      e.preventDefault();
      if (e.key === 'Enter') return links[i].click();
      links[i].className = ''; links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].className = 'on';
    }
    if (e.key === 'Escape') document.body.classList.remove('nav-open');
  });
  document.addEventListener('pointerdown', (e) => { if (e.target.closest?.('#map.zoomed') && !e.target.closest('.zoom') && !e.button) drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x: view3.x, y: view3.y }; });
  document.addEventListener('dragstart', (e) => { if (e.target.closest?.('#map')) e.preventDefault(); });
  document.addEventListener('pointerdown', (e) => { const t = e.target.closest?.('#track'); if (!t) return; e.preventDefault();
    const stop = e.target.closest('.stop'); if (stop) return glide(+stop.dataset.at * (document.documentElement.scrollHeight - innerHeight));
    hold = true; t.classList.add('held'); t.setPointerCapture(e.pointerId); drive(e.clientY); });
  for (const up of ['pointerup', 'pointercancel']) document.addEventListener(up, () => { hold = false; $('track')?.classList.remove('held'); if (drag?.on) { $('map')?.classList.remove('held'); dragged = performance.now(); } drag = null; });
  addEventListener('resize', () => { stops(); place(view3, false); });
  document.addEventListener('pointermove', (e) => {
    if (hold) return drive(e.clientY);
    if (drag) {
      const dx = e.clientX - drag.px, dy = e.clientY - drag.py; if (!drag.on && Math.hypot(dx, dy) < 5) return;
      if (!drag.on) { drag.on = true; $('map').setPointerCapture(drag.id); $('map').classList.add('held'); }
      return place({ z: view3.z, x: drag.x + dx, y: drag.y + dy }, false);
    }
    const box = e.target.closest?.('#descent'), torch = $('torch'); if (!box || calm.matches) return;
    const b = box.getBoundingClientRect(); torch.style.transform = `translate3d(${e.clientX - b.left}px,${e.clientY - b.top}px,0)`; torch.style.opacity = 1;
  });
  let tick; addEventListener('scroll', () => (tick ||= requestAnimationFrame(() => { tick = 0; ride(); })), { passive: true });
  document.addEventListener('click', async (e) => {
    let el0;
    const on = (sel) => e.target.closest(sel);
    if (performance.now() - dragged < 60 && on('#map') && !on('.zoom')) return e.preventDefault();
    if ((el0 = on('[data-lang]')?.dataset.lang)) try { localStorage.setItem('lang', el0); } catch {}
    if (on('[data-menu]')) document.body.classList.toggle('nav-open');
    if (on('[data-search]')) openSearch();
    if (e.target.id === 'search') e.target.close();
    let el;
    if ((el = on('[data-pin]')) && !e.ctrlKey && !e.metaKey) {
      // A second click on the same pin follows the link
      const id = el.dataset.pin, open = el.classList.contains('on') && $('panel').classList.contains('open');
      if (!open) { e.preventDefault(); picked = scrollY; inform(id); fly(el); $('panel').classList.add('open'); }
    }
    if ((el = on('[data-zoom]'))) zoom(+el.dataset.zoom);
    if (on('[data-again]')) { $('sent').hidden = true; $('send').hidden = false; opened = Date.now(); $('send').details.focus(); }
    if (on('[data-close]')) $('panel').classList.remove('open');
    if ((el = on('[data-layer]'))) { const off = el.getAttribute('aria-pressed') === 'true'; el.setAttribute('aria-pressed', !off); $('world').classList.toggle(`no-${el.dataset.layer}`, off); }
    if ((el = on('[data-beast]'))) choose(el, '[data-beast]', '.stage article');
    if ((el = on('[data-relic]'))) wear(el);
    if ((el = on('[data-race]'))) choose(el, '[data-race]', '[data-panel]');
    if ((el = on('th[data-key]'))) sort(el);
    if ((el = on('[data-view]'))) view(el.dataset.view);
    if ((el = on('.seg [data-kind]'))) { kind = el.dataset.kind; press(el); filter(); }
    if ((el = on('[data-found]'))) { const s = new Set(store.get(KEY, [])), k = el.dataset.found; s.has(k) ? s.delete(k) : s.add(k); store.set(KEY, [...s]); found(); }
    if ((el = on('[data-copy]'))) try { await navigator.clipboard.writeText(el.dataset.copy); el.textContent = el.dataset.done; } catch { getSelection().selectAllChildren(el.parentElement.querySelector('code')); }
  });

  /* Contribute form */
  let opened = 0;
  function form() {
    const f = $('send'); if (!f) return; opened = Date.now();
    const page = new URLSearchParams(location.search).get('page'); if (page && /^\/[\w\-/]*$/.test(page)) f.page.value = page;
  }
  async function send(f) {
    const status = $('send-status'), btn = f.querySelector('[type=submit]'), d = Object.fromEntries(new FormData(f)), label = btn.textContent;
    if (d.details.trim().length < 10) { status.textContent = f.dataset.short; return f.details.focus(); }
    btn.disabled = true; btn.textContent = btn.dataset.busy; status.textContent = '';
    let ok = false;
    try { ok = (await fetch('/api/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, seconds: (Date.now() - opened) / 1e3 }) })).ok; } catch {}
    btn.disabled = false; btn.textContent = label;
    if (ok) { f.hidden = true; $('sent').hidden = false; f.reset(); return $('sent').focus(); }
    const spot = ['x', 'y', 'z'].some((k) => d[k]) ? ['x', 'y', 'z'].map((k) => `${k} ${d[k] || '?'}`).join(', ') : '', a = $('send-github');
    const kinds = { missing: 'Missing information', wrong: 'Something is wrong', words: 'Translation', other: 'Something else' };
    a.href = `${f.dataset.repo}/issues/new?${new URLSearchParams({ template: 'info.yml', page: d.page, kind: kinds[d.kind], coords: spot, details: [d.details, d.link].filter(Boolean).join('\n\n').slice(0, 4000) })}`;
    a.hidden = false; status.textContent = f.dataset.fail; a.focus();
  }
  document.addEventListener('submit', (e) => { if (e.target.id === 'send') { e.preventDefault(); send(e.target); } });

  function start() {
    kind = ''; document.body.classList.remove('nav-open');
    form(); found(); count(); level(); contents(); picked = -1e4; moving.clear(); view3 = { z: 1, x: 0, y: 0 }; ride(); lantern(); town();
    view(store.get('uw-view', 'grid') === 'table' ? 'table' : 'grid');
    const now = document.querySelector('.rail [aria-current=page]') ?? document.querySelector('.rail [aria-current]'); if (now) { const r = $('rail'); r.scrollTop = window.UW_RAIL ?? store.get('uw-rail', 0); const b = now.getBoundingClientRect(); if (b.top < 60 || b.bottom > innerHeight - 40) r.scrollTop += b.top - innerHeight / 2; }
    openPin(); stops(); setTimeout(stops, 900);
  }
  addEventListener('pagehide', () => store.set('uw-rail', $('rail').scrollTop));
  document.addEventListener('uw:page', start);
  // Astro swaps the page without a reload
  document.addEventListener('astro:before-swap', () => { window.UW_RAIL = $('rail').scrollTop; });
  document.addEventListener('astro:after-swap', start);
  start(); setInterval(count, 6e4);
})();
