// The living game: the moth, the falling embers, the void orbs, pickups,
// waves, combo scoring and every collision. No drawing here — render.js
// reads this state and paints it.

import { FALL, GRAZE_DIST, LIVES, PICKUPS, PLAYER, SCORE, STAGE_H, STAGE_W, WAVES, WAVE_AFTER_LAST } from './config.js';

export function waveConfig(wave) {
  return WAVES[Math.min(wave - 1, WAVES.length - 1)] ?? WAVE_AFTER_LAST;
}

export function comboMultiplier(combo) {
  return 1 + Math.min(SCORE.comboCap - 1, Math.floor(combo / SCORE.comboStep));
}

export class World {
  constructor(rng) {
    this.rng = rng;
    this.reset();
  }

  reset() {
    this.time = 0;
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.lives = LIVES.start;
    this.wave = 1;
    this.waveTime = 0;
    this.shardTimer = 0.4;
    this.orbTimer = 1.8;
    this.banner = { text: 'WAVE 1 — THE EMBER FALL', t: 2.4 };
    this.flash = 0;
    this.shake = 0;
    this.dead = false;
    this.player = {
      x: PLAYER.startX,
      y: PLAYER.startY,
      vx: 0,
      vy: 0,
      r: PLAYER.radius,
      invuln: 0,
      shield: 0,
      magnet: 0,
      slow: 0,
      wing: 0,
    };
    this.shards = [];
    this.orbs = [];
    this.pickups = [];
    this.particles = [];
    this.popups = [];
    this.stats = { collected: 0, grazed: 0, daring: 0, missed: 0, pickups: 0 };
  }

  fallSpeed(base) {
    const waveSpeed = Math.min(FALL.maxSpeed, base + (this.wave - 1) * FALL.speedPerWave);
    return this.player.slow > 0 ? waveSpeed * 0.55 : waveSpeed;
  }

  spawnShard(x, y, big) {
    this.shards.push({
      x: x ?? this.rng.range(50, STAGE_W - 50),
      y: y ?? -30,
      vy: this.fallSpeed(FALL.shardSpeed) * this.rng.range(0.85, 1.2),
      sway: this.rng.range(0, Math.PI * 2),
      swayAmp: this.rng.range(14, FALL.swayAmp),
      size: big ? 20 : 13,
      big: !!big,
      rot: this.rng.range(0, Math.PI),
      rotSpeed: this.rng.range(-1.6, 1.6),
    });
  }

  spawnOrb(x, chaser) {
    this.orbs.push({
      x: x ?? this.rng.range(60, STAGE_W - 60),
      y: -40,
      vy: this.fallSpeed(FALL.orbSpeed) * this.rng.range(0.9, 1.25),
      drift: this.rng.range(-46, 46),
      r: this.rng.range(19, 27),
      chaser: !!chaser,
      pulse: this.rng.range(0, Math.PI * 2),
      grazed: false,
    });
  }

  spawnPickup(kind, x) {
    this.pickups.push({
      x: x ?? this.rng.range(80, STAGE_W - 80),
      y: -30,
      vy: this.fallSpeed(120),
      kind: kind ?? this.rng.pick(['shield', 'magnet', 'heart', 'slow']),
      bob: this.rng.range(0, Math.PI * 2),
    });
  }

  spawnPattern() {
    const cfg = waveConfig(this.wave);
    const pattern = this.rng.pick(cfg.patterns);
    const cx = this.rng.range(160, STAGE_W - 160);
    if (pattern === 'stream') {
      const n = this.rng.int(3, 5);
      for (let i = 0; i < n; i += 1) {
        this.spawnShard(cx + this.rng.range(-36, 36), -30 - i * 52, this.rng.chance(0.12));
      }
    } else if (pattern === 'arc') {
      for (let i = 0; i < 5; i += 1) {
        const x = 140 + i * 250 + this.rng.range(-30, 30);
        this.spawnShard(x, -30 - Math.sin((i / 4) * Math.PI) * 70, false);
      }
    } else if (pattern === 'veil') {
      const gap = this.rng.range(220, STAGE_W - 220);
      for (let x = 60; x < STAGE_W - 40; x += 120) {
        if (Math.abs(x - gap) > 110) this.spawnOrb(x + this.rng.range(-18, 18), false);
      }
      this.spawnShard(gap, -30, true);
      this.spawnShard(gap + 40, -90, false);
    } else if (pattern === 'spiral') {
      for (let i = 0; i < 6; i += 1) {
        const s = {
          x: STAGE_W / 2 + Math.cos(i * 1.05) * 190,
          y: -30 - i * 44,
          vy: this.fallSpeed(FALL.shardSpeed),
          sway: i * 1.05,
          swayAmp: 60,
          size: 13,
          big: false,
          rot: i,
          rotSpeed: 1.2,
        };
        this.shards.push(s);
      }
    } else {
      // crosswind: fast orbs blowing sideways, shards riding the gaps
      for (let i = 0; i < 3; i += 1) this.spawnOrb(undefined, this.wave >= 4 && i === 0);
      this.spawnShard(cx, -30, false);
      this.spawnShard(cx + 90, -80, false);
    }
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = this.rng.range(0, Math.PI * 2);
      const v = this.rng.range(speed * 0.3, speed);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        life: this.rng.range(0.35, 0.8),
        maxLife: 0.8,
        size: this.rng.range(2, 5),
        color,
      });
    }
  }

  popup(x, y, text, color, size) {
    this.popups.push({ x, y, text, color, size: size ?? 20, life: 1.1 });
  }

  addScore(base, x, y, label) {
    const mult = comboMultiplier(this.combo);
    const gained = base * mult;
    this.score += gained;
    if (label) this.popup(x, y, `${label} +${gained}`, '#ffd76a', 20);
    return gained;
  }

  update(dt, input, sound) {
    this.time += dt;
    const p = this.player;
    p.invuln = Math.max(0, p.invuln - dt);
    p.shield = Math.max(0, p.shield - dt);
    p.magnet = Math.max(0, p.magnet - dt);
    p.slow = Math.max(0, p.slow - dt);
    this.flash = Math.max(0, this.flash - dt * 2.2);
    this.shake = Math.max(0, this.shake - dt * 26);
    if (this.banner.t > 0) this.banner.t -= dt;

    // --- steering: keys drive, the pointer steers while it is fresh ---
    const axis = input.axis();
    const moved = Math.abs(input.mouse.x - (this.prevMouseX ?? input.mouse.x)) > 0.5
      || Math.abs(input.mouse.y - (this.prevMouseY ?? input.mouse.y)) > 0.5;
    if (moved) this.mouseFresh = 0.8;
    this.mouseFresh = Math.max(0, (this.mouseFresh ?? 0) - dt);
    this.prevMouseX = input.mouse.x;
    this.prevMouseY = input.mouse.y;
    const mouseFresh = this.mouseFresh > 0 || input.mouse.down;
    if (axis.x !== 0 || axis.y !== 0) {
      p.vx += axis.x * PLAYER.accel * dt;
      p.vy += axis.y * PLAYER.accel * dt;
      input.mouse.active = false;
    } else if (mouseFresh && input.mouse.active) {
      p.vx += (input.mouse.x - p.x) * PLAYER.mousePull * dt * 10;
      p.vy += (input.mouse.y - p.y) * PLAYER.mousePull * dt * 10;
    }
    const drag = Math.exp(-PLAYER.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > PLAYER.maxSpeed) {
      p.vx = (p.vx / speed) * PLAYER.maxSpeed;
      p.vy = (p.vy / speed) * PLAYER.maxSpeed;
    }
    p.x = Math.max(p.r, Math.min(STAGE_W - p.r, p.x + p.vx * dt));
    p.y = Math.max(96, Math.min(STAGE_H - p.r - 8, p.y + p.vy * dt));
    p.wing += dt * (6 + Math.min(10, speed / 60));

    // --- waves ---
    const cfg = waveConfig(this.wave);
    this.waveTime += dt;
    if (this.waveTime >= cfg.seconds) {
      this.wave += 1;
      this.waveTime = 0;
      const bonus = SCORE.waveClear + SCORE.waveClearPerWave * this.wave;
      this.score += bonus;
      this.banner = { text: `WAVE ${this.wave} — CLEAR +${bonus}`, t: 2.4 };
      sound.waveClear();
    }

    // --- spawning ---
    this.shardTimer -= dt;
    if (this.shardTimer <= 0) {
      this.spawnPattern();
      this.shardTimer = cfg.shardEvery * this.rng.range(0.85, 1.2);
    }
    this.orbTimer -= dt;
    if (this.orbTimer <= 0) {
      this.spawnOrb(undefined, this.wave >= 3 && this.rng.chance(0.3));
      this.orbTimer = cfg.orbEvery * this.rng.range(0.85, 1.25);
    }

    // --- shards ---
    for (let i = this.shards.length - 1; i >= 0; i -= 1) {
      const s = this.shards[i];
      s.sway += dt * 1.8;
      s.rot += s.rotSpeed * dt;
      s.y += s.vy * dt;
      s.x += Math.sin(s.sway) * s.swayAmp * dt;
      if (p.magnet > 0) {
        const dx = p.x - s.x;
        const dy = p.y - s.y;
        const d = Math.hypot(dx, dy);
        if (d < PICKUPS.magnetRadius && d > 1) {
          s.x += (dx / d) * 320 * dt;
          s.y += (dy / d) * 320 * dt;
        }
      }
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      if (d < p.r + s.size + 4) {
        const nearOrb = this.orbs.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < 110);
        this.combo += 1;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.stats.collected += 1;
        if (nearOrb) {
          this.stats.daring += 1;
          this.addScore((s.big ? SCORE.bigShard : SCORE.shard) * SCORE.daringBonus, s.x, s.y - 18, 'DARING');
        } else {
          this.addScore(s.big ? SCORE.bigShard : SCORE.shard, s.x, s.y - 18, s.big ? 'EMBER' : null);
        }
        this.burst(s.x, s.y, s.big ? '#ff9d5c' : '#ffd76a', s.big ? 16 : 9, 190);
        if (s.big) sound.bigCollect(); else sound.collect(this.combo);
        if (this.combo > 0 && this.combo % PICKUPS.dropEveryCombo === 0) {
          this.spawnPickup(undefined, s.x);
        }
        this.shards.splice(i, 1);
        continue;
      }
      if (s.y > STAGE_H + 30) {
        if (this.combo >= 5) this.popup(s.x, STAGE_H - 60, 'COMBO LOST', '#9aa3c7', 16);
        this.combo = 0;
        this.stats.missed += 1;
        this.shards.splice(i, 1);
      }
    }

    // --- orbs: graze pays, touch hurts ---
    for (let i = this.orbs.length - 1; i >= 0; i -= 1) {
      const o = this.orbs[i];
      o.pulse += dt * 4;
      o.y += o.vy * dt;
      o.x += o.drift * dt;
      if (o.chaser) o.x += Math.sign(p.x - o.x) * 26 * dt;
      if (o.x < o.r) { o.x = o.r; o.drift = Math.abs(o.drift); }
      if (o.x > STAGE_W - o.r) { o.x = STAGE_W - o.r; o.drift = -Math.abs(o.drift); }
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      const grazeDist = p.r + o.r + GRAZE_DIST;
      if (!o.grazed && d < grazeDist && d >= p.r + o.r) {
        o.grazed = true;
        this.stats.grazed += 1;
        this.score += SCORE.graze;
        this.popup(p.x, p.y - 40, `GRAZE +${SCORE.graze}`, '#7fe7d2', 18);
        sound.graze();
      }
      if (d < p.r + o.r - 4) {
        if (p.invuln > 0) {
          // Pass through while flashing; the orb keeps falling.
        } else if (p.shield > 0) {
          p.shield = 0;
          p.invuln = 1.0;
          this.burst(o.x, o.y, '#7fe7d2', 18, 260);
          this.popup(p.x, p.y - 44, 'SHIELD HELD', '#7fe7d2', 20);
          sound.shieldBreak();
          this.orbs.splice(i, 1);
          continue;
        } else {
          this.lives -= 1;
          this.combo = 0;
          p.invuln = PLAYER.invulnSeconds;
          this.flash = 0.85;
          this.shake = 14;
          this.burst(p.x, p.y, '#ff4d6d', 26, 320);
          sound.hit();
          this.orbs.splice(i, 1);
          if (this.lives <= 0) {
            this.dead = true;
            return;
          }
          continue;
        }
      }
      if (o.y > STAGE_H + 50) this.orbs.splice(i, 1);
    }

    // --- pickups ---
    for (let i = this.pickups.length - 1; i >= 0; i -= 1) {
      const k = this.pickups[i];
      k.bob += dt * 3;
      k.y += k.vy * dt;
      const d = Math.hypot(k.x - p.x, k.y - p.y);
      if (d < p.r + 20) {
        this.stats.pickups += 1;
        if (k.kind === 'shield') { p.shield = PICKUPS.shieldSeconds; this.popup(p.x, p.y - 44, 'AEGIS SHIELD', '#7fe7d2', 20); }
        if (k.kind === 'magnet') { p.magnet = PICKUPS.magnetSeconds; this.popup(p.x, p.y - 44, 'EMBER MAGNET', '#ffd76a', 20); }
        if (k.kind === 'heart') { this.lives = Math.min(LIVES.max, this.lives + 1); this.popup(p.x, p.y - 44, '+1 LIFE', '#ff8fb0', 20); }
        if (k.kind === 'slow') { p.slow = PICKUPS.slowSeconds; this.popup(p.x, p.y - 44, 'STILL AIR', '#8fd8ff', 20); }
        this.burst(k.x, k.y, '#ffffff', 12, 200);
        sound.pickup();
        this.pickups.splice(i, 1);
        continue;
      }
      if (k.y > STAGE_H + 30) this.pickups.splice(i, 1);
    }

    // --- particles and popups ---
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 160 * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i -= 1) {
      const pp = this.popups[i];
      pp.life -= dt;
      pp.y -= 34 * dt;
      if (pp.life <= 0) this.popups.splice(i, 1);
    }
  }
}
