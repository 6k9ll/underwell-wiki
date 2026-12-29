// Small helpers to build the interface of the workshop.
export type Kid = Node | string | number | false | null | undefined | Kid[];
export const h = (tag: string, attrs: Record<string, any> = {}, ...kids: Kid[]): HTMLElement => {
  const el = document.createElement(tag) as any;
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== false && v !== null) k === 'value' ? 0 : k.startsWith('on') ? el.addEventListener(k.slice(2), v) : k in el && typeof v !== 'string' ? (el[k] = v) : el.setAttribute(k, v === true ? '' : v);
  el.append(...(kids.flat(9) as any[]).filter((x) => x !== undefined && x !== null && x !== false));
  if (attrs.value !== undefined) el.value = attrs.value;
  return el;
};
/** Puts these in place of what an element had. */
export const into = (el: Element, ...kids: Kid[]) => el.replaceChildren(...((kids.flat(9) as any[]).filter((x) => x !== undefined && x !== null && x !== false && x !== '')));
export const copy = <T,>(v: T): T => (v === undefined ? v : structuredClone(v));
export const fill = (s: string, v: Record<string, any>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
export const src = (img: any): string => (typeof img === 'string' ? img : img?.data ?? '');
export const btn = (label: Kid, onclick: (e: any) => void, more: Record<string, any> = {}) => h('button', { type: 'button', class: 'btn quiet', onclick, ...more }, label);
/** A square button with a sign, named for screen readers. */
export const tool = (sign: string, label: string, onclick: (e: any) => void, more: Record<string, any> = {}) => h('button', { type: 'button', class: 'tool', 'aria-label': label, title: label, onclick, ...more }, sign);
/** A text box that grows with what is written. */
export function area(value: string, oninput: (s: string) => void, more: Record<string, any> = {}) {
  const el = h('textarea', { rows: '1', value, ...more, oninput: () => { size(); oninput(el.value); } }) as HTMLTextAreaElement;
  const size = () => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; };
  new ResizeObserver(() => el.clientWidth && size()).observe(el);
  return el;
}
// Pictures are made smaller in the browser before they are kept and sent.
export async function shrink(file: Blob, clear = false, side = 1600, quality = 0.86) {
  const bitmap = await createImageBitmap(file), k = Math.min(1, side / Math.max(bitmap.width, bitmap.height)), canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * k)); canvas.height = Math.max(1, Math.round(bitmap.height * k));
  const c = canvas.getContext('2d')!; if (!clear) { c.fillStyle = '#0c1114'; c.fillRect(0, 0, canvas.width, canvas.height); } c.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  const out = canvas.toDataURL('image/webp', quality);
  return { data: out.startsWith('data:image/webp') ? out : canvas.toDataURL(clear ? 'image/png' : 'image/jpeg', quality) };
}
export const pictureIn = (d: DataTransfer | null) => [...(d?.files ?? [])].filter((f) => f.type.startsWith('image/'));
/** Rows and columns copied from a spreadsheet, or undefined when it is plain text. */
export const cells = (d: DataTransfer | null) => { const s = (d?.getData('text/plain') ?? '').replace(/\r/g, '').replace(/\n$/, ''); return /[\t\n]/.test(s) ? s.split('\n').map((r) => r.split('\t').map((c) => c.trim())) : undefined; };
/** The words that changed between two texts, or undefined when they have too little in common to read them mixed. */
export function wordDiff(a: string, b: string): HTMLElement | undefined {
  const A = a.split(/(?<=\s)/), B = b.split(/(?<=\s)/), out = h('span');
  if (A.length * B.length > 4e5) return;
  const L = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  if (L[0][0] < Math.max(A.length, B.length) * 0.5) return;
  let i = 0, j = 0, tag = '', run = '';
  const put = (t: string, s: string) => { if (t !== tag) { if (run) out.append(tag ? h(tag, {}, run) : run); run = ''; tag = t; } run += s; };
  while (i < A.length || j < B.length) if (i < A.length && j < B.length && A[i] === B[j]) { put('', A[i]); i++; j++; } else if (j >= B.length || (i < A.length && L[i + 1][j] >= L[i][j + 1])) put('del', A[i++]); else put('ins', B[j++]);
  put('end', ''); return out;
}
