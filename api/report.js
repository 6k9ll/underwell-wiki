// Receives the form on /contribute/ and opens an issue in the repository, so readers do not need a GitHub account.
// Needs REPORT_TOKEN in the project's environment variables on Vercel: a fine-grained GitHub token that can only
// write issues in this repository. Without it the form offers GitHub instead. Nothing about the sender is stored.
const REPO = '6k9ll/underwell-wiki';
const KINDS = { missing: 'Missing information', wrong: 'Something is wrong', words: 'Translation', other: 'Something else' };
const recent = new Map();

const json = (status, data) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const text = (v, max) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
// No mentions, no HTML, no issue references: only what was written.
const safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/@/g, '@\u200b').replace(/#(?=\d)/g, '#\u200b');
const quote = (s) => safe(s).split('\n').map((l) => `> ${l}`).join('\n');

function tooMany(request) {
  const who = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown', now = Date.now();
  const times = (recent.get(who) ?? []).filter((t) => now - t < 6e5);
  if (times.length >= 5) return true;
  recent.set(who, [...times, now]);
  if (recent.size > 2000) recent.delete(recent.keys().next().value);
  return false;
}

export async function POST(request) {
  const origin = request.headers.get('origin'), host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origin || new URL(origin).host !== host) return json(403, { error: 'origin' });
  if (!process.env.REPORT_TOKEN) return json(503, { error: 'not-configured' });
  const raw = await request.text();
  if (raw.length > 12000) return json(413, { error: 'too-long' });
  let d; try { d = JSON.parse(raw); } catch { return json(400, { error: 'format' }); }
  // Bots fill in the hidden field or answer at once
  if (d?.website || !(Number(d?.seconds) >= 3)) return json(200, { ok: true });
  const page = text(d.page, 120), details = text(d.details, 3000), kind = KINDS[d.kind] ?? KINDS.other, link = text(d.link, 300), nick = text(d.nick, 40);
  if (!/^\/[\w\-/]*$/.test(page) || details.length < 10) return json(400, { error: 'incomplete' });
  if (link && !/^https:\/\/\S+$/.test(link)) return json(400, { error: 'link' });
  if (tooMany(request)) return json(429, { error: 'too-many' });
  const xyz = ['x', 'y', 'z'].map((k) => (/^-?\d{1,5}$/.test(String(d[k] ?? '')) ? `${k} ${d[k]}` : `${k} ?`));
  const body = [`**Page:** \`${page}\``, `**Type:** ${kind}`, xyz.some((v) => !v.endsWith('?')) && `**Coordinates:** ${xyz.join(', ')}`, link && `**Link:** \`${safe(link).replace(/`/g, '')}\``, nick && `**Name for the credits:** ${safe(nick)}`, '', quote(details), '', '_Sent from the form on the wiki. Check it in the game before adding it._'].filter((v) => v !== false && v !== '' || v === '').join('\n');
  const res = await fetch(`https://api.github.com/repos/${REPO}/issues`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.REPORT_TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'underwell-wiki' },
    body: JSON.stringify({ title: `[Info] ${page}: ${kind}`, body, labels: ['info'] }),
  });
  if (!res.ok) { console.error('GitHub answered', res.status); return json(502, { error: 'github' }); }
  return json(200, { ok: true });
}
