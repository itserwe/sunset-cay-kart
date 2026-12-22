# Sunset Cay Kart Grand Prix

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/itserwe/sunset-cay-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/itserwe/sunset-cay-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

A complete kart racer in the browser: eight karts on a coastal circuit at
golden hour, three laps past the grandstand, the volcano climb, the
lighthouse hairpin and the jungle esses. Drift through turns to charge a
mini-turbo, smash through glowing item crates, and fire what you find —
an Ember Pepper boost, a Tide Bubble shield, a Mango Peel for whoever
follows, or a Seeker Coconut that hunts the kart ahead. Items favour the
karts at the back, so no race is settled until the checkered line.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static file server). It plays fully offline — every file it loads is in
this repository, and all art and sound are generated in code.

- **Drive** — arrow keys or WASD; hold UP at GO for a rocket start
- **Drift** — hold Shift while steering, release for a mini-turbo
- **Item** — Space fires the item in your slot (bottom left)
- **P / Esc** — pause · **M** — mute · touch: hold a side to steer, tap centre for item

Off-road sand slows you down, rival karts fight back with peels and pepper
dashes of their own, and the minimap, lap counter and position board keep
the whole field in view. Finish first and the lighthouse approves.

## Layout

- `game/src/track.js` — the Sunset Cay circuit: curves, hills, item rows, scenery
- `game/src/sprites.js` — eight hand-drawn karts, cay scenery, item icons
- `game/src/main.js` — race simulation, pseudo-3D renderer, items, drift, AI
- `game/src/hud.js` — lap counter, position, item slot, speedometer, minimap
- `game/src/audio.js` — procedural WebAudio engine, beeps, chimes, fanfare
- `main.ts` — copies `game/` + `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged from the kit

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`.
