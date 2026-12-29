// Add a language: 1) add it to `languages`, 2) copy en.json to <code>.json and translate it.
// Any key missing from a language file is shown in English.
import en from './en.json';

export const languages = {
  en: 'English', es: 'Español', pt: 'Português', tr: 'Türkçe', fr: 'Français', de: 'Deutsch', it: 'Italiano', pl: 'Polski',
  ru: 'Русский', id: 'Bahasa Indonesia', vi: 'Tiếng Việt', ja: '日本語', ko: '한국어', zh: '简体中文',
} as const;
export type Lang = keyof typeof languages;
export const langs = Object.keys(languages) as Lang[];

const files = import.meta.glob<{ default: Partial<typeof en> }>('./*.json', { eager: true });
export const ui = Object.fromEntries(langs.map((l) => [l, { ...en, ...files[`./${l}.json`]?.default }])) as Record<Lang, typeof en>;

// Text that lives in src/data (notes, names, descriptions): ./data/<lang>.json maps the English text to its translation.
const dict = import.meta.glob<{ default: Record<string, string> }>('./data/*.json', { eager: true });
// A text whose capitals or last full stop change keeps its translation.
const loose = (s: string) => s.toLowerCase().replace(/[.!]+$/, '');
const near = Object.fromEntries(langs.map((l) => [l, new Map(Object.entries(dict[`./data/${l}.json`]?.default ?? {}).map(([k, v]) => [loose(k), v]))]));
export const tr = (s: string, lang: Lang) => dict[`./data/${lang}.json`]?.default[s] ?? near[lang].get(loose(s)) ?? s;
