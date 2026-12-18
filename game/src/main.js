// main.js — boots Thornveil Duels and orchestrates the duel.
// It owns the single game state, translates clicks/keys into battle.js calls,
// animates every rules event (card flights, clashes, damage numbers,
// particles, synthesized sound), runs Morvain's turn and the lane clashes,
// and shows the title / help / victory / defeat overlays. Screenshot scenes
// (?shot=cover|title|late|win) and the headless play-test (?autotest=1) live
// in shots.js and drive this same machinery with staged, real game states.

import { ABILITIES } from './deck.js';
import {
  LANES, MAX_ROUNDS, canPlay, checkWinner, createGame, playCard, resolveLane, startRound,
} from './battle.js';
import { chooseAiPlay } from './ai.js';
import { renderTable } from './render-table.js';
import { cardElement } from './render-cards.js';
import { attachInput } from './input.js';
import { isMuted, setMuted, sfx } from './audio.js';
import {
  burst, flashElement, floater, hideBanner, shakeStage, showBanner, stageCenter,
} from './effects.js';
import { runAutotest, stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const autotest = params.has('autotest');
let speed = autotest ? 0.03 : 1;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms * speed));

let state = createGame(Number(params.get('seed')) || 20261218);
const ui = {
  selectedUid: null,
  targetableLanes: new Set(),
  hint: '',
  turnLabel: '',
  muted: false,
  animateSummon: false,
};
let busy = false;
let overlayKind = null; // 'title' | 'help' | 'end' | null

const stage = document.getElementById('stage');
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  stage.style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function turnLabel() {
  if (state.phase === 'player') return `⚔ Your turn — round ${state.round}`;
  if (state.phase === 'ai') return '✦ Morvain is playing…';
  if (state.phase === 'combat') return '♨ The lanes clash!';
  if (state.phase === 'over') return state.winner === 'player' ? '🏆 Victory!' : state.winner === 'ai' ? '☠ Defeat' : '🤝 A draw';
  return '✦ Thornveil Duels';
}

function defaultHint() {
  if (state.phase !== 'player') return 'Watch the lanes — paired creatures strike each other; unopposed power hits the hero.';
  if (ui.selectedUid) {
    const card = state.player.hand.find((c) => c.uid === ui.selectedUid);
    if (card && card.def.kind === 'spell' && card.def.target === 'none') {
      return `Click ${card.def.name} again (or press Enter) to cast it. Esc cancels.`;
    }
    return 'Now click a glowing lane to play there (Q / W / E). Esc cancels.';
  }
  return 'Click a card (or press 1–7), then a glowing lane. Keys: Enter end turn · H help · M mute.';
}

function render() {
  ui.turnLabel = turnLabel();
  ui.hint = defaultHint();
  ui.muted = isMuted();
  renderTable(state, ui);
  ui.animateSummon = false;
}

function boardCardEl(uid) {
  return stage.querySelector(`.board-card[data-uid="${uid}"]`);
}
function handCardEl(uid) {
  return stage.querySelector(`.hand-card[data-uid="${uid}"]`);
}
function laneEl(index) {
  return stage.querySelector(`.lane[data-lane="${index}"]`);
}
function heroEl(side) {
  return document.getElementById(`hero-${side}`);
}

/** Fly a clone of a card from one stage point to another. */
async function flyCard(card, from, to, { faceDown = false } = {}) {
  if (speed < 0.2) return;
  const clone = cardElement(card, { variant: 'hand' });
  clone.classList.add('fly-clone');
  clone.style.width = '104px';
  clone.style.height = '146px';
  clone.style.left = `${from.x - 52}px`;
  clone.style.top = `${from.y - 73}px`;
  if (faceDown) clone.style.filter = 'brightness(.55) saturate(.4)';
  stage.appendChild(clone);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const anim = clone.animate([
    { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
    { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 46}px) rotate(${dx > 0 ? 7 : -7}deg) scale(1.06)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(.82)`, opacity: 0.92 },
  ], { duration: 430 * speed, easing: 'cubic-bezier(.3,.7,.3,1)' });
  await anim.finished.catch(() => {});
  clone.remove();
}

/** Animate the presentation side of a batch of rules events. */
async function presentEvents(events) {
  for (const event of events) {
    if (event.type === 'damage' && event.dealt > 0) {
      const el = boardCardEl(event.uid);
      const lane = laneEl(event.laneIndex);
      const at = el ? stageCenter(el) : stageCenter(lane);
      floater(at.x, at.y - 34, `-${event.dealt}`, 'dmg');
      if (el) { el.classList.add('flash-hurt'); }
      burst(at.x, at.y, event.source === 'splash' || event.source === 'spell' ? 'splash' : 'blood', 14, 150);
    } else if (event.type === 'shield') {
      const el = boardCardEl(event.uid);
      if (el) {
        const at = stageCenter(el);
        floater(at.x, at.y - 40, `🛡 -${event.absorbed}`, 'info');
        burst(at.x, at.y, 'splash', 12, 120);
      }
      sfx.shield();
    } else if (event.type === 'hero-damage') {
      const el = heroEl(event.side);
      const at = stageCenter(el);
      floater(at.x, at.y - 52, `-${event.amount} ♥`, 'hero-dmg');
      flashElement(el);
      burst(at.x, at.y, 'blood', 30, 230);
      shakeStage();
      sfx.heroHit();
    } else if (event.type === 'heal' && event.amount > 0) {
      const at = stageCenter(heroEl(event.side));
      floater(at.x, at.y - 52, `+${event.amount} ♥`, 'heal');
      burst(at.x, at.y, 'leaf', 26, 150);
      sfx.heal();
    } else if (event.type === 'buff') {
      const el = boardCardEl(event.uid);
      if (el) {
        const at = stageCenter(el);
        floater(at.x, at.y - 40, '+2/+2', 'buff');
        burst(at.x, at.y, 'leaf', 16, 130);
      }
      sfx.buff();
    } else if (event.type === 'death') {
      const lane = laneEl(event.laneIndex);
      const at = stageCenter(lane);
      const y = at.y + (event.side === 'ai' ? -92 : 92);
      floater(at.x, y - 30, `☠ ${event.name}`, 'info');
      burst(at.x, y, 'shadow', 30, 190);
      sfx.death();
    } else if (event.type === 'draw' && event.side === 'player') {
      sfx.draw();
    } else if (event.type === 'fatigue') {
      const at = stageCenter(heroEl(event.side));
      floater(at.x, at.y - 52, `Fatigue -${event.amount}`, 'hero-dmg');
      sfx.heroHit();
    }
  }
  if (events.length) await sleep(340);
}

function clearSelection() {
  ui.selectedUid = null;
  ui.targetableLanes = new Set();
}

function selectCard(uid) {
  const card = state.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (card.def.cost > state.player.energy) {
    const el = handCardEl(uid);
    if (el) {
      const at = stageCenter(el);
      floater(at.x, at.y - 118, `Needs ${card.def.cost} energy`, 'info');
    }
    sfx.select();
    return;
  }
  ui.selectedUid = uid;
  ui.targetableLanes = new Set(
    [0, 1, 2].filter((lane) => canPlay(state, 'player', card, lane)),
  );
  sfx.select();
  render();
}

async function playFromHand(side, uid, laneIndex, fromPoint) {
  const hero = state[side];
  const card = hero.hand.find((c) => c.uid === uid);
  if (!card) return false;
  const isSpell = card.def.kind === 'spell';
  const events = playCard(state, side, uid, laneIndex);
  if (!events) return false;
  ui.animateSummon = true;
  render();
  const targetEl = isSpell ? null : boardCardEl(uid);
  const lane = laneIndex != null ? laneEl(laneIndex) : null;
  const to = targetEl ? stageCenter(targetEl)
    : lane ? stageCenter(lane)
      : { x: 640, y: 360 };
  if (targetEl) targetEl.style.visibility = 'hidden';
  if (isSpell) {
    sfx.spell();
    showBanner(card.def.name.toUpperCase(), { ms: 1100 });
  } else sfx.play();
  await flyCard(card, fromPoint, to);
  if (targetEl) targetEl.style.visibility = '';
  if (isSpell) {
    burst(to.x, to.y, card.def.faction === 'tide' ? 'splash' : card.def.faction === 'cinder' ? 'ember' : 'leaf', 44, 260);
  } else {
    burst(to.x, to.y, 'gold', 18, 140);
  }
  await presentEvents(events.filter((e) => e.type !== 'play'));
  render();
  return true;
}

async function maybeEndGame() {
  checkWinner(state);
  if (!state.winner) return false;
  render();
  await sleep(650);
  showEnd();
  return true;
}

async function aiTurnAndCombat() {
  busy = true;
  clearSelection();
  state.phase = 'ai';
  render();
  showBanner('MORVAIN PLAYS', { ms: 950 });
  await sleep(820);
  for (let guard = 0; guard < 12; guard++) {
    const move = chooseAiPlay(state);
    if (!move) break;
    const from = { x: 640, y: 92 };
    const ok = await playFromHand('ai', move.uid, move.laneIndex, from);
    if (!ok) break;
    await sleep(300);
    if (await maybeEndGame()) { busy = false; return; }
  }
  state.phase = 'combat';
  render();
  showBanner('THE LANES CLASH!', { ms: 1050 });
  sfx.clash();
  await sleep(780);
  for (let laneIndex = 0; laneIndex < LANES.length; laneIndex++) {
    const before = new Map();
    stage.querySelectorAll('.board-card').forEach((el) => {
      before.set(el.dataset.uid, { clone: el.cloneNode(true), at: stageCenter(el) });
    });
    const events = resolveLane(state, laneIndex);
    render();
    for (const event of events) {
      if (event.type === 'clash') {
        const mine = boardCardEl(event.playerUid);
        const theirs = boardCardEl(event.aiUid);
        if (mine) mine.classList.add('lunge-up');
        if (theirs) theirs.classList.add('lunge-down');
        sfx.clash();
      } else if (event.type === 'strike-hero') {
        const el = boardCardEl(event.uid);
        if (el) el.classList.add(event.side === 'player' ? 'lunge-up' : 'lunge-down');
      } else if (event.type === 'death') {
        const ghost = before.get(event.uid);
        if (ghost) {
          ghost.clone.classList.add('fly-clone', 'dying');
          ghost.clone.style.left = `${ghost.at.x - 42}px`;
          ghost.clone.style.top = `${ghost.at.y - 59}px`;
          stage.appendChild(ghost.clone);
          setTimeout(() => ghost.clone.remove(), 600 * speed + 60);
        }
      }
    }
    await sleep(330);
    await presentEvents(events.filter((e) => !['clash', 'strike-hero'].includes(e.type)));
    render();
    if (await maybeEndGame()) { busy = false; return; }
    await sleep(240);
  }
  state.phase = 'combat-done';
  if (await maybeEndGame()) { busy = false; return; }
  startRound(state);
  render();
  showBanner(`ROUND ${state.round}`, { ms: 950 });
  sfx.turn();
  busy = false;
}

// ---------- overlays ----------
const overlay = document.getElementById('overlay');
function abilityChips() {
  return Object.values(ABILITIES)
    .map((a) => `<span class="ability-chip">${a.icon} <b>${a.name}</b></span>`).join('');
}
function rulesGrid() {
  return `<div class="rules-grid">
    <div class="rule-card"><h4>❀ Three lanes</h4>Play creatures into the Bloom, Tide and Cinder lanes (max 3 each). Spells twist a lane or strike directly.</div>
    <div class="rule-card"><h4>⚔ The clash</h4>After Morvain plays, paired creatures strike each other. Unopposed power hits the enemy hero. Lane power ⚔ shows who is winning.</div>
    <div class="rule-card"><h4>✦ Eight rounds</h4>Energy grows 3 → 8 and you draw each round. Bring Morvain to 0 life — or lead on life after round ${MAX_ROUNDS} (lanes won break ties).</div>
  </div>`;
}
function showTitle() {
  overlayKind = 'title';
  overlay.classList.remove('hidden');
  overlay.innerHTML = `<div class="panel">
    <div class="kicker">A THREE-LANE CARD DUEL</div>
    <h1><span class="thorn">THORN</span>VEIL<br>DUELS</h1>
    <div class="tagline">Command Bloom, Tide and Cinder against Morvain, keeper of the Veil.</div>
    ${rulesGrid()}
    <div class="ability-row">${abilityChips()}</div>
    <button class="big-btn" data-action="start">⚔ Begin the duel</button>
    <div class="fine-print">Mouse or keyboard (1–7 cards · Q/W/E lanes · Enter end turn) · fully offline · sound synthesized live</div>
  </div>`;
}
function showHelp() {
  overlayKind = 'help';
  overlay.classList.remove('hidden');
  overlay.innerHTML = `<div class="panel">
    <div class="kicker">HOW TO PLAY</div>
    <h1 style="font-size:44px">The rules of the Veil</h1>
    ${rulesGrid()}
    <div class="ability-row">${abilityChips()}</div>
    <div class="tagline" style="font-size:14.5px">You start at 24 life, Morvain at 18 — she answers your plays with full information. Shield absorbs 2 damage · Splash and Surge trigger when played · Banner buffs its lane ·
    Insight draws · Mend heals. An empty deck deals escalating fatigue. Hover any card to read it; green glow means playable.</div>
    <button class="big-btn" data-action="close-overlay">Back to the duel</button>
  </div>`;
}
function showEnd() {
  overlayKind = 'end';
  const won = state.winner === 'player';
  const draw = state.winner === 'draw';
  overlay.classList.remove('hidden');
  overlay.innerHTML = `<div class="panel">
    <div class="kicker">${draw ? 'THE VEIL HOLDS ITS BREATH' : won ? 'THE VEIL PARTS FOR YOU' : 'THE VEIL CLOSES OVER YOU'}</div>
    <h1 class="${won ? 'victory-glow' : 'defeat-dim'}">${draw ? 'A DRAW' : won ? '🏆 VICTORY!' : '☠ DEFEAT'}</h1>
    <div class="tagline">${draw
      ? 'Equal life, equal lanes. Morvain bows — barely.'
      : won
        ? `Morvain's life falls to ${state.ai.life}. The three lanes bloom in your colours.`
        : `Your life falls to ${state.player.life}. Morvain shuffles, already smiling.`}</div>
    <div class="end-stats">
      <div class="end-stat"><div class="num">${state.round}</div><div class="lbl">ROUNDS</div></div>
      <div class="end-stat"><div class="num">${state.player.lanesWon}–${state.ai.lanesWon}</div><div class="lbl">LANES WON</div></div>
      <div class="end-stat"><div class="num">${state.player.damageDealt}</div><div class="lbl">DAMAGE DEALT</div></div>
      <div class="end-stat"><div class="num">${state.player.cardsPlayed}</div><div class="lbl">CARDS PLAYED</div></div>
    </div>
    <button class="big-btn" data-action="start">↻ Duel again</button>
    <div class="fine-print">Every duel shuffles fresh 26-card decks from the 21-card Thornveil pool.</div>
  </div>`;
  if (won) {
    sfx.victory();
    for (let i = 0; i < 5; i++) {
      setTimeout(() => burst(320 + i * 160, 240 + (i % 2) * 120, i % 2 ? 'leaf' : 'gold', 46, 280), i * 160 * speed);
    }
  } else if (!draw) sfx.defeat();
}
function hideOverlay() {
  overlayKind = null;
  overlay.classList.add('hidden');
  overlay.innerHTML = '';
}

function startDuel(seed) {
  state = createGame(seed ?? Math.floor(Math.random() * 1e9));
  clearSelection();
  hideBanner();
  hideOverlay();
  startRound(state);
  render();
  showBanner('ROUND 1', { ms: 950 });
  sfx.turn();
}

// ---------- input callbacks ----------
async function playerPlay(uid, laneIndex) {
  if (busy || state.phase !== 'player') return;
  const el = handCardEl(uid);
  const from = el ? stageCenter(el) : { x: 640, y: 660 };
  busy = true;
  clearSelection();
  await playFromHand('player', uid, laneIndex, from);
  busy = false;
  render();
  await maybeEndGame();
}

const callbacks = {
  onCard(uid) {
    if (overlayKind || busy || state.phase !== 'player') return;
    const card = state.player.hand.find((c) => c.uid === uid);
    if (!card) return;
    if (ui.selectedUid === uid && card.def.kind === 'spell' && card.def.target === 'none') {
      playerPlay(uid, null);
      return;
    }
    selectCard(uid);
  },
  onCardIndex(index) {
    if (overlayKind || busy || state.phase !== 'player') return;
    const card = state.player.hand[index];
    if (card) callbacks.onCard(card.uid);
  },
  onLane(laneIndex) {
    if (overlayKind || busy || state.phase !== 'player' || !ui.selectedUid) return;
    if (!ui.targetableLanes.has(laneIndex)) {
      const at = stageCenter(laneEl(laneIndex));
      floater(at.x, at.y, 'That lane is full', 'info');
      return;
    }
    playerPlay(ui.selectedUid, laneIndex);
  },
  onEndTurn() {
    if (overlayKind || busy || state.phase !== 'player') return;
    sfx.select();
    aiTurnAndCombat();
  },
  onConfirm() {
    if (overlayKind === 'title' || overlayKind === 'end') { callbacks.onStart(); return; }
    if (overlayKind === 'help') { hideOverlay(); return; }
    if (ui.selectedUid) {
      const card = state.player.hand.find((c) => c.uid === ui.selectedUid);
      if (card && card.def.kind === 'spell' && card.def.target === 'none') {
        playerPlay(card.uid, null);
        return;
      }
    }
    callbacks.onEndTurn();
  },
  onDeselect() {
    if (overlayKind === 'help') { hideOverlay(); return; }
    if (ui.selectedUid) { clearSelection(); render(); }
  },
  onMute() {
    setMuted(!isMuted());
    render();
  },
  onHelp() {
    if (overlayKind === 'help') hideOverlay();
    else showHelp();
  },
  onRestart() {
    if (busy) return;
    startDuel();
  },
  onStart() {
    startDuel();
  },
  onCloseOverlay() {
    hideOverlay();
  },
};
attachInput(callbacks);

// ---------- boot: normal game, screenshot scene, or headless play-test ----------
const api = {
  get state() { return state; },
  setState(next) { state = next; },
  ui, render, showTitle, showEnd, hideOverlay, startDuel,
  callbacks,
  setSpeed(value) { speed = value; },
  isBusy: () => busy,
};
window.__thornveil = api;

if (shotMode) {
  stageShot(shotMode, api);
} else if (autotest) {
  runAutotest(api);
} else {
  startRound(state);
  render();
  showTitle();
}
