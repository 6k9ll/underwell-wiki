import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';
import { pagesLoader } from './lib/pages';

// Text in several languages: English is required, the rest are optional.
const text = z.object({ en: z.string() }).catchall(z.string());

const ores = defineCollection({
  loader: file('src/data/ores.yaml'),
  schema: z.object({
    order: z.number(), kind: z.enum(['ground', 'ore', 'gem', 'unknown']), name: text, material: z.string().optional(),
    depth: z.object({ from: z.number(), to: z.number().optional() }),
    zones: z.array(z.string()).default([]), form: z.string().optional(),
    breaksWith: z.array(z.string()).length(2).optional(), rarity: z.string().optional(),
    toughness: z.number().optional(), xp: z.number().optional(),
    drops: z.object({ item: z.string(), qty: z.string() }).optional(),
    refine: z.object({ by: z.enum(['smelt', 'cut']), into: z.string(), needs: z.number() }).optional(),
    head: z.object({ tier: z.number(), power: z.number() }).optional(),
    handle: z.number().optional(), fuel: z.number().optional(), price: z.number().optional(),
  }),
});
const creatures = defineCollection({
  loader: file('src/data/creatures.yaml'),
  schema: z.object({ order: z.number(), name: text, zones: z.array(z.string()).default([]), effect: z.string().optional(), about: text, survive: text }),
});
const sections = defineCollection({
  loader: file('src/data/sections.yaml'),
  schema: z.object({ order: z.number(), group: z.enum(['world', 'gear', 'progress', 'news']), status: z.enum(['ready', 'partial', 'empty']), image: z.string().optional(), scene: z.string(), name: text }),
});
const named = (path: string) => defineCollection({ loader: file(path), schema: z.object({ name: text }) });
const items = named('src/data/items.yaml');
const terms = named('src/data/terms.yaml');
const codes = defineCollection({ loader: file('src/data/codes.yaml'), schema: z.object({ active: z.boolean(), reward: text }) });
const rarity = z.enum(['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'secret']);
const races = defineCollection({
  loader: file('src/data/races.yaml'),
  schema: z.object({ order: z.number(), name: z.string(), rarity, odds: z.string(), use: z.string(), gives: z.array(z.string()), costs: z.array(z.string()), tiers: z.array(z.string()), source: z.enum(['game', 'players']) }),
});
const gear = defineCollection({
  loader: file('src/data/gear.yaml'),
  schema: z.object({
    order: z.number(), kind: z.enum(['pack', 'schematic', 'drill', 'pickbox', 'packbox', 'relic', 'card', 'helmet', 'alter', 'hold']), name: z.string(), rarity,
    carry: z.number().optional(), damage: z.number().optional(), extra: z.number().optional(), chance: z.number().optional(),
    note: z.string().optional(), from: z.string().optional(), price: z.number().optional(), trade: z.number().optional(), level: z.number().optional(), img: z.string().optional(),
  }),
});
const half = z.enum(['sunwell', 'underwell']);
const xyz = z.tuple([z.number(), z.number(), z.number()]).optional();
const flag = z.boolean().default(false);
const tips = z.array(z.string()).default([]);
const places = defineCollection({
  loader: file('src/data/places.yaml'),
  schema: z.object({
    order: z.number(), half, name: z.string().optional(), zone: z.string().optional(), depth: z.array(z.number()).min(1).max(2).optional(),
    at: z.tuple([z.number(), z.number()]).optional(), rough: flag, left: flag, players: flag, xyz, img: z.string().optional(), beasts: z.array(z.string()).default([]), text: z.string(), tips,
  }),
});
const npcs = defineCollection({
  loader: file('src/data/npcs.yaml'),
  schema: z.object({
    order: z.number(), name: z.string(), half, place: z.string().optional(), visitor: flag, rough: flag, left: flag, players: flag, xyz, img: z.string().optional(), text: z.string(), tips,
    sells: z.array(z.string()).default([]), levels: z.string().optional(), page: z.string().optional(), jobs: z.array(z.object({ name: z.string(), asks: z.string(), pays: z.string() })).default([]),
  }),
});
const unlocks = defineCollection({ loader: file('src/data/unlocks.yaml'), schema: z.object({ level: z.number(), who: z.string(), what: z.string() }) });
const pages = defineCollection({ loader: pagesLoader(['en', 'es', 'pt', 'tr', 'fr', 'de', 'it', 'pl', 'ru', 'id', 'vi', 'ja', 'ko', 'zh']), schema: z.object({}) });

export const collections = { ores, creatures, sections, items, terms, codes, races, gear, places, npcs, unlocks, pages };
