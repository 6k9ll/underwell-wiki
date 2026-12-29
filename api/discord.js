// "Sign in with Discord" for collaborators, and for anyone who wants to vote for the fan art. Asks Discord only who the person is (scope identify) and keeps nothing of the answer but the account number, in a signed cookie.
// Needs DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET in Vercel, and this address as redirect in the Discord application.
import { randomBytes } from 'node:crypto';
import { seal, open, read, cookie, byDiscord, SESSION, VOTER, DENIED, DAYS } from './_lib/trust.js';
const HERE = 'https://underwell-wiki.vercel.app/api/discord', STATE = 'uw_state';
const go = (to, ...cookies) => { const h = new Headers({ Location: to, 'Cache-Control': 'no-store' }); cookies.forEach((c) => h.append('Set-Cookie', c)); return new Response(null, { status: 302, headers: h }); };
const art = (p) => /^\/[a-z]{2}\/fanart\/([\w-]{1,60}\/)?$/.test(p ?? '');
const page = (p) => (art(p) || /^\/[a-z]{2}\/contribute\/edit\/(\?[\w=&-]*)?$/.test(p ?? '') ? p : '/en/contribute/edit/');
const back = (p, result) => `${p}${p.includes('?') ? '&' : '?'}discord=${result}${art(p) ? '' : '#me'}`;

export async function GET(request) {
  const { DISCORD_CLIENT_ID: id, DISCORD_CLIENT_SECRET: secret, REPORT_TOKEN } = process.env, q = new URL(request.url, HERE).searchParams;
  if (!id || !secret || !REPORT_TOKEN) return go(back(page(q.get('back')), 'error'));
  if (!q.has('state')) {
    const nonce = randomBytes(16).toString('hex');
    return go(`https://discord.com/oauth2/authorize?${new URLSearchParams({ client_id: id, response_type: 'code', redirect_uri: HERE, scope: 'identify', state: nonce })}`, cookie(STATE, seal('state', `${nonce} ${page(q.get('back'))}`, 6e5), 600, 'Lax'));
  }
  // The answer only counts in the browser that asked, within ten minutes.
  const [nonce, from] = (open('state', read(request, STATE)) ?? '').split(' '), clear = cookie(STATE, '', 0, 'Lax');
  if (!nonce || nonce !== q.get('state')) return go(back(page(from), 'error'), clear);
  if (!q.get('code')) return go(back(page(from), 'cancel'), clear);
  try {
    const ask = async (url, init) => { const res = await fetch(`https://discord.com/api/v10/${url}`, { signal: AbortSignal.timeout(8000), ...init }); if (!res.ok) throw new Error(`Discord answered ${res.status} to ${url}`); return res.json(); };
    const { access_token: token } = await ask('oauth2/token', { method: 'POST', body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'authorization_code', code: q.get('code'), redirect_uri: HERE }) });
    const me = await ask('users/@me', { headers: { Authorization: `Bearer ${token}` } });
    await fetch('https://discord.com/api/v10/oauth2/token/revoke', { method: 'POST', body: new URLSearchParams({ client_id: id, client_secret: secret, token }) }).catch(() => {});
    if (art(from)) return go(back(from, 'ok'), clear, cookie(VOTER, seal('voter', String(me.id), DAYS * 864e5), DAYS * 86400));
    if (byDiscord(String(me.id))) return go(back(page(from), 'ok'), clear, cookie(DENIED, '', 0), cookie(SESSION, seal('session', String(me.id), DAYS * 864e5), DAYS * 86400));
    return go(back(page(from), 'no'), clear, cookie(DENIED, seal('denied', String(me.id), 6e5), 600));
  } catch (e) { console.error(e.message); return go(back(page(from), 'error'), clear); }
}
