// Public Roblox profiles: name and picture. Used by the form (api/roblox.js, api/propose.js) and by the credits (people.ts).
const ask = async (url, body) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
  if (!res.ok) throw new Error(`Roblox answered ${res.status}`);
  return res;
};
// "https://www.roblox.com/es/users/156/profile", "@builderman" or "builderman"
export function parse(text) {
  const s = String(text ?? '').trim(), id = s.match(/^(?:https?:\/\/)?(?:www\.|web\.)?roblox\.com\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?users\/(\d{1,15})(?:[/?#]|$)/i)?.[1];
  if (id) return { id: +id };
  const name = s.match(/^@?(\w{3,20})$/)?.[1];
  return name ? { name } : undefined;
}
// [{ id, name }] for a mix of ids and names, at most 50 of each
export async function users(list) {
  const ids = list.filter((x) => x.id).map((x) => x.id), names = list.filter((x) => !x.id && x.name).map((x) => x.name), out = [];
  if (ids.length) out.push(...(await (await ask('https://users.roblox.com/v1/users', { userIds: ids, excludeBannedUsers: true })).json()).data);
  if (names.length) out.push(...(await (await ask('https://users.roblox.com/v1/usernames/users', { usernames: names, excludeBannedUsers: true })).json()).data);
  return out.map((u) => ({ id: u.id, name: u.name }));
}
// { id: address of the picture }
export async function faces(ids) {
  if (!ids.length) return {};
  const { data } = await (await ask(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${ids.join(',')}&size=150x150&format=Png&isCircular=false`)).json();
  return Object.fromEntries(data.filter((h) => h.state === 'Completed' && new URL(h.imageUrl).hostname.endsWith('.rbxcdn.com')).map((h) => [h.targetId, h.imageUrl]));
}
export const picture = async (url) => Buffer.from(await (await ask(url)).arrayBuffer());
