// ai.js — Morvain, the Veilkeeper: the opposing duelist's brain.
// The AI scores every legal (card, lane) play with a transparent heuristic —
// favourable trades, unopposed face damage, splash value, banner synergy,
// healing when hurt, lethal burn — then plays its best option, re-scores, and
// repeats until its energy is spent or nothing scores above passing. A small
// seeded jitter keeps it from being perfectly predictable between duels.

import {
  LANE_CAPACITY, canPlay, creatureHealth, creaturePower, lanePower,
} from './battle.js';

function scoreCreature(state, card, laneIndex) {
  const lane = state.lanes[laneIndex];
  const allies = lane.ai;
  const enemies = lane.player;
  const power = card.def.power;
  const health = card.def.health;
  let score = power * 1.15 + health * 0.85 - card.def.cost * 0.55;

  // The creature it will face is the one in its slot: index == allies.length.
  const slot = allies.length;
  const foe = enemies[slot];
  if (!foe) {
    score += power * 1.5; // unopposed: straight to the hero
  } else {
    const foePower = creaturePower(state, 'player', laneIndex, foe);
    const foeHealth = creatureHealth(foe);
    if (power >= foeHealth) score += 3.2 + foe.def.cost * 0.7; // clean kill
    if (foePower >= health) score -= 2.4; // dies in the trade
    else score += 1.1; // survives the clash
    if (power < foeHealth && foePower < health) score -= 0.6; // stalemate slot
  }
  // Blocking an unopposed enemy attacker is worth its face damage.
  if (enemies.length > allies.length) {
    const attacker = enemies[allies.length];
    score += creaturePower(state, 'player', laneIndex, attacker) * 0.9;
  }
  switch (card.def.ability) {
    case 'splash': {
      const wounded = enemies.filter((e) => creatureHealth(e) <= 1).length;
      score += enemies.length * 1.3 + wounded * 3.4;
      break;
    }
    case 'heal': score += state.ai.life <= 12 ? 3.4 : 1.2; break;
    case 'draw': score += 2.1; break;
    case 'banner': score += allies.length * 2.0; break;
    case 'shield': score += 1.0; break;
    case 'surge': score += state.player.life <= 6 ? 5.0 : 2.6; break;
    default: break;
  }
  // Prefer lanes it is losing, to flip the lane-win tally.
  const diff = lanePower(state, 'ai', laneIndex) - lanePower(state, 'player', laneIndex);
  if (diff < 0) score += Math.min(-diff, power) * 0.35;
  if (allies.length >= LANE_CAPACITY) return -Infinity;
  return score;
}

function scoreSpell(state, card, laneIndex) {
  switch (card.def.id) {
    case 'verdant-renewal':
      return state.ai.life <= 10 ? 7.5 : state.ai.life <= 15 ? 3.4 : 0.4;
    case 'second-bloom':
      return state.ai.hand.length <= 5 ? 4.6 : 1.6;
    case 'cinder-blast':
      return state.player.life <= 4 ? 30 : 5.2;
    case 'tidal-surge': {
      const enemies = state.lanes[laneIndex].player;
      if (!enemies.length) return -Infinity;
      const kills = enemies.filter((e) => creatureHealth(e) <= 2).length;
      return enemies.length * 2.0 + kills * 3.6 - 1.2;
    }
    case 'thornwall-blessing': {
      const allies = state.lanes[laneIndex].ai;
      if (!allies.length) return -Infinity;
      return allies.length * 3.1;
    }
    default: return 1;
  }
}

/**
 * The AI's next play as { uid, laneIndex }, or null to pass the turn.
 * Called repeatedly by the turn orchestrator so each play animates in turn.
 */
export function chooseAiPlay(state) {
  let best = null;
  for (const card of state.ai.hand) {
    if (card.def.cost > state.ai.energy) continue;
    const laneOptions = card.def.kind === 'creature' || card.def.target === 'lane'
      ? [0, 1, 2] : [null];
    for (const laneIndex of laneOptions) {
      if (!canPlay(state, 'ai', card, laneIndex)) continue;
      const base = card.def.kind === 'creature'
        ? scoreCreature(state, card, laneIndex)
        : scoreSpell(state, card, laneIndex);
      const score = base + state.rng() * 1.8;
      if (best === null || score > best.score) best = { uid: card.uid, laneIndex, score };
    }
  }
  // Pass rather than waste a card on a dreadful board, unless energy would rot.
  if (best && best.score < 0.6 && state.ai.energy < state.ai.energyMax) return null;
  return best;
}
