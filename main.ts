// Thornveil Duels — make.fun program/v1 entry point (Node 22, standard library only).
//
// The game itself is the static, fully offline site in game/ (open
// game/index.html in a browser, or run `node serve.ts` and visit
// http://localhost:8080). This program is only the delivery step: it clears
// the output directory's contents (never the directory itself), copies game/
// and screenshots/ into it, and writes dossier.json — the summary the judge
// reads — with the vendored make.fun library in vendor/makefun-game.ts.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p /tmp/thornveil-out && MAKEFUN_OUTPUT_DIR=/tmp/thornveil-out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Empty the output directory's contents but keep the directory itself, so a
// stale file from an earlier run can never leak into the submission.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

// Hand in the game and its screenshots (the first screenshot by name is the cover).
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for game entries: dossier text budget, at most 4
// screenshots of at most 256 KiB each, and generous bounds on the game tree.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Thornveil Duels handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) in ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error('Check the caps above: <=4 screenshots, each <=256 KiB, game/index.html present.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
