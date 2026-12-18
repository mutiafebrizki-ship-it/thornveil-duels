// effects.js — juice for Thornveil Duels: canvas particles, floating combat
// numbers, screen shake, hero flashes and the big centre banner.
// Particles live on one full-stage canvas; floaters are DOM so text stays
// crisp. A "frozen" mode draws one static frame of particles/floaters, which
// the screenshot scenes use to stage a spell mid-explosion deterministically.

const canvas = () => document.getElementById('fx-canvas');
let particles = [];
let rafId = null;

const PALETTES = {
  ember: ['#ffd98a', '#ff9a3c', '#e85a1c', '#fff3d0'],
  splash: ['#cfeeff', '#6fc4f0', '#2f9be8', '#ffffff'],
  leaf: ['#d8ffb0', '#9fd67a', '#4c8a34', '#fff3d0'],
  heal: ['#c8ffd8', '#7ae8a0', '#2fae62', '#ffffff'],
  shadow: ['#d8c8ff', '#9a7ae8', '#57407f', '#f3e5bd'],
  gold: ['#ffe9a8', '#e8b13c', '#fff8e0', '#c9962e'],
  blood: ['#ffb09a', '#e85a3c', '#a02a16', '#ffd8c8'],
};

function spawn(x, y, palette, count, speed, life, gravity, size) {
  const colors = PALETTES[palette] || PALETTES.gold;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - speed * 0.35,
      life: life * (0.6 + Math.random() * 0.7),
      age: 0,
      gravity,
      size: size * (0.5 + Math.random()),
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }
}

function drawFrame(dt) {
  const cv = canvas();
  if (!cv) return;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  particles = particles.filter((p) => p.age < p.life);
  for (const p of particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    p.vx *= 0.985;
    const alpha = Math.max(0, 1 - p.age / p.life);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.7), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function runLoop() {
  if (rafId != null) return;
  let last = performance.now();
  const step = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    drawFrame(dt);
    if (particles.length > 0) rafId = requestAnimationFrame(step);
    else { rafId = null; drawFrame(0); }
  };
  rafId = requestAnimationFrame(step);
}

/** Animated particle burst at stage coordinates. */
export function burst(x, y, palette = 'gold', count = 26, speed = 190) {
  spawn(x, y, palette, count, speed, 0.85, 260, 4.2);
  runLoop();
}

/** One static frame of particles — for deterministic screenshot staging. */
export function frozenBurst(x, y, palette = 'splash', count = 90, spread = 150) {
  const colors = PALETTES[palette] || PALETTES.gold;
  const cv = canvas();
  const ctx = cv.getContext('2d');
  let seed = 1234567;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.pow(rand(), 0.6) * spread;
    const px = x + Math.cos(angle) * dist;
    const py = y + Math.sin(angle) * dist * 0.72 - dist * 0.18;
    ctx.globalAlpha = 0.35 + rand() * 0.65;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.beginPath();
    ctx.arc(px, py, 1.6 + rand() * 4.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Floating combat text; frozen floaters stay put for screenshots. */
export function floater(x, y, text, kind = 'dmg', frozen = false) {
  const layer = document.getElementById('floaters');
  const el = document.createElement('div');
  el.className = `floater ${kind}${frozen ? '' : ' animate'}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  if (!frozen) setTimeout(() => el.remove(), 1250);
  return el;
}

export function shakeStage() {
  const stage = document.getElementById('stage');
  stage.classList.remove('stage-shake');
  void stage.offsetWidth;
  stage.classList.add('stage-shake');
  setTimeout(() => stage.classList.remove('stage-shake'), 450);
}

export function flashElement(el) {
  if (!el) return;
  el.classList.remove('hero-flash');
  void el.offsetWidth;
  el.classList.add('hero-flash');
  setTimeout(() => el.classList.remove('hero-flash'), 550);
}

let bannerTimer = null;
export function showBanner(text, { frozen = false, ms = 1500 } = {}) {
  const banner = document.getElementById('banner');
  document.getElementById('banner-text').textContent = text;
  banner.classList.remove('hidden', 'animate');
  void banner.offsetWidth;
  if (!frozen) {
    banner.classList.add('animate');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => banner.classList.add('hidden'), ms);
  }
}

export function hideBanner() {
  document.getElementById('banner').classList.add('hidden');
}

/** Centre of an element in stage coordinates (stage is scaled to fit). */
export function stageCenter(el) {
  const stage = document.getElementById('stage');
  const s = stage.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const scale = s.width / 1280;
  return {
    x: (r.left + r.width / 2 - s.left) / scale,
    y: (r.top + r.height / 2 - s.top) / scale,
  };
}
