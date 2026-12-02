// The game loop and phase machine for LUMEN DRIFT: title, playing, paused,
// game over. Fixed 1/60 steps, so the game plays the same on any machine.

import { Input } from './input.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { World } from './world.js';
import { createRng, hashSeed } from './rng.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'lumen-drift-best';

export class Engine {
  constructor(canvas, seedText) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rng = createRng(hashSeed(seedText ?? 'lumen'));
    this.world = new World(this.rng);
    this.input = new Input(canvas);
    this.sound = new SoundBank();
    this.renderer = new Renderer();
    this.phase = 'title';
    this.frozen = false; // screenshot mode: render the staged frame, never step
    this.ui = { best: this.loadBest(), newBest: false, shot: false };
    this.accumulator = 0;
    this.lastNow = 0;
    this.running = false;
    // Losing the window mid-flight pauses instead of killing the moth.
    window.addEventListener('blur', () => {
      if (this.phase === 'playing') this.phase = 'paused';
    });
  }

  loadBest() {
    try {
      return Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    try {
      window.localStorage.setItem(BEST_KEY, String(this.ui.best));
    } catch {
      // Best score is a nicety; a blocked store must not break the game.
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastNow = performance.now();
    const frame = (now) => {
      if (!this.running) return;
      requestAnimationFrame(frame);
      if (this.frozen) {
        this.renderer.draw(this.ctx, this.world, this.phase, this.ui);
        this.input.endFrame();
        return;
      }
      const dt = Math.min(0.1, (now - this.lastNow) / 1000);
      this.lastNow = now;
      this.accumulator += dt;
      const step = 1 / 60;
      let guard = 0;
      while (this.accumulator >= step && guard < 5) {
        this.step(step);
        this.accumulator -= step;
        guard += 1;
      }
      if (guard === 5) this.accumulator = 0;
      this.renderer.draw(this.ctx, this.world, this.phase, this.ui);
      this.input.endFrame();
    };
    requestAnimationFrame(frame);
  }

  step(dt) {
    const input = this.input;
    if (input.wasPressed('KeyM')) {
      const muted = this.sound.toggleMute();
      void muted;
    }
    if (this.phase === 'title') {
      if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasPressed('Pointer')) {
        this.beginRun();
      }
      return;
    }
    if (this.phase === 'paused') {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape')) this.phase = 'playing';
      return;
    }
    if (this.phase === 'over') {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasPressed('Pointer')) {
        this.beginRun();
      }
      return;
    }
    // playing
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      this.phase = 'paused';
      return;
    }
    this.world.update(dt, input, this.sound);
    if (this.world.dead) {
      this.phase = 'over';
      this.ui.newBest = this.world.score > this.ui.best;
      if (this.ui.newBest) {
        this.ui.best = this.world.score;
        this.saveBest();
      }
      this.sound.gameOver();
    }
  }

  beginRun() {
    this.sound.unlock();
    this.sound.startPad();
    this.world.reset();
    this.ui.newBest = false;
    this.phase = 'playing';
  }

  takeShot(kind) {
    this.ui.shot = true;
    stageShot(this, kind, 1);
  }
}
