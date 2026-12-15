// Twin Lanterns — spot the difference in a lantern-lit harbor night
// market. Boot and frame loop: wire the canvas, the sound board, the game
// state and the input together, then paint at display rate while the
// timer drains. Query flags for screenshots and tests: ?level=N opens
// straight into an evening, ?test=1 exposes a small read-only handle so an
// automated play-test can click real differences and read the state.

import { SoundBoard } from './audio.js';
import { Game } from './state.js';
import { draw, PANEL_POS } from './render.js';
import { attachInput } from './input.js';
import { LEVELS } from './levels.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const sound = new SoundBoard();
const game = new Game(sound);
const input = attachInput(canvas, game, (msg) => { status.textContent = msg; });

const params = new URLSearchParams(window.location.search);
const startLevel = Number(params.get('level'));
if (startLevel >= 1 && startLevel <= LEVELS.length) {
  game.startLevel(startLevel - 1);
}
status.textContent = 'Twin Lanterns. Pick an evening to start spotting differences.';

let lastScreen = game.screen;
let screenSince = performance.now();
let lastFrame = performance.now();

function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  game.update(dt);
  if (game.screen !== lastScreen) {
    lastScreen = game.screen;
    screenSince = now;
  }
  draw(ctx, game, input.hover(), (now - screenSince) / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (params.get('test') === '1') {
  // Read-only handle for the automated play-test and screenshot driver:
  // where the differences are (view coordinates, right panel), what the
  // buttons are called, and the headline state. It cannot change the game.
  window.__twinLanterns = {
    state: () => ({
      screen: game.screen,
      level: game.levelIndex,
      found: game.foundCount,
      total: game.differences.length,
      remaining: game.remaining,
      timeLeft: Math.round(game.timeLeft),
      score: game.score,
      mistakes: game.mistakes,
      hintsLeft: game.hintsLeft,
      hintActive: game.hintTarget !== null,
      stars: game.starsEarned,
      progress: game.progress,
    }),
    differences: () => game.differences.map((d) => ({
      x: PANEL_POS[1].x + d.x,
      y: PANEL_POS[1].y + d.y,
      leftX: PANEL_POS[0].x + d.x,
      found: d.found,
      kind: d.kind,
    })),
  };
}
