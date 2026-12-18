// deck.js — the card pool and deck construction for Thornveil Duels.
// Every card in the game is defined here: three factions (Bloom, Tide, Cinder)
// plus Thorn spells, six keyword abilities, and the art motif each card wears.
// Decks are built from the pool by rarity weight and shuffled with a seeded RNG
// so screenshot scenes and play-tests are perfectly reproducible.

export const FACTIONS = {
  bloom:  { label: 'Bloom',  icon: '❀' },
  tide:   { label: 'Tide',   icon: '≈' },
  cinder: { label: 'Cinder', icon: '♨' },
  thorn:  { label: 'Thorn',  icon: '✦' },
};

export const ABILITIES = {
  shield: { icon: '🛡', name: 'Shield', text: 'Shield 2 — absorbs the first 2 damage it takes.' },
  splash: { icon: '💦', name: 'Splash', text: 'Splash — when played, deals 1 damage to every enemy in its lane.' },
  heal:   { icon: '✚', name: 'Mend',   text: 'Mend — when played, restores 3 life to your hero.' },
  draw:   { icon: '◈', name: 'Insight', text: 'Insight — when played, draw a card.' },
  banner: { icon: '⚑', name: 'Banner', text: 'Banner — your other creatures in this lane have +1 Power.' },
  surge:  { icon: '⚡', name: 'Surge',  text: 'Surge — when played, deals 2 damage to the enemy hero.' },
};

// kind: 'creature' goes to a lane; 'spell' resolves at once (target: 'lane' | 'none').
// art: motif key drawn procedurally by render-cards.js.
export const CARD_POOL = [
  // ---- Bloom: sturdy growers, healing and banners ----
  { id: 'sproutling', name: 'Sproutling', faction: 'bloom', kind: 'creature', cost: 1, power: 2, health: 2, ability: null, rarity: 'common', art: 'sprout', flavor: 'It dreams of being a forest.' },
  { id: 'mossback', name: 'Mossback Tortoise', short: 'Mossback', faction: 'bloom', kind: 'creature', cost: 2, power: 1, health: 5, ability: 'shield', rarity: 'common', art: 'tortoise', flavor: 'A hill that decided to walk.' },
  { id: 'briar-fox', name: 'Briar Fox', faction: 'bloom', kind: 'creature', cost: 2, power: 3, health: 2, ability: null, rarity: 'common', art: 'fox', flavor: 'Nine thorns, zero mercy.' },
  { id: 'grove-warden', name: 'Grove Warden', faction: 'bloom', kind: 'creature', cost: 3, power: 3, health: 4, ability: 'banner', rarity: 'rare', art: 'stag', flavor: 'Where she stands, the lane stands taller.' },
  { id: 'petal-mender', name: 'Petal Mender', faction: 'bloom', kind: 'creature', cost: 3, power: 2, health: 3, ability: 'heal', rarity: 'common', art: 'moth', flavor: 'She stitches heroes back together.' },
  { id: 'elder-oakheart', name: 'Elder Oakheart', short: 'Oakheart', faction: 'bloom', kind: 'creature', cost: 6, power: 5, health: 8, ability: 'shield', rarity: 'epic', art: 'treant', flavor: 'Older than the Veil. Angrier, too.' },
  // ---- Tide: insight, splash and slippery serpents ----
  { id: 'foam-sprite', name: 'Foam Sprite', faction: 'tide', kind: 'creature', cost: 1, power: 1, health: 2, ability: 'draw', rarity: 'common', art: 'sprite', flavor: 'It knows what you will draw. It giggles.' },
  { id: 'reef-serpent', name: 'Reef Serpent', faction: 'tide', kind: 'creature', cost: 3, power: 4, health: 3, ability: null, rarity: 'common', art: 'serpent', flavor: 'The reef is only mostly coral.' },
  { id: 'brine-herald', name: 'Brine Herald', faction: 'tide', kind: 'creature', cost: 4, power: 3, health: 4, ability: 'splash', rarity: 'rare', art: 'herald', flavor: 'His arrival is announced by drowning.' },
  { id: 'pearl-oracle', name: 'Pearl Oracle', faction: 'tide', kind: 'creature', cost: 4, power: 2, health: 5, ability: 'draw', rarity: 'rare', art: 'oracle', flavor: 'Every pearl is a postponed prophecy.' },
  { id: 'abyss-kraken', name: 'Abyss Kraken', faction: 'tide', kind: 'creature', cost: 7, power: 7, health: 7, ability: 'splash', rarity: 'epic', art: 'kraken', flavor: 'The lane was a ship, once.' },
  // ---- Cinder: fast damage and hero burn ----
  { id: 'ash-imp', name: 'Ash Imp', faction: 'cinder', kind: 'creature', cost: 1, power: 2, health: 1, ability: 'surge', rarity: 'common', art: 'imp', flavor: 'Small. Flammable. Enthusiastic.' },
  { id: 'ember-hound', name: 'Ember Hound', faction: 'cinder', kind: 'creature', cost: 2, power: 3, health: 2, ability: null, rarity: 'common', art: 'hound', flavor: 'It fetches. The stick is on fire. So is the yard.' },
  { id: 'slag-golem', name: 'Slag Golem', faction: 'cinder', kind: 'creature', cost: 4, power: 4, health: 5, ability: null, rarity: 'common', art: 'golem', flavor: 'Forged from everything the forge rejected.' },
  { id: 'pyre-dancer', name: 'Pyre Dancer', faction: 'cinder', kind: 'creature', cost: 5, power: 5, health: 4, ability: 'surge', rarity: 'rare', art: 'dancer', flavor: 'Her finale is always the same. It always works.' },
  { id: 'cinder-phoenix', name: 'Cinder Phoenix', short: 'Phoenix', faction: 'cinder', kind: 'creature', cost: 6, power: 6, health: 5, ability: 'splash', rarity: 'epic', art: 'phoenix', flavor: 'Death is just its intermission.' },
  // ---- Thorn spells: one-shot twists ----
  { id: 'verdant-renewal', name: 'Verdant Renewal', short: 'Renewal', faction: 'thorn', kind: 'spell', cost: 2, target: 'none', rarity: 'common', art: 'renewal', spellText: 'Restore 5 life to your hero.', flavor: 'Spring, bottled.' },
  { id: 'second-bloom', name: 'Second Bloom', faction: 'thorn', kind: 'spell', cost: 2, target: 'none', rarity: 'common', art: 'bloomspell', spellText: 'Draw 2 cards.', flavor: 'Every garden gets one encore.' },
  { id: 'tidal-surge', name: 'Tidal Surge', faction: 'thorn', kind: 'spell', cost: 3, target: 'lane', rarity: 'rare', art: 'wave', spellText: 'Deal 2 damage to every enemy creature in a lane.', flavor: 'The sea keeps its appointments.' },
  { id: 'thornwall-blessing', name: 'Thornwall Blessing', short: 'Thornwall', faction: 'thorn', kind: 'spell', cost: 3, target: 'lane', rarity: 'rare', art: 'thornwall', spellText: 'Your creatures in a lane gain +2 Power and +2 Health.', flavor: 'Grow thorns. Grow taller.' },
  { id: 'cinder-blast', name: 'Cinder Blast', faction: 'thorn', kind: 'spell', cost: 4, target: 'none', rarity: 'rare', art: 'blast', spellText: 'Deal 4 damage to the enemy hero.', flavor: 'Diplomacy, at high temperature.' },
];

export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));

/** Deterministic RNG (mulberry32) so staged scenes and tests repeat exactly. */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh 26-card deck: commons x2, rares x2, epics x1, shuffled. */
export function buildDeck(rng) {
  const deck = [];
  for (const card of CARD_POOL) {
    const copies = card.rarity === 'epic' ? 1 : 2;
    for (let i = 0; i < copies; i++) deck.push(card.id);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

let instanceSeq = 0;
/** A live card instance: pool definition plus mutable battle state. */
export function instantiate(cardId) {
  const def = CARD_BY_ID[cardId];
  instanceSeq += 1;
  return {
    uid: `c${instanceSeq}`,
    def,
    damage: 0,
    bonusPower: 0,
    bonusHealth: 0,
    shieldLeft: def.ability === 'shield' ? 2 : 0,
    justPlayed: false,
  };
}
