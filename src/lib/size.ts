// Width and height of a picture of the wiki, so the page does not jump while it loads.
import sharp from 'sharp';
const seen = new Map<string, Promise<[number, number]>>();
export const sized = (src: string) => { if (!seen.has(src)) seen.set(src, sharp(`public${src}`).metadata().then((m) => [m.width ?? 640, m.height ?? 480], () => [640, 480])); return seen.get(src)!; };
