// render-table.js — lays out the whole duel table from battle state.
// Header with round pips, hero panels (crest, life orb, deck/hand counts,
// energy crystals), the three lanes with live power totals, the enemy's
// face-down hand, the player's fanned hand, the battle log and End Turn.
// Rendering is a pure function of (state, ui); input.js listens by delegation
// on data-action attributes, and main.js re-renders after every rules event.

import { ABILITIES } from './deck.js';
import {
  LANES, LANE_CAPACITY, MAX_ROUNDS, creatureHealth, creaturePower, lanePower,
} from './battle.js';
import { cardElement, crestSvg } from './render-cards.js';

function energyCrystals(hero) {
  let html = '<span class="energy-label">ENERGY</span>';
  for (let i = 0; i < hero.energyMax; i++) {
    html += `<span class="crystal${i < hero.energy ? '' : ' spent'}"></span>`;
  }
  html += `<span class="energy-num">${hero.energy}/${hero.energyMax}</span>`;
  return html;
}

function heroPanel(state, side, ui) {
  const hero = state[side];
  const active = (side === 'player' && state.phase === 'player')
    || (side === 'ai' && state.phase === 'ai');
  const panel = document.createElement('section');
  panel.className = `hero-panel${active ? ' active-turn' : ''}`;
  panel.id = `hero-${side}`;
  panel.innerHTML = `
    <div class="hero-row">
      ${crestSvg(side)}
      <div>
        <div class="hero-name">${side === 'player' ? 'You' : 'Morvain'}</div>
        <div class="hero-sub">${side === 'player' ? 'the Challenger' : 'the Veilkeeper'}</div>
      </div>
      <div class="life-orb${hero.life <= 6 ? ' low' : ''}" title="Life">${hero.life}</div>
    </div>
    <div class="hero-stats">
      <span class="stat-chip">▤ Deck <b>${hero.deck.length}</b></span>
      <span class="stat-chip">✋ Hand <b>${hero.hand.length}</b></span>
      <span class="stat-chip">⚑ Lanes <b>${hero.lanesWon}</b></span>
    </div>
    <div class="energy-row">${energyCrystals(hero)}</div>`;
  return panel;
}

function laneElement(state, laneIndex, ui) {
  const lane = LANES[laneIndex];
  const el = document.createElement('section');
  el.className = `lane lane-${lane.id}${ui.targetableLanes.has(laneIndex) ? ' targetable' : ''}`;
  el.dataset.action = 'lane';
  el.dataset.lane = laneIndex;

  const head = document.createElement('div');
  head.className = 'lane-head';
  head.innerHTML = `<span class="lane-icon">${lane.icon}</span><span class="lane-name">${lane.name}</span><span class="lane-icon">${lane.icon}</span>`;
  el.appendChild(head);

  for (const side of ['ai', 'player']) {
    if (side === 'player') {
      const divider = document.createElement('div');
      divider.className = 'lane-divider';
      const aiPower = lanePower(state, 'ai', laneIndex);
      const myPower = lanePower(state, 'player', laneIndex);
      divider.innerHTML = `
        <span class="power-total foe${aiPower > myPower ? ' winning' : ''}" title="Enemy lane power">⚔ ${aiPower}</span>
        <span class="vs-badge">VS</span>
        <span class="power-total ally${myPower > aiPower ? ' winning' : ''}" title="Your lane power">⚔ ${myPower}</span>`;
      el.appendChild(divider);
    }
    const row = document.createElement('div');
    row.className = `lane-side lane-side-${side}`;
    const creatures = state.lanes[laneIndex][side];
    if (creatures.length === 0) {
      row.innerHTML = `<div class="empty-slot">${lane.icon}</div>`;
    } else {
      for (const creature of creatures) {
        const power = creaturePower(state, side, laneIndex, creature);
        const buff = power - creature.def.power;
        const cardEl = cardElement(creature, {
          variant: 'board',
          power,
          health: creatureHealth(creature),
          hurt: creature.damage > 0,
          shield: creature.shieldLeft > 0,
          buff: buff > 0 ? buff : 0,
        });
        if (creature.justPlayed && ui.animateSummon) cardEl.classList.add('just-played');
        cardEl.title = `${creature.def.name} — ${power} Power, ${creatureHealth(creature)} Health`
          + (creature.def.ability ? ` · ${ABILITIES[creature.def.ability].text}` : '');
        row.appendChild(cardEl);
      }
      for (let i = creatures.length; i < LANE_CAPACITY; i++) {
        const slot = document.createElement('div');
        slot.className = 'empty-slot';
        slot.style.opacity = '.45';
        slot.textContent = lane.icon;
        row.appendChild(slot);
      }
    }
    el.appendChild(row);
  }
  return el;
}

function enemyHand(state) {
  const el = document.createElement('div');
  el.id = 'enemy-hand';
  const n = state.ai.hand.length;
  for (let i = 0; i < n; i++) {
    const back = document.createElement('div');
    back.className = 'card-back';
    back.textContent = '✦';
    const offset = i - (n - 1) / 2;
    back.style.transform = `rotate(${offset * 4}deg) translateY(${Math.abs(offset) * 3}px)`;
    el.appendChild(back);
  }
  return el;
}

function playerHand(state, ui) {
  const el = document.createElement('div');
  el.id = 'player-hand';
  const hand = state.player.hand;
  hand.forEach((card, i) => {
    const cardEl = cardElement(card, { variant: 'hand' });
    cardEl.dataset.action = 'card';
    const offset = i - (hand.length - 1) / 2;
    cardEl.style.transform = `rotate(${offset * 3.4}deg) translateY(${Math.abs(offset) * 5}px)`;
    cardEl.style.zIndex = String(i + 1);
    const affordable = card.def.cost <= state.player.energy && state.phase === 'player';
    cardEl.classList.add(affordable ? 'playable' : 'unaffordable');
    if (ui.selectedUid === card.uid) cardEl.classList.add('selected');
    const key = document.createElement('span');
    key.className = 'key-hint';
    key.textContent = String(i + 1);
    cardEl.appendChild(key);
    el.appendChild(cardEl);
  });
  return el;
}

function legendPanel() {
  const el = document.createElement('section');
  el.id = 'log-panel';
  el.style.flex = '1';
  const rows = Object.values(ABILITIES)
    .map((a) => `<li><b style="color:#ffe9ad">${a.icon} ${a.name}</b> — ${a.text.split('— ')[1] || a.text}</li>`)
    .join('');
  el.innerHTML = `<h3>KEYWORD ABILITIES</h3><ul id="log-lines" style="font-size:11.7px;line-height:1.38">${rows}</ul>`;
  return el;
}

/** Render the full board. ui: { selectedUid, targetableLanes, hint, muted, animateSummon } */
export function renderTable(state, ui) {
  const board = document.getElementById('board');
  board.innerHTML = '';

  const header = document.createElement('header');
  header.id = 'hud-top';
  const pips = Array.from({ length: MAX_ROUNDS }, (_, i) => {
    const cls = i + 1 < state.round ? 'done' : i + 1 === state.round ? 'now' : '';
    return `<i class="${cls}"></i>`;
  }).join('');
  header.innerHTML = `
    <div class="game-title"><span class="thorn">THORN</span>VEIL DUELS</div>
    <div id="round-tracker"><span>Round <b>${Math.max(state.round, 1)}</b> of ${MAX_ROUNDS}</span>
      <span class="round-pips">${pips}</span></div>
    <div class="hud-buttons">
      <button class="icon-btn" data-action="help" title="How to play (H)">?</button>
      <button class="icon-btn" data-action="mute" title="Sound on/off (M)">${ui.muted ? '🔇' : '🔊'}</button>
      <button class="icon-btn" data-action="restart" title="Restart duel (R)">↻</button>
    </div>`;
  board.appendChild(header);

  const left = document.createElement('div');
  left.className = 'rail';
  left.id = 'rail-left';
  left.style.bottom = '12px';
  left.appendChild(heroPanel(state, 'ai', ui));
  const turn = document.createElement('div');
  turn.id = 'turn-banner';
  turn.className = state.phase === 'ai' || state.phase === 'combat' ? 'enemy' : '';
  turn.textContent = ui.turnLabel;
  left.appendChild(turn);
  const tally = document.createElement('div');
  tally.id = 'lane-tally';
  tally.innerHTML = `Lanes won — You <b>${state.player.lanesWon}</b> · Morvain <b>${state.ai.lanesWon}</b><br>First to 0 life loses · best life after round ${MAX_ROUNDS} wins`;
  left.appendChild(tally);
  left.appendChild(heroPanel(state, 'player', ui));
  left.appendChild(legendPanel());
  board.appendChild(left);

  const centre = document.createElement('main');
  centre.id = 'centre';
  centre.appendChild(enemyHand(state));
  const lanes = document.createElement('div');
  lanes.id = 'lanes';
  for (let i = 0; i < LANES.length; i++) lanes.appendChild(laneElement(state, i, ui));
  centre.appendChild(lanes);
  centre.appendChild(playerHand(state, ui));
  board.appendChild(centre);

  const right = document.createElement('div');
  right.className = 'rail';
  right.id = 'rail-right';
  right.style.bottom = '12px';
  const logPanel = document.createElement('section');
  logPanel.id = 'log-panel';
  const lines = state.log.slice(-9)
    .map((entry) => `<li class="${entry.tone}">${entry.text}</li>`).join('');
  logPanel.style.flex = 'none';
  logPanel.style.height = '414px';
  logPanel.innerHTML = `<h3>BATTLE LOG</h3><ul id="log-lines">${lines}</ul>`;
  right.appendChild(logPanel);
  const guide = document.createElement('section');
  guide.id = 'log-panel';
  guide.style.flex = '1';
  guide.innerHTML = `<h3>DUEL GUIDE</h3><ul id="log-lines" style="font-size:11.5px;line-height:1.4">
    <li><b style="color:#ffe9ad">⚔ Clash:</b> paired creatures strike each other; unopposed power hits the hero.</li>
    <li><b style="color:#ffe9ad">❀ Bloom</b> heals &amp; banners · <b style="color:#a8dcf8">≈ Tide</b> draws &amp; splashes · <b style="color:#ffb98a">♨ Cinder</b> burns fast.</li>
    <li>Energy refills +1 each round (3 → 8). Empty deck = fatigue damage.</li>
  </ul>`;
  right.appendChild(guide);
  const endTurn = document.createElement('button');
  endTurn.id = 'end-turn';
  endTurn.dataset.action = 'end-turn';
  endTurn.disabled = state.phase !== 'player';
  endTurn.innerHTML = `END TURN<small>then Morvain plays · lanes clash</small>`;
  right.appendChild(endTurn);
  const hint = document.createElement('div');
  hint.id = 'hint-line';
  hint.textContent = ui.hint;
  right.appendChild(hint);
  board.appendChild(right);
}
