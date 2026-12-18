// render-cards.js — card faces and their procedural SVG artwork.
// Every card's illustration is drawn in code: a faction landscape (sunlit
// grove, moonlit tide, ember wastes, thorn dusk) behind a flat-silhouette
// creature or spell motif with glowing accents. No image files anywhere.
// The same builder renders big hand cards and small board cards; the board
// variant swaps the rules box for a compact ability chip and live badges.

import { ABILITIES, FACTIONS } from './deck.js';
import { creatureHealth } from './battle.js';

const SCENES = {
  bloom: {
    sky: ['#bfe8a8', '#5d9a4c'], orb: '#fff3b0', orbX: 92, orbY: 16, ground: '#2e5d33',
    backdrop: '<circle cx="20" cy="52" r="17" fill="#3d7a42" opacity=".75"/><circle cx="104" cy="56" r="20" fill="#356e3a" opacity=".75"/><path d="M0 84 L0 66 Q30 54 60 64 T120 62 L120 84 Z" fill="#2e5d33"/>',
  },
  tide: {
    sky: ['#a8d8f0', '#2a6a9a'], orb: '#fdf6d8', orbX: 24, orbY: 15, ground: '#14405e',
    backdrop: '<path d="M0 62 Q15 54 30 62 T60 62 T90 62 T120 62 L120 84 L0 84 Z" fill="#1d5a82" opacity=".85"/><path d="M0 72 Q15 65 30 72 T60 72 T90 72 T120 72 L120 84 L0 84 Z" fill="#14405e"/>',
  },
  cinder: {
    sky: ['#f0b878', '#8a3a16'], orb: '#ffe0a8', orbX: 96, orbY: 18, ground: '#4a2010',
    backdrop: '<path d="M6 84 L26 40 L40 84 Z" fill="#5d2c14" opacity=".8"/><path d="M82 84 L100 46 L116 84 Z" fill="#5d2c14" opacity=".8"/><path d="M0 84 L0 70 Q40 60 80 68 T120 66 L120 84 Z" fill="#4a2010"/>',
  },
  thorn: {
    sky: ['#c8b0e8', '#4a3470'], orb: '#f3e5ff', orbX: 60, orbY: 14, ground: '#2a1c44',
    backdrop: '<path d="M0 84 L0 58 Q12 74 8 84 Z M112 84 Q108 62 120 54 L120 84 Z" fill="#241640"/><path d="M0 84 L0 72 Q60 60 120 70 L120 84 Z" fill="#2a1c44"/>',
  },
};

// Flat creature/spell motifs, drawn in a 120x84 viewBox, centred near (60,48).
const MOTIFS = {
  sprout: '<path d="M60 78 Q58 58 60 44" stroke="#2e6b2e" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M60 46 Q38 44 32 24 Q54 24 60 46Z" fill="#4caf50"/><path d="M60 42 Q82 40 88 20 Q66 20 60 42Z" fill="#66bb4a"/><circle cx="60" cy="66" r="13" fill="#7a4a26"/><circle cx="55" cy="64" r="2.2" fill="#ffe9a8"/><circle cx="65" cy="64" r="2.2" fill="#ffe9a8"/><path d="M55 71 Q60 75 65 71" stroke="#ffe9a8" stroke-width="2" fill="none" stroke-linecap="round"/>',
  tortoise: '<path d="M24 72 Q26 40 60 38 Q94 40 96 72 Z" fill="#3d6b35"/><path d="M38 52 Q60 42 82 52 M44 66 Q60 56 76 66" stroke="#9fd67a" stroke-width="3" fill="none" opacity=".8"/><circle cx="99" cy="64" r="8" fill="#5d8a4c"/><circle cx="101" cy="62" r="1.8" fill="#fff3d0"/><rect x="34" y="70" width="10" height="8" rx="3" fill="#5d8a4c"/><rect x="76" y="70" width="10" height="8" rx="3" fill="#5d8a4c"/><path d="M52 38 Q50 28 42 26 M60 37 Q60 26 54 22" stroke="#4caf50" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="41" cy="25" r="4" fill="#e88ab0"/><circle cx="53" cy="21" r="4.5" fill="#f0a8c8"/>',
  fox: '<path d="M86 66 Q108 58 104 34 Q92 44 84 40 Q90 58 78 62 Z" fill="#c96a2a"/><ellipse cx="56" cy="62" rx="30" ry="15" fill="#d97a30"/><path d="M34 52 L28 32 L44 42 L52 30 L56 48 Q44 40 34 52Z" fill="#d97a30"/><path d="M30 60 L16 66 L32 70Z" fill="#f3e0c8"/><circle cx="40" cy="54" r="2.4" fill="#2a1608"/><path d="M40 74 L40 82 M70 74 L70 82" stroke="#a8541e" stroke-width="5" stroke-linecap="round"/><path d="M48 44 Q60 38 72 46" stroke="#7a4a26" stroke-width="4" fill="none" opacity=".7"/>',
  stag: '<ellipse cx="60" cy="60" rx="27" ry="15" fill="#6b4a2e"/><path d="M82 52 Q92 38 90 28 L78 34 Q76 46 74 54Z" fill="#7a5636"/><path d="M88 30 Q96 14 108 12 M90 28 Q88 12 96 4 M86 32 Q76 18 64 16" stroke="#e8d8b0" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="86" cy="36" r="2.2" fill="#ffe9a8"/><path d="M42 72 L40 82 M76 72 L78 82" stroke="#54381e" stroke-width="5" stroke-linecap="round"/><circle cx="52" cy="56" r="3" fill="#9fd67a" opacity=".85"/><circle cx="66" cy="63" r="2.4" fill="#9fd67a" opacity=".85"/><path d="M34 54 Q26 48 28 40" stroke="#6b4a2e" stroke-width="5" fill="none" stroke-linecap="round"/>',
  moth: '<ellipse cx="38" cy="44" rx="24" ry="15" fill="#f0c8e0" opacity=".92" transform="rotate(-24 38 44)"/><ellipse cx="82" cy="44" rx="24" ry="15" fill="#e8b0d8" opacity=".92" transform="rotate(24 82 44)"/><ellipse cx="42" cy="62" rx="17" ry="10" fill="#c8e8b0" opacity=".9" transform="rotate(20 42 62)"/><ellipse cx="78" cy="62" rx="17" ry="10" fill="#b8dc9a" opacity=".9" transform="rotate(-20 78 62)"/><ellipse cx="60" cy="54" rx="7" ry="17" fill="#5d4a6b"/><circle cx="60" cy="36" r="7" fill="#6b5680"/><circle cx="57" cy="35" r="1.8" fill="#ffe9ff"/><circle cx="63" cy="35" r="1.8" fill="#ffe9ff"/><path d="M56 30 Q48 20 40 20 M64 30 Q72 20 80 20" stroke="#5d4a6b" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="36" cy="42" r="4" fill="#fff" opacity=".65"/><circle cx="84" cy="42" r="4" fill="#fff" opacity=".65"/>',
  treant: '<path d="M52 84 L56 50 L46 34 M64 84 L62 50 L74 36" stroke="#4a3018" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M60 52 L60 30" stroke="#54381e" stroke-width="11" stroke-linecap="round"/><circle cx="60" cy="24" r="19" fill="#2e6b33"/><circle cx="40" cy="32" r="13" fill="#3d7a42"/><circle cx="80" cy="32" r="13" fill="#356e3a"/><circle cx="54" cy="46" r="2.6" fill="#ffe9a8"/><circle cx="66" cy="46" r="2.6" fill="#ffe9a8"/><path d="M52 56 Q60 60 68 56" stroke="#2a1a0c" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="48" cy="18" r="3" fill="#e88ab0"/><circle cx="72" cy="14" r="3" fill="#f0a8c8"/><circle cx="62" cy="30" r="2.6" fill="#e88ab0"/>',
  sprite: '<ellipse cx="38" cy="40" rx="17" ry="9" fill="#cfeeff" opacity=".8" transform="rotate(-28 38 40)"/><ellipse cx="82" cy="40" rx="17" ry="9" fill="#cfeeff" opacity=".8" transform="rotate(28 82 40)"/><circle cx="60" cy="48" r="15" fill="#7ac8f0"/><circle cx="60" cy="48" r="15" fill="url(#glow)"/><circle cx="54" cy="45" r="2.4" fill="#0c2c44"/><circle cx="66" cy="45" r="2.4" fill="#0c2c44"/><path d="M54 53 Q60 57 66 53" stroke="#0c2c44" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M60 33 Q58 24 50 20" stroke="#2a6a9a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="49" cy="19" r="4" fill="#ffe9a8"/><circle cx="34" cy="64" r="2.4" fill="#fff" opacity=".8"/><circle cx="86" cy="66" r="2" fill="#fff" opacity=".8"/>',
  serpent: '<path d="M28 76 Q60 60 44 50 Q30 41 48 34 Q72 25 84 34" stroke="#1d7a8a" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M28 76 Q60 60 44 50 Q30 41 48 34 Q72 25 84 34" stroke="#2a9ab0" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/><ellipse cx="90" cy="36" rx="12" ry="9" fill="#1d7a8a" transform="rotate(18 90 36)"/><circle cx="93" cy="33" r="2.4" fill="#ffe9a8"/><path d="M101 40 L110 38 M101 40 L108 45" stroke="#e85a6b" stroke-width="2.2" stroke-linecap="round"/><path d="M52 30 L48 18 L60 26 M66 27 L66 14 L76 24" fill="#7ad0e8" opacity=".9"/>',
  herald: '<path d="M60 84 Q40 62 46 44 Q50 30 60 26 Q70 30 74 44 Q80 62 60 84Z" fill="#2a7ab0"/><path d="M60 84 Q48 64 52 46 Q55 34 60 32 Q65 34 68 46 Q72 64 60 84Z" fill="#4fa8d8"/><circle cx="60" cy="24" r="9" fill="#cfe8f8"/><path d="M51 20 Q60 8 69 20 L64 14 L60 20 L56 14Z" fill="#ffe9a8"/><circle cx="56" cy="24" r="1.8" fill="#0c2c44"/><circle cx="64" cy="24" r="1.8" fill="#0c2c44"/><path d="M46 48 Q30 44 24 32 M74 48 Q90 44 96 32" stroke="#2a7ab0" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="23" cy="29" r="4" fill="#cfeeff"/><circle cx="97" cy="29" r="4" fill="#cfeeff"/>',
  oracle: '<path d="M28 68 Q30 42 60 40 Q90 42 92 68 Q60 80 28 68Z" fill="#e8d8e8"/><path d="M28 68 Q60 56 92 68 Q60 80 28 68Z" fill="#c8a8d0"/><path d="M36 46 Q60 34 84 46" stroke="#b088c0" stroke-width="4" fill="none"/><circle cx="60" cy="38" r="14" fill="#fdf6ff"/><circle cx="55" cy="33" r="4.5" fill="#fff"/><circle cx="60" cy="38" r="14" fill="none" stroke="#d8b8e8" stroke-width="2"/><path d="M60 24 L60 16 M46 30 L40 24 M74 30 L80 24" stroke="#ffe9a8" stroke-width="2.5" stroke-linecap="round"/>',
  kraken: '<path d="M38 52 Q36 22 60 20 Q84 22 82 52 Q60 62 38 52Z" fill="#5d3a7a"/><circle cx="50" cy="40" r="3.4" fill="#ffe9a8"/><circle cx="70" cy="40" r="3.4" fill="#ffe9a8"/><path d="M42 56 Q34 72 24 74 M54 60 Q50 76 40 80 M68 60 Q72 76 82 80 M79 54 Q88 70 97 71" stroke="#5d3a7a" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M42 56 Q34 72 24 74 M79 54 Q88 70 97 71" stroke="#7a529c" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="60" cy="28" r="4" fill="#9a7ae8" opacity=".8"/><circle cx="46" cy="30" r="2.6" fill="#9a7ae8" opacity=".8"/><circle cx="74" cy="30" r="2.6" fill="#9a7ae8" opacity=".8"/>',
  imp: '<ellipse cx="60" cy="58" rx="17" ry="19" fill="#a83a1c"/><circle cx="60" cy="36" r="14" fill="#c44a24"/><path d="M49 27 Q40 14 32 14 Q40 26 46 32Z M71 27 Q80 14 88 14 Q80 26 74 32Z" fill="#5d2c14"/><circle cx="54" cy="35" r="2.6" fill="#ffe9a8"/><circle cx="66" cy="35" r="2.6" fill="#ffe9a8"/><path d="M52 43 Q60 48 68 43" stroke="#ffe9a8" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M44 56 Q30 60 26 72 M76 56 Q90 60 94 72" stroke="#a83a1c" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M60 20 Q54 10 60 4 Q66 10 60 20Z" fill="#ffb03c"/>',
  hound: '<ellipse cx="56" cy="58" rx="29" ry="15" fill="#7a3a1e"/><path d="M80 50 Q94 40 96 30 L84 34 Q78 42 76 50Z" fill="#8a4626"/><path d="M92 32 L106 38 L94 46Z" fill="#6b3016"/><circle cx="90" cy="38" r="2.4" fill="#ffb03c"/><path d="M84 30 L80 18 L90 26Z" fill="#5d2c14"/><path d="M30 52 Q16 44 18 30" stroke="#7a3a1e" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M18 30 Q12 20 18 14 Q24 20 18 30Z" fill="#ffb03c"/><path d="M40 70 L38 82 M72 70 L74 82" stroke="#5d2c14" stroke-width="6" stroke-linecap="round"/><path d="M44 48 Q56 42 68 48" stroke="#ffb03c" stroke-width="3.5" fill="none" opacity=".85"/>',
  golem: '<rect x="38" y="34" width="44" height="38" rx="9" fill="#6b4a38"/><rect x="46" y="14" width="28" height="24" rx="7" fill="#7a563e"/><circle cx="54" cy="26" r="3" fill="#ffb03c"/><circle cx="66" cy="26" r="3" fill="#ffb03c"/><path d="M52 33 L68 33" stroke="#3a2414" stroke-width="3" stroke-linecap="round"/><rect x="20" y="38" width="17" height="34" rx="8" fill="#5d3f2c"/><rect x="83" y="38" width="17" height="34" rx="8" fill="#5d3f2c"/><path d="M46 48 L58 56 L50 66 M72 46 L64 58" stroke="#ffb03c" stroke-width="2.6" fill="none" opacity=".9"/><rect x="44" y="72" width="13" height="11" rx="4" fill="#54381e"/><rect x="63" y="72" width="13" height="11" rx="4" fill="#54381e"/>',
  dancer: '<path d="M60 84 Q44 64 50 48 Q54 36 60 30 Q66 36 70 48 Q76 64 60 84Z" fill="#e86a1c"/><path d="M60 80 Q50 64 54 50 Q57 40 60 37 Q63 40 66 50 Q70 64 60 80Z" fill="#ffb03c"/><circle cx="60" cy="24" r="9" fill="#f0c8a8"/><path d="M60 15 Q52 4 60 -2 Q68 4 60 15Z" fill="#ff8a2a"/><path d="M50 42 Q34 38 28 24 M70 42 Q86 38 92 24" stroke="#e86a1c" stroke-width="6.5" fill="none" stroke-linecap="round"/><circle cx="27" cy="21" r="4.5" fill="#ffd98a"/><circle cx="93" cy="21" r="4.5" fill="#ffd98a"/><circle cx="56" cy="24" r="1.7" fill="#4a2010"/><circle cx="64" cy="24" r="1.7" fill="#4a2010"/>',
  phoenix: '<path d="M58 52 Q30 50 14 22 Q40 26 54 38Z" fill="#e85a1c"/><path d="M62 52 Q90 50 106 22 Q80 26 66 38Z" fill="#f07a24"/><path d="M58 56 Q36 60 24 44 Q44 44 56 48Z" fill="#ffb03c"/><path d="M62 56 Q84 60 96 44 Q76 44 64 48Z" fill="#ffc85e"/><ellipse cx="60" cy="54" rx="11" ry="17" fill="#c44a16"/><circle cx="60" cy="34" r="9" fill="#e86a1c"/><path d="M68 36 L79 40 L68 44Z" fill="#ffe9a8"/><circle cx="62" cy="33" r="2" fill="#fff3d0"/><path d="M54 68 Q48 80 40 84 M60 70 Q60 82 56 84 M66 68 Q72 80 80 84" stroke="#ffb03c" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M60 26 Q56 14 62 8 Q66 16 60 26Z" fill="#ffd98a"/>',
  renewal: '<path d="M60 76 Q58 54 60 40" stroke="#4caf50" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M60 44 Q36 42 30 20 Q54 20 60 44Z" fill="#66bb4a"/><path d="M60 40 Q84 38 90 16 Q66 16 60 40Z" fill="#7ac85e"/><path d="M60 56 L60 68 M54 62 L66 62" stroke="#c8ffd8" stroke-width="5" stroke-linecap="round"/><circle cx="36" cy="62" r="2.6" fill="#ffe9a8"/><circle cx="84" cy="60" r="2.6" fill="#ffe9a8"/><circle cx="60" cy="12" r="3" fill="#fff3d0"/>',
  bloomspell: '<circle cx="60" cy="44" r="10" fill="#ffe9a8"/><g fill="#e88ab0"><ellipse cx="60" cy="24" rx="9" ry="14"/><ellipse cx="79" cy="35" rx="9" ry="14" transform="rotate(60 79 35)"/><ellipse cx="79" cy="54" rx="9" ry="14" transform="rotate(120 79 54)"/><ellipse cx="60" cy="64" rx="9" ry="14"/><ellipse cx="41" cy="54" rx="9" ry="14" transform="rotate(-120 41 54)"/><ellipse cx="41" cy="35" rx="9" ry="14" transform="rotate(-60 41 35)"/></g><circle cx="60" cy="44" r="8" fill="#f6c84c"/><circle cx="30" cy="74" r="3" fill="#c8ffd8"/><circle cx="92" cy="72" r="3" fill="#c8ffd8"/>',
  wave: '<path d="M8 78 Q10 34 44 22 Q84 8 100 34 Q108 48 96 52 Q86 55 84 44 Q82 32 66 36 Q44 42 42 78Z" fill="#2a8ac4"/><path d="M8 78 Q10 34 44 22 Q84 8 100 34" fill="none" stroke="#cfeeff" stroke-width="6" stroke-linecap="round"/><circle cx="104" cy="58" r="4" fill="#cfeeff"/><circle cx="94" cy="68" r="3" fill="#cfeeff"/><circle cx="30" cy="60" r="3.4" fill="#a8dcf8" opacity=".9"/><path d="M0 80 Q20 73 40 80 T80 80 T120 80 L120 84 L0 84Z" fill="#14405e"/>',
  thornwall: '<path d="M24 84 Q20 50 34 30 M48 84 Q46 44 58 24 M74 84 Q76 46 66 26 M96 84 Q100 54 88 34" stroke="#3d6b35" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M30 52 L16 44 M52 44 L40 32 M70 48 L84 38 M92 58 L106 50" stroke="#e8d8b0" stroke-width="4" stroke-linecap="round"/><circle cx="35" cy="28" r="6" fill="#e88ab0"/><circle cx="59" cy="22" r="6.5" fill="#f0a8c8"/><circle cx="87" cy="32" r="5.5" fill="#e88ab0"/><path d="M14 84 Q60 72 106 84Z" fill="#2e5d33"/>',
  blast: '<path d="M60 6 L70 34 L100 24 L80 46 L110 52 L82 62 L98 84 L68 70 L60 96 L52 70 L22 84 L38 62 L10 52 L40 46 L20 24 L50 34Z" fill="#e85a1c" transform="translate(0 -6) scale(1 .92)"/><path d="M60 26 L66 44 L84 38 L70 52 L88 58 L70 62 L78 78 L62 66 L56 82 L50 64 L34 74 L44 58 L28 52 L46 47 L36 32 L52 42Z" fill="#ffb03c" transform="translate(0 -4)"/><circle cx="60" cy="52" r="11" fill="#fff3d0"/>',
};

let svgSeq = 0;
/** Procedural illustration for a card definition. */
export function artSvg(def) {
  const scene = SCENES[def.faction];
  svgSeq += 1;
  const gid = `sky${svgSeq}`;
  return `<svg viewBox="0 0 120 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${scene.sky[0]}"/><stop offset="1" stop-color="${scene.sky[1]}"/>
      </linearGradient>
      <radialGradient id="glow"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="120" height="84" fill="url(#${gid})"/>
    <circle cx="${scene.orbX}" cy="${scene.orbY}" r="10" fill="${scene.orb}" opacity=".95"/>
    <circle cx="${scene.orbX}" cy="${scene.orbY}" r="16" fill="${scene.orb}" opacity=".22"/>
    ${scene.backdrop}
    ${MOTIFS[def.art] || MOTIFS.sprout}
  </svg>`;
}

function rulesHtml(def) {
  if (def.kind === 'spell') {
    return `<span class="ability">${def.spellText}</span><span class="flavor">“${def.flavor}”</span>`;
  }
  const ability = def.ability ? ABILITIES[def.ability] : null;
  const main = ability
    ? `<span class="ability">${ability.icon} ${ability.name}.</span> ${ability.text.split('— ')[1] || ''}`
    : 'A reliable fighter for its lane.';
  return `${main}<span class="flavor">“${def.flavor}”</span>`;
}

/**
 * Build a card element. opts: { variant: 'hand'|'board', power, health,
 * hurt, shield, buff } — board cards show live combat numbers.
 */
export function cardElement(card, opts = {}) {
  const def = card.def;
  const el = document.createElement('div');
  el.className = `card faction-${def.faction} ${opts.variant === 'board' ? 'board-card' : 'hand-card'}`;
  el.dataset.uid = card.uid;
  const faction = FACTIONS[def.faction];
  const board = opts.variant === 'board';
  const typeLine = board
    ? (def.ability ? `${ABILITIES[def.ability].icon} ${ABILITIES[def.ability].name}` : `${faction.icon} ${faction.label}`)
    : def.kind === 'spell'
      ? `${faction.icon} ${faction.label} Spell`
      : `${faction.icon} ${faction.label}${def.ability ? ` · ${ABILITIES[def.ability].icon} ${ABILITIES[def.ability].name}` : ' Creature'}`;
  const displayName = board && def.short ? def.short : def.name;
  const power = opts.power ?? def.power;
  const health = opts.health ?? (def.kind === 'creature' ? creatureHealth(card) : null);
  el.innerHTML = `
    <div class="frame"></div>
    <div class="art">${artSvg(def)}</div>
    <div class="name-banner">${displayName}</div>
    <div class="cost-gem" title="Energy cost">${def.cost}</div>
    <div class="type-line">${typeLine}</div>
    <div class="rules">${rulesHtml(def)}</div>
    ${def.kind === 'creature' ? `
      <div class="stat-badge stat-power" title="Power">${power}</div>
      <div class="stat-badge stat-health${opts.hurt ? ' hurt' : ''}" title="Health">${health}</div>` : ''}
    <div class="rarity-gem rarity-${def.rarity}"></div>
    ${opts.shield ? '<div class="shield-ring" title="Shielded"></div>' : ''}
    ${opts.buff ? `<div class="buff-tag">+${opts.buff}</div>` : ''}
  `;
  return el;
}

/** Hero crest portraits, drawn as SVG (challenger vs Veilkeeper). */
export function crestSvg(side) {
  if (side === 'player') {
    return `<svg class="crest" viewBox="0 0 60 60" aria-hidden="true">
      <circle cx="30" cy="30" r="28" fill="#2e5d33" stroke="#c9a24f" stroke-width="2.5"/>
      <circle cx="30" cy="26" r="11" fill="#f0c8a8"/>
      <path d="M19 24 Q20 10 30 9 Q40 10 41 24 Q36 16 30 16 Q24 16 19 24Z" fill="#54381e"/>
      <path d="M14 52 Q18 38 30 38 Q42 38 46 52 Q30 58 14 52Z" fill="#3d7a42"/>
      <path d="M30 40 L26 50 L30 47 L34 50Z" fill="#ffe9a8"/>
      <circle cx="26" cy="26" r="1.7" fill="#2a1608"/><circle cx="34" cy="26" r="1.7" fill="#2a1608"/>
      <path d="M12 18 Q8 10 14 6 M48 18 Q52 10 46 6" stroke="#9fd67a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg class="crest" viewBox="0 0 60 60" aria-hidden="true">
    <circle cx="30" cy="30" r="28" fill="#33234f" stroke="#c9a24f" stroke-width="2.5"/>
    <path d="M18 52 Q16 26 30 12 Q44 26 42 52 Q30 57 18 52Z" fill="#57407f"/>
    <ellipse cx="30" cy="30" rx="9" ry="12" fill="#e8dcf8"/>
    <circle cx="26.5" cy="29" r="2" fill="#7a3ae8"/><circle cx="33.5" cy="29" r="2" fill="#7a3ae8"/>
    <path d="M25 38 Q30 41 35 38" stroke="#57407f" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M20 16 L14 6 L24 12 M40 16 L46 6 L36 12" fill="#c9a24f"/>
    <circle cx="30" cy="49" r="3.2" fill="#b678e8"/>
  </svg>`;
}
