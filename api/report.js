// Receives the short message on /contribute/ and opens an issue in the repository, so readers do not need a GitHub account.
// Needs REPORT_TOKEN (see README.md). Without it the form offers GitHub instead.
import { parse, users } from '../src/lib/roblox.js';
import { json, text, safe, quote, foreign, bot, tooMany, github } from './_lib/web.js';
const KINDS = { missing: 'Missing information', wrong: 'Something is wrong', words: 'Translation', other: 'Something else' };

export async function POST(request) {
  if (foreign(request)) return json(403, { error: 'origin' });
  if (!process.env.REPORT_TOKEN) return json(503, { error: 'not-configured' });
  const raw = await request.text();
  if (raw.length > 12000) return json(413, { error: 'too-long' });
  let d; try { d = JSON.parse(raw); } catch { return json(400, { error: 'format' }); }
  if (bot(d)) return json(200, { ok: true });
  const page = text(d.page, 120), details = text(d.details, 3000), kind = KINDS[d.kind] ?? KINDS.other, link = text(d.link, 300), who = parse(text(d.roblox, 200));
  let nick = text(d.nick, 40), profile;
  if (!/^\/[\w\-/]*$/.test(page) || details.length < 10) return json(400, { error: 'incomplete' });
  if (link && !/^https:\/\/\S+$/.test(link)) return json(400, { error: 'link' });
  if (tooMany(request)) return json(429, { error: 'too-many' });
  if (who) { try { [profile] = await users([who]); } catch (e) { console.error(e.message); } nick ||= profile?.name ?? who.name ?? ''; }
  const xyz = ['x', 'y', 'z'].map((k) => (/^-?\d{1,5}$/.test(String(d[k] ?? '')) ? `${k} ${d[k]}` : `${k} ?`));
  const body = [`**Page:** \`${page}\``, `**Type:** ${kind}`, xyz.some((v) => !v.endsWith('?')) && `**Coordinates:** ${xyz.join(', ')}`, link && `**Link:** \`${link.replace(/[`<>]/g, '')}\``, nick && `**Name for the credits:** ${safe(nick)}${profile ? ` (Roblox: ${safe(profile.name)}, ${profile.id})` : ''}`, '', quote(details), '', '_Sent from the form on the wiki. Check it in the game before adding it._'].filter((v) => typeof v === 'string').join('\n');
  try { await github('issues', { title: `[Info] ${page}: ${kind}`, body, labels: ['info'] }); } catch { return json(502, { error: 'github' }); }
  return json(200, { ok: true });
}
