// Earlier versions of an entry. ?type&id: the last changes. With &at=<commit>: the entry as it was then, ready for the workshop.
import { parse } from 'yaml';
import { FORMS, LANGS, fileOf, clean } from '../src/lib/forms.js';
import { toBlocks } from '../src/lib/blocks.js';
import { json, github, tooMany } from './_lib/web.js';
export async function GET(request) {
  const q = new URL(request.url).searchParams, type = q.get('type') ?? '', id = q.get('id') ?? '', at = q.get('at') ?? '';
  if (!Object.hasOwn(FORMS, type) || !/^[\w-]{1,60}$/.test(id) || (at && !/^[0-9a-f]{40}$/.test(at))) return json(400, { error: 'format' });
  if (!process.env.REPORT_TOKEN) return json(503, { error: 'not-configured' });
  if (tooMany(request, 120, 'history')) return json(429, { error: 'too-many' });
  const answer = (data) => { const r = json(200, data); r.headers.set('Cache-Control', at ? 'public, s-maxage=86400' : 'public, s-maxage=30'); return r; };
  try {
    if (at) {
      const f = await github(`contents/${fileOf(type, id)}?ref=${at}`); if (!f) return json(404, { error: 'gone' });
      const raw = Buffer.from(f.content, 'base64').toString('utf8'), was = type === 'pages' ? { body: toBlocks(raw) } : { ...parse(raw), ...(type === 'codes' && { id }) }, data = {};
      for (const f of FORMS[type]) try { const v = clean(f, was[f.key]); if (v !== undefined) data[f.key] = v; } catch {}
      return answer({ data });
    }
    const list = await github(`commits?path=${encodeURIComponent(fileOf(type, id))}&per_page=15`);
    return answer({ list: list.map((c) => { const title = c.commit.message.split('\n')[0]; return { at: c.sha, date: c.commit.author.date, who: title.match(/\(([^()#]{1,40})\)(?: \(#\d+\))?$/)?.[1] ?? '' }; }) });
  } catch (e) { console.error(e.message); return json(502, { error: 'github' }); }
}
