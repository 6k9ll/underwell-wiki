// Votes for the fan art. Anyone signed in with Discord has one vote for each artwork and can take it back.
// GET: the count (the same for everybody, kept a minute by the network). GET ?me=1: who is signed in to vote and what they voted. POST { art, on }: vote.
// The votes live in the repository under refs/votes, which is not a branch: they start no deployment and never touch the wiki.
// One empty file for each vote, artwork/month-voter, so two votes at once never overwrite each other. voter is a scrambled number, never the account.
import { createHmac } from 'node:crypto';
import { json, foreign, tooMany, github } from './_lib/web.js';
import { voter } from './_lib/trust.js';
const REF = 'votes/fanart', DAY = 864e5, AGE = 14; // Days a Discord account must have
const month = () => new Date().toISOString().slice(0, 7);
const scramble = (id) => createHmac('sha256', process.env.DISCORD_CLIENT_SECRET).update(`fan art ${id}`).digest('hex').slice(0, 24);
const born = (id) => Number(BigInt(id) >> 22n) + 1420070400000; // A Discord number holds the date it was made
const FILE = /^([\w-]{1,60})\/(\d{4}-\d\d)-([0-9a-f]{24})$/;

async function load() {
  let ref = await github(`git/ref/${REF}`);
  if (!ref) {
    const tree = await github('git/trees', { tree: [{ path: 'README', mode: '100644', type: 'blob', content: 'Votes for the fan art of the wiki. Written by api/vote.js.\n' }] });
    const first = await github('git/commits', { message: 'Votes', tree: tree.sha, parents: [] });
    ref = await github('git/refs', { ref: `refs/${REF}`, sha: first.sha }).catch(() => github(`git/ref/${REF}`)); // Somebody else may have just made it
  }
  const head = ref.object.sha, base = (await github(`git/commits/${head}`)).tree.sha, tree = await github(`git/trees/${base}?recursive=1`);
  if (tree.truncated) throw new Error('Too many votes for one list'); // Far away: about 100,000
  return { head, base, votes: tree.tree.map((f) => FILE.exec(f.path)).filter(Boolean).map(([path, art, when, who]) => ({ path, art, when, who })) };
}
// { now: '2026-12', ever: { art: votes }, months: { '2026-12': { art: votes } } }
export function count(votes) {
  const ever = {}, months = {};
  for (const v of votes) { ever[v.art] = (ever[v.art] ?? 0) + 1; (months[v.when] ??= {})[v.art] = (months[v.when][v.art] ?? 0) + 1; }
  return { now: month(), ever, months };
}
const ready = () => Boolean(process.env.REPORT_TOKEN && process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET);

export async function GET(request) {
  if (!ready()) return json(503, { error: 'not-configured' });
  const me = new URL(request.url, 'https://underwell-wiki.vercel.app').searchParams.has('me'), id = me && voter(request);
  if (me && !id) return json(200, { signed: false, mine: [] });
  try {
    const { votes } = await load();
    if (me) { const who = scramble(id); return json(200, { signed: true, mine: votes.filter((v) => v.who === who).map((v) => v.art) }); }
    const res = json(200, count(votes)); res.headers.set('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=600'); return res;
  } catch (e) { console.error(e.message); return json(502, { error: 'github' }); }
}

const known = new Set(); // Artworks already seen on the wiki
export async function POST(request) {
  if (foreign(request)) return json(403, { error: 'origin' });
  if (!ready()) return json(503, { error: 'not-configured' });
  const id = voter(request); if (!id) return json(401, { error: 'sign-in' });
  let d; try { d = JSON.parse((await request.text()).slice(0, 500)); } catch { return json(400, { error: 'format' }); }
  const art = d?.art, on = d?.on === true;
  if (typeof art !== 'string' || !/^[\w-]{1,60}$/.test(art)) return json(400, { error: 'format' });
  if (Date.now() - born(id) < AGE * DAY) return json(403, { error: 'new-account' });
  if (tooMany(request, 60, 'vote')) return json(429, { error: 'too-many' });
  try {
    if (!known.has(art)) { if (!(await github(`contents/src/data/arts/${art}.yaml?ref=main`))) return json(404, { error: 'gone' }); known.add(art); }
    const who = scramble(id);
    for (let i = 0; i < 6; i++) {
      if (i) await new Promise((ok) => setTimeout(ok, 150 + Math.random() * 500 * i));
      const { head, base, votes } = await load(), old = votes.filter((v) => v.art === art && v.who === who), mine = (list) => list.filter((v) => v.who === who).map((v) => v.art);
      if (on === old.length > 0) return json(200, { ...count(votes), mine: mine(votes) }); // Already so
      const path = `${art}/${month()}-${who}`, change = on ? [{ path, mode: '100644', type: 'blob', content: '' }] : old.map((v) => ({ path: v.path, mode: '100644', type: 'blob', sha: null }));
      const tree = await github('git/trees', { base_tree: base, tree: change }), commit = await github('git/commits', { message: on ? 'Vote' : 'Vote taken back', tree: tree.sha, parents: [head] });
      // Not forced: if another vote came in between, GitHub refuses and this one starts again from the new list
      if (await github(`git/refs/${REF}`, { sha: commit.sha, force: false }, 'PATCH').then(() => true, () => false)) { const now = on ? [...votes, { path, art, when: month(), who }] : votes.filter((v) => !old.includes(v)); return json(200, { ...count(now), mine: mine(now) }); }
    }
    return json(503, { error: 'busy' });
  } catch (e) { console.error(e.message); return json(502, { error: 'github' }); }
}
export function DELETE(request) { // Sign out of voting
  if (foreign(request)) return json(403, { error: 'origin' });
  const res = json(200, { signed: false }); res.headers.append('Set-Cookie', 'uw_voter=; Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=Strict'); return res;
}
