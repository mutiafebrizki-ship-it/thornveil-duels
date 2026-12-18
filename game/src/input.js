// input.js — mouse and keyboard controls for Thornveil Duels.
// Click a hand card to select it (glowing lanes are legal targets), click a
// lane to play it there; spells without a target resolve on the second click
// of the card itself. Keyboard: 1–7 select a card, Q/W/E choose a lane,
// Enter ends the turn, Esc deselects, H help, M mute, R restart.
// All events are delegated from the stage, so re-rendering never loses them.

import { sfx } from './audio.js';

export function attachInput(callbacks) {
  const stage = document.getElementById('stage');

  stage.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) { callbacks.onDeselect(); return; }
    const { action } = target.dataset;
    if (action === 'card') callbacks.onCard(target.dataset.uid);
    else if (action === 'lane') callbacks.onLane(Number(target.dataset.lane));
    else if (action === 'end-turn') callbacks.onEndTurn();
    else if (action === 'mute') callbacks.onMute();
    else if (action === 'help') callbacks.onHelp();
    else if (action === 'restart') callbacks.onRestart();
    else if (action === 'start') callbacks.onStart();
    else if (action === 'close-overlay') callbacks.onCloseOverlay();
  });

  let lastHovered = null;
  stage.addEventListener('mouseover', (event) => {
    const card = event.target.closest('.hand-card');
    if (card && card !== lastHovered) {
      lastHovered = card;
      sfx.hover();
    }
    if (!card) lastHovered = null;
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '7') callbacks.onCardIndex(Number(key) - 1);
    else if (key === 'q') callbacks.onLane(0);
    else if (key === 'w') callbacks.onLane(1);
    else if (key === 'e') callbacks.onLane(2);
    else if (key === 'enter' || key === ' ') { event.preventDefault(); callbacks.onConfirm(); }
    else if (key === 'escape') callbacks.onDeselect();
    else if (key === 'm') callbacks.onMute();
    else if (key === 'h') callbacks.onHelp();
    else if (key === 'r') callbacks.onRestart();
  });
}
