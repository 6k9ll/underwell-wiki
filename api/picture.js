// Receives one picture from the workshop, saves it in the repository without using it anywhere yet, and answers with a sealed
// note that api/propose.js accepts. This way a proposal can carry many pictures without reaching the size limit of a request.
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { session, seal } from './_lib/trust.js';
import { json, foreign, tooMany, github } from './_lib/web.js';

// Every picture is decoded and saved again: this drops hidden data and anything that is not really a picture.
async function draw(data, square, clear) {
  let image = sharp(Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'), { limitInputPixels: 4e7 }).rotate();
  if (!clear) image = image.flatten({ background: '#0c1114' });
  image = square ? (clear ? image.resize(512, 512, { fit: 'inside', withoutEnlargement: true }) : image.resize(640, 640, { fit: 'cover', position: 'attention', withoutEnlargement: true })) : image.resize(1280, 1280, { fit: 'inside', withoutEnlargement: true });
  return image.webp({ quality: 82 }).toBuffer();
}
export async function POST(request) {
  if (foreign(request)) return json(403, { error: 'origin' });
  if (!process.env.REPORT_TOKEN) return json(503, { error: 'not-configured' });
  const raw = await request.text(); if (raw.length > 4_400_000) return json(413, { error: 'big' });
  let d; try { d = JSON.parse(raw); } catch { return json(400, { error: 'format' }); }
  if (typeof d?.data !== 'string' || !/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(d.data)) return json(400, { error: 'picture' });
  if (tooMany(request, session(request) ? 400 : 80, 'picture')) return json(429, { error: 'too-many' });
  let file; try { file = await draw(d.data, d.square === true, d.clear === true); } catch { return json(400, { error: 'picture' }); }
  try {
    const name = String(d.name ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'picture';
    const path = `/img/wiki/sent/${name}-${createHash('sha256').update(file).digest('hex').slice(0, 10)}.webp`;
    const blob = await github('git/blobs', { content: file.toString('base64'), encoding: 'base64' });
    return json(200, { up: seal('picture', `${blob.sha} ${path}`, 864e5), path });
  } catch (e) { console.error(e.message); return json(502, { error: 'github' }); }
}
