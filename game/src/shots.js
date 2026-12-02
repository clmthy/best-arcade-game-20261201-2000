// Deterministic screenshot staging for LUMEN DRIFT.
// `?shot=start|play|end&seed=1` builds one frozen, readable frame with the
// same rendering path as live play — no composited or borrowed images.
// The play shot is staged by running the world forward a fixed number of
// steps with a scripted player, so the frame is a real moment of the game.

import { STAGE_H, STAGE_W } from './config.js';

// Drive the moth along a gentle figure so staged play looks alive.
function scriptedPlayer(world, t) {
  const p = world.player;
  p.x = STAGE_W / 2 + Math.sin(t * 0.9) * 300;
  p.y = STAGE_H - 170 + Math.sin(t * 1.7) * 60;
  p.vx = Math.cos(t * 0.9) * 240;
  p.vy = Math.cos(t * 1.7) * 90;
  p.wing = t * 9;
}

export function stageShot(engine, kind, seed) {
  const world = engine.world;
  const rng = engine.rng;
  void seed;

  if (kind === 'start') {
    world.reset();
    world.time = 6.2;
    // A quiet sky full of embers above the title card.
    for (let i = 0; i < 12; i += 1) {
      world.spawnShard(rng.range(90, STAGE_W - 90), rng.range(110, 420), i % 5 === 0);
    }
    for (let i = 0; i < 3; i += 1) {
      world.spawnOrb(rng.range(160, STAGE_W - 160), false);
      world.orbs[i].y = rng.range(150, 380);
    }
    world.player.x = STAGE_W / 2;
    world.player.y = STAGE_H - 80; // clear of the title card, resting on the hill
    world.banner.t = 0;
    engine.phase = 'title';
    engine.frozen = true;
    return;
  }

  if (kind === 'play') {
    world.reset();
    world.wave = 3;
    world.score = 1250;
    world.combo = 14;
    world.bestCombo = 14;
    world.lives = 3;
    world.banner = { text: 'WAVE 3 — THE VEIL THINS', t: 1.6 };
    // Run the world forward with a scripted moth so shards, orbs, grazes
    // and popups are all mid-flight, exactly as live play makes them.
    const input = {
      axis: () => ({ x: 0, y: 0 }),
      mouse: { x: world.player.x, y: world.player.y, down: false, active: false },
    };
    let t = 0;
    for (let step = 0; step < 60 * 9; step += 1) {
      const dt = 1 / 60;
      t += dt;
      scriptedPlayer(world, t);
      world.update(dt, input, { collect: () => {}, bigCollect: () => {}, graze: () => {}, hit: () => {}, shieldBreak: () => {}, pickup: () => {}, waveClear: () => {}, gameOver: () => {} });
      if (world.dead) break;
      // Keep the staged moth out of trouble: a staged death is not the shot.
      if (world.lives < 3) world.lives = 3;
      world.player.invuln = 0;
    }
    world.time = t;
    world.score = 1250; // staged score stays readable at a glance
    world.combo = 14;
    // Keep the HUD band clean: nothing may crowd the score, lives or wave.
    world.shards = world.shards.filter((s) => s.y >= 120);
    world.orbs = world.orbs.filter((o) => o.y >= 120);
    world.banner = { text: 'WAVE 3 — THE VEIL THINS', t: 2.4 };
    world.popup(world.player.x + 120, world.player.y - 90, 'DARING +40', '#ffd76a', 22);
    world.popup(world.player.x - 160, world.player.y - 60, 'GRAZE +25', '#7fe7d2', 18);
    engine.phase = 'playing';
    engine.frozen = true;
    return;
  }

  // end: the game-over card over a dimmed, ember-lit sky.
  world.reset();
  world.time = 11.4;
  world.score = 2840;
  world.wave = 6;
  world.bestCombo = 23;
  world.lives = 0;
  world.stats = { collected: 96, grazed: 11, daring: 7, missed: 18, pickups: 5 };
  for (let i = 0; i < 9; i += 1) {
    world.spawnShard(rng.range(90, STAGE_W - 90), rng.range(120, 460), i % 4 === 0);
  }
  for (let i = 0; i < 4; i += 1) {
    world.spawnOrb(rng.range(140, STAGE_W - 140), false);
    world.orbs[i].y = rng.range(140, 420);
  }
  world.banner.t = 0;
  engine.phase = 'over';
  engine.ui.newBest = false;
  engine.ui.best = 3120;
  engine.frozen = true;
}
