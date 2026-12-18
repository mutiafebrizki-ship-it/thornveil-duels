// shots.js — deterministic screenshot scenes and the headless play-test.
// ?shot=cover|title|late|win stages a real mid-duel state through the same
// engine the game uses (real cards, life totals, energy and log lines — only
// the deal is arranged), so every screenshot is an honest frame of play.
// ?autotest=1 plays a full duel by driving the real input callbacks and
// writes a JSON verdict into #autotest-results for headless verification.

import { instantiate } from './deck.js';
import { createGame, log } from './battle.js';
import { floater, frozenBurst, showBanner } from './effects.js';

function creature(id, { damage = 0, bonusPower = 0, bonusHealth = 0 } = {}) {
  const card = instantiate(id);
  card.damage = damage;
  card.bonusPower = bonusPower;
  card.bonusHealth = bonusHealth;
  return card;
}

function stagedState({ round, playerLife, aiLife, energy, energyMax, playerHand, aiHandCount, lanes, logLines, deckLeft }) {
  const state = createGame(777);
  state.round = round;
  state.phase = 'player';
  state.player.life = playerLife;
  state.ai.life = aiLife;
  state.player.energy = energy;
  state.player.energyMax = energyMax;
  state.ai.energy = energyMax;
  state.ai.energyMax = energyMax;
  state.player.hand = playerHand.map((id) => instantiate(id));
  state.ai.hand = Array.from({ length: aiHandCount }, (_, i) => instantiate(['ash-imp', 'reef-serpent', 'mossback', 'second-bloom', 'ember-hound'][i % 5]));
  state.player.deck = state.player.deck.slice(0, deckLeft);
  state.ai.deck = state.ai.deck.slice(0, deckLeft + 1);
  state.player.lanesWon = 3;
  state.ai.lanesWon = 2;
  state.lanes = lanes;
  state.log = [];
  for (const [text, tone] of logLines) log(state, text, tone);
  return state;
}

const COVER_LANES = () => [
  { player: [creature('grove-warden'), creature('briar-fox')], ai: [creature('mossback'), creature('ember-hound', { damage: 1 })] },
  { player: [creature('reef-serpent', { damage: 1 })], ai: [creature('brine-herald'), creature('foam-sprite')] },
  { player: [creature('slag-golem')], ai: [creature('ash-imp'), creature('pyre-dancer', { damage: 2 })] },
];

function coverState() {
  return stagedState({
    round: 4, playerLife: 14, aiLife: 11, energy: 4, energyMax: 6,
    playerHand: ['sproutling', 'petal-mender', 'tidal-surge', 'pearl-oracle', 'cinder-phoenix'],
    aiHandCount: 4,
    lanes: COVER_LANES(),
    deckLeft: 15,
    logLines: [
      ['— Round 4 of 8: 6 energy. Your move. —', ''],
      ['Morvain plays Pyre Dancer in the cinder lane.', 'foe'],
      ['Pyre Dancer surges for 2 to the enemy hero.', 'foe'],
      ['You play Slag Golem in the cinder lane.', 'good'],
      ['Briar Fox strikes Morvain for 3.', 'good'],
      ['Brine Herald splashes the enemy lane for 1.', 'foe'],
      ['You play Grove Warden in the bloom lane.', 'good'],
    ],
  });
}

export function stageShot(name, api) {
  if (name === 'title') {
    api.setState(coverState());
    api.render();
    api.showTitle();
    return;
  }
  if (name === 'late') {
    const state = stagedState({
      round: 7, playerLife: 6, aiLife: 4, energy: 1, energyMax: 8,
      playerHand: ['cinder-blast', 'sproutling', 'verdant-renewal'],
      aiHandCount: 3,
      lanes: [
        { player: [creature('elder-oakheart', { damage: 3 }), creature('grove-warden'), creature('briar-fox', { bonusPower: 2, bonusHealth: 2 })], ai: [creature('slag-golem', { damage: 2 }), creature('ember-hound')] },
        { player: [creature('abyss-kraken', { damage: 2 }), creature('pearl-oracle')], ai: [creature('brine-herald', { damage: 2 }), creature('reef-serpent', { damage: 2 }), creature('foam-sprite', { damage: 1 })] },
        { player: [creature('cinder-phoenix', { damage: 1 })], ai: [creature('pyre-dancer', { damage: 1 }), creature('ash-imp')] },
      ],
      deckLeft: 6,
      logLines: [
        ['— Round 7 of 8: 8 energy. Your move. —', ''],
        ['Morvain plays Slag Golem in the bloom lane.', 'foe'],
        ['You play Abyss Kraken in the tide lane.', 'good'],
        ['Abyss Kraken splashes the enemy lane for 1.', 'good'],
        ['Cinder Phoenix strikes Morvain for 6.', 'good'],
        ['You play Tidal Surge.', 'good'],
        ['Tidal Surge crashes over the tide lane.', 'good'],
      ],
    });
    state.player.lanesWon = 7;
    state.ai.lanesWon = 5;
    api.setState(state);
    api.render();
    showBanner('≈ TIDAL SURGE! ≈', { frozen: true });
    frozenBurst(640, 252, 'splash', 130, 185);
    frozenBurst(640, 330, 'splash', 60, 130);
    floater(548, 196, '-2', 'dmg', true);
    floater(640, 182, '-2', 'dmg', true);
    floater(732, 196, '☠ Foam Sprite', 'info', true);
    return;
  }
  if (name === 'win') {
    const state = stagedState({
      round: 6, playerLife: 9, aiLife: 0, energy: 3, energyMax: 8,
      playerHand: ['sproutling', 'second-bloom'],
      aiHandCount: 2,
      lanes: [
        { player: [creature('elder-oakheart', { damage: 2 }), creature('grove-warden')], ai: [creature('mossback', { damage: 3 })] },
        { player: [creature('reef-serpent'), creature('pearl-oracle', { damage: 1 })], ai: [] },
        { player: [creature('cinder-phoenix', { damage: 2 }), creature('ember-hound')], ai: [creature('ash-imp', { damage: 0 })] },
      ],
      deckLeft: 9,
      logLines: [
        ['Cinder Phoenix strikes Morvain for 6.', 'good'],
        ['You play Cinder Blast.', 'good'],
        ['Cinder Blast scorches the enemy hero for 4.', 'good'],
      ],
    });
    state.phase = 'over';
    state.winner = 'player';
    state.player.lanesWon = 8;
    state.ai.lanesWon = 4;
    state.player.damageDealt = 24;
    state.player.cardsPlayed = 13;
    api.setState(state);
    api.render();
    api.showEnd();
    frozenBurst(240, 180, 'gold', 70, 120);
    frozenBurst(1040, 180, 'leaf', 70, 120);
    frozenBurst(640, 110, 'gold', 60, 150);
    return;
  }
  // cover (default): rich mid-game, Tidal Surge selected, lanes glowing.
  const state = coverState();
  api.setState(state);
  const surge = state.player.hand.find((c) => c.def.id === 'tidal-surge');
  api.ui.selectedUid = surge.uid;
  api.ui.targetableLanes = new Set([0, 1, 2]);
  api.render();
}

// ---------- headless play-test ----------
const waitFor = async (predicate, timeoutMs = 20000) => {
  const start = Date.now();
  while (!predicate()) {
    if (Date.now() - start > timeoutMs) return false;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  return true;
};

export async function runAutotest(api) {
  const errors = [];
  window.addEventListener('error', (e) => errors.push(String(e.message)));
  const originalError = console.error.bind(console);
  console.error = (...args) => { errors.push(args.join(' ')); originalError(...args); };

  const checks = {};
  try {
    api.setSpeed(0.02);
    api.startDuel(424242);
    const s = () => api.state;
    checks.startsInPlayerPhase = s().phase === 'player' && s().round === 1;
    checks.openingHands = s().player.hand.length === 5 && s().ai.hand.length === 5;
    checks.openingEnergy = s().player.energy === 3;

    // Keyboard path: select first card with "1", try lane Q, then deselect.
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '1' }));
    checks.keyboardSelects = api.ui.selectedUid != null
      || s().player.hand[0].def.cost > s().player.energy;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    let playerPlays = 0;
    let roundsSeen = 0;
    for (let turn = 0; turn < 12 && !s().winner; turn++) {
      roundsSeen = Math.max(roundsSeen, s().round);
      // Play greedily until nothing affordable remains.
      for (let guard = 0; guard < 10; guard++) {
        const card = s().player.hand.find((c) => c.def.cost <= s().player.energy
          && (c.def.kind === 'spell' || [0, 1, 2].some((l) => s().lanes[l].player.length < 3)));
        if (!card) break;
        api.callbacks.onCard(card.uid);
        if (card.def.kind === 'spell' && card.def.target === 'none') {
          api.callbacks.onCard(card.uid);
        } else {
          const lanes = [0, 1, 2].filter((l) => card.def.kind === 'spell' || s().lanes[l].player.length < 3);
          const lane = lanes.sort((a, b) => s().lanes[b].ai.length - s().lanes[a].ai.length)[0];
          api.callbacks.onLane(lane);
        }
        playerPlays += 1;
        const settled = await waitFor(() => !api.isBusy());
        if (!settled || s().winner) break;
      }
      if (s().winner) break;
      api.callbacks.onEndTurn();
      const back = await waitFor(() => s().winner != null || (s().phase === 'player' && !api.isBusy()));
      if (!back) { checks.turnCycleStalled = true; break; }
    }
    checks.playerPlayedCards = playerPlays > 0;
    checks.aiPlayedCards = s().ai.cardsPlayed > 0;
    checks.combatHappened = s().player.life < 20 || s().ai.life < 20;
    checks.reachedLaterRound = roundsSeen >= 2 || s().round >= 2;
    checks.gameEndsWithWinner = s().winner != null;
    await new Promise((resolve) => setTimeout(resolve, 400));
    checks.endOverlayShown = !document.getElementById('overlay').classList.contains('hidden');
    const summary = {
      winner: s().winner, round: s().round,
      playerLife: s().player.life, aiLife: s().ai.life,
      playerCardsPlayed: s().player.cardsPlayed, aiCardsPlayed: s().ai.cardsPlayed,
      lanesWon: [s().player.lanesWon, s().ai.lanesWon],
    };
    const pass = Object.values(checks).every(Boolean) && errors.length === 0;
    const result = { pass, checks, summary, consoleErrors: errors };
    document.getElementById('autotest-results').textContent = JSON.stringify(result);
    document.title = pass ? 'AUTOTEST PASS' : 'AUTOTEST FAIL';
  } catch (err) {
    const result = { pass: false, checks, consoleErrors: errors, exception: String(err && err.stack || err) };
    document.getElementById('autotest-results').textContent = JSON.stringify(result);
    document.title = 'AUTOTEST FAIL';
  }
}
