// battle.js — the rules engine of Thornveil Duels, free of any DOM code.
// A duel lasts at most 8 rounds over three lanes (Bloom, Tide, Cinder).
// Each round both heroes refill energy (3, then +1 per round, max 8), draw a
// card, and take turns playing creatures and spells; then every lane clashes:
// creatures strike the foe opposite them, and unopposed power hits the hero.
// First hero to 0 life loses; after round 8 the healthier hero wins, with
// total lanes won as the tiebreak. The engine mutates state and returns event
// lists so the presentation layer can animate exactly what the rules did.

import { buildDeck, instantiate, makeRng } from './deck.js';

export const LANES = [
  { id: 'bloom', name: 'BLOOM LANE', icon: '❀' },
  { id: 'tide', name: 'TIDE LANE', icon: '≈' },
  { id: 'cinder', name: 'CINDER LANE', icon: '♨' },
];
export const MAX_ROUNDS = 8;
export const LANE_CAPACITY = 3;
export const START_LIFE = 24;
/** Morvain plays second with full information, so she starts at 18 life. */
export const AI_START_LIFE = 18;
export const START_HAND = 5;
export const MAX_HAND = 7;

export function energyForRound(round) {
  return Math.min(2 + round, 8);
}

function makeHero(name, title, rng, life = START_LIFE) {
  return {
    name, title,
    life,
    maxLife: life,
    deck: buildDeck(rng),
    hand: [],
    discard: [],
    energy: 0,
    energyMax: 0,
    fatigue: 0,
    lanesWon: 0,
    cardsPlayed: 0,
    damageDealt: 0,
  };
}

export function createGame(seed = 1) {
  const rng = makeRng(seed);
  const state = {
    rng,
    round: 0,
    phase: 'title', // title | player | ai | combat | over
    winner: null, // 'player' | 'ai' | 'draw'
    player: makeHero('You — the Challenger', 'Thornveil duelist', rng),
    ai: makeHero('Morvain, the Veilkeeper', 'Keeper of the three lanes', rng, AI_START_LIFE),
    lanes: LANES.map(() => ({ player: [], ai: [] })),
    log: [],
  };
  for (let i = 0; i < START_HAND; i++) {
    drawCard(state, 'player');
    drawCard(state, 'ai');
  }
  return state;
}

export function opponent(side) {
  return side === 'player' ? 'ai' : 'player';
}

export function log(state, text, tone = '') {
  state.log.push({ text, tone });
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

/** Draw one card; an empty deck bites back with escalating fatigue damage. */
export function drawCard(state, side) {
  const hero = state[side];
  if (hero.deck.length === 0) {
    hero.fatigue += 1;
    hero.life -= hero.fatigue;
    log(state, `${hero.name} has no cards left — fatigue deals ${hero.fatigue}.`, side === 'ai' ? 'good' : 'foe');
    return { type: 'fatigue', side, amount: hero.fatigue };
  }
  const card = instantiate(hero.deck.pop());
  if (hero.hand.length >= MAX_HAND) {
    hero.discard.push(card);
    log(state, `${hero.name}'s hand is full — ${card.def.name} is discarded.`);
    return { type: 'burn', side, card };
  }
  hero.hand.push(card);
  return { type: 'draw', side, card };
}

/** Effective power including permanent buffs and Banner auras in its lane. */
export function creaturePower(state, side, laneIndex, creature) {
  let power = creature.def.power + creature.bonusPower;
  for (const ally of state.lanes[laneIndex][side]) {
    if (ally !== creature && ally.def.ability === 'banner') power += 1;
  }
  return power;
}

export function creatureHealth(creature) {
  return creature.def.health + creature.bonusHealth - creature.damage;
}

export function lanePower(state, side, laneIndex) {
  return state.lanes[laneIndex][side]
    .reduce((sum, c) => sum + creaturePower(state, side, laneIndex, c), 0);
}

export function canPlay(state, side, card, laneIndex) {
  const hero = state[side];
  if (card.def.cost > hero.energy) return false;
  if (card.def.kind === 'creature') {
    return laneIndex != null && state.lanes[laneIndex][side].length < LANE_CAPACITY;
  }
  if (card.def.target === 'lane') return laneIndex != null;
  return true;
}

function damageCreature(state, side, laneIndex, creature, amount, events, source) {
  let remaining = amount;
  if (creature.shieldLeft > 0 && remaining > 0) {
    const absorbed = Math.min(creature.shieldLeft, remaining);
    creature.shieldLeft -= absorbed;
    remaining -= absorbed;
    events.push({ type: 'shield', side, laneIndex, uid: creature.uid, absorbed });
  }
  if (remaining > 0) creature.damage += remaining;
  events.push({ type: 'damage', side, laneIndex, uid: creature.uid, amount, dealt: remaining, source });
}

function damageHero(state, side, amount, events, sourceSide) {
  const hero = state[side];
  hero.life -= amount;
  if (sourceSide) state[sourceSide].damageDealt += amount;
  events.push({ type: 'hero-damage', side, amount });
}

function healHero(state, side, amount, events) {
  const hero = state[side];
  const healed = Math.min(amount, hero.maxLife - hero.life);
  hero.life += healed;
  events.push({ type: 'heal', side, amount: healed });
  return healed;
}

/** Remove dead creatures everywhere; returns death events. */
export function sweepDeaths(state) {
  const events = [];
  state.lanes.forEach((lane, laneIndex) => {
    for (const side of ['player', 'ai']) {
      const dead = lane[side].filter((c) => creatureHealth(c) <= 0);
      for (const c of dead) {
        events.push({ type: 'death', side, laneIndex, uid: c.uid, name: c.def.name });
        log(state, `${c.def.name} falls in the ${LANES[laneIndex].name.toLowerCase()}.`, side === 'ai' ? 'good' : 'foe');
        state[side].discard.push(c);
      }
      lane[side] = lane[side].filter((c) => creatureHealth(c) > 0);
    }
  });
  return events;
}

/**
 * Play a card from hand. laneIndex is required for creatures and lane spells.
 * Returns the events the presentation layer should animate, or null if illegal.
 */
export function playCard(state, side, uid, laneIndex) {
  const hero = state[side];
  const foe = opponent(side);
  const index = hero.hand.findIndex((c) => c.uid === uid);
  if (index === -1) return null;
  const card = hero.hand[index];
  if (!canPlay(state, side, card, laneIndex)) return null;
  hero.hand.splice(index, 1);
  hero.energy -= card.def.cost;
  hero.cardsPlayed += 1;
  const events = [{ type: 'play', side, uid, laneIndex, name: card.def.name, kind: card.def.kind }];
  const who = side === 'player' ? 'You play' : 'Morvain plays';
  const tone = side === 'player' ? 'good' : 'foe';

  if (card.def.kind === 'creature') {
    card.justPlayed = true;
    state.lanes[laneIndex][side].push(card);
    log(state, `${who} ${card.def.name} in the ${LANES[laneIndex].name.toLowerCase()}.`, tone);
    switch (card.def.ability) {
      case 'splash': {
        const targets = [...state.lanes[laneIndex][foe]];
        for (const t of targets) damageCreature(state, foe, laneIndex, t, 1, events, 'splash');
        if (targets.length) log(state, `${card.def.name} splashes the enemy lane for 1.`, tone);
        break;
      }
      case 'heal': {
        const healed = healHero(state, side, 3, events);
        log(state, `${card.def.name} mends ${hero.name} for ${healed}.`, tone);
        break;
      }
      case 'draw': {
        events.push(drawCard(state, side));
        log(state, `${card.def.name} grants insight — a card drawn.`, tone);
        break;
      }
      case 'surge': {
        damageHero(state, foe, 2, events, side);
        log(state, `${card.def.name} surges for 2 to the enemy hero.`, tone);
        break;
      }
      default: break;
    }
  } else {
    hero.discard.push(card);
    log(state, `${who} ${card.def.name}.`, tone);
    switch (card.def.id) {
      case 'verdant-renewal': {
        const healed = healHero(state, side, 5, events);
        log(state, `Verdant Renewal restores ${healed} life.`, tone);
        break;
      }
      case 'second-bloom': {
        events.push(drawCard(state, side), drawCard(state, side));
        log(state, 'Second Bloom draws two cards.', tone);
        break;
      }
      case 'tidal-surge': {
        for (const t of [...state.lanes[laneIndex][foe]]) {
          damageCreature(state, foe, laneIndex, t, 2, events, 'spell');
        }
        log(state, `Tidal Surge crashes over the ${LANES[laneIndex].name.toLowerCase()}.`, tone);
        break;
      }
      case 'thornwall-blessing': {
        for (const ally of state.lanes[laneIndex][side]) {
          ally.bonusPower += 2;
          ally.bonusHealth += 2;
          events.push({ type: 'buff', side, laneIndex, uid: ally.uid });
        }
        log(state, `Thornwall Blessing strengthens the ${LANES[laneIndex].name.toLowerCase()}.`, tone);
        break;
      }
      case 'cinder-blast': {
        damageHero(state, foe, 4, events, side);
        log(state, 'Cinder Blast scorches the enemy hero for 4.', tone);
        break;
      }
      default: break;
    }
  }
  events.push(...sweepDeaths(state));
  checkWinner(state);
  return events;
}

/**
 * Resolve one lane's clash: paired creatures strike each other at once,
 * unopposed creatures hit the enemy hero. Lane power decides who "wins" it.
 */
export function resolveLane(state, laneIndex) {
  const lane = state.lanes[laneIndex];
  const events = [];
  const playerPower = lanePower(state, 'player', laneIndex);
  const aiPower = lanePower(state, 'ai', laneIndex);
  if (playerPower > aiPower) state.player.lanesWon += 1;
  else if (aiPower > playerPower) state.ai.lanesWon += 1;

  const pairs = Math.max(lane.player.length, lane.ai.length);
  for (let i = 0; i < pairs; i++) {
    const mine = lane.player[i];
    const theirs = lane.ai[i];
    if (mine && theirs) {
      const myHit = creaturePower(state, 'player', laneIndex, mine);
      const theirHit = creaturePower(state, 'ai', laneIndex, theirs);
      events.push({ type: 'clash', laneIndex, playerUid: mine.uid, aiUid: theirs.uid });
      damageCreature(state, 'ai', laneIndex, theirs, myHit, events, 'combat');
      damageCreature(state, 'player', laneIndex, mine, theirHit, events, 'combat');
    } else if (mine) {
      const hit = creaturePower(state, 'player', laneIndex, mine);
      events.push({ type: 'strike-hero', side: 'player', laneIndex, uid: mine.uid });
      damageHero(state, 'ai', hit, events, 'player');
      log(state, `${mine.def.name} strikes Morvain for ${hit}.`, 'good');
    } else if (theirs) {
      const hit = creaturePower(state, 'ai', laneIndex, theirs);
      events.push({ type: 'strike-hero', side: 'ai', laneIndex, uid: theirs.uid });
      damageHero(state, 'player', hit, events, 'ai');
      log(state, `${theirs.def.name} strikes you for ${hit}.`, 'foe');
    }
  }
  events.push(...sweepDeaths(state));
  return events;
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  const p = state.player.life;
  const a = state.ai.life;
  if (p <= 0 && a <= 0) state.winner = p === a ? 'draw' : p > a ? 'player' : 'ai';
  else if (a <= 0) state.winner = 'player';
  else if (p <= 0) state.winner = 'ai';
  else if (state.round >= MAX_ROUNDS && state.phase === 'combat-done') {
    if (p !== a) state.winner = p > a ? 'player' : 'ai';
    else if (state.player.lanesWon !== state.ai.lanesWon) {
      state.winner = state.player.lanesWon > state.ai.lanesWon ? 'player' : 'ai';
    } else state.winner = 'draw';
  }
  if (state.winner) state.phase = 'over';
  return state.winner;
}

/** Begin a round: refill energy, draw (not on round 1), hand the turn over. */
export function startRound(state) {
  state.round += 1;
  const events = [];
  for (const side of ['player', 'ai']) {
    state[side].energyMax = energyForRound(state.round);
    state[side].energy = state[side].energyMax;
    if (state.round > 1) events.push(drawCard(state, side));
  }
  for (const lane of state.lanes) {
    for (const side of ['player', 'ai']) {
      for (const c of lane[side]) c.justPlayed = false;
    }
  }
  state.phase = 'player';
  log(state, `— Round ${state.round} of ${MAX_ROUNDS}: ${state.player.energyMax} energy. Your move. —`);
  checkWinner(state);
  return events;
}
