// Collaborators whose changes go live without waiting. The list is separate from the credits on purpose: only the owner edits it.
// They prove once that a Roblox profile is theirs by putting some words in its About section. Then a signed cookie remembers them.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
export const TRUSTED = {
  361561708: 'klaus',
  1153598036: 'Agent Bacon',
  1862353906: 'epicxcake',
  5395091734: 'Freaky Lev',
  303249422: 'lemonswiss',
  134941599: 'lullaylunaa',
  8789782232: 'VagabondRusk',
};
export const trusted = (id) => Object.hasOwn(TRUSTED, String(id));
const WORDS = 'amber anchor apple autumn barrel basket beacon bridge bronze button candle canyon carpet castle cavern cherry copper cotton crystal desert ember engine feather forest garden granite hammer harbor island jacket ladder lantern lemon maple marble meadow mirror mountain north ocean orange paper pebble pencil planet pocket quartz rabbit river rocket saddle salmon silver spring summer sunset temple thunder timber tunnel valley velvet willow winter'.split(' ');
const COOKIE = 'uw_trust', DAYS = 90, MINUTES = 30;

// The key comes from the token that is already in Vercel, so there is nothing else to set up. Changing the token signs everyone out.
const sign = (kind, text) => createHmac('sha256', createHmac('sha256', process.env.REPORT_TOKEN).update('underwell-wiki trust').digest()).update(`${kind}:${text}`).digest('hex');
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
function open(kind, value) {
  const [id, extra, until, mark] = String(value ?? '').split('.');
  return mark && Number(until) > Date.now() && trusted(id) && same(mark, sign(kind, `${id}.${extra}.${until}`)) ? { id: +id, extra } : null;
}
const seal = (kind, id, extra, ms) => { const body = `${id}.${extra}.${Date.now() + ms}`; return `${body}.${sign(kind, body)}`; };

// Every request gets its own words, so words left in a profile from another time are worth nothing.
const phrase = (id, nonce) => { const h = Buffer.from(sign('words', `${id}.${nonce}`), 'hex'); return Array.from({ length: 6 }, (_, i) => WORDS[h[i] % WORDS.length]).join(' '); };
export function challenge(id) { const nonce = randomBytes(12).toString('hex'); return { words: phrase(id, nonce), ticket: seal('ticket', id, nonce, MINUTES * 6e4) }; }
export async function answered(ticket) {
  const t = open('ticket', ticket); if (!t) return null;
  const res = await fetch(`https://users.roblox.com/v1/users/${t.id}`, { signal: AbortSignal.timeout(8000), headers: { 'Cache-Control': 'no-cache' } });
  if (!res.ok) throw new Error(`Roblox answered ${res.status}`);
  const about = String((await res.json()).description ?? '').toLowerCase().replace(/[^a-z]+/g, ' ');
  return { id: t.id, ok: ` ${about} `.includes(` ${phrase(t.id, t.extra)} `) };
}
export const cookie = (id) => `${COOKIE}=${id ? seal('session', id, 'v1', DAYS * 864e5) : ''}; Path=/api; Max-Age=${id ? DAYS * 86400 : 0}; HttpOnly; Secure; SameSite=Strict`;
export function session(request) {
  const value = (request.headers.get('cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const s = process.env.REPORT_TOKEN && open('session', value); return s ? { id: s.id, name: TRUSTED[s.id] } : null;
}
