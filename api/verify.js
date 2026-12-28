// GET: who is signed in with Discord in this browser. POST: sign out.
import { json, foreign } from './_lib/web.js';
import { session, open, read, cookie, SESSION, DENIED } from './_lib/trust.js';
export function GET(request) {
  // denied: number of an account that signed in but is not on the list, so its owner can send it to whoever runs the wiki.
  return json(200, { who: session(request), denied: open('denied', read(request, DENIED)), discord: Boolean(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET) });
}
export function POST(request) {
  if (foreign(request)) return json(403, { error: 'origin' });
  const res = json(200, { who: null }); res.headers.append('Set-Cookie', cookie(SESSION, '', 0)); return res;
}
