// Rendering: the HUD, the two pictures with their markers, and every
// screen around the game (menu of evenings, pause, win, time-up). The
// button layout lives here too, so input.js hit-tests exactly what is
// drawn — one source of truth for where everything sits.

import { LEVELS, PANEL } from './levels.js';
import { buildScene } from './scene.js';
import { planDifferences } from './differences.js';
import { paintPanel } from './paint.js';
import { HINT_COOLDOWN_SECONDS } from './state.js';

export const VIEW = { w: 1280, h: 720 };
export const PANEL_POS = [
  { x: 20, y: 116 }, // original, left
  { x: 648, y: 116 }, // twin, right
];

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Avenir Next", "Segoe UI", Helvetica, Arial, sans-serif';
const GOLD = '#ffcf6e';
const INK_BG = '#121736';

function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function text(ctx, str, x, y, { font = `600 20px ${SANS}`, color = '#f4ecd8', align = 'left' } = {}) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Every clickable button on the current screen, in view coordinates. */
export function buttonsFor(game) {
  const buttons = [];
  if (game.screen === 'menu') {
    LEVELS.forEach((level, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      buttons.push({
        id: 'level-' + i, label: level.name,
        x: 56 + col * 404, y: 238 + row * 214, w: 368, h: 192, card: true,
      });
    });
    buttons.push({ id: 'sound', label: game.sound.muted ? 'Sound: Off' : 'Sound: On', x: 1096, y: 26, w: 140, h: 42 });
    return buttons;
  }

  // In-game footer controls.
  const hintCooling = game.time < game.hintReadyAt;
  buttons.push({
    id: 'hint',
    label: hintCooling
      ? `Hint ${Math.ceil(game.hintReadyAt - game.time)}s`
      : `Hint (${game.hintsLeft})  H`,
    x: 612, y: 674, w: 150, h: 38,
    disabled: game.screen !== 'playing' || game.hintsLeft <= 0 || hintCooling,
    primary: true,
  });
  buttons.push({ id: 'pause', label: 'Pause  P', x: 774, y: 674, w: 118, h: 38, disabled: game.screen !== 'playing' });
  buttons.push({ id: 'restart', label: 'Restart  R', x: 904, y: 674, w: 132, h: 38 });
  buttons.push({ id: 'menu', label: 'Menu  Esc', x: 1048, y: 674, w: 118, h: 38 });
  buttons.push({ id: 'sound', label: game.sound.muted ? 'Muted' : 'Sound', x: 1178, y: 674, w: 82, h: 38 });

  if (game.screen === 'paused') {
    buttons.push({ id: 'resume', label: 'Resume', x: 520, y: 372, w: 240, h: 54, primary: true });
    buttons.push({ id: 'restart', label: 'Restart Evening', x: 520, y: 440, w: 240, h: 54 });
    buttons.push({ id: 'menu', label: 'Evening Menu', x: 520, y: 508, w: 240, h: 54 });
  }
  if (game.screen === 'won') {
    if (game.levelIndex < LEVELS.length - 1) {
      buttons.push({ id: 'next', label: 'Next Evening  →', x: 452, y: 548, w: 240, h: 54, primary: true });
      buttons.push({ id: 'replay', label: 'Replay', x: 708, y: 548, w: 160, h: 54 });
    } else {
      buttons.push({ id: 'replay', label: 'Replay Finale', x: 452, y: 548, w: 240, h: 54, primary: true });
      buttons.push({ id: 'menu', label: 'Evening Menu', x: 708, y: 548, w: 200, h: 54 });
    }
  }
  if (game.screen === 'lost') {
    buttons.push({ id: 'retry', label: 'Try Again', x: 452, y: 512, w: 220, h: 54, primary: true });
    buttons.push({ id: 'menu', label: 'Evening Menu', x: 688, y: 512, w: 200, h: 54 });
  }
  return buttons;
}

function drawButton(ctx, b, hoverId) {
  if (b.card) return; // level cards draw themselves
  const hover = hoverId === b.id && !b.disabled;
  const fill = b.disabled ? 'rgba(70,76,110,0.55)'
    : b.primary ? (hover ? '#ffc95e' : '#f2b64b')
    : hover ? 'rgba(90,102,160,0.95)' : 'rgba(52,60,104,0.9)';
  rr(ctx, b.x, b.y, b.w, b.h, 12, fill);
  ctx.strokeStyle = b.primary ? 'rgba(120,70,10,0.6)' : 'rgba(255,207,110,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 12);
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, {
    font: `700 ${b.h > 44 ? 21 : 17}px ${SANS}`,
    color: b.disabled ? 'rgba(220,224,240,0.5)' : b.primary ? '#3a2408' : '#f4ecd8',
    align: 'center',
  });
}

// ------------------------------------------------------------- menu screen

const previewCache = new Map();
function levelPreview(index) {
  if (!previewCache.has(index)) {
    const level = LEVELS[index];
    const scene = buildScene(level);
    const { rightProps } = planDifferences(level, scene.props);
    const c = document.createElement('canvas');
    c.width = 368;
    c.height = 118;
    const g = c.getContext('2d');
    g.save();
    g.beginPath();
    g.rect(0, 0, 368, 118);
    g.clip();
    // Left half original, right half twin, squeezed into the card banner.
    g.save();
    g.scale(184 / PANEL.w, 118 / PANEL.h);
    paintPanel(g, scene, scene.props, 1.2);
    g.restore();
    g.save();
    g.translate(184, 0);
    g.scale(184 / PANEL.w, 118 / PANEL.h);
    paintPanel(g, scene, rightProps, 1.2);
    g.restore();
    g.restore();
    previewCache.set(index, c);
  }
  return previewCache.get(index);
}

function drawStar(ctx, x, y, r, filled, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? GOLD : 'rgba(160,168,205,0.35)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#a86f14' : 'rgba(160,168,205,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawMenu(ctx, game, hoverId) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, '#1b2450');
  bg.addColorStop(0.6, '#141b40');
  bg.addColorStop(1, '#0b1026');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // A row of glowing lanterns strung over the title.
  ctx.strokeStyle = 'rgba(255,207,110,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.quadraticCurveTo(VIEW.w / 2, 58, VIEW.w, 6);
  ctx.stroke();
  const lanternColors = ['#d94f3d', '#e9c44a', '#2e9e8f', '#c94f8a', '#3a7bd5', '#e8873a'];
  for (let i = 0; i < 13; i++) {
    const t = (i + 0.5) / 13;
    const x = t * VIEW.w;
    const y = 6 + Math.sin(t * Math.PI) * 30 + Math.sin(game.time * 1.6 + i) * 1.6;
    const glow = ctx.createRadialGradient(x, y + 16, 2, x, y + 16, 34);
    glow.addColorStop(0, 'rgba(255,196,110,0.45)');
    glow.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.beginPath();
    ctx.arc(x, y + 16, 34, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 13, 15, 0, 0, Math.PI * 2);
    ctx.fillStyle = lanternColors[i % lanternColors.length];
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x - 5, y - 1, 10, 4);
    ctx.fillRect(x - 5, y + 29, 10, 4);
  }

  text(ctx, 'Twin Lanterns', VIEW.w / 2, 108, {
    font: `700 72px ${SERIF}`, color: '#fdf3d8', align: 'center',
  });
  text(ctx, 'SPOT THE DIFFERENCE  ·  A HARBOR NIGHT MARKET', VIEW.w / 2, 152, {
    font: `700 17px ${SANS}`, color: GOLD, align: 'center',
  });
  text(ctx, 'Two pictures, one market — click every place the right picture differs from the left.', VIEW.w / 2, 184, {
    font: `500 19px ${SANS}`, color: '#c9d2f2', align: 'center',
  });
  const totalStars = LEVELS.reduce((sum, l) => sum + (game.progress.stars[l.seed] || 0), 0);
  text(ctx, `★ ${totalStars} / ${LEVELS.length * 3} stars lit`, 56, 214, {
    font: `700 18px ${SANS}`, color: GOLD,
  });
  text(ctx, 'Pick an evening  ·  keys 1–6', VIEW.w - 56, 214, {
    font: `600 16px ${SANS}`, color: '#93a2cf', align: 'right',
  });

  for (const b of buttonsFor(game)) {
    if (!b.card) { drawButton(ctx, b, hoverId); continue; }
    const index = Number(b.id.split('-')[1]);
    const level = LEVELS[index];
    const hover = hoverId === b.id;
    rr(ctx, b.x, b.y, b.w, b.h, 16, hover ? 'rgba(64,74,128,0.95)' : 'rgba(38,46,88,0.92)');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(b.x + 6, b.y + 6, b.w - 12, 118, 11);
    ctx.clip();
    ctx.drawImage(levelPreview(index), b.x + 6, b.y + 6, b.w - 12, 118);
    ctx.restore();
    ctx.strokeStyle = hover ? GOLD : 'rgba(255,207,110,0.35)';
    ctx.lineWidth = hover ? 2.6 : 1.6;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 16);
    ctx.stroke();
    text(ctx, `${index + 1}. ${level.name}`, b.x + 18, b.y + 146, {
      font: `700 22px ${SERIF}`, color: '#fdf3d8',
    });
    const stars = game.progress.stars[level.seed] || 0;
    for (let s = 0; s < 3; s++) {
      drawStar(ctx, b.x + b.w - 96 + s * 34, b.y + 146, 13, s < stars);
    }
    const meta = `${level.differences} differences  ·  ${fmtTime(level.seconds)}  ·  ${level.blurb}`;
    text(ctx, meta.length > 46 ? meta.slice(0, 45).trimEnd() + '…' : meta, b.x + 18, b.y + 174, {
      font: `500 15px ${SANS}`, color: '#aebadd',
    });
  }

  text(ctx, 'Wrong click −5s  ·  Hint H  ·  Pause P  ·  Restart R  ·  Menu Esc', VIEW.w / 2, 694, {
    font: `600 15px ${SANS}`, color: '#7e8cbd', align: 'center',
  });
}

// --------------------------------------------------------------- playfield

function drawHud(ctx, game) {
  const bg = ctx.createLinearGradient(0, 0, 0, 108);
  bg.addColorStop(0, '#1e2757');
  bg.addColorStop(1, INK_BG);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.w, 108);

  text(ctx, 'TWIN LANTERNS', 24, 26, { font: `700 14px ${SANS}`, color: GOLD });
  text(ctx, game.level.name, 24, 58, { font: `700 31px ${SERIF}`, color: '#fdf3d8' });
  text(ctx, `Evening ${game.levelIndex + 1} of ${LEVELS.length} — ${game.level.blurb}`, 24, 88, {
    font: `500 15px ${SANS}`, color: '#aebadd',
  });

  // The counter the whole game hangs on: found, and how many remain.
  rr(ctx, 452, 12, 376, 66, 16, 'rgba(10,14,38,0.75)');
  ctx.strokeStyle = 'rgba(255,207,110,0.55)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(452, 12, 376, 66, 16);
  ctx.stroke();
  text(ctx, `Found ${game.foundCount} / ${game.differences.length}`, 570, 46, {
    font: `800 38px ${SANS}`, color: '#ffffff', align: 'center',
  });
  const remaining = game.remaining;
  rr(ctx, 688, 24, 124, 42, 21, remaining === 0 ? '#d99a26' : remaining <= 2 ? '#c22f3d' : '#2e9e8f');
  text(ctx, `${remaining} left`, 750, 46, {
    font: `800 22px ${SANS}`, color: '#ffffff', align: 'center',
  });

  // Timer and score, right-aligned.
  const urgent = game.timeLeft <= 20 && game.screen === 'playing';
  const pulse = urgent ? 0.75 + 0.25 * Math.sin(game.time * 8) : 1;
  ctx.globalAlpha = pulse;
  text(ctx, fmtTime(game.timeLeft), 1256, 40, {
    font: `800 44px ${SANS}`, color: urgent ? '#ff7a6e' : '#fdf3d8', align: 'right',
  });
  ctx.globalAlpha = 1;
  text(ctx, `Score ${game.score}`, 1256, 76, {
    font: `700 20px ${SANS}`, color: GOLD, align: 'right',
  });
  if (game.streak >= 2) {
    text(ctx, `Streak ×${game.streak}`, 1090, 76, {
      font: `800 20px ${SANS}`, color: '#ff9d5c', align: 'right',
    });
  }

  // Time bar across the whole width: felt pressure, colour draining away.
  const frac = Math.max(0, Math.min(1, game.timeLeft / game.level.seconds));
  rr(ctx, 20, 96, VIEW.w - 40, 7, 3.5, 'rgba(255,255,255,0.14)');
  const barColor = frac > 0.45 ? '#3ecf8e' : frac > 0.22 ? '#f2b64b' : '#e5484d';
  if (frac > 0) rr(ctx, 20, 96, (VIEW.w - 40) * frac, 7, 3.5, barColor);
}

function drawMarker(ctx, x, y, age, time) {
  // Satisfying ring: pops in with an overshoot, then breathes gently.
  const pop = age < 0.45 ? 0.4 + 0.85 * (1 - Math.pow(1 - age / 0.45, 3)) : 1.25 - 0.25 * Math.min(1, (age - 0.45) / 0.3);
  const r = 30 * pop + Math.sin(time * 2.4 + x) * 1.2;
  ctx.beginPath();
  ctx.arc(x, y, r + 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(20,16,44,0.55)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r - 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Small tick badge at the ring's shoulder.
  const bx = x + r * 0.72;
  const by = y - r * 0.72;
  ctx.beginPath();
  ctx.arc(bx, by, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#2e9e8f';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(bx - 4.5, by);
  ctx.lineTo(bx - 1.2, by + 3.6);
  ctx.lineTo(bx + 5, by - 3.8);
  ctx.stroke();
}

function drawBurst(ctx, x, y, age) {
  if (age > 0.75) return;
  const t = age / 0.75;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.4;
    const dist = 14 + t * 40;
    const px = x + Math.cos(a) * dist;
    const py = y + Math.sin(a) * dist - t * 10;
    ctx.globalAlpha = 1 - t;
    ctx.beginPath();
    ctx.arc(px, py, 3.2 - t * 1.8, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 ? GOLD : '#ffffff';
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHintRing(ctx, x, y, time) {
  // Concentric pulsing rings, impossible to miss while the hint lasts.
  for (let i = 0; i < 3; i++) {
    const phase = ((time * 1.1 + i / 3) % 1);
    ctx.globalAlpha = 0.9 * (1 - phase);
    ctx.beginPath();
    ctx.arc(x, y, 16 + phase * 34, 0, Math.PI * 2);
    ctx.strokeStyle = '#6ee7ff';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 1.8);
  ctx.setLineDash([9, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function drawPanels(ctx, game) {
  const shake = game.time < game.shakeUntil
    ? Math.sin(game.time * 70) * 5 * (game.shakeUntil - game.time)
    : 0;
  const labels = ['ORIGINAL', 'TWIN — SPOT THE CHANGES'];
  for (let panel = 0; panel < 2; panel++) {
    const pos = PANEL_POS[panel];
    const props = panel === 0 ? game.scene.props : game.rightProps;
    ctx.save();
    ctx.translate(pos.x + shake, pos.y);
    ctx.beginPath();
    ctx.roundRect(0, 0, PANEL.w, PANEL.h, 14);
    ctx.clip();
    paintPanel(ctx, game.scene, props, game.time);

    // Found markers and bursts appear on both pictures.
    for (const mark of game.marks) {
      drawMarker(ctx, mark.x, mark.y, game.time - mark.born, game.time);
    }
    for (const burst of game.bursts) {
      drawBurst(ctx, burst.x, burst.y, game.time - burst.born);
    }
    // The hint pulses on both, so either picture can guide the eye.
    if (game.hintTarget !== null) {
      const d = game.differences[game.hintTarget];
      if (d && !d.found) drawHintRing(ctx, d.x, d.y, game.time);
    }
    // On time-up, reveal what was missed.
    if (game.screen === 'lost') {
      for (const d of game.differences) {
        if (!d.found) drawHintRing(ctx, d.x, d.y, game.time);
      }
    }
    // Wrong-click cross, only where the click landed.
    const wf = game.wrongFlash;
    if (wf && wf.panel === panel && game.time - wf.born < 0.65) {
      const age = game.time - wf.born;
      ctx.globalAlpha = 1 - age / 0.65;
      ctx.strokeStyle = '#ff4d4d';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      const s = 15;
      ctx.beginPath();
      ctx.moveTo(wf.x - s, wf.y - s);
      ctx.lineTo(wf.x + s, wf.y + s);
      ctx.moveTo(wf.x + s, wf.y - s);
      ctx.lineTo(wf.x - s, wf.y + s);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wf.x, wf.y, 24 + age * 26, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // Frame and label tag.
    ctx.strokeStyle = panel === 0 ? 'rgba(255,207,110,0.75)' : 'rgba(110,231,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(pos.x + shake, pos.y, PANEL.w, PANEL.h, 14);
    ctx.stroke();
    const labelW = panel === 0 ? 118 : 252;
    rr(ctx, pos.x + shake + 12, pos.y + 10, labelW, 28, 14, 'rgba(10,14,38,0.78)');
    text(ctx, labels[panel], pos.x + shake + 12 + labelW / 2, pos.y + 25, {
      font: `800 14px ${SANS}`,
      color: panel === 0 ? GOLD : '#6ee7ff',
      align: 'center',
    });
  }
}

function drawFooter(ctx, game, hoverId) {
  ctx.fillStyle = INK_BG;
  ctx.fillRect(0, 664, VIEW.w, VIEW.h - 664);
  const showMessage = game.time < game.messageUntil && game.message;
  text(ctx, showMessage ? game.message : 'Click a difference on either picture', 24, 692, {
    font: `600 18px ${SANS}`,
    color: showMessage ? '#ffe9b8' : '#93a2cf',
  });
  for (const b of buttonsFor(game)) {
    if (b.y >= 664) drawButton(ctx, b, hoverId);
  }
}

// ---------------------------------------------------------------- overlays

function overlayCard(ctx, w, h) {
  ctx.fillStyle = 'rgba(6,8,24,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = (VIEW.w - w) / 2;
  const y = (VIEW.h - h) / 2;
  rr(ctx, x, y, w, h, 22, 'rgba(24,30,66,0.97)');
  ctx.strokeStyle = 'rgba(255,207,110,0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 22);
  ctx.stroke();
  return { x, y };
}

function statRow(ctx, label, value, cx, y) {
  text(ctx, label, cx - 150, y, { font: `600 19px ${SANS}`, color: '#aebadd' });
  text(ctx, value, cx + 150, y, { font: `800 21px ${SANS}`, color: '#fdf3d8', align: 'right' });
}

function drawWon(ctx, game, hoverId, screenAge) {
  const { y } = overlayCard(ctx, 620, 520);
  const cx = VIEW.w / 2;
  const finale = game.levelIndex === LEVELS.length - 1;
  text(ctx, finale ? 'The whole harbor is lit!' : 'Evening complete!', cx, y + 58, {
    font: `700 42px ${SERIF}`, color: '#fdf3d8', align: 'center',
  });
  text(ctx, `${game.level.name} — all ${game.differences.length} differences found`, cx, y + 96, {
    font: `600 18px ${SANS}`, color: '#aebadd', align: 'center',
  });
  // Stars pop in one after another.
  for (let s = 0; s < 3; s++) {
    const local = Math.max(0, Math.min(1, (screenAge - 0.25 - s * 0.28) / 0.35));
    const scale = local <= 0 ? 0.01 : 0.4 + 0.75 * (1 - Math.pow(1 - local, 3));
    drawStar(ctx, cx - 92 + s * 92, y + 162, 40, s < game.starsEarned, scale);
  }
  const rows = [
    ['Time to spare', fmtTime(game.timeLeft)],
    ['Mistakes', String(game.mistakes)],
    ['Best streak', `×${game.bestStreak}`],
    ['Time bonus', `+${game.timeBonus}`],
    ['Score', String(game.score)],
  ];
  rows.forEach(([label, value], i) => statRow(ctx, label, value, cx, y + 232 + i * 40));
  for (const b of buttonsFor(game)) {
    if (b.id === 'next' || b.id === 'replay' || (b.id === 'menu' && b.y > 500)) drawButton(ctx, b, hoverId);
  }
}

function drawLost(ctx, game, hoverId) {
  const { y } = overlayCard(ctx, 600, 420);
  const cx = VIEW.w / 2;
  text(ctx, 'The lanterns dimmed…', cx, y + 62, {
    font: `700 42px ${SERIF}`, color: '#fdf3d8', align: 'center',
  });
  text(ctx, `Time ran out on ${game.level.name}.`, cx, y + 104, {
    font: `600 19px ${SANS}`, color: '#aebadd', align: 'center',
  });
  text(ctx, `You found ${game.foundCount} of ${game.differences.length} — the pulsing rings`, cx, y + 146, {
    font: `600 19px ${SANS}`, color: '#c9d2f2', align: 'center',
  });
  text(ctx, 'behind this card reveal the ones that got away.', cx, y + 176, {
    font: `600 19px ${SANS}`, color: '#c9d2f2', align: 'center',
  });
  statRow(ctx, 'Mistakes', String(game.mistakes), cx, y + 228);
  statRow(ctx, 'Score', String(game.score), cx, y + 268);
  for (const b of buttonsFor(game)) {
    if (b.id === 'retry' || (b.id === 'menu' && b.y > 500)) drawButton(ctx, b, hoverId);
  }
}

function drawPaused(ctx, game, hoverId) {
  overlayCard(ctx, 480, 470);
  const cx = VIEW.w / 2;
  text(ctx, 'Paused', cx, 218, { font: `700 46px ${SERIF}`, color: '#fdf3d8', align: 'center' });
  text(ctx, `${game.level.name} — ${game.remaining} differences still hiding`, cx, 262, {
    font: `600 18px ${SANS}`, color: '#aebadd', align: 'center',
  });
  text(ctx, fmtTime(game.timeLeft) + ' on the clock', cx, 296, {
    font: `700 20px ${SANS}`, color: GOLD, align: 'center',
  });
  for (const b of buttonsFor(game)) {
    if (['resume', 'restart', 'menu'].includes(b.id) && b.y > 340 && b.y < 600) drawButton(ctx, b, hoverId);
  }
}

/** Draw the whole frame for the game's current screen. */
export function draw(ctx, game, hoverId, screenAge) {
  ctx.fillStyle = INK_BG;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  if (game.screen === 'menu') {
    drawMenu(ctx, game, hoverId);
    return;
  }
  drawHud(ctx, game);
  drawPanels(ctx, game);
  drawFooter(ctx, game, hoverId);
  if (game.screen === 'paused') drawPaused(ctx, game, hoverId);
  if (game.screen === 'won') drawWon(ctx, game, hoverId, screenAge);
  if (game.screen === 'lost') drawLost(ctx, game, hoverId);
}

export { HINT_COOLDOWN_SECONDS };
