// Procedural WebAudio: no audio files, every sound is a few oscillators.
// A find chime climbs the pentatonic scale with your streak, a wrong click
// buzzes low, a hint shimmers, and clearing a level rings a small fanfare
// over a soft harbor pad that hums underneath play.

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class SoundBoard {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.padNodes = null;
  }

  /** Create/resume the context; must be called from a user gesture. */
  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, { type = 'sine', dur = 0.35, vol = 0.22, delay = 0, glideTo = null } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** Find chime: higher and brighter the longer the streak. */
  found(streak) {
    const base = PENTA[Math.min(streak, PENTA.length - 1)];
    this.tone(base, { type: 'triangle', dur: 0.5, vol: 0.26 });
    this.tone(base * 2, { type: 'sine', dur: 0.4, vol: 0.1, delay: 0.04 });
    this.tone(base * 1.5, { type: 'sine', dur: 0.45, vol: 0.12, delay: 0.09 });
  }

  wrong() {
    this.tone(160, { type: 'sawtooth', dur: 0.28, vol: 0.14, glideTo: 110 });
    this.tone(107, { type: 'square', dur: 0.24, vol: 0.07, delay: 0.02 });
  }

  hint() {
    for (let i = 0; i < 4; i++) {
      this.tone(1567.98 * Math.pow(1.122, i), { type: 'sine', dur: 0.5, vol: 0.09, delay: i * 0.07 });
    }
  }

  tick() {
    this.tone(987.77, { type: 'sine', dur: 0.09, vol: 0.08 });
  }

  click() {
    this.tone(659.25, { type: 'triangle', dur: 0.12, vol: 0.12 });
  }

  win() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      this.tone(f, { type: 'triangle', dur: 0.7, vol: 0.22, delay: i * 0.11 });
      this.tone(f / 2, { type: 'sine', dur: 0.8, vol: 0.1, delay: i * 0.11 });
    });
  }

  lose() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) => {
      this.tone(f, { type: 'triangle', dur: 0.55, vol: 0.18, delay: i * 0.16 });
    });
  }

  /** A barely-there two-note pad while a level is running. */
  startPad() {
    if (!this.ctx || this.padNodes) return;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.035, this.ctx.currentTime + 2);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 640;
    const oscs = [196, 293.66, 392].map((f) => {
      const o = this.ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      o.connect(filter);
      o.start();
      return o;
    });
    filter.connect(gain).connect(this.master);
    this.padNodes = { gain, oscs };
  }

  stopPad() {
    if (!this.padNodes || !this.ctx) return;
    const { gain, oscs } = this.padNodes;
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.6);
    const stopAt = this.ctx.currentTime + 0.7;
    oscs.forEach((o) => o.stop(stopAt));
    this.padNodes = null;
  }
}
