# LANTERNFALL — an original arcade game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/wantakimax6/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/wantakimax6/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![repo](https://img.shields.io/badge/repo-wantakimax6%2Fbest--arcade--game-blue)](https://github.com/wantakimax6/best-arcade-game)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

**LANTERNFALL** is a complete, original arcade wave-defense game built for
the [make.fun bounty **best-arcade-game-20261201-2000**](https://make.fun/bounty/best-arcade-game-20261201-2000)
("Make the best arcade game"). Everything in the game is in English. It
runs entirely offline from static files — no library, no network requests,
all art drawn on canvas and all sound synthesised with WebAudio.

## The story

The last lantern burns on a hill at the edge of the night. Out of the
storm come the ember creatures — cinderlings, wisps, ash moths, gloom bats
and magma brutes — all hungry to snuff its flame. You are the Keeper.
Hold the line.

## How to play

- **Move** with `A` / `D` or the arrow keys (touch: drag) along the rail.
- **Aim** with the mouse. **Hold click or Space** to fire.
- **Catch falling embers** with your turret to build a combo — each catch
  pays more, and a dropped ember breaks the chain.
- **Never let a creature touch the lantern.** You have 3 flames. A
  Lantern Shield power-up absorbs one hit instead.
- **Power-ups** drop from wrecks: Triple Shot, Rapid Fire, Lantern Shield.
- `P` pauses, `M` mutes, `R` restarts after game over.

## What is in the game

- **Five original enemy kinds**, each with its own movement: drifting
  cinderlings, zigzag wisps, fluttering ash moths, dive-bombing gloom bats
  and magma brutes that split into two cinderlings when destroyed.
- **Wave director** with six signature patterns (Ember Rain, the Marching
  Line, the Crescent Swoop, the Wisp Swarm, Brute Escort, the Spiral
  Descent) that escalate in count, speed and mix.
- **Risk-reward scoring**: kills pay by creature type times a combo
  multiplier; embers are worth more the longer the combo runs, but
  catching them means sliding under the falling horde.
- **Feel**: screen shake and red flash on lantern hits, muzzle flashes,
  explosion particles, floating score text, a pulsing aurora sky, a
  twinkling starfield and synthesised sound effects plus a quiet bass
  pulse under the action.
- **Complete arcade structure**: title screen, wave banners, pause,
  game over with final score, wave reached, creatures down and embers
  caught, and instant restart. The HUD always shows the score at the
  top, the lantern flames in the top-left corner and the wave number at
  the top-right.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page
- `game/css/style.css` — the frame around the canvas
- `game/js/config.js` — tuning numbers and palette
- `game/js/audio.js` — synthesised WebAudio sound engine
- `game/js/input.js` — keyboard, mouse and touch controls
- `game/js/entities.js` — factories for creatures, bullets, embers, particles
- `game/js/waves.js` — the wave director and its patterns
- `game/js/game.js` — the state machine, rules, collisions, scoring
- `game/js/render.js` — all canvas drawing
- `game/js/hud.js` — HUD, banners, menu, pause and game-over screens
- `game/js/main.js` — bootstrap, frame loop, screenshot staging
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — 4 real renders of the game (cover first)

## License

MIT — see [LICENSE](LICENSE).
