// Shared by the functions: answers, text cleaning, limits and calls to GitHub.
export const REPO = '6k9ll/underwell-wiki';
export const json = (status, data) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
export const text = (v, max) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
// No mentions, no HTML, no issue references, no Markdown links or pictures: only what was written.
export const safe = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/@/g, '@\u200b').replace(/#(?=\d)/g, '#\u200b').replace(/[[\]|`]/g, '\\$&').replace(/https?:/gi, (m) => m.replace(':', '\u200b:'));
export const quote = (s) => safe(s).split('\n').map((l) => `> ${l}`).join('\n');

export function foreign(request) {
  const origin = request.headers.get('origin'), host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try { return !origin || new URL(origin).host !== host; } catch { return true; }
}
// Bots fill in the hidden field or answer at once
export const bot = (d) => Boolean(d?.website) || !(Number(d?.seconds) >= 3);

// Limits per address every ten minutes, more for collaborators. Kept in memory only: nothing about the sender is stored.
const recent = new Map();
export function tooMany(request, most = 5, what = 'send') {
  const who = `${what} ${(request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'}`, now = Date.now();
  const times = (recent.get(who) ?? []).filter((t) => now - t < 6e5);
  if (times.length >= most) return true;
  recent.set(who, [...times, now]);
  if (recent.size > 2000) recent.delete(recent.keys().next().value);
  return false;
}

export async function github(path, body, method = body ? 'POST' : 'GET') {
  const res = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.REPORT_TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'underwell-wiki' },
    body: body && JSON.stringify(body),
  });
  if (res.status === 404 && method === 'GET') return null;
  if (!res.ok) { console.error('GitHub answered', res.status, method, path.split('?')[0]); throw new Error('github'); }
  return res.status === 204 ? null : res.json();
}
