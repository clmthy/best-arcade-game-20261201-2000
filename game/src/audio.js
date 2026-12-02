// All sound in LUMEN DRIFT is synthesized with WebAudio: no audio files.
// A small bank of oscillator plucks and filtered noise, plus a slow pad that
// fades in once the player starts. Everything is guarded: if the browser
// refuses audio, the game plays on silently.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.padNodes = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.padNodes) {
      this.padNodes.gain.gain.value = this.muted ? 0 : 0.05;
    }
    return this.muted;
  }

  tone(freq, seconds, kind, volume, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = kind;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // Audio is decoration; never let it break the game.
    }
  }

  noise(seconds, volume, lowFreq) {
    if (!this.ctx || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowFreq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(now);
    } catch {
      // Ignore.
    }
  }

  click() {
    this.tone(880, 0.07, 'triangle', 0.1);
  }

  // Pentatonic ladder: the pitch climbs with the combo, so a hot streak
  // sounds like one.
  collect(combo) {
    const ladder = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const step = Math.min(ladder.length - 1, Math.floor(combo / 2));
    this.tone(ladder[step], 0.22, 'sine', 0.16);
    this.tone(ladder[step] * 2, 0.14, 'triangle', 0.05);
  }

  bigCollect() {
    this.tone(659.25, 0.18, 'sine', 0.16);
    setTimeout(() => this.tone(987.77, 0.24, 'sine', 0.16), 70);
  }

  graze() {
    this.tone(1567.98, 0.16, 'sine', 0.07, 2093.0);
  }

  hit() {
    this.noise(0.28, 0.3, 420);
    this.tone(110, 0.3, 'sawtooth', 0.2, 42);
  }

  shieldBreak() {
    this.tone(392, 0.2, 'square', 0.1, 196);
    this.noise(0.15, 0.14, 1800);
  }

  pickup() {
    this.tone(783.99, 0.12, 'triangle', 0.14);
    setTimeout(() => this.tone(1046.5, 0.18, 'triangle', 0.14), 80);
  }

  waveClear() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.3, 'triangle', 0.13), i * 90);
    });
  }

  gameOver() {
    [392, 329.63, 261.63, 196].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.42, 'sine', 0.15), i * 170);
    });
  }

  startPad() {
    if (!this.ctx || this.padNodes || this.muted) return;
    try {
      const gain = this.ctx.createGain();
      gain.gain.value = 0.05;
      gain.connect(this.ctx.destination);
      const oscs = [110, 164.81, 220].map((f) => {
        const o = this.ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        o.connect(gain);
        o.start();
        return o;
      });
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain).connect(gain.gain);
      lfo.start();
      this.padNodes = { gain, oscs, lfo };
    } catch {
      this.padNodes = null;
    }
  }
}
