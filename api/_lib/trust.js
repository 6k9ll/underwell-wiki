// Collaborators whose changes go live without waiting. The list is separate from the credits on purpose: only the owner edits it.
// They sign in with Discord (api/discord.js) and a signed cookie remembers them. discord is the number of the account, which never changes.
// Someone without a number cannot sign in yet. roblox is the profile that signs their changes.
import { createHmac, timingSafeEqual } from 'node:crypto';
export const TRUSTED = [
  { name: 'klaus', roblox: 361561708, discord: '579027164431646731' },
  { name: 'Agent Bacon', roblox: 1153598036, discord: '' },
  { name: 'epicxcake', roblox: 1862353906, discord: '' },
  { name: 'Freaky Lev', roblox: 5395091734, discord: '' },
  { name: 'lemonswiss', roblox: 303249422, discord: '' },
  { name: 'lullaylunaa', roblox: 134941599, discord: '' },
  { name: 'VagabondRusk', roblox: 8789782232, discord: '' },
];
export const byDiscord = (id) => (/^\d{15,21}$/.test(id) ? TRUSTED.find((p) => p.discord === id) : undefined);

// The key comes from the token that is already in Vercel. Changing the token signs everyone out.
const sign = (kind, text) => createHmac('sha256', createHmac('sha256', process.env.REPORT_TOKEN).update('underwell-wiki trust').digest()).update(`${kind}:${text}`).digest('hex');
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const seal = (kind, value, ms) => { const body = `${Buffer.from(value).toString('base64url')}.${Date.now() + ms}`; return `${body}.${sign(kind, body)}`; };
export function open(kind, sealed) {
  const [value, until, mark] = String(sealed ?? '').split('.');
  return process.env.REPORT_TOKEN && mark && Number(until) > Date.now() && same(mark, sign(kind, `${value}.${until}`)) ? Buffer.from(value, 'base64url').toString() : null;
}
export const read = (request, name) => (request.headers.get('cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);
export const cookie = (name, value, seconds, site = 'Strict') => `${name}=${value}; Path=/api; Max-Age=${value ? seconds : 0}; HttpOnly; Secure; SameSite=${site}`;
export const SESSION = 'uw_trust', DENIED = 'uw_denied', DAYS = 90;
// The list is read again on every request, so taking someone out of it works at once.
export function session(request) {
  const p = byDiscord(open('session', read(request, SESSION)) ?? ''); return p ? { id: p.roblox, name: p.name } : null;
}
