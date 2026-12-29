// Section texts (src/content/pages/en/*.md) as a list of blocks for the editor, and back to Markdown.
// p paragraph, h heading, ul and ol lists, table, img picture with a caption. gap: blank line before it, kept so untouched parts do not change.
export function toBlocks(md) {
  const out = []; let gap = false, last;
  for (const line of md.replace(/\r/g, '').split('\n')) {
    if (!line.trim()) { gap = true; last = undefined; continue; }
    const add = (b) => { last = { ...b, gap: out.length ? gap : false }; out.push(last); gap = false; };
    let m;
    if ((m = line.match(/^## (.*)$/))) { add({ kind: 'h', text: m[1] }); last = undefined; }
    else if ((m = line.match(/^(- |\d+\. )(.*)$/))) { const kind = m[1] === '- ' ? 'ul' : 'ol'; if (last?.kind === kind) last.items.push(m[2]); else add({ kind, items: [m[2]] }); }
    else if (line.startsWith('|')) { if (/^[|\- :]+$/.test(line)) continue; const row = line.replace(/^\||\|\s*$/g, '').split('|').map((c) => c.trim()); if (last?.kind === 'table') last.rows.push(row); else add({ kind: 'table', rows: [row] }); }
    else if ((m = line.match(/^!\[(.*?)\]\((.*?)\)$/))) { add({ kind: 'img', img: m[2], text: m[1] }); last = undefined; }
    else { add({ kind: 'p', text: line }); last = undefined; }
  }
  return out;
}
const one = (b) => ({
  h: () => `## ${b.text}`, p: () => b.text, ul: () => b.items.map((x) => `- ${x}`).join('\n'), ol: () => b.items.map((x, i) => `${i + 1}. ${x}`).join('\n'), img: () => `![${b.text ?? ''}](${b.img})`,
  table: () => b.rows.map((r) => `|${r.map((c) => (c ? ` ${c} ` : ' ')).join('|')}|`).toSpliced(1, 0, `|${b.rows[0].map(() => '---').join('|')}|`).join('\n'),
})[b.kind]();
export const toMd = (blocks) => blocks.map((b, i) => (i ? ((b.gap ?? blocks[i - 1].kind !== 'h') ? '\n\n' : '\n') : '') + one(b)).join('') + '\n';
