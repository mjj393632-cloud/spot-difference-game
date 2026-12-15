// Game state and rules: screens, the running level, timer, score, streak,
// hints, mistakes and star ratings. Rendering and input read this state;
// only the methods here change it, so a play-test can drive a whole level
// by calling the same verbs a mouse click calls.

import { LEVELS } from './levels.js';
import { buildScene } from './scene.js';
import { planDifferences } from './differences.js';

export const WRONG_PENALTY_SECONDS = 5;
export const HINT_COOLDOWN_SECONDS = 8;

const SAVE_KEY = 'twin-lanterns-progress-v1';

function loadProgress() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* private mode etc: progress just lives in memory */ }
  return { stars: {}, best: {} };
}

export class Game {
  constructor(sound) {
    this.sound = sound;
    this.screen = 'menu'; // menu | playing | paused | won | lost
    this.progress = loadProgress();
    this.levelIndex = 0;
    this.time = 0; // wall clock for animations, seconds
    this.message = '';
    this.messageUntil = 0;
    this.resetLevelFields();
  }

  resetLevelFields() {
    this.scene = null;
    this.rightProps = [];
    this.differences = [];
    this.foundCount = 0;
    this.timeLeft = 0;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.mistakes = 0;
    this.hintsLeft = 0;
    this.hintReadyAt = 0;
    this.hintTarget = null; // difference index being pulsed
    this.hintUntil = 0;
    this.marks = []; // {x, y, born} animated rings on found differences
    this.bursts = []; // {x, y, born, hue} sparkle bursts
    this.wrongFlash = null; // {x, y, panel, born}
    this.shakeUntil = 0;
    this.lastTickSecond = -1;
    this.starsEarned = 0;
    this.timeBonus = 0;
  }

  get level() {
    return LEVELS[this.levelIndex];
  }

  get remaining() {
    return this.differences.length - this.foundCount;
  }

  say(text, seconds = 2.6) {
    this.message = text;
    this.messageUntil = this.time + seconds;
  }

  startLevel(index) {
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    const level = this.level;
    this.resetLevelFields();
    this.scene = buildScene(level);
    const plan = planDifferences(level, this.scene.props);
    this.rightProps = plan.rightProps;
    this.differences = plan.differences;
    this.timeLeft = level.seconds;
    this.hintsLeft = level.hints;
    this.screen = 'playing';
    this.say(`Find ${level.differences} differences`, 2.2);
    this.sound.startPad();
  }

  toMenu() {
    this.screen = 'menu';
    this.sound.stopPad();
  }

  pause() {
    if (this.screen === 'playing') {
      this.screen = 'paused';
      this.sound.stopPad();
    }
  }

  resume() {
    if (this.screen === 'paused') {
      this.screen = 'playing';
      this.sound.startPad();
    }
  }

  /**
   * A click inside a picture, in scene coordinates.
   * Returns 'found' | 'wrong' | 'already' | 'ignored'.
   */
  clickScene(x, y, panel) {
    if (this.screen !== 'playing') return 'ignored';
    let nearest = null;
    let nearestDist = Infinity;
    for (const d of this.differences) {
      const dist = Math.hypot(d.x - x, d.y - y);
      if (dist < nearestDist) { nearestDist = dist; nearest = d; }
    }
    if (nearest && nearestDist <= nearest.r + 12) {
      if (nearest.found) return 'already';
      nearest.found = true;
      this.foundCount++;
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const gained = 100 + (this.streak - 1) * 25;
      this.score += gained;
      this.marks.push({ x: nearest.x, y: nearest.y, born: this.time });
      this.bursts.push({ x: nearest.x, y: nearest.y, born: this.time });
      if (this.hintTarget !== null && this.differences[this.hintTarget] === nearest) {
        this.hintTarget = null;
      }
      this.sound.found(this.streak - 1);
      this.say(`${nearest.label}  +${gained}`, 2.2);
      if (this.remaining === 0) this.winLevel();
      return 'found';
    }
    // Wrong click: time penalty, streak reset, a shake and a red cross.
    this.mistakes++;
    this.streak = 0;
    this.timeLeft = Math.max(0, this.timeLeft - WRONG_PENALTY_SECONDS);
    this.wrongFlash = { x, y, panel, born: this.time };
    this.shakeUntil = this.time + 0.35;
    this.sound.wrong();
    this.say(`Not a difference  −${WRONG_PENALTY_SECONDS}s`, 1.6);
    if (this.timeLeft <= 0) this.loseLevel();
    return 'wrong';
  }

  /** Spend a hint: pulse a ring around one unfound difference. */
  useHint() {
    if (this.screen !== 'playing') return false;
    if (this.hintsLeft <= 0) { this.say('No hints left', 1.6); return false; }
    if (this.time < this.hintReadyAt) {
      this.say(`Hint recharging… ${Math.ceil(this.hintReadyAt - this.time)}s`, 1.4);
      return false;
    }
    const unfound = this.differences
      .map((d, i) => ({ d, i }))
      .filter(({ d }) => !d.found);
    if (!unfound.length) return false;
    const pick = unfound[Math.floor(Math.random() * unfound.length)];
    this.hintTarget = pick.i;
    this.hintUntil = this.time + 2.8;
    this.hintsLeft--;
    this.hintReadyAt = this.time + HINT_COOLDOWN_SECONDS;
    this.score = Math.max(0, this.score - 40);
    this.sound.hint();
    this.say('Follow the pulsing ring  −40', 2);
    return true;
  }

  winLevel() {
    this.timeBonus = Math.round(this.timeLeft) * 5;
    this.score += this.timeBonus;
    const timeFrac = this.timeLeft / this.level.seconds;
    this.starsEarned = 1;
    if (this.mistakes <= 3 && timeFrac > 0.18) this.starsEarned = 2;
    if (this.mistakes <= 1 && timeFrac > 0.38) this.starsEarned = 3;
    const key = this.level.seed;
    this.progress.stars[key] = Math.max(this.progress.stars[key] || 0, this.starsEarned);
    this.progress.best[key] = Math.max(this.progress.best[key] || 0, this.score);
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(this.progress));
    } catch { /* progress stays in memory */ }
    this.screen = 'won';
    this.sound.stopPad();
    this.sound.win();
  }

  loseLevel() {
    this.screen = 'lost';
    this.sound.stopPad();
    this.sound.lose();
  }

  /** Advance timers and animation clocks by dt seconds. */
  update(dt) {
    this.time += dt;
    if (this.screen !== 'playing') return;
    this.timeLeft -= dt;
    const whole = Math.ceil(this.timeLeft);
    if (whole !== this.lastTickSecond) {
      this.lastTickSecond = whole;
      if (whole <= 10 && whole > 0) this.sound.tick();
    }
    if (this.hintTarget !== null && this.time > this.hintUntil) this.hintTarget = null;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.loseLevel();
    }
  }
}
