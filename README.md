# Twin Lanterns — Spot the Difference

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/mjj393632-cloud/spot-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/mjj393632-cloud/spot-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

A spot-the-difference game set in a lantern-lit harbor night market, built for the
[make.fun](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
"best spot the difference game" bounty. Two near-identical pictures of the market sit
side by side; the right-hand twin hides a handful of changes — a lantern recoloured, a
cat vanished, a sign re-patterned, a basket grown, a bird nudged sideways, a prop that
was never there. Find them all before the evening timer runs out.

Every scene is painted procedurally on canvas from a per-level seed: dusk sky, moon,
pagoda, boat masts, shop houses with lit windows, striped market stalls with keepers,
lantern strings, boardwalk and shimmering water, plus dozens of individual props
(lanterns, kites, drums, signs, birds, baskets, vases, teapots, jars, bowls, fish,
crates, barrels, plants, cats, buckets, stools, umbrellas). No image, font or audio
files, no network requests, no build step.

## How to play

- Pick one of six evenings (Lantern Row → Festival Night). Later evenings hide more
  differences (5 → 10) and make each change subtler: closer hues, smaller resizes,
  shorter moves.
- Click a difference on **either** picture. Found differences get a gold ring on both
  panels; the HUD counts `Found X / N` and how many are left.
- A wrong click costs 5 seconds and resets your streak. Finds in a row earn streak
  bonus points, and leftover time converts to score at the end.
- **Hint** (H) pulses a ring around one unfound difference — limited charges, an
  8-second recharge, and a 40-point fee.
- Clear an evening to earn 1–3 stars (speed and accuracy); stars and best scores are
  saved locally. Run out of time and the missed differences reveal themselves.
- Keys: `1`–`6` pick an evening, `H` hint, `P` pause, `R` restart, `Esc` menu,
  `M` mute. Sound is procedural WebAudio — find chimes climb with your streak.

## Run it

Open `game/index.html` in a browser, or serve the folder:

```sh
node serve.ts          # then open http://localhost:8080
```

Hand-in (copies `game/` and screenshots to the output dir, writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/style.css` — page shell (one 1280×720 canvas).
- `game/src/levels.js` — the six evenings and their palettes.
- `game/src/scene.js` — seeded scene generation (backdrop data + props).
- `game/src/differences.js` — planning the changes hidden in the twin picture.
- `game/src/paint.js` — procedural painting of backdrop and every prop kind.
- `game/src/state.js` — game rules: timer, score, streak, hints, stars.
- `game/src/render.js` — HUD, markers, menu/win/lose screens, button layout.
- `game/src/input.js` — pointer and keyboard.
- `game/src/audio.js` — procedural WebAudio sound board.
- `game/src/main.js` — boot and frame loop.
- `main.ts` — hand-in program; `vendor/makefun-game.ts` — make.fun dossier library.
- `screenshots/` — JPEG screenshots stored as base64 text (`*.jpg.b64`).

MIT licensed; see `LICENSE`.
