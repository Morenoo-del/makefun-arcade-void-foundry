# VOID FOUNDRY

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/morenoo-del/makefun-arcade-void-foundry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/morenoo-del/makefun-arcade-void-foundry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game built for make.fun's **"Make the best arcade game"** bounty
($100, 50 paid places). You pilot a lone foundry skiff through the drift,
forging your score out of geometric drone hulls — one rule learned in ten
seconds, a hundred waves to master. No copies, no borrowed art, no network:
every sprite is drawn in code and every sound is synthesized live.

## How it plays

- **Fly** with the mouse or Arrow keys / WASD. **Fire** with click or Space.
- **Score** is at the top, **hull (lives)** pips in the top-left corner,
  **wave number** top-right. The game-over screen shows the final score,
  the wave reached, kills and best combo.
- **Chain kills** within 3 seconds to build a combo (up to 5x). **Close kills**
  pay a +50% DANGER bonus — risk pays.
- **Waves escalate**: drifters, then weavers, splitters (they break into
  minis), kamikazes that dive at you, and gunners that shoot back.
- **Pickups** drop from kills: TRIPLE shot, RAPID fire, +1 HULL, SHIELD
  (one free hit). Clearing a wave pays a bonus that rewards a full hull.
- **P** pauses, **M** mutes, **F** toggles auto-fire, **R** restarts instantly
  from game over.

## Files

- `game/` — the playable game, plain static files. `game/index.html` opens
  in desktop Chrome and plays with no network request; all art is drawn on
  canvas and all sound is synthesized with WebAudio.
  - `src/config.js` — tuning, palette, wave and scoring tables
  - `src/random.js` — seeded randomness
  - `src/audio.js` — synthesized sound effects
  - `src/input.js` — keyboard and mouse
  - `src/entities.js` — player, bullets, enemies, pickups, particles
  - `src/world.js` — rules: states, waves, collisions, scoring
  - `src/render.js` — drawing: HUD, ships, title / pause / game-over screens
  - `src/shots.js` — deterministic screenshot states + headless self-test
  - `src/main.js` — boot and game loop
- `screenshots/` — 4 real renders of the game's own code (cover first):
  action, title, wave clear, game over.
- `main.ts` — the entry program (Node 22): copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json` with `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

## Play it locally

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static server and open `index.html`.
Screenshots are taken deterministically with `?shot=action|title|waveclear|gameover`;
`?selftest=1` runs a scripted 600-frame play-through and reports it in the page.

## License

MIT — see [LICENSE](LICENSE).
