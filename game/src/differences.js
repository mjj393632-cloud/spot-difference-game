// Difference planning: choose well-spread props and decide how the right
// panel's copy of each one changes — recoloured, vanished, resized,
// re-patterned, nudged sideways, or joined by an extra prop that the left
// panel never had. Subtlety shrinks every change as levels rise.

import { Rng } from './rng.js';
import { PANEL } from './levels.js';

const KINDS = ['color', 'missing', 'resize', 'pattern', 'moved', 'extra'];
// Extra props match the shelf they appear on, so a plant never floats
// among the lantern strings and a lantern never sits on the boardwalk.
function extraKindsFor(y) {
  if (y < 160) return ['lantern', 'kite', 'drum'];
  if (y < 300) return ['sign', 'bird'];
  if (y < 430) return ['basket', 'vase', 'jar', 'teapot'];
  return ['cat', 'plant', 'bucket', 'stool'];
}
// Differences should not crowd each other, but a level must always reach
// its promised count, so the minimum gap relaxes if placement gets tight.
const GAPS = [104, 88, 72, 56];

function farFromAll(x, y, chosen, gap) {
  return chosen.every((d) => Math.hypot(d.x - x, d.y - y) >= gap);
}

/**
 * Plan a level's differences.
 * Returns { rightProps, differences } where rightProps is the prop list the
 * right panel paints, and each difference carries its click centre (scene
 * coordinates, valid on both panels), radius, kind and a plain-words label
 * shown once it is found.
 */
export function planDifferences(level, props) {
  const rng = new Rng('differences:' + level.seed);
  const subtle = level.subtlety;
  const rightProps = props.map((p) => ({ ...p }));
  const byId = new Map(rightProps.map((p) => [p.id, p]));
  const differences = [];

  const kinds = rng.shuffled(KINDS.concat(KINDS)).slice(0, level.differences);
  const candidates = rng.shuffled(props.filter((p) => p.x > 34 && p.x < PANEL.w - 34));
  const usedIds = new Set();

  for (const kind of kinds) {
    if (kind === 'extra') {
      // An extra prop appears in the right panel only, tucked midway
      // between two neighbours on a shelf so it reads as market clutter
      // rather than floating in empty air.
      for (let tries = 0; tries < 240; tries++) {
        const gap = GAPS[Math.min(GAPS.length - 1, Math.floor(tries / 60))];
        const anchor = rng.pick(props);
        const x = anchor.x + rng.pick([-31, 31]);
        const y = anchor.y + rng.range(-3, 3);
        if (x < 40 || x > PANEL.w - 40) continue;
        const crowded = props.some((p) => Math.hypot(p.x - x, p.y - y) < 27);
        if (crowded || !farFromAll(x, y, differences, gap)) continue;
        const prop = {
          id: 1000 + differences.length, kind: rng.pick(extraKindsFor(y)),
          x, y, size: rng.range(0.9, 1.05), color: rng.int(0, 7),
          pattern: rng.int(0, 2), flip: rng.chance(0.5) ? -1 : 1, seed: rng.range(0, 100),
        };
        rightProps.push(prop);
        differences.push({ x, y, r: 34, kind, label: 'An extra ' + prop.kind + ' appeared', found: false });
        break;
      }
      continue;
    }

    // Take an unused candidate prop that keeps the spread, relaxing the
    // gap only as far as needed to reach the level's difference count.
    let prop = null;
    for (const gap of GAPS) {
      prop = candidates.find(
        (c) => !usedIds.has(c.id) && farFromAll(c.x, c.y, differences, gap),
      );
      if (prop) break;
    }
    if (!prop) break;
    usedIds.add(prop.id);
    const twin = byId.get(prop.id);
    let label = '';

    if (kind === 'color') {
      // Early levels jump across the wheel; late levels step one hue over.
      const step = subtle > 0.6 ? rng.pick([1, 7]) : rng.pick([2, 3, 4, 5]);
      twin.color = (prop.color + step) % 8;
      label = 'The ' + prop.kind + ' changed colour';
    } else if (kind === 'missing') {
      rightProps.splice(rightProps.indexOf(twin), 1);
      label = 'A ' + prop.kind + ' is missing';
    } else if (kind === 'resize') {
      const grow = rng.chance(0.5);
      const factor = grow ? 1.42 - subtle * 0.2 : 0.66 + subtle * 0.14;
      twin.size = prop.size * factor;
      label = 'The ' + prop.kind + (grow ? ' grew' : ' shrank');
    } else if (kind === 'pattern') {
      twin.pattern = (prop.pattern + rng.pick([1, 2])) % 3;
      label = 'The ' + prop.kind + ' pattern changed';
    } else if (kind === 'moved') {
      const shift = (34 - subtle * 15) * (rng.chance(0.5) ? -1 : 1);
      twin.x = prop.x + shift;
      label = 'The ' + prop.kind + ' moved';
    }

    differences.push({
      x: kind === 'moved' ? (prop.x + twin.x) / 2 : prop.x,
      y: prop.y,
      r: kind === 'moved' ? 44 : 36,
      kind, label, found: false,
    });
  }

  return { rightProps, differences };
}
