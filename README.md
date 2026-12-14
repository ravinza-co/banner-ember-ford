# Banner at Ember Ford

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/ravinza-co/banner-ember-ford/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/ravinza-co/banner-ember-ford/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game at a dusk river ford. Four heroes — Bram the
knight, Sella the archer, Ivo the ember mage and Mina the cleric — hold
the banner ford against Captain Vex and her raiders. Every raider
telegraphs its next move with an intent banner, so you win by reading
the board: take forest cover, flank for +2, heal before the telegraphed
hit lands, and finish the map.

Entry for the make.fun bounty:
https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600
Repository: `banner-ember-ford`

## How to play

Run it locally (Node 22+, no dependencies, fully offline):

```sh
node serve.ts
# open http://localhost:8095/
```

- **Turn order** runs by speed (initiative) — the strip at the top shows
  who acts next, heroes win ties. Your active hero is ringed in gold.
- **Click a blue tile** to move (numbers = terrain cost: forest and ford
  shallows cost 2, rock blocks). The **MOVE** label shows the budget.
- **Click a red-ringed enemy** to attack. The chip over the target and
  the side panel preview exact damage: base − cover (forest 2, hill and
  banner ford 1) + flank (+2 with an ally beside the target) + high
  ground (+1 from a hill), plus the counterattack you will take.
- **Mina heals**: click a wounded ally in her range for +8 HP.
- **Enemy intent**: each raider's red banner (`⚔ → Mina 9`) and the
  dashed line show its real planned target and damage, recomputed after
  every move. The side panel lists every intent.
- **Space** waits, **R** restarts. Defeat all five raiders to win; if
  your heroes fall, the banner falls. The map ends either way.

## Modules

- `game/src/roster.js` — the 10×7 ford map, terrain table, hero and
  raider rosters (move, range, damage, speed), seeded RNG.
- `game/src/battle-engine.js` — pure battle logic: initiative queue,
  terrain-cost movement (Dijkstra), attack ranges, damage preview with
  cover/flank/high-ground/counter, heal, enemy activations, win/lose.
- `game/src/enemy-intent.js` — raider AI that telegraphs its decision:
  best (move, target) by damage, finishing blows first, else advance.
- `game/src/board-paint.js` — painted dusk board: river ford, pines,
  hills, rocks, banners, chunky units, labelled MOVE/RANGE overlays,
  intent banners and target lines, damage floaters, ember motes.
- `game/src/hud-panels.js` — turn-order strip, objective pills, active
  unit card, damage-preview panel, enemy-intent list, battle log,
  victory/defeat screens.
- `game/src/shots.js` — deterministic staged states for screenshots
  (`?shot=move|attack|intent|victory`).
- `game/src/sound.js` — WebAudio-generated sounds only, no files.
- `game/src/main.js` — game loop, mouse/keyboard input, enemy pacing.
- `main.ts` — entry builder (dossier under the bounty caps, paths
  resolved relative to the program file).
- `serve.ts` — tiny static server for `game/` on port 8095.
- `test/tactics.test.mjs` — `node --test` suite: turn order, movement
  costs, ranges, damage preview, heal, intent, enemy activation and a
  full auto-battle that must terminate.

## License

MIT — see `LICENSE` (SPDX-License-Identifier: MIT).
