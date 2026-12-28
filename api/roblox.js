// Looks up the profile written in the form, so people see their name and picture before sending. Nothing is stored.
import { trusted } from './_lib/trust.js';
import { json, foreign, text } from './_lib/web.js';
import { parse, users, faces } from '../src/lib/roblox.js';
const recent = new Map(); // At most 30 lookups per address every ten minutes
export async function POST(request) {
  if (foreign(request)) return json(403, { error: 'origin' });
  let d; try { d = JSON.parse((await request.text()).slice(0, 1000)); } catch { return json(400, { error: 'format' }); }
  const who = parse(text(d?.profile, 200)); if (!who) return json(400, { error: 'format' });
  const from = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown', now = Date.now(), times = (recent.get(from) ?? []).filter((t) => now - t < 6e5);
  if (times.length >= 30) return json(429, { error: 'too-many' });
  recent.set(from, [...times, now]); if (recent.size > 2000) recent.delete(recent.keys().next().value);
  try {
    const [user] = await users([who]); if (!user) return json(404, { error: 'gone' });
    return json(200, { ...user, trusted: trusted(user.id), picture: (await faces([user.id]).catch(() => ({})))[user.id] });
  } catch (e) { console.error(e.message); return json(502, { error: 'roblox' }); }
}
