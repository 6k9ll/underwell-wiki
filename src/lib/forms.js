// What people can add or fix from the wiki. The form (src/lib/editor.ts) draws these fields and api/propose.js
// checks them again before saving, so a field added here works in both. Labels are keys of src/i18n/en.json.
const name = { key: 'name', kind: 'line', label: 'fName', required: true, max: 60 };
const xyz = { key: 'xyz', kind: 'xyz', label: 'coords' };
const rough = { key: 'rough', kind: 'flag', label: 'fRough' };
const tips = { key: 'tips', kind: 'lines', label: 'fTips', max: 300, items: 12 };
const about = (key, label) => ({ key, kind: 'text', label, required: true, max: 700 });
const world = { key: 'half', kind: 'pick', label: 'world', from: 'worlds', required: true };
const count = (key, label, max = 1e7) => ({ key, kind: 'number', label, max });

export const FORMS = {
  quests: [
    name, { key: 'npc', kind: 'pick', label: 'fNpc', from: 'npcs', required: true },
    { key: 'asks', kind: 'line', label: 'fAsks', required: true, max: 200 },
    { key: 'needs', kind: 'line', label: 'fNeeds', max: 200 }, count('level', 'fLevel', 999),
    count('coins', 'fCoins'), count('xp', 'xp'), { key: 'reward', kind: 'line', label: 'fReward', max: 160 },
    { key: 'race', kind: 'pick', label: 'fRace', from: 'races' }, count('tier', 'fTier', 4),
    { key: 'steps', kind: 'steps', label: 'fSteps', items: 40, max: 700 }, tips,
  ],
  npcs: [name, world, { key: 'place', kind: 'pick', label: 'fPlace', from: 'places' }, xyz, rough, { key: 'img', kind: 'image', label: 'portrait', square: true }, about('text', 'fText'), tips],
  places: [name, world, { key: 'depth', kind: 'depth', label: 'depth' }, xyz, rough, { key: 'img', kind: 'image', label: 'picture' }, about('text', 'fText'), tips],
  creatures: [name, { key: 'img', kind: 'image', label: 'picture', square: true }, about('about', 'fAbout'), about('survive', 'survive')],
  ores: [
    name, { key: 'kind', kind: 'pick', label: 'type', from: 'kinds', required: true }, { key: 'depth', kind: 'depth', label: 'depth', required: true, object: true },
    { key: 'rarity', kind: 'pick', label: 'rarity', from: 'rarities' }, count('toughness', 'toughness'), count('xp', 'xp'), count('price', 'price'), { key: 'img', kind: 'image', label: 'picture', square: true },
  ],
  codes: [{ key: 'id', kind: 'code', label: 'fCode', required: true, max: 30 }, { key: 'reward', kind: 'line', label: 'reward', required: true, max: 120 }, { key: 'active', kind: 'flag', label: 'fActive', on: true }],
};
export const FIXED = { worlds: ['sunwell', 'underwell'], kinds: ['ore', 'gem', 'ground', 'unknown'], rarities: ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'secret'] };
export const LIMITS = { images: 20, bytes: 3_100_000 };

export class Wrong extends Error { constructor(key, why) { super(why); this.key = key; this.why = why; } }
const empty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
const LINK = /https?:|www\.|\b[\w-]+\.(?:com|net|org|gg|io|xyz|ru|me)\b/i;

function words(v, f, lines) {
  if (typeof v !== 'string') throw new Wrong(f.key, 'format');
  const s = v.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(lines ? /[^\S\n]+/g : /\s+/g, ' ').trim();
  if (s.length > f.max) throw new Wrong(f.key, 'long');
  if (LINK.test(s)) throw new Wrong(f.key, 'links');
  return s;
}
function whole(v, f, max = f.max, min = 0) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new Wrong(f.key, 'number');
  return n;
}
function point(v, f) {
  if (!Array.isArray(v) || v.length !== 3 || v.some((n) => empty(n))) throw new Wrong(f.key, 'coords');
  return v.map((n) => whole(n, f, 99999, -99999));
}
// New pictures are { data: 'data:image/…' }; the ones already on the wiki are an address such as /img/wiki/duke.webp.
function picture(v, f) {
  if (typeof v === 'string' && /^\/img\/[\w\-/]{1,110}\.(?:webp|png|jpe?g)$/.test(v)) return v;
  if (typeof v?.data === 'string' && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v.data)) return { data: v.data };
  throw new Wrong(f.key, 'picture');
}

/** Checks one field and returns the value to save, or undefined when it is empty. */
export function clean(f, v) {
  if (f.kind === 'flag') return v === true ? true : f.on ? false : undefined;
  if (f.kind === 'lines') v = (Array.isArray(v) ? v : []).filter((s) => typeof s === 'string' && s.trim());
  if (f.kind === 'steps') v = (Array.isArray(v) ? v : []).filter((s) => s && typeof s === 'object' && (String(s.text ?? '').trim() || s.img));
  if (['xyz', 'depth'].includes(f.kind) && Array.isArray(v) && v.every(empty)) v = undefined;
  if (typeof v === 'string' && !v.trim()) v = undefined;
  if (empty(v)) { if (f.required) throw new Wrong(f.key, 'required'); return undefined; }
  switch (f.kind) {
    case 'line': return words(v, f);
    case 'text': return words(v, f, true).replace(/\s*\n\s*/g, ' ');
    case 'code': { const s = words(v, f).replace(/\s/g, '').toUpperCase(); if (!/^[A-Z0-9_-]+$/.test(s)) throw new Wrong(f.key, 'format'); return s; }
    case 'number': return whole(v, f);
    case 'pick': if (typeof v !== 'string' || !/^[\w-]{1,60}$/.test(v) || (FIXED[f.from] && !FIXED[f.from].includes(v))) throw new Wrong(f.key, 'format'); return v;
    case 'xyz': return point(v, f);
    case 'depth': {
      const d = (Array.isArray(v) ? v : [v.from, v.to]).map((n) => (empty(n) ? undefined : whole(Math.abs(Number(n)), f, 9999)));
      if (d[0] === undefined || (d[1] !== undefined && d[1] < d[0])) throw new Wrong(f.key, 'number');
      return f.object ? { from: d[0], ...(d[1] ? { to: d[1] } : {}) } : d.filter((n) => n !== undefined);
    }
    case 'lines': if (v.length > f.items) throw new Wrong(f.key, 'long'); return v.map((s) => words(s, f));
    case 'image': return picture(v, f);
    case 'steps':
      if (v.length > f.items) throw new Wrong(f.key, 'long');
      return v.map((s) => {
        const step = { text: words(s.text ?? '', f, true).replace(/\s*\n\s*/g, ' ') };
        if (!step.text) throw new Wrong(f.key, 'required');
        if (!empty(s.img)) step.img = picture(s.img, f);
        if (Array.isArray(s.xyz) && !s.xyz.every(empty)) step.xyz = point(s.xyz, f);
        if (!empty(s.tip) && String(s.tip).trim()) step.tip = words(s.tip, { ...f, max: 300 });
        return step;
      });
  }
}
export const slug = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
