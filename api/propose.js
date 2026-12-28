// Receives the editor (/contribute/edit/) and opens a pull request with the changed file and its pictures.
// Nothing reaches the wiki until the pull request is merged. Needs REPORT_TOKEN (see README.md).
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { parseDocument, stringify } from 'yaml';
import { FORMS, LIMITS, Wrong, clean, slug } from '../src/lib/forms.js';
import { session } from './_lib/trust.js';
import { parse, users } from '../src/lib/roblox.js';
import { REPO, json, text, safe, quote, foreign, bot, tooMany, github } from './_lib/web.js';

const WAITING = 40; // Open proposals before the form asks people to come back later
const PLAYERS = ['quests', 'npcs', 'places']; // Collections that can say "from players"

// Every picture is decoded and saved again: this drops hidden data and anything that is not really a picture.
async function draw(data, square) {
  const image = sharp(Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'), { limitInputPixels: 4e7 }).rotate();
  return (square ? image.resize(640, 640, { fit: 'cover', position: 'attention', withoutEnlargement: true }) : image.resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })).webp({ quality: 82 }).toBuffer();
}
const show = (v) => (v === undefined ? '–' : safe(typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 400).replace(/\n/g, ' '));

export async function POST(request) {
  if (foreign(request)) return json(403, { error: 'origin' });
  if (!process.env.REPORT_TOKEN) return json(503, { error: 'not-configured' });
  const raw = await request.text();
  if (raw.length > 4_600_000) return json(413, { error: 'big' });
  let d; try { d = JSON.parse(raw); } catch { return json(400, { error: 'format' }); }
  if (bot(d)) return json(200, { ok: true });
  const form = Object.hasOwn(FORMS, d.type) && FORMS[d.type], remove = d.action === 'delete';
  let nick = text(d.nick, 40).replace(/[^\p{L}\p{N} ._-]/gu, '').trim();
  const note = text(d.note, 1000), profile = text(d.roblox, 200);
  const old = typeof d.id === 'string' && /^[\w-]{1,60}$/.test(d.id) ? d.id : '';
  if (!form || (d.id && !old) || (remove && (!old || note.length < 5))) return json(400, { error: 'format' });

  // Only the fields that changed arrive, so two people can fix different things of the same entry.
  const set = {};
  try {
    const sent = d.data && typeof d.data === 'object' ? d.data : {};
    for (const f of form) if (!remove && !(old && f.key === 'id') && (!old || Object.hasOwn(sent, f.key))) set[f.key] = clean(f, sent[f.key]);
  } catch (e) { if (e instanceof Wrong) return json(400, { error: e.why, field: e.key }); throw e; }
  if (!remove && !Object.keys(set).length) return json(400, { error: 'nothing' });
  // The profile gives the number that stays the same if the name changes. If Roblox does not answer, the written name is kept.
  // A verified collaborator signs with their own profile, whatever the form says.
  const who = session(request);
  let roblox = who ?? undefined;
  if (who) nick = who.name;
  else if (profile && !remove) {
    const written = parse(profile); if (!written) return json(400, { error: 'profile' });
    try { [roblox] = await users([written]); if (!roblox) return json(400, { error: 'profile' }); } catch (e) { console.error(e.message); }
    nick ||= roblox?.name ?? written.name ?? '';
  }
  if (tooMany(request, who ? 40 : 5)) return json(429, { error: 'too-many' });

  try {
    if ((await github(`pulls?state=open&per_page=100`)).length >= WAITING) return json(429, { error: 'full' });
    const main = (await github('git/ref/heads/main')).object.sha;
    const read = async (id) => { const f = await github(`contents/src/data/${d.type}/${id}.yaml?ref=${main}`); return f && Buffer.from(f.content, 'base64').toString('utf8'); };
    let id = old || set.id || slug(set.name);
    if (!id) return json(400, { error: 'required', field: 'name' });
    const before = await read(id);
    if (old ? !before : before) return json(old ? 404 : 409, { error: old ? 'gone' : 'exists', field: form[0].key });

    const tree = [], pictures = [];
    const path = `src/data/${d.type}/${id}.yaml`;
    if (remove) tree.push({ path, mode: '100644', type: 'blob', sha: null });
    else {
      const save = async (v, square) => {
        if (typeof v === 'string') return v;
        if (pictures.length >= LIMITS.images) throw new Wrong('steps', 'big');
        let file; try { file = await draw(v.data, square); } catch { throw new Wrong('img', 'picture'); }
        const where = `/img/wiki/sent/${id.toLowerCase()}-${createHash('sha256').update(file).digest('hex').slice(0, 10)}.webp`;
        const blob = await github('git/blobs', { content: file.toString('base64'), encoding: 'base64' });
        tree.push({ path: `public${where}`, mode: '100644', type: 'blob', sha: blob.sha }); pictures.push(where);
        return where;
      };
      for (const f of form) {
        if (f.kind === 'image' && set[f.key]) set[f.key] = await save(set[f.key], f.square);
        if (f.kind === 'steps') for (const s of set[f.key] ?? []) if (s.img) s.img = await save(s.img);
      }
      delete set.id;
      const doc = parseDocument(before ?? '{}');
      for (const [k, v] of Object.entries(set)) v === undefined ? doc.delete(k) : doc.set(k, doc.createNode(v));
      if (!before && PLAYERS.includes(d.type)) doc.set('players', true);
      tree.push({ path, mode: '100644', type: 'blob', content: before ? doc.toString({ lineWidth: 0 }) : stringify(doc.toJS(), { lineWidth: 0 }) });
    }

    // Shown on the page and on the credits once the proposal is merged.
    const now = new Date();
    if (nick && !remove) tree.push({ path: `src/data/contributions/${now.toISOString().slice(0, 10)}-${now.getTime().toString(36)}.yaml`, mode: '100644', type: 'blob', content: stringify({ name: nick, ...(roblox && { roblox: roblox.id }), entry: `${d.type}/${id}`, did: old ? 'edit' : 'add', date: now.toISOString() }) });

    const verb = remove ? 'Remove' : old ? 'Edit' : 'Add', title = `${verb} ${d.type}: ${id}`;
    const base = await github(`git/commits/${main}`);
    const made = await github('git/trees', { base_tree: base.tree.sha, tree });
    const commit = await github('git/commits', { message: title, tree: made.sha, parents: [main] });
    const branch = `proposal/${d.type}-${id.toLowerCase()}-${Date.now().toString(36)}`;
    await github('git/refs', { ref: `refs/heads/${branch}`, sha: commit.sha });
    const was = before ? parseDocument(before).toJS() : {};
    const body = [
      remove ? '**Asks to remove this entry.**' : ['| Field | Before | Proposed |', '|---|---|---|', ...Object.entries(set).filter(([k, v]) => v !== undefined || was[k] !== undefined).map(([k, v]) => `| ${k} | ${show(was[k])} | ${show(v)} |`)].join('\n'),
      note && `**Note**\n${quote(note)}`, who && `**Sent by a verified collaborator: ${safe(who.name)}**`, nick && `**Name for the credits:** ${safe(nick)}${roblox ? ` (Roblox: ${safe(roblox.name)}, ${roblox.id})` : ''}`,
      pictures.length && `**Pictures**\n${pictures.map((p) => `<img width="380" src="https://raw.githubusercontent.com/${REPO}/${commit.sha}/public${p}">`).join('\n')}`,
      `---\nSent from the wiki. Open the Vercel preview below to see the page (\`/en/${d.type === 'places' ? set.half ?? was.half : d.type}/${d.type === 'codes' ? '' : `${id}/`}\`). **Merge** publishes it; **Close** discards it.`,
    ].filter(Boolean).join('\n\n');
    const pull = await github('pulls', { title, head: branch, base: 'main', body, maintainer_can_modify: true });
    await github(`issues/${pull.number}/labels`, { labels: [who ? 'trusted' : 'proposal'] }).catch(() => {});
    // Changes of a verified collaborator go live at once. Removing an entry always waits for the owner.
    let live = false;
    if (who && !remove) for (let i = 0; i < 4 && !live; i++) { // GitHub needs a moment to see that it can be merged
      if (i) await new Promise((done) => setTimeout(done, 1200));
      live = await github(`pulls/${pull.number}/merge`, { merge_method: 'squash', sha: commit.sha, commit_title: `${title} (${who.name})` }, 'PUT').then((m) => Boolean(m.merged), () => false);
    }
    if (live) await github(`git/refs/heads/${branch}`, undefined, 'DELETE').catch(() => {});
    const page = d.type === 'codes' ? 'codes/' : d.id ? `${d.type === 'places' ? set.half ?? was.half : d.type}/${id}/` : undefined;
    return json(200, { ok: true, live, page, url: pull.html_url });
  } catch (e) {
    if (e instanceof Wrong) return json(400, { error: e.why, field: e.key });
    console.error(e.message); return json(502, { error: 'github' });
  }
}
