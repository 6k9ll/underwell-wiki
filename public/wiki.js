// Search, cards over links, page bar, lantern, minecart, depths, world map, creature viewer, races, level planner, collection, filters, codes and language.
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
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  // The found letters stand out. norm() can change the length of a word, so the original is compared letter by letter.
  function marked(text, q) {
    const out = document.createDocumentFragment(), flat = [...text].map(norm), at = q ? flat.join('').indexOf(q) : -1;
    if (at < 0) { out.append(text); return out; }
    let n = 0, a = -1, b = -1; flat.forEach((c, i) => { if (n <= at) a = i; n += c.length; if (b < 0 && n >= at + q.length) b = i + 1; });
    const ch = [...text]; out.append(ch.slice(0, a).join(''), make('mark', '', ch.slice(a, b).join('')), ch.slice(b).join('')); return out;
  }
  const RECENT = 'uw-recent';
  async function search() {
    const input = $('q'), box = $('results'), q = norm(input.value.trim());
    const rows = await load(input.dataset.lang);
    if (norm(input.value.trim()) !== q) return;
    const score = (r) => {
      const a = norm(r[0]), b = norm(r[1]);
      if (a === q || b === q) return 0;
      if (a.startsWith(q) || b.startsWith(q)) return 1;
      if (` ${a}`.includes(` ${q}`)) return 2;
      if (a.includes(q) || b.includes(q)) return 3;
      return q.length > 2 && (norm(r[6] ?? '').includes(q) || norm((r[5] ?? []).join(' ')).includes(q)) ? 4 : 9;
    };
    let groups;
    if (q) groups = [[null, rows.map((r) => [score(r), r]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 12).map((x) => x[1])]];
    else {
      const get = (href) => rows.find((r) => r[3] === href), base = `/${input.dataset.lang}/`;
      groups = [[box.dataset.recent, store.get(RECENT, []).map((x) => get(base + x)).filter(Boolean).slice(0, 4)], [box.dataset.popular, ['codes', 'ores', 'npcs', 'quests', 'races', 'guides'].map((x) => get(`${base}${x}/`))]];
    }
    let n = 0; box.replaceChildren(); box.scrollTop = 0;
    for (const [title, list] of groups) {
      if (title && list.length) box.append(make('li', 'label', title));
      for (const r of list) {
        const li = make('li'), a = make('a', n++ ? '' : 'on'), img = new Image(), main = make('span', 'hit'), name = make('b'), more = make('small', 'more');
        a.href = r[3]; img.src = r[4]; img.alt = ''; if (r[4].includes('icons')) img.className = 'ico';
        name.append(marked(r[0], q)); main.append(name);
        const text = r[6] ?? '', at = q && score(r) === 4 ? norm(text).indexOf(q) : -1;
        if (at >= 0) { const from = Math.max(0, text.lastIndexOf(' ', Math.max(0, at - 30))); more.append(marked((from ? '…' : '') + text.slice(from, at + 80).trim(), q)); }
        else more.textContent = r[5]?.join(', ') || (q ? text.slice(0, 90) : '');
        if (more.textContent) main.append(more);
        a.append(img, main, make('small', 'kind', r[2])); li.append(a); box.append(li);
      }
    }
    if (!n) box.append(make('li', 'none', box.dataset.none));
  }

  /* A card with the facts opens over any link to an entry */
  const path = (a) => (a.origin === location.origin ? a.pathname : '');
  let peekTimer = 0, peeked = null;
  function unpeek() { clearTimeout(peekTimer); peeked = null; $('peek')?.classList.remove('open'); }
  function peek(a) {
    if (a === peeked) return; unpeek();
    if (!a || !/^\/[a-z]{2}\/(ores|npcs|creatures|quests|races|sunwell|underwell)\/[^/]+\/$/.test(path(a)) || path(a) === location.pathname || a.closest('.pin, .crew, .rail, .cast, .beasts, .places, .orders, .pager, .panel .btn, .minimap')) return;
    peeked = a;
    peekTimer = setTimeout(async () => {
      const row = (await load(document.documentElement.lang)).find((r) => r[3] === path(a)), box = $('peek'); if (!row || peeked !== a || !a.isConnected) return;
      const img = new Image(), body = make('div'), facts = make('ul'); img.src = row[4]; img.alt = ''; img.className = /\/(cut|icons|races)\//.test(row[4]) ? 'whole' : '';
      row[5]?.forEach((f) => facts.append(make('li', '', f)));
      body.append(make('b', '', row[0]), make('small', '', row[2]), facts); if (row[6]) body.append(make('p', '', row[6].length > 130 ? `${row[6].slice(0, 127).replace(/\s+\S*$/, '')}…` : row[6]));
      box.replaceChildren(img, body);
      const r = a.getClientRects()[0], w = box.offsetWidth, h = box.offsetHeight, up = r.bottom + h + 14 > innerHeight && r.top > h + 14;
      box.style.left = `${Math.max(10, Math.min(innerWidth - w - 10, r.left))}px`; box.style.top = `${up ? r.top - h - 8 : r.bottom + 8}px`; box.classList.add('open');
    }, 180);
  }
  if (matchMedia('(hover: hover)').matches) document.addEventListener('pointerover', (e) => peek(e.target.closest?.('main a[href]')));
  document.addEventListener('focusin', (e) => { if (e.target.matches?.('main a[href]:focus-visible')) peek(e.target); });
  document.addEventListener('focusout', unpeek); addEventListener('scroll', unpeek, { passive: true });

  /* The first time a text names something with its own page, the name becomes a link to it */
  async function weave() {
    const article = $('article'); if (!article?.querySelector('.prose, .race, .key')) return;
    const lang = document.documentElement.lang, rows = await load(lang); if (!article.isConnected) return;
    const strict = /\/(npcs|races)\//, names = new Map();
    for (const r of rows) {
      if (!/\/(ores|npcs|creatures|races|sunwell|underwell)\/[^/]+\/$/.test(r[3]) || r[3] === location.pathname) continue;
      for (const n of [r[0], r[7]]) if (n?.length > 1) { const k = strict.test(r[3]) ? n : n.toLowerCase(); if (!names.has(k)) names.set(k, r[3]); }
    }
    const esc = [...names.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), wide = /ja|zh|ko/.test(lang);
    const re = new RegExp(wide ? `(${esc.join('|')})` : `(?<![\\p{L}\\p{N}])(${esc.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
    const used = new Set(all('a[href]', article).map(path));
    const walk = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, (n) => (n.parentElement.closest('a, button, h1, h2, h3, h4, summary, label, dt, .glance, .missing, .note, form, .best, .relics, .odds, .gear') || !n.parentElement.closest('.prose, .race, .key') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
    const nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
    for (const node of nodes) {
      const text = node.data, out = []; let last = 0;
      for (const m of text.matchAll(re)) {
        const href = names.get(m[0]) ?? names.get(m[0].toLowerCase()); if (!href || used.has(href) || (strict.test(href) && !names.has(m[0]))) continue;
        used.add(href); const a = make('a', 'in', m[0]); a.href = href; out.push(text.slice(last, m.index), a); last = m.index + m[0].length;
      }
      if (out.length) node.replaceWith(...out, text.slice(last));
    }
  }

  /* Short message at the bottom */
  let toastTimer;
  function toast(text) { const b = $('toast'); b.textContent = text; b.classList.add('open'); clearTimeout(toastTimer); toastTimer = setTimeout(() => b.classList.remove('open'), 1800); }

  /* The parts of the page: the bar marks the one being read and hides those filtered out */
  let parts = [];
  function measure() {
    const bar = $('tabs'); parts = []; if (!bar) return;
    for (const a of all('a', bar)) { const h = document.getElementById(decodeURIComponent(a.hash.slice(1))), on = Boolean(h?.getClientRects().length); a.parentElement.hidden = !on; if (on) parts.push([a, h]); }
    bar.hidden = parts.length < 2; mark();
  }
  function mark() {
    if (!parts.length) return;
    const end = scrollY + innerHeight > document.documentElement.scrollHeight - 4;
    let now = null; for (const [a, h] of parts) if (h.getBoundingClientRect().top < 170 || (end && h.getBoundingClientRect().top < innerHeight)) now = a;
    if (now?.getAttribute('aria-current')) return;
    parts.forEach(([a]) => a.removeAttribute('aria-current')); if (!now) return;
    now.setAttribute('aria-current', 'true'); const ul = now.closest('ul'); ul.scrollTo({ left: now.offsetLeft - ul.clientWidth / 2 + now.offsetWidth / 2, behavior: calm.matches ? 'instant' : 'smooth' });
  }

  /* What is at your depth */
  function depth(d) {
    const box = $('depths'), input = $('d-in'); if (!box) return;
    if (d !== undefined) input.value = d; d = +input.value;
    const text = d ? `-${d}` : '0'; $('d-out').textContent = text; input.setAttribute('aria-valuetext', text);
    all('[data-from]', box).forEach((el) => (el.hidden = !(+el.dataset.from <= d && d <= +el.dataset.to)));
    const jumps = all('[data-jump]', box), tier = jumps.filter((b) => +b.dataset.jump <= d).at(-1); jumps.forEach((b) => b.setAttribute('aria-pressed', b === tier));
    box.dataset.tier = jumps.indexOf(tier); all('[data-tier]', box).forEach((el) => (el.hidden = el.dataset.tier !== tier.dataset.jump));
    all('[data-has]', box).forEach((el) => (el.hidden = !el.querySelector('[data-from]:not([hidden])')));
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
    const d = shaft(), out = $('depth-out'), text = d === undefined ? '' : String(-Math.round(d / 5) * 5); if (out.textContent !== text) out.textContent = text;
  }
  const drive = (y) => { const b = $('track').getBoundingClientRect(), c = $('cart').offsetHeight; scrollTo({ top: Math.max(0, Math.min(1, (y - b.top - c / 2) / (b.height - c))) * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' }); };
  /* World map: the elevator goes down with you and the panel names the place you pass */
  let picked = 0, aimed = '';
  const inform = (id) => {
    all('#panel [data-info]').forEach((a) => (a.hidden = a.dataset.info !== id)); all('[data-pin]').forEach((a) => a.classList.toggle('on', a.dataset.pin === id));
    const band = $('band'), range = document.querySelector(`#panel [data-info="${id}"]`)?.dataset.range, bar = $('levels'); if (!band) return;
    band.hidden = !range; if (range) { const [a, b] = range.split('-'), max = +$('world').dataset.depthMax; band.style.top = `${(a / max) * 100}%`; band.style.height = `${((b - a) / max) * 100}%`; }
    for (const a of all('a', bar)) { const on = a.dataset.level === id; a.classList.toggle('on', on); if (on) bar.firstElementChild.scrollTo({ left: a.offsetLeft - bar.clientWidth / 2 + a.offsetWidth / 2, behavior: calm.matches ? 'instant' : 'smooth' }); }
  };
  const STOP = 80, BOTTOM = 812, WAY = [[312, 80], [312, 622], [338, 634], [362, 652], [392, 664], [384, 690], [352, 704], [330, 722], [330, 742], [344, 768], [330, 790], [342, 812]];
  function shaft() {
    const world = $('world'), lift = $('lift'); if (!lift) return;
    const map = world.querySelector('.map').getBoundingClientRect(), max = +world.dataset.depthMax, at = Math.max(0, Math.min(1, (innerHeight * 0.5 - map.top) / map.height));
    const label = $('now'), digger = $('digger'), scale = map.height / max, gloom = $('gloom');
    ease('lift', Math.min(at * max, BOTTOM) * scale, mover(lift, (v) => {
      // The elevator only reaches the first cave; from there a pickaxe follows the way dug down.
      const d = v / scale, digs = d > STOP, i = Math.max(1, WAY.findIndex((p) => p[1] >= d)), [a, b] = [WAY[i - 1], WAY[i]], x = digs ? (a[0] + ((b[0] - a[0]) * (d - a[1])) / (b[1] - a[1]) - WAY[0][0]) * scale : 0;
      lift.style.transform = `translate3d(0,${Math.min(d, STOP) * scale}px,0)`; digger.hidden = !digs; digger.style.transform = label.style.transform = `translate3d(${x}px,${v}px,0)`;
      const n = String(-Math.round(d / 5) * 5); if (label.textContent !== n) label.textContent = n;
    }), 0.14);
    ease('gloom', (at - 0.5) * map.height, mover(gloom, (v) => (gloom.style.transform = `translate3d(0,${v}px,0)`)), 0.14);
    if (map.top > innerHeight || map.bottom < 0) return $('panel').classList.remove('open');
    if (Math.abs(scrollY - picked) > 160) {
      picked = -1e4;
      const pins = all('.pin[data-from]', world), d = at * max, near = pins.reduce((a, b) => (Math.abs(b.dataset.from - d) < Math.abs(a.dataset.from - d) ? b : a));
      if (aimed) { if (Math.abs(document.querySelector(`.pin[data-pin="${aimed}"]`).dataset.from - d) > 12) return at * max; picked = scrollY; aimed = ''; return at * max; }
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
  for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, () => { gliding++; aimed = ''; }, { passive: true });

  /* A lantern on the track for every heading of the page */
  function stops() {
    const box = $('stops'), track = $('track'), max = document.documentElement.scrollHeight - innerHeight; if (!box) return;
    let prev = -1; const list = [];
    for (const h of max < 200 ? [] : all('main h2')) {
      const r = h.getBoundingClientRect(); if (!r.height || h.closest('.panel, .missing, .tabs, .lost')) continue;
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
      s.dataset.slot = next[i] ?? ''; s.classList.toggle('empty', !b); s.style.cssText = b ? b.style.cssText : '--q:#aab3b9';
      s.firstElementChild.classList.toggle('none', !b || b.classList.contains('none')); s.querySelector('img').src = b ? b.querySelector('img').src : '/img/icons/relic-unknown.webp';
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

  /* Lists of ores, people and creatures: by name, by button and by depth */
  let kind = '';
  function filter() {
    const q = norm($('f-text').value.trim()), slider = $('f-depth'), d = slider ? +slider.value : -5; let n = 0;
    if (slider) { const shown = d < 0 ? $('f-out').dataset.any : String(-d); $('f-out').textContent = shown; slider.setAttribute('aria-valuetext', shown); }
    for (const el of all('#grid [data-name], #table [data-name]')) {
      const ok = (!kind || (el.dataset.kind ?? '').split(' ').includes(kind)) && norm(el.dataset.name).includes(q) && (d < 0 || (+el.dataset.from <= d && d <= +el.dataset.to));
      el.hidden = !ok; n += ok;
    }
    all('[data-group]').forEach((s) => (s.hidden = !s.querySelector('li:not([hidden])')));
    $('f-none').hidden = n > 0; measure(); stops();
  }
  function sort(th) {
    const key = th.dataset.key, table = th.closest('table'), body = table.tBodies[0];
    const first = ['name', 'place', 'depth'].includes(key) ? 'ascending' : 'descending';
    const now = th.getAttribute('aria-sort'), dir = !now ? first : now === 'ascending' ? 'descending' : 'ascending';
    all('th', table).forEach((x) => x.removeAttribute('aria-sort')); th.setAttribute('aria-sort', dir);
    const v = (tr) => tr.dataset[key], s = dir === 'ascending' ? 1 : -1;
    body.append(...[...body.rows].sort((a, b) => s * (isNaN(v(a)) ? v(a).localeCompare(v(b), document.documentElement.lang) : v(a) - v(b))));
  }
  const press = (btn) => all('button', btn.parentElement).forEach((b) => b.setAttribute('aria-pressed', b === btn));
  function view(v) {
    const btn = document.querySelector(`[data-view=${v}]`); if (!btn) return;
    if ($('grid') && $('table')) { $('grid').hidden = v === 'table'; $('table').hidden = v !== 'table'; }
    all('[data-as]').forEach((x) => (x.hidden = x.dataset.as !== v)); // Lists of gear
    press(btn); store.set('uw-view', v); measure(); stops();
  }

  /* Fan art: votes, podiums and past winners. The page already has the pictures; api/vote.js only brings numbers. */
  let votes = null, mine = new Set(), signed = false;
  const art = { get data() { const el = $('fanart-data'); return el && JSON.parse(el.textContent); }, say(s = '') { const el = $('art-say'); if (el) el.textContent = s; } };
  function drawArt() {
    const d = art.data; if (!d) return; const ever = votes?.ever ?? {};
    all('[data-vote]').forEach((b) => { const on = mine.has(b.dataset.vote); b.setAttribute('aria-pressed', on); b.title = b.querySelector('span').textContent = on ? b.dataset.on : b.dataset.off; b.querySelector('b').textContent = votes ? ever[b.dataset.vote] ?? 0 : ''; });
    if ($('art-sign')) $('art-sign').hidden = signed || !votes; if ($('art-out')) $('art-out').hidden = !signed;
    if (!d.list.length || !votes) return;
    const top = (n = {}) => d.list.map((a, i) => ({ ...a, i, n: n[a.id] ?? 0 })).filter((a) => a.n).sort((a, b) => b.n - a.n || b.i - a.i).slice(0, 3); // Same votes: the older one first
    const spot = (a, i) => { const li = make('li', `n${i + 1}`), link = make('a', 'frame'), img = make('img'); link.href = a.href; img.src = a.img; img.alt = a.name; img.loading = 'lazy'; link.append(img); li.append(link, make('i', '', i + 1), make('b', '', a.name), make('small', '', a.by), make('em', '', fill(d.votes, { n: a.n }))); return li; };
    all('[data-podium]').forEach((ol) => { const list = top(ol.dataset.podium === 'ever' ? ever : votes.months[votes.now]); [...ol.children].forEach((li, i) => list[i] && li.replaceWith(spot(list[i], i))); if (list.length < 3) [...ol.children].forEach((li, i) => { if (!list[i] && !li.classList.contains('blank')) { const e = make('li', `n${i + 1} blank`), f = make('span', 'frame'), q = make('img'); q.src = '/img/icons/question.webp'; q.alt = ''; f.append(q); e.append(f, make('i', '', i + 1), make('b', '', d.empty)); li.replaceWith(e); } }); });
    const box = $('art-past'), past = Object.keys(votes.months).filter((m) => m < votes.now).sort().reverse().map((m) => [m, top(votes.months[m])]).filter(([, l]) => l.length);
    if (box) { box.hidden = !past.length; box.lastElementChild.replaceChildren(...past.map(([m, l]) => { const row = make('div', 'past-month'), ol = make('ol', 'podium-row'), h = make('h3', '', new Intl.DateTimeFormat(d.place, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-01`))); ol.append(...l.map(spot)); row.append(h, ol); return row; })); }
  }
  function sortArt(how) { const ul = $('gallery'); if (!ul) return; const n = (li) => votes?.ever[li.dataset.art] ?? 0; ul.append(...[...ul.children].sort((a, b) => (how === 'most' && n(b) - n(a)) || a.dataset.n - b.dataset.n)); }
  async function fanart() {
    if (!$('fanart')) return; const d = art.data, q = new URLSearchParams(location.search), back = q.get('discord');
    if ($('art-until')) { const now = new Date(), end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)); $('art-until').textContent = fill(d.until, { d: new Intl.DateTimeFormat(d.place, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(end) }); }
    if (back) history.replaceState(history.state, '', location.pathname);
    drawArt();
    try {
      const get = async (u) => { const r = await fetch(u); if (!r.ok) throw r; return r.json(); };
      const [n, me] = await Promise.all([get('/api/vote'), get('/api/vote?me=1')]); votes = n; signed = me.signed; mine = new Set(me.mine);
      for (const a of mine) if (!votes.ever[a]) { votes.ever[a] = 1; (votes.months[votes.now] ??= {})[a] ??= 1; } // The shared count can be a minute old
      drawArt();
      let want; try { want = sessionStorage.getItem('uw-vote'); sessionStorage.removeItem('uw-vote'); } catch {}
      if (back === 'ok' && want && signed && !mine.has(want)) vote(want); else if (back && back !== 'ok') art.say(d.fail);
    } catch { if (document.querySelector('[data-vote]')) art.say(d.closed); }
  }
  async function vote(id) {
    const d = art.data, on = !mine.has(id); if (!votes) return art.say(d.closed);
    if (!signed) { try { sessionStorage.setItem('uw-vote', id); } catch {} location.href = $('art-sign').href; return; }
    const was = [structuredClone(votes), new Set(mine)], month = (votes.months[votes.now] ??= {}); art.say();
    on ? mine.add(id) : mine.delete(id); for (const c of on ? [votes.ever, month] : [votes.ever]) c[id] = Math.max(0, (c[id] ?? 0) + (on ? 1 : -1)); drawArt(); // Shown at once and put right with the answer
    try {
      const r = await fetch('/api/vote', { method: 'POST', body: JSON.stringify({ art: id, on }) }), a = await r.json();
      if (r.ok) { votes = { now: a.now, ever: a.ever, months: a.months }; mine = new Set(a.mine); } else { [votes, mine] = was; if (r.status === 401) signed = false; art.say({ 'new-account': d.young, 'too-many': d.slow, 'not-configured': d.closed }[a.error] ?? d.fail); }
    } catch { [votes, mine] = was; art.say(d.fail); }
    drawArt();
  }

  /* Event countdown */
  const span = (n, unit, many) => (n === 1 ? new Intl.NumberFormat(document.documentElement.lang, { style: 'unit', unit, unitDisplay: 'long' }).format(1) : `${n} ${many}`);
  function count() {
    all('[data-until]').forEach((el) => {
      const h = Math.floor((new Date(el.dataset.until) - Date.now()) / 36e5), b = el.querySelector('b');
      if ('leaves' in el.dataset) el.hidden = h < 0; // The one at the top of every page
      if (h < 0 && el.dataset.over) { el.querySelector('span').textContent = el.dataset.over; b.textContent = ''; }
      else if (h >= 0) b.textContent = `${span(Math.floor(h / 24), 'day', el.dataset.days)} ${span(h % 24, 'hour', el.dataset.hours)}`;
    });
  }

  document.addEventListener('input', (e) => {
    if (e.target.id === 'q') search();
    if (e.target.id === 'f-text' || e.target.id === 'f-depth') filter();
    if (e.target.id === 'lvl') level();
    if (e.target.id === 'd-in') depth();
  });
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
    if ((e.key === '/' && !typing) || (e.key === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); openSearch(); }
    if (e.target.id === 'q' && ['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) {
      const links = all('#results a'), i = links.findIndex((a) => a.className === 'on'); if (!links.length) return;
      e.preventDefault();
      if (e.key === 'Enter') return links[i].click();
      links[i].className = ''; const next = links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length]; next.className = 'on'; next.scrollIntoView({ block: 'nearest' });
    }
    if (e.key === 'Escape') unpeek();
    if (e.key === 'Escape') document.body.classList.remove('nav-open');
  });
  document.addEventListener('pointerdown', (e) => { if (e.target.closest?.('#map.zoomed') && !e.target.closest('.zoom') && !e.button) drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x: view3.x, y: view3.y }; });
  document.addEventListener('dragstart', (e) => { if (e.target.closest?.('#map')) e.preventDefault(); });
  document.addEventListener('pointerdown', (e) => { const t = e.target.closest?.('#track'); if (!t) return; e.preventDefault();
    const stop = e.target.closest('.stop'); if (stop) return glide(+stop.dataset.at * (document.documentElement.scrollHeight - innerHeight));
    hold = true; t.classList.add('held'); t.setPointerCapture(e.pointerId); drive(e.clientY); });
  for (const up of ['pointerup', 'pointercancel']) document.addEventListener(up, () => { hold = false; $('track')?.classList.remove('held'); if (drag?.on) { $('map')?.classList.remove('held'); dragged = performance.now(); } drag = null; });
  addEventListener('resize', () => { stops(); measure(); place(view3, false); });
  document.addEventListener('pointermove', (e) => {
    if (hold) return drive(e.clientY);
    if (drag) {
      const dx = e.clientX - drag.px, dy = e.clientY - drag.py; if (!drag.on && Math.hypot(dx, dy) < 5) return;
      if (!drag.on) { drag.on = true; $('map').setPointerCapture(drag.id); $('map').classList.add('held'); }
      return place({ z: view3.z, x: drag.x + dx, y: drag.y + dy }, false);
    }
  });
  let tick; addEventListener('scroll', () => (tick ||= requestAnimationFrame(() => { tick = 0; ride(); mark(); })), { passive: true });
  document.addEventListener('click', async (e) => {
    let el0;
    const on = (sel) => e.target.closest(sel);
    if (performance.now() - dragged < 60 && on('#map') && !on('.zoom')) return e.preventDefault();
    if ((el0 = on('[data-lang]')?.dataset.lang)) { try { localStorage.setItem('lang', el0); } catch {} document.cookie = `lang=${el0};path=/;max-age=31536000;samesite=lax`; }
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
    if ((el = on('[data-jump]'))) depth(+el.dataset.jump);
    if ((el = on('[data-level]')) && !e.ctrlKey && !e.metaKey) {
      const pin = document.querySelector(`.pin[data-pin="${el.dataset.level}"]`), top = pin.getBoundingClientRect().top + scrollY - innerHeight / 2 + 15;
      e.preventDefault(); history.replaceState(history.state, '', el.hash); aimed = el.dataset.level; inform(aimed); if (innerWidth <= 900) $('panel').classList.add('open'); return glide(top);
    }
    if ((el = on('#tabs a')) && !e.ctrlKey && !e.metaKey) { const h = document.getElementById(decodeURIComponent(el.hash.slice(1))); if (h) { e.preventDefault(); history.replaceState(history.state, '', el.hash); glide(h.getBoundingClientRect().top + scrollY - 128); } }
    if ((el = on('#results a'))) { const k = el.pathname.split('/').slice(2).join('/'); store.set(RECENT, [k, ...store.get(RECENT, []).filter((x) => x !== k)].slice(0, 6)); $('search').close(); }
    if ((el = on('[data-beast]'))) choose(el, '[data-beast]', '.stage article');
    if ((el = on('[data-relic]'))) wear(el);
    if ((el = on('[data-race]'))) choose(el, '[data-race]', '[data-panel]');
    if ((el = on('th[data-key]'))) sort(el);
    if ((el = on('[data-vote]'))) vote(el.dataset.vote);
    if ((el = on('[data-artsort]'))) { press(el); sortArt(el.dataset.artsort); }
    if (on('#art-out')) fetch('/api/vote', { method: 'DELETE' }).then(() => fetch('/api/verify', { method: 'POST' })).then(() => { signed = false; mine.clear(); drawArt(); });
    if ((el = on('[data-view]'))) view(el.dataset.view);
    if ((el = on('.seg [data-kind]'))) { kind = el.dataset.kind; press(el); filter(); }
    if ((el = on('[data-found]'))) { const s = new Set(store.get(KEY, [])), k = el.dataset.found; s.has(k) ? s.delete(k) : s.add(k); store.set(KEY, [...s]); found(); }
    if ((el = on('[data-copy]'))) try { await navigator.clipboard.writeText(el.dataset.copy); if (el.dataset.toast) toast(`${el.dataset.toast}: ${el.dataset.copy}`); else { el.dataset.label ??= el.textContent; el.textContent = el.dataset.done; el.classList.add('done'); setTimeout(() => { el.textContent = el.dataset.label; el.classList.remove('done'); }, 1800); } } catch { getSelection().selectAllChildren(el.parentElement.querySelector('code') ?? el); }
  });

  /* Contribute form */
  let opened = 0;
  function form() {
    const f = $('send'); if (!f) return; opened = Date.now();
    const page = new URLSearchParams(location.search).get('page'); if (page && /^\/[\w\-/]*$/.test(page)) f.page.value = page;
    try { f.roblox.value = localStorage.getItem('uw-roblox') ?? ''; f.nick.value = localStorage.getItem('uw-nick') ?? ''; } catch {}
    who = undefined; meet(f, 0);
  }
  // Name and picture for the credits, looked up while the profile is written
  let who, meetTimer = 0;
  function greet(f) {
    const box = $('meet'), name = f.nick.value.trim() || who?.name; box.replaceChildren(); if (who === null) return box.append(make('span', '', box.dataset.none)); if (!name) return;
    const face = make('span', 'avatar', who?.picture ? undefined : [...name][0].toUpperCase()), text = make('span'); face.style.setProperty('--f', '44px');
    if (who?.picture) { const img = new Image(); img.src = who.picture; img.alt = ''; face.append(img); }
    text.append(make('b', '', name), make('small', '', who?.name ? `@${who.name}` : '')); box.append(face, text);
  }
  function meet(f, ms = 500) {
    clearTimeout(meetTimer); const profile = f.roblox.value.trim(); who = undefined; greet(f); if (profile.length < 3) return;
    meetTimer = setTimeout(async () => {
      let res, ans; try { res = await fetch('/api/roblox', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profile }) }); ans = await res.json(); } catch {}
      if (!f.isConnected || f.roblox.value.trim() !== profile) return;
      who = res?.ok ? ans : res && [400, 404].includes(res.status) ? null : undefined; greet(f);
    }, ms);
  }
  document.addEventListener('input', (e) => { const f = e.target.form; if (f?.id !== 'send') return; if (e.target.name === 'roblox') meet(f); if (e.target.name === 'nick') greet(f); });
  async function send(f) {
    const status = $('send-status'), btn = f.querySelector('[type=submit]'), d = Object.fromEntries(new FormData(f)), label = btn.textContent;
    if (d.details.trim().length < 10) { status.textContent = f.dataset.short; return f.details.focus(); }
    btn.disabled = true; btn.textContent = btn.dataset.busy; status.textContent = '';
    let ok = false;
    try { ok = (await fetch('/api/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, seconds: (Date.now() - opened) / 1e3 }) })).ok; } catch {}
    btn.disabled = false; btn.textContent = label;
    if (ok) { try { localStorage.setItem('uw-roblox', d.roblox); localStorage.setItem('uw-nick', d.nick); } catch {} f.hidden = true; $('sent').hidden = false; f.reset(); return $('sent').focus(); }
    status.textContent = f.dataset.fail;
  }
  document.addEventListener('submit', (e) => { if (e.target.id === 'send') { e.preventDefault(); send(e.target); } });

  function start() {
    kind = ''; document.body.classList.remove('nav-open');
    form(); found(); count(); level(); measure(); mark(); depth(); weave(); picked = -1e4; moving.clear(); view3 = { z: 1, x: 0, y: 0 }; ride(); lantern(); town(); fanart();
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
