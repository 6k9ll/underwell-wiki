// Tells Bing, Yandex, Naver and Seznam which pages changed (https://www.indexnow.org). Google and Brave do not take part.
// node scripts/indexnow.mjs --all      every page
// node scripts/indexnow.mjs <files>    only the pages of the given files
const SITE = 'https://underwell-wiki.vercel.app', KEY = 'ba1f063aa49a186d9cd5098c4b1707d2'; // public on purpose: it matches the file in public/
const args = process.argv.slice(2);
const all = [...(await (await fetch(`${SITE}/sitemap.xml`)).text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const wanted = args.flatMap((f) => {
  const entry = f.match(/^src\/data\/([a-z]+)\/([\w-]+)\.yaml$/), page = f.match(/^src\/content\/pages\/en\/([a-z]+)\.md$/);
  if (page) return [`/${page[1]}/`];
  if (!entry) return [];
  const [, kind, id] = entry;
  return kind === 'codes' ? ['/codes/'] : kind === 'places' ? [`/sunwell/${id}/`, `/underwell/${id}/`] : [`/${kind}/${id}/`, `/${kind}/`];
});
const urlList = args.includes('--all') ? all : all.filter((u) => wanted.some((w) => new URL(u).pathname.slice(3) === w));
if (!urlList.length) { console.log('No page to send'); process.exit(); }
// The first time, the site has to be checked before pages are taken: wait and try again.
for (let turn = 1; ; turn++) {
  const res = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }) });
  const text = await res.text();
  console.log(`${urlList.length} pages sent, answer ${res.status} ${text}`);
  if (res.ok) break;
  if (turn === 6 || !text.includes('SiteVerificationNotCompleted')) process.exit(1);
  await new Promise((done) => setTimeout(done, 120000));
}
