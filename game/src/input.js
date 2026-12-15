// Input: pointer and keyboard, translated into game verbs. A click is
// first tested against the buttons render.js drew, then against the two
// pictures — either picture counts, both mark the find.

import { LEVELS, PANEL } from './levels.js';
import { PANEL_POS, VIEW, buttonsFor } from './render.js';

/** Convert a pointer event into 1280x720 view coordinates. */
export function toView(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
  };
}

export function buttonAt(game, x, y) {
  // Later buttons sit on top (overlay buttons after footer buttons).
  const buttons = buttonsFor(game);
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

/** Which picture (0 original, 1 twin) contains a point, in scene coords. */
export function panelAt(x, y) {
  for (let panel = 0; panel < 2; panel++) {
    const pos = PANEL_POS[panel];
    if (x >= pos.x && x <= pos.x + PANEL.w && y >= pos.y && y <= pos.y + PANEL.h) {
      return { panel, x: x - pos.x, y: y - pos.y };
    }
  }
  return null;
}

export function attachInput(canvas, game, announce) {
  let hoverId = null;

  function act(button) {
    if (!button || button.disabled) return;
    game.sound.wake();
    const id = button.id;
    if (id.startsWith('level-')) {
      game.startLevel(Number(id.split('-')[1]));
      announce(`${game.level.name}: find ${game.differences.length} differences.`);
    } else if (id === 'hint') {
      game.useHint();
    } else if (id === 'pause') {
      game.pause();
    } else if (id === 'resume') {
      game.resume();
    } else if (id === 'restart' || id === 'retry' || id === 'replay') {
      game.startLevel(game.levelIndex);
    } else if (id === 'next') {
      game.startLevel(game.levelIndex + 1);
      announce(`${game.level.name}: find ${game.differences.length} differences.`);
    } else if (id === 'menu') {
      game.toMenu();
    } else if (id === 'sound') {
      const muted = game.sound.toggleMute();
      game.say(muted ? 'Sound off' : 'Sound on', 1.2);
    }
    if (id !== 'hint') game.sound.click();
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toView(canvas, event);
    const b = buttonAt(game, p.x, p.y);
    hoverId = b && !b.disabled ? b.id : null;
    canvas.style.cursor = hoverId || panelAt(p.x, p.y) ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerdown', (event) => {
    game.sound.wake();
    const p = toView(canvas, event);
    const button = buttonAt(game, p.x, p.y);
    if (button) {
      act(button);
      return;
    }
    const hit = panelAt(p.x, p.y);
    if (hit && game.screen === 'playing') {
      const result = game.clickScene(hit.x, hit.y, hit.panel);
      if (result === 'found') {
        announce(`Found ${game.foundCount} of ${game.differences.length}. ${game.remaining} remaining.`);
      } else if (result === 'wrong') {
        announce(`Not a difference. ${Math.ceil(game.timeLeft)} seconds left.`);
      }
      if (game.screen === 'won') announce(`Evening complete. ${game.starsEarned} stars, score ${game.score}.`);
      if (game.screen === 'lost') announce('Time up.');
    }
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    game.sound.wake();
    if (game.screen === 'menu') {
      const n = Number(key);
      if (n >= 1 && n <= LEVELS.length) {
        game.startLevel(n - 1);
        announce(`${game.level.name}: find ${game.differences.length} differences.`);
      }
      return;
    }
    if (key === 'h') game.useHint();
    else if (key === 'p') {
      if (game.screen === 'playing') game.pause();
      else if (game.screen === 'paused') game.resume();
    } else if (key === 'r') game.startLevel(game.levelIndex);
    else if (key === 'escape') game.toMenu();
    else if (key === 'm') game.sound.toggleMute();
    else if ((key === 'enter' || key === ' ') && game.screen === 'won') {
      if (game.levelIndex < LEVELS.length - 1) game.startLevel(game.levelIndex + 1);
      else game.toMenu();
    } else if ((key === 'enter' || key === ' ') && game.screen === 'lost') {
      game.startLevel(game.levelIndex);
    }
  });

  return { hover: () => hoverId };
}
