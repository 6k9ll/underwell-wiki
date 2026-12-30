// Everything people can add, change or remove from the wiki. The workshop (src/lib/workshop) draws these fields and
// api/propose.js checks them again before saving, so a field added here works in both. Labels are keys of src/i18n/en.json.
// group: main, where, stats or more. when: only for these kinds of the entry. from: list of options (LISTS or a type of entry).
const name = { key: 'name', kind: 'line', label: 'fName', required: true, max: 60 };
const order = { key: 'order', kind: 'order', label: 'wAfterOf', group: 'more' };
const xyz = { key: 'xyz', kind: 'xyz', label: 'coords', group: 'where' };
const rough = { key: 'rough', kind: 'flag', label: 'fRough', group: 'where' };
const pin = { key: 'at', kind: 'pin', label: 'wPin', group: 'where' };
const left = { key: 'left', kind: 'flag', label: 'fLeft', group: 'where' };
const players = { key: 'players', kind: 'flag', label: 'fromPlayers', group: 'more' };
const tips = { key: 'tips', kind: 'lines', label: 'goodToKnow', max: 300, items: 15 };
const world = { key: 'half', kind: 'pick', label: 'world', from: 'worlds', required: true, group: 'where' };
const about = (key, label) => ({ key, kind: 'text', label, required: true, max: 900 });
const line = (key, label, max = 200, more = {}) => ({ key, kind: 'line', label, max, ...more });
const count = (key, label, max = 1e7, more = {}) => ({ key, kind: 'number', label, max, group: 'stats', ...more });
const pick = (key, label, from, more = {}) => ({ key, kind: 'pick', label, from, ...more });
const many = (key, label, from, more = {}) => ({ key, kind: 'many', label, from, items: 30, ...more });
const image = (key = 'img', label = 'picture', more = {}) => ({ key, kind: 'image', label, ...more });
const shots = { key: 'shots', kind: 'list', label: 'fShots', group: 'more', items: 20, of: [image('img', 'picture', { required: true }), line('text', 'fCaption', 200, { required: true })] };

export const FORMS = {
  quests: [
    name, pick('npc', 'fNpc', 'npcs', { required: true }), line('asks', 'fAsks', 200, { required: true }), line('needs', 'fNeeds'),
    { key: 'steps', kind: 'list', label: 'fSteps', step: true, items: 60, of: [{ key: 'text', kind: 'text', label: 'eWhat', required: true, max: 900 }, image(), { ...xyz, group: undefined }, line('tip', 'eTip', 300)] },
    tips, count('level', 'fLevel', 999), count('coins', 'fCoins'), count('xp', 'xp'), line('reward', 'fReward', 160, { group: 'stats' }),
    many('with', 'fWith', 'npcs', { group: 'more' }), pick('race', 'fRace', 'races', { group: 'more' }), count('tier', 'fTier', 4, { min: 1, group: 'more' }), players, order,
  ],
  npcs: [
    name, image('img', 'portrait', { square: true }), about('text', 'fText'), tips, world, pick('place', 'fPlace', 'places', { group: 'where' }), xyz, rough, pin, left,
    { key: 'also', kind: 'list', label: 'fAlso', group: 'where', items: 8, of: [pick('place', 'fPlace', 'places', { required: true }), { ...xyz, group: undefined }, { ...rough, group: undefined }] },
    { key: 'visitor', kind: 'flag', label: 'comesAndGoes', group: 'where' },
    { key: 'talk', kind: 'list', label: 'talk', group: 'more', items: 30, of: [line('ask', 'fAsk', 200, { required: true }), { key: 'says', kind: 'text', label: 'fSays', required: true, max: 700 }] },
    many('sells', 'sells', 'sells', { group: 'more' }), { key: 'shop', kind: 'flag', label: 'sellsThings', group: 'more' }, line('levels', 'fLevels', 60, { hints: 'whos', group: 'more' }), pick('page', 'fPage', 'sections', { group: 'more' }), shots, players, order,
  ],
  places: [
    { ...name, required: false, unless: 'zone' }, image(), about('text', 'fText'), line('reach', 'reach', 300), tips, world, pick('zone', 'fZone', 'zones', { group: 'where' }), { key: 'depth', kind: 'depth', label: 'depth', group: 'where' }, xyz, rough, pin, left,
    many('beasts', 'fBeasts', 'creatures', { group: 'more' }),
    { key: 'stations', kind: 'list', label: 'fStations', group: 'more', items: 12, of: [line('name', 'name', 60, { required: true }), image('img', 'picture', { required: true }), line('text', 'fText', 300, { required: true }), { key: 'to', kind: 'path', label: 'fLeads', required: true, max: 80 }] },
    shots, players, order,
  ],
  creatures: [name, image('img', 'picture', { square: true }), about('about', 'fAbout'), about('survive', 'survive'), many('zones', 'foundIn', 'zones', { group: 'where' }), pick('effect', 'effect', 'effects', { group: 'more' }), order],
  ores: [
    name, pick('kind', 'type', 'kinds', { required: true }), pick('rarity', 'rarity', 'oreRarities'), image('img', 'picture', { square: true }),
    { key: 'depth', kind: 'depth', label: 'depth', required: true, object: true, group: 'where' }, many('zones', 'foundIn', 'zones', { group: 'where' }), pick('form', 'form', 'forms', { group: 'where' }),
    count('toughness', 'toughness'), count('xp', 'xp'), count('price', 'price'), many('breaksWith', 'fBreaks', 'items', { exact: 2, group: 'stats' }),
    { key: 'drops', kind: 'set', label: 'drops', group: 'stats', of: [pick('item', 'fItem', 'items', { required: true }), line('qty', 'fQty', 9, { required: true, like: /^\d+(-\d+)?$/ })] },
    { key: 'refine', kind: 'set', label: 'fRefine', group: 'stats', of: [pick('by', 'fBy', 'ways', { required: true }), pick('into', 'becomes', 'items', { required: true }), count('needs', 'fPieces', 99, { min: 1, required: true })] },
    { key: 'head', kind: 'set', label: 'head', group: 'more', of: [count('tier', 'tier', 99, { required: true }), count('power', 'power', 9999, { required: true })] },
    count('handle', 'fHandle', 9, { dec: true, group: 'more' }), count('fuel', 'fFuel', 9999, { group: 'more' }), pick('material', 'material', 'items', { group: 'more' }), order,
  ],
  races: [
    name, pick('rarity', 'rarity', 'rarities', { required: true }), line('odds', 'odds', 40, { required: true }), line('use', 'fUse', 200, { required: true }), image('icon', 'fIcon', { required: true, square: true, clear: true }),
    { key: 'gives', kind: 'lines', label: 'gives', max: 250, items: 12, keep: true }, { key: 'costs', kind: 'lines', label: 'costs', max: 250, items: 12, keep: true }, { key: 'tiers', kind: 'lines', label: 'tiers', max: 250, items: 4, exact: 4, keep: true },
    pick('source', 'fSource', 'sources', { required: true, group: 'more' }), order,
  ],
  gear: [
    pick('kind', 'type', 'gearKinds', { required: true }), name, pick('rarity', 'rarity', 'rarities'), image('img', 'picture', { square: true, clear: true }), line('note', 'fNote', 200), line('about', 'fDesc', 300),
    count('level', 'fLevel', 999), count('price', 'fPrice'), count('trade', 'fTrade', 1e7, { when: ['hold', 'outfit', 'helmet', 'shipitem', 'eventitem', 'consumable', 'lantern', 'eventlantern'] }), count('ginger', 'fGinger', 1e6, { when: ['eventpick', 'eventpack', 'eventitem', 'eventlantern', 'outfit', 'helmet', 'lantern', 'relic', 'consumable'] }), count('carry', 'fCarry', 1e5, { when: ['pack', 'packbox', 'eventpack'] }),
    count('robux', 'fRobux', 1e6, { when: ['pass', 'potion', 'consumable', 'card'] }), line('cost', 'fCost', 60), count('damage', 'fDamage', 1e5, { when: ['schematic', 'pickbox', 'hold', 'burlpick', 'eventpick'] }), count('cap', 'fCap', 1e5, { dec: true, when: ['schematic', 'pickbox', 'hold', 'burlpick', 'eventpick'] }), count('extra', 'fExtra', 999, { when: ['schematic', 'pickbox', 'hold', 'burlpick', 'eventpick'] }), count('chance', 'fChance', 100, { dec: true, when: ['pickbox', 'packbox'], must: true }),
    // How to get it: who has it, where (the place of that person unless it is another), and the event or quest it belongs to
    line('from', 'gFrom', 60, { hints: 'sources2' }), pick('place', 'gPlace', 'places'), line('event', 'gEvent', 60, { hints: 'events' }), pick('quest', 'gQuest', 'quests'), { key: 'color', kind: 'color', label: 'fColor', group: 'more', when: ['relic'] }, order,
  ],
  unlocks: [count('level', 'fLevel', 999, { required: true, min: 1, group: undefined }), line('who', 'fWho', 60, { required: true, hints: 'whos' }), line('what', 'fWhat', 200, { required: true })],
  codes: [{ key: 'id', kind: 'code', label: 'fCode', required: true, max: 30 }, line('reward', 'reward', 120, { required: true }), { key: 'active', kind: 'flag', label: 'fActive', on: true }],
  arts: [line('name', 'vTitle', 60, { required: true }), line('by', 'vArtist', 40, { required: true }), image('img', 'picture', { required: true }), line('about', 'fDesc', 300)],
  items: [line('name', 'name', 60, { required: true }), image('img', 'picture', { square: true, clear: true })],
  pages: [{ key: 'body', kind: 'blocks', label: 'tTexts', required: true, items: 200, max: 1500 }],
};
export const TYPES = Object.keys(FORMS);
// Texts of these sections are read line by line by their page, so they are not edited here. A page cannot be added or removed either.
export const FIXED_PAGES = ['credits'];
export const LANGS = ['es', 'pt', 'tr', 'fr', 'de', 'it', 'pl', 'ru', 'id', 'vi', 'ja', 'ko', 'zh'];
export const fileOf = (type, id) => (type === 'pages' ? `src/content/pages/en/${id}.md` : type === 'words' ? `src/i18n/data/${id}.json` : `src/data/${type}/${id}.yaml`);

export const LISTS = {
  worlds: ['sunwell', 'underwell'], kinds: ['ore', 'gem', 'ground', 'unknown'], rarities: ['common', 'uncommon', 'rare', 'rare-plus', 'epic', 'epic-plus', 'legendary', 'mythic', 'secret'],
  oreRarities: ['everywhere', 'soft', 'common', 'uncommon', 'rare', 'very-rare', 'legendary'], forms: ['veins', 'pockets'], ways: ['smelt', 'cut'], sources: ['game', 'players'],
  zones: ['near-top', 'first-cave', 'geodes', 'lush-caves', 'red-band', 'red-band-crystals', 'worms-nest', 'second-cave', 'great-canyon', 'gloom-keep', 'third-cave', 'deep-reaches', 'lower-caves', 'valley', 'halls', 'limestone', 'granite', 'everywhere'],
  effects: ['grabs', 'hallucinations', 'slams', 'traps', 'venom', 'sanity', 'spills', 'half-health', 'death', 'hunts'],
  gearKinds: ['pack', 'schematic', 'drill', 'pickbox', 'packbox', 'relic', 'card', 'helmet', 'outfit', 'alter', 'hold', 'item', 'shipitem', 'eventitem', 'consumable', 'lantern', 'eventlantern', 'burlpick', 'eventpick', 'eventpack', 'pass', 'potion'],
  sells: ['pack', 'schematic', 'drill', 'lantern', 'eventlantern', 'item', 'shipitem', 'eventitem', 'consumable', 'helmet', 'outfit', 'alter', 'hold', 'burlpick', 'eventpick', 'eventpack', 'relic', 'from:The Eclipsed', 'from:Circus'],
  sections: ['backpacks', 'clans', 'codes', 'creatures', 'drill', 'events', 'fanart', 'faq', 'guides', 'helmets', 'outfits', 'items', 'jobs', 'lanterns', 'money', 'npcs', 'ores', 'pickaxes', 'quests', 'races', 'relics', 'sanity', 'shop'],
};
export const LIMITS = { images: 80, changes: 80, bytes: 3_000_000 };

export class Wrong extends Error { constructor(key, why) { super(why); this.key = key; this.why = why; } }
export const empty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
const LINK = /https?:|www\.|\b[\w-]+\.(?:com|net|org|gg|io|xyz|ru|me)\b/i;

function words(v, f, lines) {
  if (typeof v !== 'string') throw new Wrong(f.key, 'format');
  const s = v.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(lines ? /[^\S\n]+/g : /\s+/g, ' ').trim();
  if (s.length > f.max) throw new Wrong(f.key, 'long');
  if (LINK.test(s)) throw new Wrong(f.key, 'links');
  return s;
}
function number(v, f, max = f.max, min = f.min ?? 0) {
  const n = Number(typeof v === 'string' ? v.replace(',', '.') : v);
  if (!(f.dec ? Number.isFinite(n) : Number.isInteger(n)) || n < min || n > max) throw new Wrong(f.key, 'number');
  return f.dec ? Math.round(n * 1000) / 1000 : n;
}
function point(v, f, size = 3) {
  if (!Array.isArray(v) || v.length !== size || v.some((n) => empty(n))) throw new Wrong(f.key, 'coords');
  return v.map((n) => number(n, { key: f.key }, 99999, -99999));
}
// A picture is an address on the wiki, one that has just been uploaded ({ up }, sealed by api/picture.js) or, only in the browser, { data }.
function picture(v, f) {
  if (typeof v === 'string' && /^\/img\/[\w\-/]{1,110}\.(?:webp|png|jpe?g)$/.test(v)) return v;
  if (typeof v?.up === 'string' && v.up.length < 600) return { up: v.up };
  if (typeof v?.data === 'string' && /^data:image\/(webp|jpeg|png);base64,/.test(v.data)) return { data: v.data };
  throw new Wrong(f.key, 'picture');
}
const chosen = (v, f) => { if (typeof v !== 'string' || !/^[\w:. '~-]{1,60}$/.test(v) || (LISTS[f.from] && !LISTS[f.from].includes(v)) || (!LISTS[f.from] && !/^~?[\w-]+$/.test(v))) throw new Wrong(f.key, 'format'); return v; };
const flat = (v, f) => words(v, f, true).replace(/\s*\n\s*/g, ' ');
const object = (v, f) => { const out = {}; for (const x of f.of) { let y; try { y = clean(x, v?.[x.key]); } catch (e) { if (e instanceof Wrong) throw new Wrong(f.key, e.why); throw e; } if (y !== undefined) out[x.key] = y; } return out; };
const blank = (f, v) => f.of.every((x) => (x.kind === 'flag' ? !v?.[x.key] : ['xyz', 'pin'].includes(x.kind) ? !v?.[x.key]?.some?.((n) => !empty(n)) : empty(typeof v?.[x.key] === 'string' ? v[x.key].trim() : v?.[x.key])));

function block(b, f) {
  const say = (s) => { const x = words(s ?? '', f).replace(/[<>|]/g, ' ').trim(); if (/\]\(|^#|^!\[/.test(x)) throw new Wrong(f.key, 'format'); return x; }, gap = typeof b.gap === 'boolean' ? { gap: b.gap } : {};
  switch (b?.kind) {
    case 'p': case 'h': { const text = say(b.text).replace(/^(- |\d+\. )/, ''); return text && { kind: b.kind, text, ...gap }; }
    case 'ul': case 'ol': { const items = (Array.isArray(b.items) ? b.items : []).slice(0, 100).map(say).filter(Boolean); return items.length && { kind: b.kind, items, ...gap }; }
    case 'img': return !empty(b.img) && { kind: 'img', img: picture(b.img, f), text: say(b.text).replace(/[[\]]/g, ''), ...gap };
    case 'table': {
      const rows = (Array.isArray(b.rows) ? b.rows : []).slice(0, 100).map((r) => (Array.isArray(r) ? r : []).slice(0, 10).map(say)), wide = Math.max(0, ...rows.map((r) => r.length));
      const full = rows.filter((r, i) => i === 0 || r.some(Boolean)).map((r) => Array.from({ length: wide }, (_, i) => r[i] ?? ''));
      return wide && full.length > 1 && full.flat().some(Boolean) && { kind: 'table', rows: full, ...gap };
    }
    default: throw new Wrong(f.key, 'format');
  }
}

/** Checks one field and returns the value to save, or undefined when it is empty. */
export function clean(f, v) {
  if (f.kind === 'flag') return v === true ? true : f.on ? false : undefined;
  if (f.kind === 'lines') v = (Array.isArray(v) ? v : []).filter((s) => typeof s === 'string' && s.trim());
  if (f.kind === 'list') v = (Array.isArray(v) ? v : []).filter((x) => x && typeof x === 'object' && !blank(f, x));
  if (f.kind === 'set' && (!v || typeof v !== 'object' || blank(f, v))) v = undefined;
  if (['xyz', 'depth', 'pin'].includes(f.kind) && Array.isArray(v) && v.every(empty)) v = undefined;
  if (typeof v === 'string' && !v.trim()) v = undefined;
  if (f.keep && empty(v)) return []; // Lists that a race must have, even when they are empty
  if (empty(v)) { if (f.required) throw new Wrong(f.key, 'required'); return undefined; }
  switch (f.kind) {
    case 'line': { const s = words(v, f); if (f.like && !f.like.test(s)) throw new Wrong(f.key, 'format'); return s; }
    case 'text': return flat(v, f);
    case 'path': { const s = words(v, f).replace(/^\/|\/$/g, ''); if (!/^[a-z-]+(\/[\w-]+)?$/.test(s)) throw new Wrong(f.key, 'format'); return s; }
    case 'color': if (!/^#[0-9a-f]{6}$/i.test(v)) throw new Wrong(f.key, 'format'); return v.toLowerCase();
    case 'code': { const s = words(v, f).replace(/\s/g, '').toUpperCase(); if (!/^[A-Z0-9_-]+$/.test(s)) throw new Wrong(f.key, 'format'); return s; }
    case 'number': return number(v, f);
    case 'order': return number(v, { key: f.key, dec: true }, 1e5, -1e5);
    case 'pick': return chosen(v, f);
    case 'many': { const a = [...new Set((Array.isArray(v) ? v : [v]).map((x) => chosen(x, f)))]; if (a.length > f.items || (f.exact && a.length !== f.exact)) throw new Wrong(f.key, 'long'); return a; }
    case 'xyz': return point(v, f);
    case 'pin': return point(v, f, 2);
    case 'depth': {
      const d = (Array.isArray(v) ? v : [v.from, v.to]).map((n) => (empty(n) ? undefined : number(Math.abs(Number(n)), f, 9999)));
      if (d[0] === undefined || (d[1] !== undefined && d[1] < d[0])) throw new Wrong(f.key, 'number');
      return f.object ? { from: d[0], ...(d[1] ? { to: d[1] } : {}) } : d.filter((n) => n !== undefined);
    }
    case 'lines': if (v.length > f.items || (f.exact && v.length !== f.exact)) throw new Wrong(f.key, 'long'); return v.map((s) => words(s, f));
    case 'image': return picture(v, f);
    case 'set': return object(v, f);
    case 'list': if (v.length > f.items) throw new Wrong(f.key, 'long'); return v.map((x) => object(x, f));
    case 'blocks': { if (!Array.isArray(v) || v.length > f.items) throw new Wrong(f.key, 'long'); const out = v.map((b) => block(b, f)).filter(Boolean); if (!out.length) throw new Wrong(f.key, 'required'); return out; }
  }
}
/** Rules that need the whole entry: a place without a zone needs a name, a box needs its chance. Returns the key that is missing. */
export function lacks(type, d) {
  for (const f of FORMS[type]) if (empty(d[f.key]) && ((f.unless && empty(d[f.unless])) || (f.must && f.when.includes(d.kind)))) return f.key;
}
export const slug = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
/** Id of a new entry, from what was written in it. */
export const newId = (type, d) => (type === 'arts' ? `${slug(d.name ?? '') || 'art'}-${Date.now().toString(36).slice(-5)}` : type === 'codes' ? d.id : type === 'unlocks' ? slug(`${d.who} ${d.level} ${d.what}`) : type === 'gear' ? slug(`${d.kind} ${d.name}`) : type === 'places' && !d.name ? d.zone : slug(d.name ?? '')) ?? '';

// Follows every reference to another entry: fn(type, id) returns the new value, or undefined to take it out.
export function refs(type, data, fn) {
  const walk = (fields, d) => {
    for (const f of fields) {
      const v = d[f.key]; if (empty(v)) continue;
      if (f.kind === 'pick' && !LISTS[f.from]) d[f.key] = fn(f.from, v, f);
      if (f.kind === 'many' && !LISTS[f.from]) d[f.key] = v.map((x) => fn(f.from, x, f)).filter((x) => x !== undefined);
      if (f.kind === 'set') walk(f.of, v);
      if (f.kind === 'list') v.forEach((x) => walk(f.of, x));
    }
  };
  walk(FORMS[type], data); return data;
}
/** Entries that point to this one: [[type, id, required]]. all is { type: { id: data } }. */
export function usedBy(type, id, all) {
  const out = [];
  for (const [t, list] of Object.entries(all)) if (FORMS[t]) for (const [i, d] of Object.entries(list)) { let hit = false, hard = false; refs(t, structuredClone(d), (a, b, f) => { if (a === type && b === id) { hit = true; hard ||= Boolean(f.required); } return b; }); if (hit) out.push([t, i, hard]); }
  return out;
}
/** Every picture of an entry: fn(value, field) returns what to put in its place. */
export async function pictures(type, data, fn) {
  const walk = async (fields, d) => {
    for (const f of fields) {
      const v = d[f.key]; if (empty(v)) continue;
      if (f.kind === 'image') d[f.key] = await fn(v, f);
      if (f.kind === 'set') await walk(f.of, v);
      if (f.kind === 'list') for (const x of v) await walk(f.of, x);
      if (f.kind === 'blocks') for (const b of v) if (b.kind === 'img') b.img = await fn(b.img, f);
    }
  };
  await walk(FORMS[type], data); return data;
}
