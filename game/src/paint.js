// Painting one harbor-market picture. Everything is procedural canvas art:
// a layered dusk backdrop (sky, moon, rooftops, stalls, boardwalk, water)
// and a crowd of individual props. Both panels call this with the same
// backdrop; only the prop list differs, which is the whole game.

import { ITEM_COLORS, PANEL } from './levels.js';

const CREAM = '#f3e5c3';
const INK = 'rgba(24,18,44,0.45)';

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Mix a hex colour toward white (amt > 0) or black (amt < 0). */
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) => Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt));
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

// ---------------------------------------------------------------- backdrop

function paintSky(ctx, bd, pal, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.55, pal.skyMid);
  sky.addColorStop(1, pal.skyLow);
  rect(ctx, 0, 0, PANEL.w, PANEL.h, sky);

  for (const s of bd.stars) {
    const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 1.7 + s.tw));
    ctx.globalAlpha = a;
    circle(ctx, s.x, s.y, s.r, '#fff6dd');
  }
  ctx.globalAlpha = 1;

  // Moon with a soft halo.
  const m = bd.moon;
  const halo = ctx.createRadialGradient(m.x, m.y, m.r * 0.4, m.x, m.y, m.r * 3.2);
  halo.addColorStop(0, 'rgba(250,238,200,0.5)');
  halo.addColorStop(1, 'rgba(250,238,200,0)');
  circle(ctx, m.x, m.y, m.r * 3.2, halo);
  circle(ctx, m.x, m.y, m.r, pal.moon);
  circle(ctx, m.x - m.r * 0.35, m.y - m.r * 0.2, m.r * 0.16, 'rgba(190,170,130,0.5)');
  circle(ctx, m.x + m.r * 0.3, m.y + m.r * 0.35, m.r * 0.12, 'rgba(190,170,130,0.45)');
  circle(ctx, m.x + m.r * 0.45, m.y - m.r * 0.4, m.r * 0.09, 'rgba(190,170,130,0.4)');

  // Distant hill and a pagoda silhouette.
  ctx.beginPath();
  ctx.moveTo(0, 250);
  ctx.quadraticCurveTo(150, 196, 320, 232);
  ctx.quadraticCurveTo(470, 262, PANEL.w, 224);
  ctx.lineTo(PANEL.w, 360);
  ctx.lineTo(0, 360);
  ctx.closePath();
  ctx.fillStyle = pal.hill;
  ctx.fill();

  const px = bd.pagodaX;
  ctx.fillStyle = shade(pal.hill, -0.25);
  for (let i = 0; i < 4; i++) {
    const w = 58 - i * 11;
    const y = 236 - i * 30;
    ctx.beginPath();
    ctx.moveTo(px - w / 2 - 8, y);
    ctx.quadraticCurveTo(px, y - 16, px + w / 2 + 8, y);
    ctx.lineTo(px + w / 2 - 4, y + 5);
    ctx.lineTo(px - w / 2 + 4, y + 5);
    ctx.closePath();
    ctx.fill();
    rect(ctx, px - w / 2 + 6, y + 4, w - 12, 24, shade(pal.hill, -0.25));
    rect(ctx, px - 4, y + 10, 8, 10, 'rgba(255,196,107,0.9)');
  }
  line(ctx, px, 116, px, 100, shade(pal.hill, -0.25), 3);
  circle(ctx, px, 98, 3.5, pal.accent);

  // Boat masts behind the rooftops.
  for (const b of bd.boats) {
    line(ctx, b.x, 252, b.x, 252 - b.mast, 'rgba(20,24,48,0.75)', 3);
    line(ctx, b.x, 252 - b.mast, b.x - 26, 252, 'rgba(20,24,48,0.4)', 1.2);
    line(ctx, b.x, 252 - b.mast, b.x + 26, 252, 'rgba(20,24,48,0.4)', 1.2);
    if (b.sail) {
      ctx.beginPath();
      ctx.moveTo(b.x + 3, 252 - b.mast + 8);
      ctx.quadraticCurveTo(b.x + 30, 252 - b.mast * 0.45, b.x + 3, 246);
      ctx.closePath();
      ctx.fillStyle = 'rgba(243,229,195,0.85)';
      ctx.fill();
    }
    circle(ctx, b.x, 252 - b.mast - 3, 3, pal.accent);
  }
}

function paintHouses(ctx, bd, pal) {
  for (const h of bd.houses) {
    const wall = h.tone > 0.5 ? pal.wallA : pal.wallB;
    rect(ctx, h.x, h.top + 16, h.w, 348 - h.top, shade(wall, -0.08));
    // Pitched roof with upturned eaves.
    ctx.beginPath();
    ctx.moveTo(h.x - 8, h.top + 20);
    ctx.quadraticCurveTo(h.x + h.w / 2, h.top - 22, h.x + h.w + 8, h.top + 20);
    ctx.lineTo(h.x + h.w - 2, h.top + 28);
    ctx.lineTo(h.x + 2, h.top + 28);
    ctx.closePath();
    ctx.fillStyle = pal.roof;
    ctx.fill();
    line(ctx, h.x - 6, h.top + 19, h.x + h.w + 6, h.top + 19, shade(pal.roof, 0.22), 2.5);
    if (h.chimney) rect(ctx, h.x + h.w - 26, h.top - 16, 11, 22, shade(pal.roof, -0.15));
    for (const win of h.windows) {
      if (win.lit) {
        const glow = ctx.createRadialGradient(win.x, win.y, 2, win.x, win.y, 22);
        glow.addColorStop(0, 'rgba(255,190,100,0.4)');
        glow.addColorStop(1, 'rgba(255,190,100,0)');
        circle(ctx, win.x, win.y, 22, glow);
        roundRect(ctx, win.x - 8, win.y - 11, 16, 22, 3, win.warm > 0.5 ? '#ffcf87' : '#ffb96e');
        line(ctx, win.x, win.y - 11, win.x, win.y + 11, 'rgba(90,55,30,0.8)', 2);
        line(ctx, win.x - 8, win.y, win.x + 8, win.y, 'rgba(90,55,30,0.8)', 2);
      } else {
        roundRect(ctx, win.x - 8, win.y - 11, 16, 22, 3, 'rgba(28,34,64,0.9)');
      }
    }
  }
}

function paintStalls(ctx, bd, pal) {
  for (const s of bd.stalls) {
    const counterY = 404;
    // Keeper behind the counter: body, head, hat.
    const kx = s.x + s.w * s.keeper.dx;
    ellipse(ctx, kx, counterY - 8, 17, 24, shade(ITEM_COLORS[Math.floor(s.keeper.tone * 8) % 8], -0.15));
    circle(ctx, kx, counterY - 42, 12.5, '#e8b48c');
    if (s.keeper.hat === 0) {
      ellipse(ctx, kx, counterY - 52, 19, 5.5, '#d9b878');
      ellipse(ctx, kx, counterY - 56, 11, 6, '#c9a45e');
    } else if (s.keeper.hat === 1) {
      ctx.beginPath();
      ctx.arc(kx, counterY - 50, 13, Math.PI, 0);
      ctx.fillStyle = pal.awningA;
      ctx.fill();
      rect(ctx, kx - 14, counterY - 52, 28, 4, shade(pal.awningA, -0.2));
    } else {
      circle(ctx, kx, counterY - 54, 6, '#3a2c28'); // hair bun
    }
    circle(ctx, kx - 4.5, counterY - 43, 1.7, '#33241e');
    circle(ctx, kx + 4.5, counterY - 43, 1.7, '#33241e');
    ctx.beginPath();
    ctx.arc(kx, counterY - 37, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = '#8a5638';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Posts and striped scalloped awning.
    rect(ctx, s.x + 4, s.awningY, 6, counterY - s.awningY + 30, '#4c3423');
    rect(ctx, s.x + s.w - 10, s.awningY, 6, counterY - s.awningY + 30, '#4c3423');
    const stripes = 7;
    for (let i = 0; i < stripes; i++) {
      const sx = s.x - 6 + (i * (s.w + 12)) / stripes;
      const sw = (s.w + 12) / stripes;
      ctx.beginPath();
      ctx.moveTo(sx, s.awningY - 16);
      ctx.lineTo(sx + sw, s.awningY - 16);
      ctx.lineTo(sx + sw + 5, s.awningY + 16);
      ctx.arc(sx + sw / 2 + 2.5, s.awningY + 16, sw / 2, 0, Math.PI);
      ctx.lineTo(sx - 5, s.awningY + 16);
      ctx.closePath();
      ctx.fillStyle = (i + s.stripe) % 2 ? pal.awningA : pal.awningB;
      ctx.fill();
    }
    line(ctx, s.x - 6, s.awningY - 16, s.x + s.w + 6, s.awningY - 16, 'rgba(24,18,44,0.35)', 2.5);

    // Counter with a cloth front and crates stacked beside it.
    rect(ctx, s.x, counterY, s.w, 40, '#5d3f2a');
    rect(ctx, s.x, counterY, s.w, 9, '#7a5638');
    for (let i = 0; i < 4; i++) {
      rect(ctx, s.x + 8 + i * (s.w / 4), counterY + 14, s.w / 4 - 16, 20, 'rgba(243,229,195,0.16)');
    }
    for (let i = 0; i < s.crates; i++) {
      const cx = s.x + 6 + (i % 2) * 30;
      const cy = 444 - Math.floor(i / 2) * 26;
      rect(ctx, cx, cy - 24, 27, 24, '#8a653f');
      line(ctx, cx, cy - 24, cx + 27, cy, 'rgba(70,45,25,0.7)', 2.5);
      line(ctx, cx + 27, cy - 24, cx, cy, 'rgba(70,45,25,0.7)', 2.5);
    }
  }
}

function paintGround(ctx, bd, pal, time) {
  // Boardwalk planks.
  rect(ctx, 0, 444, PANEL.w, 70, pal.board);
  for (let y = 458; y < 514; y += 14) line(ctx, 0, y, PANEL.w, y, pal.boardDark, 2.5);
  for (let x = 18; x < PANEL.w; x += 54) {
    line(ctx, x + ((x * 7) % 23), 444, x + ((x * 7) % 23), 514, 'rgba(0,0,0,0.14)', 2);
  }
  rect(ctx, 0, 444, PANEL.w, 5, shade(pal.board, 0.18));
  // Warm pools of lantern light on the boards.
  for (let i = 0; i < 6; i++) {
    const lx = 52 + i * 104;
    const pool = ctx.createRadialGradient(lx, 486, 4, lx, 486, 62);
    pool.addColorStop(0, 'rgba(255,180,90,0.20)');
    pool.addColorStop(1, 'rgba(255,180,90,0)');
    ellipse(ctx, lx, 486, 62, 26, pool);
  }

  // Foreground water with shimmering reflections.
  const water = ctx.createLinearGradient(0, 514, 0, PANEL.h);
  water.addColorStop(0, shade(pal.water, 0.12));
  water.addColorStop(1, shade(pal.water, -0.25));
  rect(ctx, 0, 514, PANEL.w, PANEL.h - 514, water);
  line(ctx, 0, 514, PANEL.w, 514, shade(pal.board, -0.3), 4);
  for (const r of bd.reflections) {
    const wobble = Math.sin(time * 2 + r.x) * 2;
    ctx.globalAlpha = 0.25 + r.warm * 0.4;
    roundRect(ctx, r.x + wobble, r.y, r.w, 3, 1.5, r.warm > 0.4 ? '#ffb96e' : '#9db8d8');
  }
  ctx.globalAlpha = 1;
}

function paintWires(ctx) {
  // Sagging lantern strings the hanging props dangle from.
  ctx.strokeStyle = 'rgba(18,16,40,0.65)';
  ctx.lineWidth = 1.8;
  for (const baseY of [34, 90]) {
    for (let seg = 0; seg < 3; seg++) {
      const x0 = seg * (PANEL.w / 3);
      ctx.beginPath();
      ctx.moveTo(x0, baseY);
      ctx.quadraticCurveTo(x0 + PANEL.w / 6, baseY + 26, x0 + PANEL.w / 3, baseY);
      ctx.stroke();
    }
  }
}

// ------------------------------------------------------------------- props

function patternMarks(ctx, prop, w, h, color) {
  // Stripes or dots in cream over the prop's main body.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-w / 2, -h / 2, w, h);
  ctx.clip();
  ctx.fillStyle = color;
  if (prop.pattern === 1) {
    for (let x = -w / 2; x < w / 2; x += 9) ctx.fillRect(x, -h / 2, 4, h);
  } else if (prop.pattern === 2) {
    for (let y = -h / 2 + 6; y < h / 2; y += 11) {
      for (let x = -w / 2 + 6; x < w / 2; x += 11) {
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

const PROPS = {
  lantern(ctx, p, c, time) {
    const flicker = 0.9 + 0.1 * Math.sin(time * 6 + p.seed);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
    glow.addColorStop(0, `rgba(255,196,110,${0.5 * flicker})`);
    glow.addColorStop(1, 'rgba(255,196,110,0)');
    circle(ctx, 0, 0, 44, glow);
    line(ctx, 0, -34, 0, -19, INK, 2);
    ellipse(ctx, 0, 0, 19, 21, c);
    ellipse(ctx, 0, 0, 12, 20, shade(c, 0.16));
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 21, 0, 0, Math.PI * 2);
    ctx.clip();
    patternMarks(ctx, p, 38, 42, 'rgba(243,229,195,0.85)');
    ctx.restore();
    ctx.strokeStyle = 'rgba(90,40,20,0.45)';
    ctx.lineWidth = 1.6;
    for (const rx of [6, 13, 19]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, 21, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    rect(ctx, -8, -24, 16, 6, '#8a5a2b');
    rect(ctx, -8, 18, 16, 6, '#8a5a2b');
    line(ctx, 0, 24, 0, 34, '#c9a45e', 2.5);
    circle(ctx, 0, 36, 3, '#c9a45e');
  },

  kite(ctx, p, c) {
    line(ctx, 0, -36, 0, -20, INK, 1.6);
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(17, 0);
    ctx.lineTo(0, 24);
    ctx.lineTo(-17, 0);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(17, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = shade(c, 0.25);
    ctx.fill();
    if (p.pattern === 1) line(ctx, -17, 0, 17, 0, CREAM, 4);
    if (p.pattern === 2) circle(ctx, 0, 4, 5, CREAM);
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.quadraticCurveTo(10, 36, 2, 46);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    for (const [bx, by] of [[6, 32], [3, 42]]) {
      ctx.beginPath();
      ctx.moveTo(bx - 6, by - 3);
      ctx.lineTo(bx + 6, by + 3);
      ctx.lineTo(bx + 6, by - 3);
      ctx.lineTo(bx - 6, by + 3);
      ctx.closePath();
      ctx.fillStyle = shade(c, 0.2);
      ctx.fill();
    }
  },

  drum(ctx, p, c) {
    line(ctx, 0, -36, 0, -18, INK, 2);
    ctx.beginPath();
    ctx.moveTo(-19, -14);
    ctx.quadraticCurveTo(-23, 4, -17, 18);
    ctx.lineTo(17, 18);
    ctx.quadraticCurveTo(23, 4, 19, -14);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
    ctx.save();
    ctx.clip();
    patternMarks(ctx, p, 46, 36, 'rgba(243,229,195,0.8)');
    ctx.restore();
    ellipse(ctx, 0, -14, 19, 6, CREAM);
    ellipse(ctx, 0, 18, 17, 5, shade(c, -0.25));
    for (let i = -2; i <= 2; i++) circle(ctx, i * 8, -8, 2, '#8a5a2b');
    line(ctx, -26, -26, -12, -12, '#a97c50', 3.5);
    line(ctx, 26, -26, 12, -12, '#a97c50', 3.5);
    circle(ctx, -27, -27, 4, shade(c, 0.2));
    circle(ctx, 27, -27, 4, shade(c, 0.2));
  },

  sign(ctx, p, c) {
    line(ctx, -13, -30, -13, -18, INK, 2);
    line(ctx, 13, -30, 13, -18, INK, 2);
    roundRect(ctx, -20, -20, 40, 44, 5, c);
    roundRect(ctx, -20, -20, 40, 44, 5, 'rgba(0,0,0,0)');
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-16, -16, 32, 36, 3);
    ctx.stroke();
    // Brush-stroke glyphs, seeded so each sign reads differently.
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 3;
    const rows = p.pattern === 0 ? 2 : 3;
    for (let r = 0; r < rows; r++) {
      const y = -6 + r * 12;
      const wob = Math.sin(p.seed + r * 2.4) * 4;
      line(ctx, -9 + wob, y, 9 - wob, y, CREAM, 3);
      line(ctx, wob, y - 4, wob, y + 5, CREAM, 3);
      if ((r + p.pattern) % 2) line(ctx, -8, y + 5, 0, y, CREAM, 2.6);
    }
    if (p.pattern === 2) circle(ctx, 12, 16, 3.4, CREAM);
  },

  bird(ctx, p, c) {
    ellipse(ctx, -2, 4, 19, 13, c, -0.25);
    ellipse(ctx, 2, 8, 12, 8, shade(c, 0.3), -0.25);
    ctx.beginPath(); // tail feathers
    ctx.moveTo(-17, 0);
    ctx.lineTo(-30, -8);
    ctx.lineTo(-27, 3);
    ctx.lineTo(-31, 10);
    ctx.lineTo(-16, 10);
    ctx.closePath();
    ctx.fillStyle = shade(c, -0.22);
    ctx.fill();
    circle(ctx, 14, -8, 10, c);
    ctx.beginPath(); // crest
    ctx.moveTo(10, -17);
    ctx.quadraticCurveTo(14, -26, 20, -24);
    ctx.quadraticCurveTo(15, -20, 16, -16);
    ctx.closePath();
    ctx.fillStyle = shade(c, -0.15);
    ctx.fill();
    ctx.beginPath(); // beak
    ctx.moveTo(22, -10);
    ctx.lineTo(32, -6);
    ctx.lineTo(22, -3);
    ctx.closePath();
    ctx.fillStyle = '#e9a13b';
    ctx.fill();
    circle(ctx, 16, -10, 2.2, '#241c2e');
    circle(ctx, 16.8, -10.8, 0.8, '#fff');
    // Wing, carrying the pattern.
    ctx.beginPath();
    ctx.ellipse(-3, 2, 12, 7.5, -0.35, 0, Math.PI * 2);
    ctx.fillStyle = shade(c, -0.18);
    ctx.fill();
    ctx.save();
    ctx.clip();
    patternMarks(ctx, p, 26, 16, 'rgba(243,229,195,0.85)');
    ctx.restore();
    line(ctx, 2, 16, 2, 24, '#8a5a2b', 2.2);
    line(ctx, 9, 15, 9, 24, '#8a5a2b', 2.2);
  },

  basket(ctx, p, c) {
    // Fruit heaped above the rim.
    const fruits = [[-13, -12], [0, -17], [13, -12], [-7, -8], [8, -8]];
    fruits.forEach(([fx, fy], i) => {
      circle(ctx, fx, fy, 8, shade(c, (i % 3 - 1) * 0.14));
      circle(ctx, fx - 2.5, fy - 2.5, 2.2, 'rgba(255,255,255,0.5)');
    });
    ellipse(ctx, 2, -24, 6, 3.4, '#5d8a3c', -0.5);
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.lineTo(22, -4);
    ctx.lineTo(16, 20);
    ctx.lineTo(-16, 20);
    ctx.closePath();
    ctx.fillStyle = '#a97c50';
    ctx.fill();
    ctx.save();
    ctx.clip();
    patternMarks(ctx, p, 44, 26, 'rgba(90,55,25,0.55)');
    for (let y = 2; y < 20; y += 7) line(ctx, -22, y, 22, y, 'rgba(90,55,25,0.5)', 2);
    ctx.restore();
    roundRect(ctx, -24, -8, 48, 7, 3, '#8a653f');
  },

  vase(ctx, p, c) {
    ctx.beginPath();
    ctx.moveTo(-7, -22);
    ctx.quadraticCurveTo(-8, -12, -17, -4);
    ctx.quadraticCurveTo(-21, 10, -12, 19);
    ctx.lineTo(12, 19);
    ctx.quadraticCurveTo(21, 10, 17, -4);
    ctx.quadraticCurveTo(8, -12, 7, -22);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
    ctx.save();
    ctx.clip();
    patternMarks(ctx, p, 42, 44, 'rgba(243,229,195,0.85)');
    ellipse(ctx, -8, 2, 5, 13, 'rgba(255,255,255,0.28)');
    ctx.restore();
    ellipse(ctx, 0, -22, 8.5, 3.6, shade(c, -0.3));
    // A sprig of blossom.
    line(ctx, 0, -22, -8, -38, '#4a6b35', 2.4);
    line(ctx, 0, -22, 9, -34, '#4a6b35', 2.4);
    for (const [fx, fy] of [[-10, -40], [-4, -34], [11, -36], [6, -30]]) {
      circle(ctx, fx, fy, 4.6, shade(c, 0.35));
      circle(ctx, fx, fy, 1.8, '#fff3d6');
    }
  },

  teapot(ctx, p, c) {
    ellipse(ctx, 0, 4, 20, 16, c);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 4, 20, 16, 0, 0, Math.PI * 2);
    ctx.clip();
    patternMarks(ctx, p, 40, 34, 'rgba(243,229,195,0.85)');
    ellipse(ctx, -8, -2, 6, 9, 'rgba(255,255,255,0.3)');
    ctx.restore();
    ctx.beginPath(); // spout
    ctx.moveTo(16, -2);
    ctx.quadraticCurveTo(30, -8, 31, -16);
    ctx.lineTo(24, -18);
    ctx.quadraticCurveTo(22, -9, 14, -7);
    ctx.closePath();
    ctx.fillStyle = shade(c, -0.12);
    ctx.fill();
    ctx.beginPath(); // handle
    ctx.arc(-20, 2, 10, Math.PI * 0.55, Math.PI * 1.55);
    ctx.strokeStyle = shade(c, -0.2);
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ellipse(ctx, 0, -11, 10, 4.5, shade(c, -0.18));
    circle(ctx, 0, -16, 3.6, '#8a5a2b');
    rect(ctx, -13, 18, 26, 4, shade(c, -0.3));
    // Curl of steam.
    ctx.beginPath();
    ctx.moveTo(28, -22);
    ctx.quadraticCurveTo(22, -30, 28, -38);
    ctx.strokeStyle = 'rgba(255,250,235,0.65)';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  },

  jar(ctx, p, c) {
    roundRect(ctx, -16, -14, 32, 34, 8, c);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-16, -14, 32, 34, 8);
    ctx.clip();
    patternMarks(ctx, p, 32, 36, 'rgba(243,229,195,0.85)');
    rect(ctx, -16, -2, 32, 5, 'rgba(243,229,195,0.35)');
    ellipse(ctx, -8, 2, 4, 12, 'rgba(255,255,255,0.3)');
    ctx.restore();
    ellipse(ctx, 0, -14, 16, 5, shade(c, -0.22));
    roundRect(ctx, -11, -22, 22, 8, 3.5, '#8a5a2b');
    circle(ctx, 0, -24, 3.4, '#6e4520');
  },

  bowls(ctx, p, c) {
    const tiers = [[24, 14], [19, 2], [14, -10]];
    tiers.forEach(([w, y], i) => {
      const col = i === 1 ? shade(c, 0.22) : c;
      ctx.beginPath();
      ctx.moveTo(-w, y - 8);
      ctx.quadraticCurveTo(0, y + 12, w, y - 8);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.save();
      ctx.clip();
      if (p.pattern === 1) rect(ctx, -w, y - 2, w * 2, 3.4, CREAM);
      if (p.pattern === 2) {
        for (let x = -w + 6; x < w; x += 10) circle(ctx, x, y + 1, 2.2, CREAM);
      }
      ctx.restore();
      ellipse(ctx, 0, y - 8, w, 3.6, shade(col, -0.25));
    });
    circle(ctx, 0, -24, 5, shade(c, 0.3)); // a plum on top
    ellipse(ctx, 4, -28, 4.5, 2.4, '#5d8a3c', -0.5);
  },

  fish(ctx, p, c) {
    line(ctx, 0, -34, 0, -16, INK, 1.8);
    ctx.beginPath();
    ctx.moveTo(-24, 2);
    ctx.quadraticCurveTo(-8, -15, 14, -11);
    ctx.quadraticCurveTo(26, -4, 26, 2);
    ctx.quadraticCurveTo(26, 9, 14, 15);
    ctx.quadraticCurveTo(-8, 19, -24, 2);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
    ctx.save();
    ctx.clip();
    patternMarks(ctx, p, 52, 34, 'rgba(243,229,195,0.75)');
    ellipse(ctx, 2, 9, 18, 7, 'rgba(255,255,255,0.3)');
    ctx.restore();
    ctx.beginPath(); // tail
    ctx.moveTo(-22, 2);
    ctx.lineTo(-34, -9);
    ctx.lineTo(-31, 2);
    ctx.lineTo(-34, 13);
    ctx.closePath();
    ctx.fillStyle = shade(c, -0.2);
    ctx.fill();
    ctx.beginPath(); // fin
    ctx.moveTo(-4, -11);
    ctx.quadraticCurveTo(4, -20, 10, -11);
    ctx.closePath();
    ctx.fillStyle = shade(c, -0.15);
    ctx.fill();
    circle(ctx, 17, -2, 3, '#241c2e');
    circle(ctx, 18, -3, 1, '#fff');
    ctx.beginPath();
    ctx.arc(23, 5, 3.4, 0.2, Math.PI * 0.9);
    ctx.strokeStyle = shade(c, -0.35);
    ctx.lineWidth = 2;
    ctx.stroke();
  },

  crate(ctx, p, c) {
    rect(ctx, -21, -19, 42, 40, '#966f45');
    for (let y = -6; y < 20; y += 13) line(ctx, -21, y, 21, y, 'rgba(70,45,25,0.55)', 2.4);
    ctx.strokeStyle = '#6e4c2a';
    ctx.lineWidth = 4;
    ctx.strokeRect(-19, -17, 38, 36);
    line(ctx, -19, -17, 19, 19, 'rgba(110,76,42,0.8)', 4);
    // Painted band carries colour and pattern.
    rect(ctx, -21, -4, 42, 10, c);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-21, -4, 42, 10);
    ctx.clip();
    patternMarks(ctx, p, 42, 10, 'rgba(243,229,195,0.9)');
    ctx.restore();
    // Oranges peeking over the top.
    for (const [fx, fy] of [[-11, -21], [1, -24], [12, -21]]) {
      circle(ctx, fx, fy, 6.4, '#e8873a');
      circle(ctx, fx - 2, fy - 2, 1.8, 'rgba(255,255,255,0.55)');
    }
  },

  barrel(ctx, p, c) {
    ctx.beginPath();
    ctx.moveTo(-16, -20);
    ctx.quadraticCurveTo(-23, 0, -16, 21);
    ctx.lineTo(16, 21);
    ctx.quadraticCurveTo(23, 0, 16, -20);
    ctx.closePath();
    ctx.fillStyle = '#8a6238';
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (const x of [-10, 0, 10]) line(ctx, x, -22, x, 23, 'rgba(70,45,25,0.5)', 2.4);
    rect(ctx, -23, -6, 46, 12, c);
    patternMarks(ctx, p, 46, 12, 'rgba(243,229,195,0.9)');
    ctx.restore();
    ellipse(ctx, 0, -20, 16, 5, '#a97c50');
    ellipse(ctx, 0, -20, 10, 3.2, '#7d5830');
    rect(ctx, -19, -17, 38, 3.6, '#4c4038');
    rect(ctx, -19, 14, 38, 3.6, '#4c4038');
  },

  plant(ctx, p, c) {
    // Leaves first, pot over their stems.
    const leaves = [[-16, -26, -0.7], [-6, -34, -0.25], [5, -36, 0.15], [15, -27, 0.65], [0, -26, 0]];
    for (const [lx, ly, rot] of leaves) {
      ellipse(ctx, lx, ly, 7, 15, '#4a7d3a', rot);
      ellipse(ctx, lx, ly, 3.6, 11, '#5d9448', rot);
    }
    for (const [fx, fy] of [[-13, -30], [8, -38], [16, -22], [-3, -24]]) {
      circle(ctx, fx, fy, 4.4, c);
      circle(ctx, fx, fy, 1.7, '#fff3d6');
    }
    ctx.beginPath();
    ctx.moveTo(-17, -8);
    ctx.lineTo(17, -8);
    ctx.lineTo(12, 20);
    ctx.lineTo(-12, 20);
    ctx.closePath();
    ctx.fillStyle = shade(c, -0.05);
    ctx.fill();
    ctx.save();
    ctx.clip();
    patternMarks(ctx, p, 34, 30, 'rgba(243,229,195,0.85)');
    ctx.restore();
    roundRect(ctx, -19, -13, 38, 8, 3, shade(c, -0.25));
  },

  cat(ctx, p, c) {
    // Tail curling around the paws.
    ctx.beginPath();
    ctx.moveTo(14, 14);
    ctx.quadraticCurveTo(30, 16, 27, 2);
    ctx.strokeStyle = shade(c, -0.12);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (p.pattern === 1) {
      line(ctx, 26, 8, 29, 4, CREAM, 4);
      line(ctx, 23, 14, 27, 11, CREAM, 4);
    }
    ellipse(ctx, 0, 6, 17, 16, c); // haunches
    ellipse(ctx, -2, -4, 13, 15, c); // chest
    if (p.pattern !== 0) ellipse(ctx, -4, 2, 7.5, 10, CREAM); // bib
    if (p.pattern === 2) {
      circle(ctx, 8, 8, 4.4, CREAM);
      circle(ctx, -11, 12, 3.6, CREAM);
    }
    circle(ctx, -3, -24, 12, c); // head
    for (const s of [-1, 1]) { // ears
      ctx.beginPath();
      ctx.moveTo(-3 + s * 11, -30);
      ctx.lineTo(-3 + s * 12, -42);
      ctx.lineTo(-3 + s * 3, -34);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-3 + s * 9, -32);
      ctx.lineTo(-3 + s * 10, -39);
      ctx.lineTo(-3 + s * 5, -34);
      ctx.closePath();
      ctx.fillStyle = '#e8a0a8';
      ctx.fill();
    }
    // Content closed eyes, nose, whiskers.
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(-3 + s * 5.5, -25, 3, Math.PI * 1.1, Math.PI * 1.9);
      ctx.strokeStyle = '#2c2130';
      ctx.lineWidth = 2;
      ctx.stroke();
      line(ctx, -3 + s * 8, -19, -3 + s * 17, -21, 'rgba(255,250,235,0.8)', 1.3);
      line(ctx, -3 + s * 8, -17, -3 + s * 17, -15, 'rgba(255,250,235,0.8)', 1.3);
    }
    ctx.beginPath();
    ctx.moveTo(-5.5, -20);
    ctx.lineTo(-0.5, -20);
    ctx.lineTo(-3, -17.4);
    ctx.closePath();
    ctx.fillStyle = '#d97b8a';
    ctx.fill();
    ellipse(ctx, -10, 20, 7, 3.6, shade(c, -0.08)); // paws
    ellipse(ctx, 4, 20, 7, 3.6, shade(c, -0.08));
  },

  bucket(ctx, p, c) {
    ctx.beginPath();
    ctx.arc(0, -12, 17, Math.PI, 0);
    ctx.strokeStyle = '#5a4a3a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-19, -12);
    ctx.lineTo(19, -12);
    ctx.lineTo(14, 20);
    ctx.lineTo(-14, 20);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
    ctx.save();
    ctx.clip();
    patternMarks(ctx, p, 38, 34, 'rgba(243,229,195,0.85)');
    ellipse(ctx, -9, 4, 4.5, 12, 'rgba(255,255,255,0.28)');
    ctx.restore();
    ellipse(ctx, 0, -12, 19, 5.4, shade(c, -0.25));
    ellipse(ctx, 0, -12, 15, 3.8, '#7fb6c9'); // water
    circle(ctx, -5, -13, 2.4, 'rgba(255,255,255,0.7)');
  },

  stool(ctx, p, c) {
    line(ctx, -14, 2, -18, 21, '#6e4c2a', 5);
    line(ctx, 14, 2, 18, 21, '#6e4c2a', 5);
    line(ctx, -16, 14, 16, 14, '#6e4c2a', 3.4);
    ellipse(ctx, 0, -2, 23, 8, c);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -2, 23, 8, 0, 0, Math.PI * 2);
    ctx.clip();
    patternMarks(ctx, p, 46, 16, 'rgba(243,229,195,0.9)');
    ctx.restore();
    ellipse(ctx, 0, -4, 23, 7.4, 'rgba(255,255,255,0.14)');
    // A cup of tea left on the seat.
    roundRect(ctx, 6, -16, 13, 10, 2.5, CREAM);
    rect(ctx, 6, -16, 13, 3.4, shade(c, 0.1));
    ctx.beginPath();
    ctx.arc(21, -11, 3.6, -Math.PI / 2, Math.PI / 2);
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  },

  umbrella(ctx, p, c) {
    line(ctx, 0, -6, 0, 20, '#5a4030', 3.6);
    ctx.beginPath();
    ctx.arc(4, 20, 5, 0, Math.PI);
    ctx.strokeStyle = '#5a4030';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    // Scalloped canopy, alternating panels when patterned.
    const panels = 6;
    for (let i = 0; i < panels; i++) {
      const a0 = Math.PI + (i * Math.PI) / panels;
      const a1 = Math.PI + ((i + 1) * Math.PI) / panels;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.arc(0, -8, 30, a0, a1);
      ctx.closePath();
      ctx.fillStyle = p.pattern === 1 && i % 2 ? CREAM : c;
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(24,18,44,0.3)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i <= panels; i++) {
      const a = Math.PI + (i * Math.PI) / panels;
      line(ctx, 0, -8, Math.cos(a) * 30, -8 + Math.sin(a) * 30, 'rgba(24,18,44,0.3)', 1.6);
    }
    if (p.pattern === 2) {
      for (const [dx, dy] of [[-18, -20], [0, -30], [18, -20], [-9, -14], [10, -13]]) {
        circle(ctx, dx, dy, 3.4, CREAM);
      }
    }
    line(ctx, 0, -38, 0, -44, '#5a4030', 3);
    circle(ctx, 0, -46, 3.2, '#c9a45e');
  },
};

function paintProp(ctx, prop, time) {
  const paint = PROPS[prop.kind];
  if (!paint) return;
  ctx.save();
  ctx.translate(prop.x, prop.y);
  // Soft contact shadow for things that sit on a surface.
  if (prop.y > 300) ellipse(ctx, 0, 23, 24, 5.5, 'rgba(20,14,36,0.28)');
  ctx.scale(prop.flip * prop.size, prop.size);
  paint(ctx, prop, ITEM_COLORS[prop.color], time);
  ctx.restore();
}

/**
 * Paint one whole picture into the current transform (origin at the
 * panel's top-left, PANEL.w x PANEL.h). Caller clips.
 */
export function paintPanel(ctx, scene, props, time) {
  const pal = scene.backdrop.level.palette;
  paintSky(ctx, scene.backdrop, pal, time);
  paintHouses(ctx, scene.backdrop, pal);
  paintWires(ctx);
  paintStalls(ctx, scene.backdrop, pal);
  paintGround(ctx, scene.backdrop, pal, time);
  // Back shelves first so nearer props overlap naturally.
  const ordered = props.slice().sort((a, b) => a.y - b.y);
  for (const prop of ordered) paintProp(ctx, prop, time);
  // A gentle dusk vignette to seat the picture.
  const vig = ctx.createRadialGradient(
    PANEL.w / 2, PANEL.h / 2, PANEL.h * 0.42,
    PANEL.w / 2, PANEL.h / 2, PANEL.h * 0.95,
  );
  vig.addColorStop(0, 'rgba(10,8,30,0)');
  vig.addColorStop(1, 'rgba(10,8,30,0.22)');
  rect(ctx, 0, 0, PANEL.w, PANEL.h, vig);
}
