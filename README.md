# Gobble Run — A Thanksgiving Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![make.fun](https://make.fun/badge/turkey-run-game-01/Cm11w/turkey-run-game-01/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![make.fun](https://make.fun/badge/turkey-run-game-01/Cm11w/turkey-run-game-01/reward.svg)](https://make.fun/c/turkey-run-game-01)

Thanksgiving dinner is tonight — and **you** are the main course. **Gobble
Run** is a side-view auto-runner: a turkey sprints 1000 m from the farmyard,
through the barn at dusk, into the kitchen itself, outrunning the farmer
while the oven glows and the carving knife falls. Reach the woods and dinner
is cancelled.

**Bounty:** [Make the best turkey escape game — make.fun](https://make.fun/c/turkey-run-game-01)

## How to play

Open `game/index.html` in desktop Chrome (no network needed — everything is
drawn and sounded from code). The title screen comes up first — press
**ENTER** (or click) to run.

- **← → or A / D** — run left and right
- **↑ / W / SPACE** — jump (over ovens, fences, pumpkins and knives)
- **↓ / S** — duck; duck inside a haystack to **hide** (the farmer loses the trail, but you cannot move while hidden)
- **SHIFT** — Gobble Dash: a burst of speed with a brief shield
- **P** — pause · **M** — mute · **R** — restart
- **ENTER / click** — start, and run again from the end screen

The **FARMER GAP** bar is the chase: it shrinks when you stumble or get
hit, and grows when you dodge cleanly, grab food, or hide. At zero, you are
caught. Below 25 the farmer has you **SPOTTED!** — run, hide, or dash.

- **Corn** +50 score · **Cranberry** +100 · **Golden wishbone** +250 and a life back (rare)
- **Near miss** +25 · every metre +2
- **Hazards:** falling carving knives, sliding knives, glowing ovens, rolling pumpkins, fences, and slippery gravy puddles
- **3 zones, growing harder:** Farmyard (0–300 m, morning) → The Barn (300–650 m, dusk) → The Kitchen (650–1000 m, the oven is lit)
- **3 lives.** A hit costs a life, knocks the farmer 25 closer, and scatters feathers.

All art is vector-drawn on canvas and all sound is synthesized with
WebAudio (gobbles, chirps, thuds, alarms, win/lose jingles) — no image,
audio, or font files, and no network request of any kind. The run is
deterministic from a seed (`?seed=` in the URL).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` from any static server. To hand the entry in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

- `game/src/config.js` — tuning, zones, scores
- `game/src/random.js` — seeded random (mulberry32)
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/world.js` — rules, physics, spawning, collisions, scoring
- `game/src/entities.js` — vector art: turkey, farmer, hazards, scenery
- `game/src/render.js` — HUD, title and end screens
- `game/src/shots.js` — screenshot scenes with a deterministic autopilot
- `game/src/main.js` — game loop and screen manager
