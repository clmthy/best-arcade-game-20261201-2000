// Every pixel of LUMEN DRIFT: the night sky, the moth, the embers, the
// void, the particles, and the HUD — score on top, lives in a corner, the
// wave number, and the title / game-over cards. All art is drawn code.

import { PALETTE, PLAY_TOP, STAGE_H, STAGE_W } from './config.js';
import { comboMultiplier } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx, x, y, size, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -4, -4, -11, 0, -5);
  ctx.bezierCurveTo(4, -11, 9, -4, 0, 5);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function diamond(ctx, x, y, size, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.7, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.7, 0);
  ctx.closePath();
  ctx.restore();
}

export class Renderer {
  constructor() {
    this.stars = [];
    let seed = 1234567;
    const rnd = () => {
      seed = (Math.imul(seed ^ (seed >>> 15), 0x735a2d97) ^ (seed >>> 15)) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 130; i += 1) {
      this.stars.push({
        x: rnd() * STAGE_W,
        y: rnd() * STAGE_H,
        r: 0.6 + rnd() * 1.7,
        layer: 1 + Math.floor(rnd() * 3),
        tw: rnd() * Math.PI * 2,
      });
    }
  }

  draw(ctx, world, phase, ui) {
    ctx.save();
    if (world.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawSky(ctx, world.time);
    this.drawStars(ctx, world.time);
    this.drawHills(ctx);
    this.drawPickups(ctx, world);
    this.drawShards(ctx, world);
    this.drawOrbs(ctx, world);
    this.drawPlayer(ctx, world);
    this.drawParticles(ctx, world);
    this.drawPopups(ctx, world);
    ctx.restore();
    this.drawHud(ctx, world, phase, ui);
    if (world.flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 90, ${world.flash * 0.28})`;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    }
    if (phase === 'title') this.drawTitle(ctx, ui);
    if (phase === 'paused') this.drawPaused(ctx);
    if (phase === 'over') this.drawGameOver(ctx, world, ui);
  }

  drawSky(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    // Two slow nebula glows, painted from gradients, never from images.
    const neb = (x, y, r, color) => {
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, color);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = rg;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.globalAlpha = 1;
    };
    neb(240 + Math.sin(t * 0.05) * 20, 190, 320, 'rgba(127, 231, 210, 0.20)', 0.5);
    neb(1080, 420, 360, 'rgba(255, 143, 176, 0.16)', 0.55);
    // The low moon the moth flies home to.
    ctx.save();
    ctx.shadowColor = '#ffe9a8';
    ctx.shadowBlur = 42;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(1120, 118, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawStars(ctx, t) {
    for (const s of this.stars) {
      const a = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + s.tw));
      ctx.globalAlpha = a * (0.5 + s.layer * 0.2);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawHills(ctx) {
    ctx.fillStyle = '#0d0f2c';
    ctx.beginPath();
    ctx.moveTo(0, STAGE_H);
    ctx.lineTo(0, 640);
    ctx.quadraticCurveTo(320, 590, 640, 648);
    ctx.quadraticCurveTo(960, 700, 1280, 622);
    ctx.lineTo(1280, STAGE_H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#111338';
    ctx.beginPath();
    ctx.moveTo(0, STAGE_H);
    ctx.lineTo(0, 676);
    ctx.quadraticCurveTo(420, 640, 820, 682);
    ctx.quadraticCurveTo(1080, 706, 1280, 668);
    ctx.lineTo(1280, STAGE_H);
    ctx.closePath();
    ctx.fill();
  }

  drawShards(ctx, world) {
    for (const s of world.shards) {
      ctx.save();
      ctx.shadowColor = s.big ? '#ff9d5c' : '#ffd76a';
      ctx.shadowBlur = s.big ? 22 : 14;
      diamond(ctx, s.x, s.y, s.size, s.rot);
      ctx.fillStyle = s.big ? '#ffb35c' : '#ffd76a';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff6d8';
      diamond(ctx, s.x, s.y, s.size * 0.42, s.rot);
      ctx.fill();
      ctx.restore();
    }
  }

  drawOrbs(ctx, world) {
    for (const o of world.orbs) {
      const breathe = 1 + Math.sin(o.pulse) * 0.07;
      const r = o.r * breathe;
      ctx.save();
      ctx.shadowColor = PALETTE.voidRim;
      ctx.shadowBlur = 18;
      ctx.fillStyle = PALETTE.voidCore;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = PALETTE.voidRim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
      ctx.stroke();
      // Spikes around the rim make the threat readable at a glance.
      ctx.strokeStyle = 'rgba(255, 77, 109, 0.85)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * Math.PI * 2 + o.pulse * 0.4;
        ctx.beginPath();
        ctx.moveTo(o.x + Math.cos(a) * r * 0.85, o.y + Math.sin(a) * r * 0.85);
        ctx.lineTo(o.x + Math.cos(a) * (r + 9), o.y + Math.sin(a) * (r + 9));
        ctx.stroke();
      }
      ctx.fillStyle = '#ff8fb0';
      ctx.beginPath();
      ctx.arc(o.x, o.y, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      if (o.chaser) {
        ctx.fillStyle = '#ff4d6d';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', o.x, o.y - r - 8);
      }
      ctx.restore();
    }
  }

  drawPickups(ctx, world) {
    for (const k of world.pickups) {
      const y = k.y + Math.sin(k.bob) * 4;
      ctx.save();
      ctx.shadowBlur = 16;
      ctx.shadowColor = '#ffffff';
      ctx.fillStyle = 'rgba(10, 12, 38, 0.85)';
      ctx.beginPath();
      ctx.arc(k.x, y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#e8ecff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(k.x, y, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const glyph = { shield: 'A', magnet: 'M', heart: '♥', slow: 'S' }[k.kind] ?? '?';
      if (k.kind === 'heart') {
        heart(ctx, k.x, y, 22, '#ff8fb0');
      } else {
        ctx.fillText(glyph, k.x, y + 1);
      }
      ctx.restore();
    }
    ctx.textBaseline = 'alphabetic';
  }

  drawPlayer(ctx, world) {
    const p = world.player;
    if (p.invuln > 0 && Math.floor(world.time * 14) % 2 === 0) return; // blink while invulnerable
    ctx.save();
    ctx.translate(p.x, p.y);
    const flap = Math.sin(p.wing) * 0.5;
    ctx.shadowColor = PALETTE.mothGlow;
    ctx.shadowBlur = 26;
    // Wings: two ellipses that flap; the body is a warm lantern.
    ctx.fillStyle = PALETTE.mothWing;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * (0.35 + flap * 0.35));
      ctx.beginPath();
      ctx.ellipse(side * 16, -6, 20, 10 + flap * 4, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(0, 2, 11, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a2140';
    ctx.beginPath();
    ctx.arc(-4, -2, 2.2, 0, Math.PI * 2);
    ctx.arc(4, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Antennae.
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -12);
    ctx.quadraticCurveTo(-10, -24, -14, -26);
    ctx.moveTo(4, -12);
    ctx.quadraticCurveTo(10, -24, 14, -26);
    ctx.stroke();
    ctx.restore();
    if (p.shield > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(127, 231, 210, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Trail of light behind the moth.
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(p.x - p.vx * 0.03, p.y - p.vy * 0.03 + 14, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawParticles(ctx, world) {
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(ctx, world) {
    ctx.textAlign = 'center';
    for (const pp of world.popups) {
      ctx.globalAlpha = Math.min(1, pp.life);
      ctx.font = `bold ${pp.size}px system-ui, sans-serif`;
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, world, phase, ui) {
    // Top bar: lives left, score centre, wave right — the arcade contract.
    ctx.save();
    ctx.fillStyle = 'rgba(7, 8, 24, 0.55)';
    ctx.fillRect(0, 0, STAGE_W, 64);
    ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
    ctx.fillRect(0, 64, STAGE_W, 2);

    // Lives, top-left, as hearts.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('LIVES', 24, 24);
    for (let i = 0; i < world.lives; i += 1) {
      heart(ctx, 88 + i * 30, 24, 24, '#ff8fb0');
    }
    if (world.player.shield > 0) {
      ctx.fillStyle = '#7fe7d2';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`SHIELD ${Math.ceil(world.player.shield)}s`, 24, 48);
    }

    // Score, top-centre, big.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('SCORE', STAGE_W / 2, 18);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), STAGE_W / 2, 46);

    // Wave, top-right, with the combo meter beneath it.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('WAVE', STAGE_W - 24, 18);
    ctx.fillStyle = '#e8ecff';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText(String(world.wave), STAGE_W - 24, 46);
    const mult = comboMultiplier(world.combo);
    if (world.combo >= 2) {
      ctx.fillStyle = mult >= 3 ? '#ff9d5c' : '#7fe7d2';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(`COMBO x${mult}  (${world.combo})`, STAGE_W - 24, 62);
    }

    // Active-effect timers, under the lives.
    let ey = 48;
    if (world.player.magnet > 0) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`MAGNET ${Math.ceil(world.player.magnet)}s`, 24, ey);
      ey += 18;
    }
    if (world.player.slow > 0) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8fd8ff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`STILL AIR ${Math.ceil(world.player.slow)}s`, 24, ey);
    }

    // Wave banner, centre screen, fading.
    if (world.banner.t > 0 && phase === 'playing') {
      ctx.globalAlpha = Math.min(1, world.banner.t);
      ctx.textAlign = 'center';
      ctx.font = '800 40px system-ui, sans-serif';
      ctx.fillStyle = '#ffd76a';
      ctx.shadowColor = '#ffd76a';
      ctx.shadowBlur = 24;
      ctx.fillText(world.banner.text, STAGE_W / 2, 190);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }

    // Best score, bottom-right, quiet.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(154, 163, 199, 0.8)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`BEST ${ui.best}`, STAGE_W - 18, STAGE_H - 16);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  card(ctx, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 8, 24, 0.82)';
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  drawTitle(ctx, ui) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 8, 24, 0.45)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    this.card(ctx, 300, 130, 680, 430);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.fillText('LUMEN DRIFT', STAGE_W / 2, 220);
    ctx.fillStyle = '#8fd8ff';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('a lantern-moth arcade harvest', STAGE_W / 2, 256);
    ctx.fillStyle = '#e8ecff';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Catch the falling embers. Dodge the void orbs.', STAGE_W / 2, 312);
    ctx.fillText('Graze an orb for +25. Catch an ember beside one for double.', STAGE_W / 2, 340);
    ctx.fillText('Every 12 combo, a gift drifts down: shield, magnet, heart, still air.', STAGE_W / 2, 368);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '800 22px system-ui, sans-serif';
    const blink = Math.floor(performance.now() / 500) % 2 === 0;
    if (blink || ui.shot) ctx.fillText('CLICK OR PRESS ENTER TO FLY', STAGE_W / 2, 430);
    ctx.fillStyle = '#9aa3c7';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Mouse or WASD / arrows to move  ·  P pause  ·  M sound', STAGE_W / 2, 470);
    ctx.fillText(`BEST ${ui.best}`, STAGE_W / 2, 502);
    ctx.restore();
  }

  drawPaused(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 8, 24, 0.6)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8ecff';
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', STAGE_W / 2, STAGE_H / 2 - 8);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#9aa3c7';
    ctx.fillText('Press P to keep flying', STAGE_W / 2, STAGE_H / 2 + 30);
    ctx.restore();
  }

  drawGameOver(ctx, world, ui) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 8, 24, 0.55)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    this.card(ctx, 330, 120, 620, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff8fb0';
    ctx.font = '800 52px system-ui, sans-serif';
    ctx.fillText('THE LIGHT FADES', STAGE_W / 2, 196);
    ctx.fillStyle = '#9aa3c7';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', STAGE_W / 2, 248);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.fillText(String(world.score), STAGE_W / 2, 312);
    ctx.fillStyle = '#e8ecff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(`Wave ${world.wave}  ·  Best combo ${world.bestCombo}  ·  Embers ${world.stats.collected}`, STAGE_W / 2, 356);
    ctx.fillText(`Grazes ${world.stats.grazed}  ·  Daring catches ${world.stats.daring}`, STAGE_W / 2, 386);
    if (ui.newBest) {
      ctx.fillStyle = '#7fe7d2';
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.fillText('NEW BEST!', STAGE_W / 2, 428);
    } else {
      ctx.fillStyle = '#9aa3c7';
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillText(`Best ${ui.best}`, STAGE_W / 2, 428);
    }
    ctx.fillStyle = '#ffd76a';
    ctx.font = '800 21px system-ui, sans-serif';
    const blink = Math.floor(performance.now() / 500) % 2 === 0;
    if (blink || ui.shot) ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', STAGE_W / 2, 486);
    ctx.fillStyle = '#9aa3c7';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('The fall goes on without you — until you return.', STAGE_W / 2, 528);
    ctx.restore();
  }
}
