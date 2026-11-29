# Tidepool Tussle — Pincer vs Inky

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sanushi69/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sanushi69/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun bounty "Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): **Pincer the boxing crab** vs **Inky the tentacle zoner**, duelling on a coral reef under the sea. Best of 3 rounds, 60 seconds a round, one keyboard.

## The match-up

- **Pincer (P1)** is a rushdown brawler: fast jab, heavy pincer grab, shell-spin dash. Short reach — he has to close in.
- **Inky (P2)** is a zoner: a long tentacle whip with slow recovery, and an ink-shot special that slows what it hits. She wants to keep you away.
- Read the whip, punish the whiff. Block to chip the hit. Hitstop freezes the action on every clean hit; the loser goes belly-up under a K.O. banner.

## Controls

| | P1 — Pincer | P2 — Inky |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab | F | , |
| Heavy | G (pincer grab) | . (tentacle whip) |
| Special | H (shell spin) | / (ink shot) |

Enter starts the fight, R rematches. No network, no build step: open `game/index.html` from any static server and play.

## Layout

- `game/src/config.js` — arena and balance constants
- `game/src/fighters.js` — the two fighters and their move data
- `game/src/input.js` — keyboard input for two players on one keyboard
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files)
- `game/src/engine.js` — loop, physics, combat, rounds
- `game/src/render.js` — canvas drawing: reef, fighters, HUD, banners
- `game/src/shots.js` — staged scenes for screenshots and a self-test
- `game/src/main.js` — bootstrap and state machine
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
