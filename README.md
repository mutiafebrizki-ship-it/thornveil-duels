# Thornveil Duels

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/mutiafebrizki-ship-it/thornveil-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/mutiafebrizki-ship-it/thornveil-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original three-lane card duel against **Morvain, the Veilkeeper** — a
heuristic AI duelist who answers every play you make. Command Bloom, Tide and
Cinder creatures across three lanes, time your spells, and bring Morvain's
life to zero before the eighth round ends.

![Mid-duel: three lanes clash while Tidal Surge is readied](screenshots/1-cover-duel.jpg)

## How to play

- **Three lanes** — Bloom ❀, Tide ≈ and Cinder ♨, each holding up to 3 of your
  creatures. Lane power totals (⚔) show who is winning each lane.
- **Energy** refills every round and grows 3 → 8; you draw a card each round
  from a shuffled 26-card deck built from a 21-card pool.
- **The clash** — after you end your turn, Morvain plays, then paired
  creatures strike each other simultaneously and unopposed power hits the
  enemy hero directly.
- **Winning** — reduce Morvain from 18 life to 0 (you start at 24, since she
  plays second with full information), or lead on life after round 8; total
  lanes won breaks ties. An empty deck deals escalating fatigue.
- **Keywords** — 🛡 Shield absorbs 2 damage · 💦 Splash hits the enemy lane on
  play · ✚ Mend heals your hero · ◈ Insight draws · ⚑ Banner buffs its lane ·
  ⚡ Surge burns the enemy hero.
- **Controls** — click a card, then a glowing lane. Keyboard: `1–7` select a
  card, `Q/W/E` choose a lane, `Enter` end turn, `Esc` cancel, `H` help,
  `M` mute, `R` restart.

Card flights, clash lunges, damage numbers, particle bursts and a fully
synthesized WebAudio soundscape (no audio files) sell every play. All card
artwork is procedural SVG drawn in code; the game is a static site with zero
network requests and works completely offline.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
# or just open game/index.html in a browser
```

Headless self-test: open `http://localhost:8080/?autotest=1` — it plays a
full duel through the real input handlers and reports a JSON verdict.
Screenshot scenes: `?shot=cover|title|late|win`.

## Repository layout

| Path | Role |
| --- | --- |
| `game/index.html`, `game/styles.css` | Page shell and the felt-and-timber table styling |
| `game/src/deck.js` | The 21-card pool, factions, keyword abilities, seeded deck building |
| `game/src/battle.js` | Pure rules engine: rounds, energy, lane clashes, fatigue, win checks |
| `game/src/ai.js` | Morvain's heuristic brain — trades, blocking, splash value, lethal burn |
| `game/src/render-cards.js` | Card faces and procedural SVG artwork for every card |
| `game/src/render-table.js` | The duel table: hero panels, lanes, hands, battle log |
| `game/src/effects.js` | Canvas particles, floating combat numbers, banners, screen shake |
| `game/src/audio.js` | Synthesized WebAudio sound effects |
| `game/src/input.js` | Mouse and keyboard controls |
| `game/src/shots.js` | Deterministic screenshot scenes and the headless play-test |
| `game/src/main.js` | Turn orchestration, animations, title/help/end overlays |
| `main.ts` | make.fun program/v1 entry: copies `game/` + `screenshots/` to the output and writes `dossier.json` |
| `vendor/makefun-game.ts` | Vendored make.fun dossier library (unmodified) |
| `screenshots/` | Four 1280×800 frames of real play; the first is the cover |
| `shots.json`, `serve.ts` | Screenshot manifest and a tiny local static server |

## License

MIT — see [LICENSE](LICENSE).
