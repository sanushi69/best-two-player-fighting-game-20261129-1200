[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sanushi69/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sanushi69/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)

# Ember & Tide — Rooftop Rivals

An entry for [Make the best two-player fighting game](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200) on make.fun.

Two elemental spirits duel on a moonlit city rooftop: Ember, a stocky flame
fox, against Tide, a tall heron. Best of three rounds, 60 seconds a round,
health bars, round pips and a timer — a round ends with a K.O. or on time,
and the match ends with a winner.

Three moves with distinct reach and recovery: a fast short jab, a long slow
sweep kick that knocks down, and a high-damage uppercut that launches. Block
to guard (chip damage only), double-tap a direction to dash, jump to dodge
sweeps and chase a launched rival. Hits freeze the action for a frame,
sparks fly, damage numbers pop, and heavy hits shake the screen.

## Play

Serve `game/` with any static server and open `index.html` in desktop
Chrome. Everything is offline: no build step, no network, all art is drawn
in code and all sound is synthesised with WebAudio (it starts on your first
click).

- P1 Ember — A/D move · W jump · S block · F jab · G sweep · H uppercut
- P2 Tide — ←/→ move · ↑ jump · ↓ block · , jab · . sweep · / uppercut
- Enter starts · R rematches · P pauses · M mutes

## Files

- `game/index.html` — the page
- `game/src/config.js` — arena, timings and palette
- `game/src/fighters.js` — Ember and Tide: looks, size and factory
- `game/src/moves.js` — the move table and hit resolution
- `game/src/sprites.js` — the stage, the fighters, sparks and HUD
- `game/src/audio.js` — synthesised hits, bells and a music loop
- `game/src/input.js` — keyboard, mouse and the demo AI
- `game/src/engine.js` — states, physics, rounds, timer, hit-stop
- `game/src/main.js` — boot, the loop, screens and buttons
- `main.ts` — hands the game in (copies `game/` and `screenshots/`, writes `dossier.json`)
- `screenshots/` — four real renders: the fight starting, a sweep landing, an uppercut launching, the K.O.
