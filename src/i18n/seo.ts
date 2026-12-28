// Titles and descriptions for search results, for the pages people look for most. A language without its own uses the name and first lines of the page.
import type { Lang } from './ui';
export const seo: Partial<Record<Lang, Record<string, [string, string]>>> = {
  en: {
    ores: ['Underwell ores: every ore by depth, pickaxe and price', 'All ores and gems in Underwell on Roblox: the depth where each one appears, the pickaxe that breaks it and what it sells for.'],
    npcs: ['Underwell NPCs: locations, coordinates and what they sell', 'Every NPC in Underwell on Roblox: where to find them in Sunwell and in the caves, their coordinates, their quests and what they sell.'],
    creatures: ['Underwell creatures: what they do and how to survive', 'Every creature in the caves of Underwell on Roblox, from the Dweller to the crystal worm: where it lives, what it does and how to survive it.'],
    races: ['Underwell races: odds, buffs, tiers and trials', 'All Underwell races on Roblox: the chance of each one, what it gives and costs, its four tiers and how to raise them with Yonca.'],
    relics: ['Underwell relics: every relic and what it does', 'Every relic in Underwell on Roblox with its effect and where it comes from. You can have two active at once.'],
    quests: ['Underwell quests: steps, givers and rewards', 'Every known quest in Underwell on Roblox: who gives it, what it asks for, its steps and its reward.'],
    pickaxes: ['Underwell pickaxes: heads, handles and schematics', 'Every pickaxe head, handle and schematic in Underwell on Roblox, with power, speed, level and price.'],
    sunwell: ['Sunwell map: every place and NPC in the Underwell town', 'Interactive map of Sunwell, the town of Underwell on Roblox: the elevator, the workshop, the harbour, the library and everyone in town.'],
    underwell: ['Underwell map: every cave by depth', 'Interactive map of the caves of Underwell on Roblox: each zone with its depth, its ores, its creatures and its people.'],
    guides: ['Underwell beginner guide and controls', 'How to start in Underwell on Roblox: first steps, what to mine first, and every control for keyboard and controller.'],
    forge: ['Underwell forge guide: pickaxes, smelting and gems', 'How the forge works in Underwell on Roblox: the steps on the anvil, what each head needs, smelting ingots and cutting gems.'],
    events: ['Underwell winter event and circus', 'The Underwell winter event on Roblox: gingerbread men, Father Underwell, Sleigh Run and the advent calendar, plus Jinglejack\'s circus.'],
  },
  es: {
    ores: ['Minerales de Underwell: profundidad, pico y precio', 'Todos los minerales y gemas de Underwell en Roblox: a qué profundidad aparece cada uno, con qué pico se rompe y por cuánto se vende.'],
    npcs: ['NPC de Underwell: dónde están, coordenadas y qué venden', 'Todos los NPC de Underwell en Roblox: dónde encontrarlos en Sunwell y en las cuevas, sus coordenadas, sus misiones y qué venden.'],
    creatures: ['Criaturas de Underwell: qué hacen y cómo sobrevivir', 'Todas las criaturas de las cuevas de Underwell en Roblox: dónde vive cada una, qué hace y cómo sobrevivir.'],
    races: ['Razas de Underwell: probabilidades, mejoras y niveles', 'Todas las razas de Underwell en Roblox: la probabilidad de cada una, qué da y qué cuesta, sus cuatro niveles y cómo subirlos con Yonca.'],
    relics: ['Reliquias de Underwell: todas y qué hacen', 'Todas las reliquias de Underwell en Roblox, con su efecto y de dónde salen. Puedes tener dos activas a la vez.'],
    quests: ['Misiones de Underwell: pasos, quién las da y recompensas', 'Todas las misiones conocidas de Underwell en Roblox: quién la da, qué pide, sus pasos y su recompensa.'],
    pickaxes: ['Picos de Underwell: cabezas, mangos y esquemas', 'Todas las cabezas, mangos y esquemas de pico de Underwell en Roblox, con poder, velocidad, nivel y precio.'],
    sunwell: ['Mapa de Sunwell: lugares y NPC del pueblo de Underwell', 'Mapa interactivo de Sunwell, el pueblo de Underwell en Roblox: el ascensor, el taller, el puerto, la biblioteca y sus personajes.'],
    underwell: ['Mapa de Underwell: todas las cuevas por profundidad', 'Mapa interactivo de las cuevas de Underwell en Roblox: cada zona con su profundidad, sus minerales, sus criaturas y sus personajes.'],
    guides: ['Guía de Underwell para empezar y controles', 'Cómo empezar en Underwell en Roblox: primeros pasos, qué picar primero y todos los controles de teclado y mando.'],
    forge: ['Forja de Underwell: picos, fundición y gemas', 'Cómo funciona la forja de Underwell en Roblox: los pasos en el yunque, qué necesita cada cabeza, cómo fundir lingotes y tallar gemas.'],
    events: ['Evento de invierno y circo de Underwell', 'El evento de invierno de Underwell en Roblox: hombres de jengibre, Father Underwell, Sleigh Run y el calendario de adviento, además del circo de Jinglejack.'],
  },
};
