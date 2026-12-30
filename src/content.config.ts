import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { pagesLoader } from './lib/pages';

// Every entry is one file: src/data/<collection>/<id>.yaml. Text is written in English and translated in src/i18n/data.
const text = z.string();
const from = (name: string) => glob({ pattern: '*.yaml', base: `src/data/${name}`, generateId: ({ entry }) => entry.replace(/\.yaml$/, '') });
const order = z.number().default(999);
// Pictures: address on the wiki, such as /img/wiki/duke.webp (the file is in public/img/wiki).
const img = z.string().optional();

const ores = defineCollection({
  loader: from('ores'),
  schema: z.object({
    order, kind: z.enum(['ground', 'ore', 'gem', 'unknown']), name: text, material: z.string().optional(),
    depth: z.object({ from: z.number(), to: z.number().optional() }),
    zones: z.array(z.string()).default([]), form: z.string().optional(),
    breaksWith: z.array(z.string()).length(2).optional(), rarity: z.string().optional(),
    toughness: z.number().optional(), xp: z.number().optional(),
    drops: z.object({ item: z.string(), qty: z.string() }).optional(),
    refine: z.object({ by: z.enum(['smelt', 'cut']), into: z.string(), needs: z.number() }).optional(),
    head: z.object({ tier: z.number(), power: z.number() }).optional(),
    handle: z.number().optional(), fuel: z.number().optional(), price: z.number().optional(), img,
  }),
});
const creatures = defineCollection({
  loader: from('creatures'),
  schema: z.object({ order, name: text, zones: z.array(z.string()).default([]), effect: z.string().optional(), about: text, survive: text, img }),
});
const sections = defineCollection({
  loader: from('sections'),
  schema: z.object({ order, group: z.enum(['start', 'world', 'gear', 'progress', 'news', 'wiki']), icon: z.string(), scene: z.string(), name: text, related: z.array(z.string()).default([]) }),
});
const named = (name: string) => defineCollection({ loader: from(name), schema: z.object({ name: text }) });
// Fan art. date is written by api/propose.js when it arrives.
const arts = defineCollection({ loader: from('arts'), schema: z.object({ name: z.string(), by: z.string(), img: z.string(), about: z.string().optional(), date: z.coerce.date().optional() }) });
const items = defineCollection({ loader: from('items'), schema: z.object({ name: text, img }) });
const terms = named('terms');
const codes = defineCollection({ loader: from('codes'), schema: z.object({ active: z.boolean(), reward: text }) });
const rarity = z.enum(['common', 'uncommon', 'rare', 'rare-plus', 'epic', 'epic-plus', 'legendary', 'mythic', 'secret']);
const races = defineCollection({
  loader: from('races'),
  schema: z.object({ order, name: z.string(), rarity, odds: z.string(), use: z.string(), gives: z.array(z.string()), costs: z.array(z.string()), tiers: z.array(z.string()), source: z.enum(['game', 'players']), icon: z.string() }),
});
const gear = defineCollection({
  loader: from('gear'),
  schema: z.object({
    order, kind: z.enum(['pack', 'schematic', 'drill', 'pickbox', 'packbox', 'relic', 'card', 'helmet', 'outfit', 'alter', 'hold', 'item', 'lantern', 'eventlantern', 'burlpick', 'eventpick', 'eventpack', 'shipitem', 'eventitem', 'consumable', 'pass', 'potion']), name: z.string(), rarity: rarity.optional(), color: z.string().optional(),
    carry: z.number().optional(), damage: z.number().optional(), extra: z.number().optional(), chance: z.number().optional(),
    note: z.string().optional(), about: z.string().optional(), cap: z.number().optional(), from: z.string().optional(), price: z.number().optional(), trade: z.number().optional(), cost: z.string().optional(), ginger: z.number().optional(), robux: z.number().optional(), place: z.string().optional(), event: z.string().optional(), quest: z.string().optional(), level: z.number().optional(), img,
  }),
});
const half = z.enum(['sunwell', 'underwell']);
const xyz = z.tuple([z.number(), z.number(), z.number()]).optional();
const flag = z.boolean().default(false);
const tips = z.array(z.string()).default([]);
const places = defineCollection({
  loader: from('places'),
  schema: z.object({
    order, half, name: z.string().optional(), zone: z.string().optional(), depth: z.array(z.number()).min(1).max(2).optional(),
    at: z.tuple([z.number(), z.number()]).optional(), rough: flag, left: flag, players: flag, xyz, img, beasts: z.array(z.string()).default([]), text, tips, reach: text.optional(),
    // stations: things to use there; `to` is the page that explains them.
    stations: z.array(z.object({ name: text, img: z.string(), text, to: z.string() })).default([]), shots: z.array(z.object({ img: z.string(), text })).default([]),
  }),
});
const npcs = defineCollection({
  loader: from('npcs'),
  schema: z.object({
    order, name: z.string(), half, place: z.string().optional(), visitor: flag, rough: flag, left: flag, players: flag, xyz, img, text, tips,
    at: z.tuple([z.number(), z.number()]).optional(), shots: z.array(z.object({ img: z.string(), text })).default([]),
    // also: other places where the same person stands. talk: what they answer, summed up in our own words.
    also: z.array(z.object({ place: z.string(), xyz, rough: flag })).default([]), talk: z.array(z.object({ ask: text, says: text })).default([]),
    sells: z.array(z.string()).default([]), shop: z.boolean().default(false), levels: z.string().optional(), page: z.string().optional(),
  }),
});
const quests = defineCollection({
  loader: from('quests'),
  schema: z.object({
    order, name: text, npc: z.string(), with: z.array(z.string()).default([]), asks: text, needs: text.optional(), level: z.number().optional(),
    coins: z.number().optional(), xp: z.number().optional(), reward: text.optional(), players: flag, tips,
    // Race trials: the race they raise and the tier they give (1 awakened, 2 tempered, 3 ascended, 4 bonded).
    race: z.string().optional(), tier: z.number().min(1).max(4).optional(),
    steps: z.array(z.object({ text, img, xyz, tip: text.optional() })).default([]),
  }),
});
const unlocks = defineCollection({ loader: from('unlocks'), schema: z.object({ level: z.number(), who: z.string(), what: z.string() }) });
// One file per accepted change, added by api/propose.js. roblox: number of the profile.
const contributions = defineCollection({ loader: from('contributions'), schema: z.object({ name: z.string(), roblox: z.number().optional(), entry: z.string(), did: z.enum(['add', 'edit']).default('edit'), date: z.coerce.date() }) });
// The people who run the wiki. started: who began it.
const team = defineCollection({ loader: from('team'), schema: z.object({ order, name: z.string(), roblox: z.number().optional(), discord: z.string().optional(), started: flag }) });
const pages = defineCollection({ loader: pagesLoader(['en', 'es', 'pt', 'tr', 'fr', 'de', 'it', 'pl', 'ru', 'id', 'vi', 'ja', 'ko', 'zh']), schema: z.object({}) });

export const collections = { arts, ores, creatures, sections, items, terms, codes, races, gear, places, npcs, quests, unlocks, contributions, team, pages };
