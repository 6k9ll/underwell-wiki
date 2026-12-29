// Receives the changes of the workshop (/contribute/edit/), any number at once, and opens a pull request with the changed files.
// Nothing reaches the wiki until it is merged; the changes of signed-in collaborators are merged at once. Needs REPORT_TOKEN (see README.md).
import { parse as yaml, parseDocument, stringify } from 'yaml';
import { FORMS, LANGS, LISTS, LIMITS, FIXED_PAGES, Wrong, clean, empty, fileOf, lacks, newId, pictures, refs, usedBy } from '../src/lib/forms.js';
import { toBlocks, toMd } from '../src/lib/blocks.js';
import { session, open } from './_lib/trust.js';
import { parse, users } from '../src/lib/roblox.js';
import { REPO, json, text, safe, quote, foreign, bot, tooMany, github } from './_lib/web.js';

const WAITING = 60; // Open proposals before the form asks people to come back later
const PLAYERS = ['quests', 'npcs', 'places']; // Collections that can say "from players"
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const show = (v) => (empty(v) ? '–' : safe(typeof v === 'string' ? v : Array.isArray(v) && v[0]?.kind ? toMd(v) : JSON.stringify(v)).slice(0, 400).replace(/\n/g, ' '));
class Stop extends Error { constructor(status, data) { super(data.error); this.status = status; this.data = data; } }

export async function POST(request) {
  if (foreign(request)) return json(403, { error: 'origin' });
  if (!process.env.REPORT_TOKEN) return json(503, { error: 'not-configured' });
  const raw = await request.text();
  if (raw.length > LIMITS.bytes) return json(413, { error: 'big' });
  let d; try { d = JSON.parse(raw); } catch { return json(400, { error: 'format' }); }
  if (bot(d)) return json(200, { ok: true });
  const list = Array.isArray(d.changes) ? d.changes : [];
  if (!list.length || list.length > LIMITS.changes) return json(400, { error: list.length ? 'big' : 'nothing' });

  // The profile gives the number that stays the same if the name changes. If Roblox does not answer, the written name is kept.
  // A signed-in collaborator signs with their own profile, whatever the form says.
  const who = session(request), note = text(d.note, 1000), profile = text(d.roblox, 200);
  let nick = who?.name ?? text(d.nick, 40).replace(/[^\p{L}\p{N} ._-]/gu, '').trim(), roblox = who ?? undefined;
  if (!who && profile) {
    const written = parse(profile); if (!written) return json(400, { error: 'profile' });
    try { [roblox] = await users([written]); if (!roblox) return json(400, { error: 'profile' }); } catch (e) { console.error(e.message); }
    nick ||= roblox?.name ?? written.name ?? '';
  }
  if (tooMany(request, who ? 60 : 8)) return json(429, { error: 'too-many' });

  try {
    if ((await github('pulls?state=open&per_page=100')).length >= WAITING) return json(429, { error: 'full' });
    const main = (await github('git/ref/heads/main')).object.sha, base = await github(`git/commits/${main}`);
    const files = new Set((await github(`git/trees/${base.tree.sha}?recursive=1`)).tree.map((f) => f.path));
    const read = async (path) => Buffer.from((await github(`contents/${path}?ref=${main}`)).content, 'base64').toString('utf8');
    const at = (c, error, more) => new Stop(400, { error, at: c.key, ...more });

    // 1. What each change is about, and the ids of the new entries: others in the same message can already point to them.
    const jobs = list.map((c) => {
      const words = c?.type === 'words', key = text(c?.key, 80);
      if (!c || !(words ? LANGS.includes(c.id) : Object.hasOwn(FORMS, c.type)) || !['add', 'edit', 'delete'].includes(c.action) || (words && c.action !== 'edit') || (c.type === 'pages' && (c.action !== 'edit' || FIXED_PAGES.includes(c.id)))) throw at({ key }, 'format');
      if (c.action !== 'add' && !/^[\w-]{1,60}$/.test(c.id ?? '')) throw at({ key }, 'format');
      return { key, type: c.type, id: c.action === 'add' ? '' : c.id, action: c.action, sent: c.data && typeof c.data === 'object' ? c.data : {}, was: c.was && typeof c.was === 'object' ? c.was : {}, why: text(c.why, 500) };
    });
    const made = new Map();
    for (const j of jobs) {
      if (j.action === 'delete' && j.why.length < 5 && !who) throw at(j, 'why');
      if (j.type === 'words') continue;
      j.set = {};
      try { for (const f of FORMS[j.type]) if (j.action === 'add' || (j.action === 'edit' && f.key !== 'id' && Object.hasOwn(j.sent, f.key))) j.set[f.key] = clean(f, j.sent[f.key]); } catch (e) { if (e instanceof Wrong) throw at(j, e.why, { field: e.key }); throw e; }
      if (j.action === 'add') { j.id = newId(j.type, j.set); if (!/^[\w-]{1,60}$/.test(j.id)) throw at(j, 'required', { field: FORMS[j.type][0].key }); if (j.key) made.set(j.key, j.id); }
      j.path = fileOf(j.type, j.id);
    }
    const added = new Set(jobs.filter((j) => j.action === 'add').map((j) => j.path)), gone = new Set(jobs.filter((j) => j.action === 'delete').map((j) => j.path)), lower = new Set([...files].map((f) => f.toLowerCase()));
    for (const j of jobs) {
      if (j.type === 'words') { j.path = fileOf('words', j.id); continue; }
      if (j.action === 'add' ? lower.has(j.path.toLowerCase()) || jobs.some((x) => x !== j && x.path === j.path) : !files.has(j.path)) throw at(j, j.action === 'add' ? 'exists' : 'gone', { field: FORMS[j.type][0].key });
      refs(j.type, j.set, (type, id, f) => {
        const to = made.get(id) ?? id, path = fileOf(type, to);
        if (LISTS[type] || (!files.has(path) && !added.has(path)) || gone.has(path)) throw at(j, 'missing', { field: f.key, name: id });
        return to;
      });
    }
    // 2. Nothing can be removed while something else points to it: the wiki would stop building.
    if (gone.size) {
      const { data } = await (await fetch(new URL('/data/all.json', request.url))).json();
      for (const j of jobs) if (j.set && j.action !== 'delete') data[j.type][j.id] = { ...data[j.type][j.id], ...j.set };
      for (const j of jobs) if (j.action === 'delete') delete data[j.type][j.id];
      for (const j of jobs) if (j.action === 'delete') { const left = usedBy(j.type, j.id, data); if (left.length) throw at(j, 'used', { by: left.slice(0, 12).map(([t, i]) => `${t}/${i}`) }); }
    }
    // 3. Each file, with only the fields that changed: two people can fix different things of the same entry.
    const conflicts = [], shots = new Map();
    await Promise.all(jobs.map(async (j) => {
      if (j.action === 'delete') return;
      if (j.type === 'words') {
        const before = await read(j.path), dict = JSON.parse(before), known = new Set((await (await fetch(new URL(`/data/words/${j.id}.json`, request.url))).json()).map((x) => x[0]));
        j.set = {}; j.old = {};
        for (const [en, to] of Object.entries(j.sent).slice(0, 800)) {
          let v; try { v = clean({ key: 'words', kind: 'line', max: 2000 }, to); } catch (e) { throw at(j, e.why ?? 'format', { field: en }); }
          if (v === undefined || v === dict[en] || !(en in dict || known.has(en))) continue;
          if (/<|>|\]\(/.test(v) && !/<|>|\]\(/.test(en)) throw at(j, 'format', { field: en });
          j.old[en] = dict[en]; j.set[en] = dict[en] = v;
        }
        j.content = JSON.stringify(dict, null, before.match(/^\{\n( *)/)?.[1] ?? 1) + '\n'; return;
      }
      await pictures(j.type, j.set, (v, f) => {
        if (typeof v === 'string') return v;
        const [sha, path] = (open('picture', v.up) ?? '').split(' '); if (!path) throw at(j, 'picture', { field: f.key });
        shots.set(path, sha); if (shots.size > LIMITS.images) throw at(j, 'big'); return path;
      });
      const before = j.action === 'edit' ? await read(j.path) : '', now = j.type === 'pages' ? { body: toBlocks(before) } : before ? yaml(before) : {};
      j.old = now;
      if (j.action === 'edit') for (const f of FORMS[j.type]) if (Object.hasOwn(j.set, f.key)) {
        let is, was; try { is = clean(f, now[f.key]); was = clean(f, j.was[f.key]); } catch { continue; }
        if (!same(is, was) && !same(is, j.set[f.key])) conflicts.push({ at: j.key, field: f.key, now: is ?? null });
      }
      const missing = lacks(j.type, { ...now, ...j.set }); if (missing) throw at(j, 'required', { field: missing });
      if (j.type === 'pages') { j.content = toMd(j.set.body ?? now.body); return; }
      const doc = parseDocument(before || '{}');
      for (const [k, v] of Object.entries(j.set)) if (k !== 'id') v === undefined ? doc.delete(k) : doc.set(k, doc.createNode(v));
      if (!before && PLAYERS.includes(j.type) && !who) doc.set('players', true);
      if (!before && j.type === 'arts') doc.set('date', new Date().toISOString());
      j.content = before ? doc.toString({ lineWidth: 0 }) : stringify(doc.toJS(), { lineWidth: 0 });
    }));
    if (conflicts.length) return json(409, { error: 'conflict', conflicts });
    const real = jobs.filter((j) => j.action === 'delete' || Object.keys(j.set).length);
    if (!real.length) return json(400, { error: 'nothing' });

    // 4. One proposal. What a collaborator removes goes in another one that waits for the owner.
    const stamp = new Date(), wait = who && !who.owner ? real.filter((j) => j.action === 'delete') : [], out = { ok: true, live: false, waiting: wait.length };
    const send = async (jobs, live, n) => {
      const names = jobs.map((j) => `${j.type}/${j.id}`), verbs = { add: 'Add', edit: 'Edit', delete: 'Remove' }, acts = new Set(jobs.map((j) => j.action));
      const title = jobs.length === 1 ? `${verbs[jobs[0].action]} ${jobs[0].type}: ${jobs[0].id}` : `${acts.size === 1 ? verbs[jobs[0].action] : 'Change'} ${jobs.length} entries`;
      const tree = jobs.map((j) => ({ path: j.path, mode: '100644', type: 'blob', ...(j.action === 'delete' ? { sha: null } : { content: j.content }) }));
      if (jobs.some((j) => j.action !== 'delete')) for (const [path, sha] of shots) tree.push({ path: `public${path}`, mode: '100644', type: 'blob', sha });
      // Shown on the page and on the credits once the proposal is merged.
      if (nick) jobs.forEach((j, i) => j.action !== 'delete' && tree.push({ path: `src/data/contributions/${stamp.toISOString().slice(0, 10)}-${stamp.getTime().toString(36)}${i ? `-${i}` : ''}.yaml`, mode: '100644', type: 'blob', content: stringify({ name: nick, ...(roblox && { roblox: roblox.id }), entry: j.type === 'pages' ? j.id : `${j.type}/${j.id}`, did: j.action === 'add' ? 'add' : 'edit', date: stamp.toISOString() }) }));
      const top = await github('git/trees', { base_tree: base.tree.sha, tree }), commit = await github('git/commits', { message: title, tree: top.sha, parents: [main] });
      const branch = `proposal/${jobs[0].type}-${jobs[0].id.toLowerCase()}-${stamp.getTime().toString(36)}${n}`;
      await github('git/refs', { ref: `refs/heads/${branch}`, sha: commit.sha });
      const rows = (j) => Object.entries(j.set).filter(([k, v]) => !same(v, j.old[k])).slice(0, 40).map(([k, v]) => `| ${safe(k).slice(0, 80)} | ${show(j.old[k])} | ${show(v)} |`).join('\n');
      const body = [
        ...jobs.map((j) => `### ${verbs[j.action]} ${j.type}/${j.id}\n${j.action === 'delete' ? (j.why ? quote(j.why) : '') : `| Field | Before | Proposed |\n|---|---|---|\n${rows(j)}`}`),
        note && `**Note**\n${quote(note)}`, who && `**Sent by a signed-in collaborator: ${safe(who.name)}**`, nick && `**Name for the credits:** ${safe(nick)}${roblox ? ` (Roblox: ${safe(roblox.name)}, ${roblox.id})` : ''}`,
        shots.size && acts.size && !(acts.size === 1 && acts.has('delete')) && `**Pictures**\n${[...shots.keys()].map((p) => `<img width="380" src="https://raw.githubusercontent.com/${REPO}/${commit.sha}/public${p}">`).join('\n')}`,
        '---\nSent from the wiki. **Merge** publishes it; **Close** discards it.',
      ].filter(Boolean).join('\n\n').slice(0, 60000);
      const pull = await github('pulls', { title, head: branch, base: 'main', body, maintainer_can_modify: true });
      await github(`issues/${pull.number}/labels`, { labels: [who ? 'trusted' : 'proposal'] }).catch(() => {});
      let done = false;
      if (live) for (let i = 0; i < 5 && !done; i++) { // GitHub needs a moment to see that it can be merged
        if (i) await new Promise((ok) => setTimeout(ok, 1200));
        done = await github(`pulls/${pull.number}/merge`, { merge_method: 'squash', sha: commit.sha, commit_title: `${title} (${who.name})`, commit_message: names.length > 1 ? names.join('\n') : '' }, 'PUT').then((m) => Boolean(m.merged), () => false);
      }
      if (done) await github(`git/refs/heads/${branch}`, undefined, 'DELETE').catch(() => {});
      out.url ??= pull.html_url; return done;
    };
    const first = real.filter((j) => !wait.includes(j));
    if (first.length) out.live = await send(first, Boolean(who), '');
    if (wait.length) await send(wait, false, 'x');
    out.saved = first.map((j) => ({ key: j.key, type: j.type, id: j.id, action: j.action }));
    return json(200, out);
  } catch (e) {
    if (e instanceof Stop) return json(e.status, e.data);
    console.error(e.stack ?? e.message); return json(502, { error: 'github' });
  }
}
