// Scene generation: one harbor-market picture as plain data. The backdrop
// (sky, rooftops, stalls, boardwalk, water) and a crowd of individual props
// are laid out from the level seed. Both panels paint this same data; the
// right panel then applies the differences planned in differences.js.

import { Rng } from './rng.js';
import { PANEL } from './levels.js';

// Prop kinds per shelf of the picture. Each kind is painted by paint.js and
// honours colour, pattern, size and flip, so any of them can carry a change.
const SHELVES = [
  // Lantern strings across the sky.
  { y: 66, step: 58, kinds: ['lantern', 'lantern', 'lantern', 'kite'] },
  { y: 122, step: 64, kinds: ['lantern', 'lantern', 'drum', 'lantern'] },
  // Rooftop line: shop signs and the harbor's resident birds.
  { y: 208, step: 76, kinds: ['sign', 'bird', 'sign', 'bird', 'sign'] },
  // Stall counters, heaped with goods.
  { y: 382, step: 58, kinds: ['basket', 'vase', 'teapot', 'jar', 'bowls', 'fish'] },
  // The boardwalk itself.
  { y: 478, step: 66, kinds: ['crate', 'barrel', 'plant', 'cat', 'bucket', 'stool', 'umbrella'] },
];

function buildBackdrop(rng, level) {
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rng.range(4, PANEL.w - 4), y: rng.range(4, 190), r: rng.range(0.7, 2.1), tw: rng.range(0, 6.28) });
  }

  // A row of shop houses with pitched roofs and lit windows.
  const houses = [];
  let x = -14;
  while (x < PANEL.w + 10) {
    const w = rng.range(86, 132);
    const top = rng.range(168, 208);
    const windows = [];
    const cols = Math.max(2, Math.floor(w / 34));
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < 2; r++) {
        windows.push({
          x: x + 14 + c * ((w - 24) / Math.max(1, cols - 1 || 1)),
          y: top + 34 + r * 40,
          lit: rng.chance(0.78),
          warm: rng.range(0, 1),
        });
      }
    }
    houses.push({ x, w, top, tone: rng.next(), windows, chimney: rng.chance(0.55) });
    x += w + rng.range(2, 10);
  }

  // Market stalls with striped awnings and a keeper behind each counter.
  const stalls = [];
  x = 6;
  while (x < PANEL.w - 70) {
    const w = rng.range(118, 150);
    stalls.push({
      x, w,
      awningY: rng.range(300, 316),
      stripe: rng.int(0, 5),
      keeper: { dx: rng.range(0.3, 0.7), hat: rng.int(0, 2), tone: rng.next() },
      crates: rng.int(2, 4),
    });
    x += w + rng.range(8, 20);
  }

  // Masts and hulls on the water behind the rooftops.
  const boats = [];
  for (let i = 0; i < 4; i++) {
    boats.push({ x: rng.range(30, PANEL.w - 30), mast: rng.range(70, 130), sail: rng.chance(0.6) });
  }

  // Lantern reflections shimmering on the foreground water.
  const reflections = [];
  for (let i = 0; i < 46; i++) {
    reflections.push({
      x: rng.range(6, PANEL.w - 6), y: rng.range(516, PANEL.h - 6),
      w: rng.range(8, 30), warm: rng.next(),
    });
  }

  return {
    stars, houses, stalls, boats, reflections,
    moon: { x: rng.range(430, 540), y: rng.range(46, 78), r: rng.range(24, 31) },
    pagodaX: rng.range(38, 96),
    level,
  };
}

function buildProps(rng) {
  const props = [];
  let id = 0;
  for (const shelf of SHELVES) {
    const offset = rng.range(18, 44);
    for (let x = offset; x < PANEL.w - 24; x += shelf.step) {
      const kind = rng.pick(shelf.kinds);
      props.push({
        id: id++,
        kind,
        x: x + rng.range(-7, 7),
        y: shelf.y + rng.range(-6, 6),
        size: rng.range(0.88, 1.12),
        color: rng.int(0, 7),
        pattern: rng.int(0, 2), // 0 plain, 1 stripes, 2 dots
        flip: rng.chance(0.5) ? -1 : 1,
        seed: rng.range(0, 100),
      });
    }
  }
  return props;
}

/** Build the full scene for a level definition: backdrop data + prop list. */
export function buildScene(level) {
  const rng = new Rng('twin-lanterns:' + level.seed);
  return {
    backdrop: buildBackdrop(rng, level),
    props: buildProps(rng),
  };
}
