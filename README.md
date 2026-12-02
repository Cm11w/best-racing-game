# Meridian Rush GP

[![make.fun bounty](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Cm11w/best-racing-game/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Cm11w/best-racing-game/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A pseudo-3D grand prix racer that runs offline in a desktop browser from
static files — no build step, no network requests, no image or audio assets.
Everything on screen is drawn with canvas paths and every sound is
synthesised with WebAudio.

Race 3 laps against 7 named rivals on three circuits with their own shapes,
scenery and named corners. Corners reward braking early: arrive too fast
and centrifugal force throws the car wide onto the grass. Hold a drift
through a bend to charge boost, then release it for a surge down the next
straight.

## How to play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts        # then open http://localhost:8080
```

Pick a car and a circuit on the menu (click a card, or use the arrow keys),
then press **START RACE** or Enter. After the start lights, race 3 laps;
the results table ranks all 8 drivers by total time and best lap.

### Controls

| Input | Action |
| --- | --- |
| ↑ / W | Accelerate |
| ↓ / S | Brake |
| ← → / A D | Steer |
| Space | Hold to drift (charges boost), release to boost |
| P | Pause |
| M | Mute / unmute |
| R | Race again (on the results screen) |
| Mouse | Menu cards and buttons |

## Cars and circuits

- **Kestrel GT** — balanced grand tourer with a rear wing.
- **Dart Hatch** — nimble hatchback: quick steering and grip, lower top speed.
- **Bruiser V8** — heavy muscle: the highest top speed, slower to turn.

- **Meridian Coast** — sunset harbour run: Lighthouse Bend, Harbour Hairpin,
  Regatta Sweeper, palms and a lighthouse.
- **Kestrel Canyon** — red-rock switchbacks: Cactus Hairpin, Mesa Sweeper,
  Coyote Switchback, cacti and mesas.
- **Aurora Ridge** — alpine sweepers: Aurora Sweeper, Pinecrest Kink,
  Summit Hairpin, pines and cabins.

Rivals (JUNO, TOMA, PIKE, VERA, OTTO, MIRA, SABLE) read the road ahead,
brake for bends, aim at apexes and rubber-band gently so the field stays
close for the whole race.

## Project layout

```
main.ts                  hand-in program: copies game/ + screenshots/, writes dossier.json
serve.ts                 tiny static server for local play-testing
vendor/makefun-game.ts   make.fun dossier library (copied from the kit, unchanged)
shots.json               screenshot scenes used for screenshots/
screenshots/             4 renders of the game (cover, drift, overtake, finish)
game/index.html          page shell; loads the classic scripts below
game/src/random.js       seeded RNG, numeric helpers, time formatting
game/src/config.js       cars, circuits, rivals, shared constants
game/src/track.js        segment builder, scenery, billboards, minimap outline
game/src/input.js        keyboard/mouse state and smoothed steering
game/src/physics.js      player physics: centrifugal push, drift boost, contact
game/src/ai.js           rival drivers and the demo autopilot
game/src/render.js       pseudo-3D renderer: road, scenery, cars, gantry, particles
game/src/hud.js          HUD, minimap, menu, banners, results table
game/src/audio.js        procedural WebAudio engine/skid/boost/jingle
game/src/shots.js        deterministic screenshot scenes (?shot=cover etc.)
game/src/main.js         game state, race flow, lap timing, main loop
```

## Determinism

All randomness flows through a seeded generator (`game/src/random.js`).
Screenshot scenes (`index.html?shot=cover&seed=7`, `drift`, `overtake`,
`finish`) freeze seeded race moments, so the submitted screenshots
reproduce exactly. `index.html?demo=1` runs an autopilot race for
play-testing, and `?demo=1&sim=1` runs that race synchronously to the
results screen for headless checks. The hand-in program is deterministic
too: two runs of `node main.ts` write byte-identical output.

## Licence

MIT — see [LICENSE](LICENSE).
