// A collaborator proves that a Roblox profile is theirs (see _lib/trust.js). GET says who is verified in this browser.
import { json, foreign } from './_lib/web.js';
import { trusted, challenge, answered, cookie, session, TRUSTED } from './_lib/trust.js';
const tries = new Map(); // At most 20 per address every ten minutes
function many(request) {
  const from = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown', now = Date.now(), t = (tries.get(from) ?? []).filter((x) => now - x < 6e5);
  if (t.length >= 20) return true;
  tries.set(from, [...t, now]); if (tries.size > 2000) tries.delete(tries.keys().next().value); return false;
}
const keep = (res, id) => { res.headers.append('Set-Cookie', cookie(id)); return res; };
export function GET(request) { return json(200, { who: session(request) }); }
export async function POST(request) {
  if (foreign(request)) return json(403, { error: 'origin' });
  if (!process.env.REPORT_TOKEN) return json(503, { error: 'not-configured' });
  let d; try { d = JSON.parse((await request.text()).slice(0, 2000)); } catch { return json(400, { error: 'format' }); }
  if (d?.step === 'out') return keep(json(200, { who: null }), 0);
  if (many(request)) return json(429, { error: 'too-many' });
  if (d?.step === 'start') return trusted(d.id) ? json(200, challenge(+d.id)) : json(403, { error: 'not-trusted' });
  if (d?.step !== 'check') return json(400, { error: 'format' });
  try {
    const a = await answered(d.ticket); if (!a) return json(400, { error: 'old' });
    return a.ok ? keep(json(200, { who: { id: a.id, name: TRUSTED[a.id] } }), a.id) : json(409, { error: 'not-yet' });
  } catch (e) { console.error(e.message); return json(502, { error: 'roblox' }); }
}
