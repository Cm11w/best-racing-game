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
through a bend to charge boost and score drift points, then release it for
a surge down the next straight — or tuck in behind a rival and let the
slipstream tow you past. The third circuit, Aurora Ridge, runs at night in
the rain: the wet road is genuinely slicker, so brake earlier still.

**3 modes · 3 circuits · 3 cars · 7 rivals.** Quick Race for a single
grand prix, a three-round Championship with a 10-8-6-5-4-3-2-1 points
table, or a solo Time Trial against the ghost of your best lap. A live
standings tower, corner guidance banners ("BRAKE EARLY · 150m"), braking
boards, chevrons, grandstands and skid marks keep every lap readable.

## How to play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts        # then open http://localhost:8080
```

Pick a car, a circuit and a game mode on the menu (click a card, use the
arrow keys, or press **1 / 2 / 3** for Quick Race / Championship / Time
Trial), then press **START RACE** or Enter. Each car card shows SPD / BRK /
GRP / DRF stat bars so the trade-offs are visible before you commit. After
the start lights, race 3 laps; the results table ranks all 8 drivers by
total time and best lap, with championship points and cumulative totals in
Championship mode.

### Controls

| Input | Action |
| --- | --- |
| ↑ / W | Accelerate |
| ↓ / S | Brake |
| ← → / A D | Steer |
| Space | Hold to drift (charges boost + drift points), release to boost |
| Slipstream | Sit close behind a rival for a tow, then pull out to pass |
| 1 / 2 / 3, Tab | Choose game mode on the menu |
| P | Pause |
| M | Mute / unmute |
| R | Race again (on the results screen) |
| Mouse | Menu cards and buttons |

## Game modes

- **Quick Race** — one 3-lap race against the 7 rivals on any circuit.
- **Championship** — Meridian Coast, Kestrel Canyon and Aurora Ridge in
  order. Each race awards 10-8-6-5-4-3-2-1 points by finishing position;
  the cumulative table is shown after every round and a champion is crowned
  after the final. The HUD tracks your round and points total live.
- **Time Trial** — solo against the clock. The HUD shows a live ghost
  delta against your best-lap pace, and the results screen is a lap sheet
  (each lap, its gap to your best, and your drift points).

## On track

- **Night rain on Aurora Ridge** — moonlit wet road with rain streaks,
  headlight pools, tail-lamp reflections and a RAIN — ROAD SLICK badge.
  The rain is in the physics, not just the paint: steering grip drops to
  82%, centrifugal push grows 18% and braking distances stretch, for the
  player and the rivals alike.
- Live 8-driver standings tower with gaps to the leader.
- Corner guidance banner: next corner name, direction and a braking cue
  (BRAKE EARLY / APEX LATE / FLAT OUT) with the distance in metres.
- Braking boards (150 / 100 / 50), yellow chevrons and tyre stacks mark
  every named corner; skid marks darken the drift line.
- Grandstands with crowds and flags at start/finish, start-light gantry,
  gradient-shaded cars with ground shadows, rimmed wheels, brake-light
  flare, boost flames with sparks and tyre smoke while drifting. Dense
  roadside scenery — palms, pines, cabins, mesas, rocks and billboards —
  lines both verges through every corner.
- Drift points accumulate for faster, harder drifts; the chain banks when
  the drift ends. Last lap and best lap sit beside the race clock.

## Cars and circuits

- **Kestrel GT** — balanced grand tourer with a rear wing.
- **Dart Hatch** — nimble hatchback: quick steering and grip, lower top speed.
- **Bruiser V8** — heavy muscle: the highest top speed, slower to turn.

- **Meridian Coast** — sunset harbour run: Lighthouse Bend, Harbour Hairpin,
  Regatta Sweeper, palms and a lighthouse.
- **Kestrel Canyon** — red-rock switchbacks: Cactus Hairpin, Mesa Sweeper,
  Coyote Switchback, cacti and mesas.
- **Aurora Ridge** — alpine night rain: Aurora Sweeper, Pinecrest Kink,
  Summit Hairpin, pines and lit cabins under a wet moonlit sky.

Rivals (JUNO, TOMA, PIKE, VERA, OTTO, MIRA, SABLE) read the road ahead,
brake for bends, aim at apexes and rubber-band gently so the field stays
close for the whole race.

## Project layout

```
main.ts                  hand-in program: copies game/ + screenshots/, writes dossier.json
serve.ts                 tiny static server for local play-testing
vendor/makefun-game.ts   make.fun dossier library (copied from the kit, unchanged)
shots.json               screenshot scenes used for screenshots/
screenshots/             4 renders of the game (menu, pack, night rain, finish)
game/index.html          page shell; loads the classic scripts below
game/src/random.js       seeded RNG, numeric helpers, time formatting
game/src/config.js       cars, circuits, rivals, shared constants
game/src/track.js        segment builder, scenery, grandstands, braking boards, chevrons, skid marks
game/src/input.js        keyboard/mouse state and smoothed steering
game/src/physics.js      player physics: centrifugal push, drift boost + points, slipstream, contact
game/src/ai.js           rival drivers and the demo autopilot
game/src/render.js       pseudo-3D renderer: road, scenery, cars, gantry, particles
game/src/hud.js          HUD, standings tower, corner guidance, minimap, menu, results + points tables
game/src/audio.js        procedural WebAudio engine/skid/boost/jingle
game/src/shots.js        deterministic screenshot scenes (?shot=menu etc.)
game/src/main.js         game state, modes, championship flow, lap timing, main loop
```

## Determinism

All randomness flows through a seeded generator (`game/src/random.js`).
Screenshot scenes (`index.html?shot=menu&seed=7`, `pack`, `nightrain`,
`finish`) freeze seeded race moments, so the submitted screenshots
reproduce exactly. `index.html?demo=1` runs an autopilot race for
play-testing, and `?demo=1&sim=1` runs that race synchronously to the
results screen for headless checks (add `&mode=championship` or
`&mode=timetrial` to check those modes the same way, and `&track=2` to
run the night-rain circuit). The hand-in program is deterministic
too: two runs of `node main.ts` write byte-identical output.

## Licence

MIT — see [LICENSE](LICENSE).
