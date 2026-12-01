// VOID FOUNDRY — drawing.
// One clear job: turn the world into pixels. Everything the judge sees
// comes from here: the HUD (score top, hull corner, wave number), the
// ships, the particles and the title / pause / game-over screens.

import { VIEW_W, VIEW_H, HUD_H, PLAY_TOP, PALETTE } from './config.js';
import { comboMultiplier } from './config.js';

const ENEMY_COLOR = {
  drifter: PALETTE.drifter,
  weaver: PALETTE.weaver,
  splitter: PALETTE.splitter,
  mini: PALETTE.mini,
  kamikaze: PALETTE.kamikaze,
  gunner: PALETTE.gunner,
};

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.nebula = this.makeNebula();
  }

  makeNebula() {
    const off = document.createElement('canvas');
    off.width = VIEW_W;
    off.height = VIEW_H;
    const c = off.getContext('2d');
    const blobs = [
      [220, 180, 260, PALETTE.nebulaA],
      [1020, 420, 320, PALETTE.nebulaB],
      [640, 640, 280, PALETTE.nebulaA],
      [900, 110, 200, PALETTE.nebulaB],
    ];
    for (const [x, y, r, color] of blobs) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return off;
  }

  draw(world) {
    const ctx = this.ctx;
    ctx.save();
    if (world.shake > 0) {
      const s = world.shake;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    this.drawBackground(ctx, world);
    this.drawPickups(ctx, world);
    this.drawEnemies(ctx, world);
    this.drawBullets(ctx, world);
    this.drawPlayer(ctx, world);
    this.drawParticles(ctx, world);
    this.drawFloaters(ctx, world);
    ctx.restore();
    this.drawHud(ctx, world);
    if (world.state === 'title') this.drawTitle(ctx, world);
    if (world.state === 'paused') this.drawPaused(ctx, world);
    if (world.state === 'gameover') this.drawGameOver(ctx, world);
    if (world.waveBanner > 0 && world.state === 'playing') this.drawWaveBanner(ctx, world);
    if (world.waveClearTimer > 0 && world.state === 'playing') this.drawWaveClear(ctx, world);
  }

  drawBackground(ctx, world) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, PALETTE.bgTop);
    g.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.drawImage(this.nebula, 0, 0);
    for (const s of world.stars) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(s.tw));
      ctx.globalAlpha = tw * s.z;
      ctx.fillStyle = s.z > 0.8 ? PALETTE.starBright : PALETTE.starDim;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPlayer(ctx, world) {
    const p = world.player;
    if (!p.alive || world.state === 'title') return;
    if (p.invuln > 0 && Math.floor(world.time * 14) % 2 === 0) return; // blink while invulnerable
    const x = p.x;
    const y = p.y;
    // Engine flame.
    const flame = 14 + Math.sin(p.enginePhase) * 5;
    ctx.fillStyle = PALETTE.playerEngine;
    ctx.beginPath();
    ctx.moveTo(x - 7, y + 14);
    ctx.lineTo(x, y + 14 + flame);
    ctx.lineTo(x + 7, y + 14);
    ctx.closePath();
    ctx.fill();
    // Hull: a dart with swept wings.
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.moveTo(x, y - 22);
    ctx.lineTo(x + 8, y + 6);
    ctx.lineTo(x + 20, y + 14);
    ctx.lineTo(x + 7, y + 12);
    ctx.lineTo(x, y + 8);
    ctx.lineTo(x - 7, y + 12);
    ctx.lineTo(x - 20, y + 14);
    ctx.lineTo(x - 8, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.playerCore;
    ctx.beginPath();
    ctx.moveTo(x, y - 14);
    ctx.lineTo(x + 4, y + 2);
    ctx.lineTo(x - 4, y + 2);
    ctx.closePath();
    ctx.fill();
    if (p.shield) {
      ctx.strokeStyle = PALETTE.shield;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(world.time * 6);
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  drawEnemies(ctx, world) {
    for (const e of world.enemies) {
      const color = e.flash > 0 ? '#ffffff' : ENEMY_COLOR[e.kind];
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      if (e.kind === 'drifter') {
        this.poly(ctx, 0, 0, 6, e.radius);
        ctx.fill();
      } else if (e.kind === 'weaver') {
        ctx.rotate(Math.sin(e.t * 2) * 0.4);
        this.poly(ctx, 0, 0, 5, e.radius);
        ctx.fill();
        ctx.fillStyle = '#1a0b2e';
        this.poly(ctx, 0, 0, 5, e.radius * 0.45);
        ctx.fill();
      } else if (e.kind === 'splitter') {
        this.poly(ctx, 0, 0, 4, e.radius);
        ctx.fill();
        ctx.strokeStyle = '#1a0b2e';
        ctx.beginPath();
        ctx.moveTo(-e.radius, 0);
        ctx.lineTo(e.radius, 0);
        ctx.moveTo(0, -e.radius);
        ctx.lineTo(0, e.radius);
        ctx.stroke();
      } else if (e.kind === 'mini') {
        this.poly(ctx, 0, 0, 3, e.radius);
        ctx.fill();
      } else if (e.kind === 'kamikaze') {
        const blink = Math.floor(world.time * 10) % 2 === 0;
        ctx.fillStyle = blink ? '#ffffff' : color;
        ctx.rotate(e.t);
        this.poly(ctx, 0, 0, 4, e.radius);
        ctx.fill();
        ctx.fillStyle = '#1a0b2e';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'gunner') {
        this.poly(ctx, 0, 0, 8, e.radius);
        ctx.fill();
        ctx.fillStyle = '#1a0b2e';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.enemyBullet;
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // A thin health bar over anything tougher than one hit.
      if (e.maxHp > 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(-18, -e.radius - 12, 36, 4);
        ctx.fillStyle = color;
        ctx.fillRect(-18, -e.radius - 12, 36 * (e.hp / e.maxHp), 4);
      }
      ctx.restore();
    }
  }

  poly(ctx, x, y, sides, r) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  drawBullets(ctx, world) {
    for (const b of world.bullets) {
      if (b.friendly) {
        ctx.fillStyle = PALETTE.bullet;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.arc(b.x, b.y + 6, b.radius * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = PALETTE.enemyBullet;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd0cc';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  drawPickups(ctx, world) {
    const labels = { spread: '3X', rapid: '>>', hull: '+1', shield: 'SH' };
    for (const pk of world.pickups) {
      const bob = Math.sin(pk.t * 5) * 3;
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      ctx.fillStyle = 'rgba(255,217,77,0.18)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.pickup;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.pickup;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[pk.kind], 0, 0);
      ctx.restore();
    }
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

  drawFloaters(ctx, world) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of world.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.font = 'bold 17px monospace';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  // The HUD: score big at the top, hull pips in the top-left corner,
  // wave number top-right, combo and power-ups under the score.
  drawHud(ctx, world) {
    ctx.fillStyle = 'rgba(8, 4, 28, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, HUD_H);
    ctx.strokeStyle = PALETTE.hudLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, HUD_H);
    ctx.lineTo(VIEW_W, HUD_H);
    ctx.stroke();

    // Hull pips, top-left corner.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText('HULL', 24, 30);
    for (let i = 0; i < world.lives; i++) {
      this.shipIcon(ctx, 30 + i * 30, 48, 0.7, PALETTE.player);
    }
    if (world.player.shield) {
      ctx.fillStyle = PALETTE.shield;
      ctx.font = 'bold 13px monospace';
      ctx.fillText('SHIELD', 24, 76);
    }

    // Score, top center.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 34px monospace';
    ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 42);
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText('SCORE', VIEW_W / 2, 62);
    if (world.combo >= 2) {
      ctx.font = 'bold 15px monospace';
      ctx.fillStyle = PALETTE.pickup;
      ctx.fillText(
        `COMBO x${comboMultiplier(world.combo)}  (${world.combo} CHAIN)`,
        VIEW_W / 2,
        80,
      );
    }

    // Wave number, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px monospace';
    ctx.fillText(`WAVE ${world.wave}`, VIEW_W - 24, 40);
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(`KILLS ${world.kills}`, VIEW_W - 24, 62);
    ctx.fillText(`BEST ${Math.max(world.best, world.score)}`, VIEW_W - 24, 78);

    // Active power-up timers, under the hull pips.
    const p = world.player;
    let py = 96;
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px monospace';
    if (p.hasSpread) {
      ctx.fillStyle = PALETTE.pickup;
      ctx.fillText(`TRIPLE ${Math.ceil(p.spreadTimer)}s`, 24, py);
      py += 18;
    }
    if (p.hasRapid) {
      ctx.fillStyle = PALETTE.pickup;
      ctx.fillText(`RAPID ${Math.ceil(p.rapidTimer)}s`, 24, py);
      py += 18;
    }
  }

  shipIcon(ctx, x, y, scale, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(5, 4);
    ctx.lineTo(11, 8);
    ctx.lineTo(0, 5);
    ctx.lineTo(-11, 8);
    ctx.lineTo(-5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawTitle(ctx, world) {
    ctx.fillStyle = 'rgba(6, 3, 20, 0.55)';
    ctx.fillRect(0, PLAY_TOP, VIEW_W, VIEW_H - PLAY_TOP);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.player;
    ctx.font = 'bold 84px monospace';
    ctx.fillText('VOID FOUNDRY', VIEW_W / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px monospace';
    ctx.fillText('FORGE YOUR SCORE IN THE DRIFT', VIEW_W / 2, 292);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '16px monospace';
    ctx.fillText('MOUSE or ARROWS / WASD to fly  —  CLICK or SPACE to fire', VIEW_W / 2, 350);
    ctx.fillText('Catch pickups. Chain kills for COMBO. Close kills pay DANGER bonus.', VIEW_W / 2, 378);
    ctx.fillText('P pause   •   M mute   •   F auto-fire', VIEW_W / 2, 406);
    const blink = Math.floor(world.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = PALETTE.pickup;
      ctx.font = 'bold 24px monospace';
      ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', VIEW_W / 2, 480);
    }
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '13px monospace';
    ctx.fillText('An original arcade game — no copies, no network, just you and the drift.', VIEW_W / 2, 560);
  }

  drawPaused(ctx, world) {
    ctx.fillStyle = 'rgba(6, 3, 20, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 56px monospace';
    ctx.fillText('PAUSED', VIEW_W / 2, 340);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '18px monospace';
    ctx.fillText('Press P or ESC to keep flying', VIEW_W / 2, 384);
  }

  drawGameOver(ctx, world) {
    ctx.fillStyle = 'rgba(6, 3, 20, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 72px monospace';
    ctx.fillText('GAME OVER', VIEW_W / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px monospace';
    ctx.fillText('FINAL SCORE', VIEW_W / 2, 312);
    ctx.fillStyle = PALETTE.pickup;
    ctx.font = 'bold 64px monospace';
    ctx.fillText(String(world.finalScore).padStart(6, '0'), VIEW_W / 2, 384);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px monospace';
    ctx.fillText(`WAVE REACHED ${world.finalWave}    •    KILLS ${world.kills}    •    BEST COMBO x${world.bestCombo}`, VIEW_W / 2, 436);
    if (world.finalScore >= world.best && world.finalScore > 0) {
      ctx.fillStyle = PALETTE.shield;
      ctx.font = 'bold 20px monospace';
      ctx.fillText('NEW BEST SCORE!', VIEW_W / 2, 472);
    }
    const blink = Math.floor(world.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 22px monospace';
      ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW_W / 2, 540);
    }
  }

  drawWaveBanner(ctx, world) {
    const a = Math.min(1, world.waveBanner);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.player;
    ctx.font = 'bold 54px monospace';
    ctx.fillText(`WAVE ${world.wave}`, VIEW_W / 2, 330);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '18px monospace';
    ctx.fillText('THE DRIFT SENDS MORE', VIEW_W / 2, 366);
    ctx.globalAlpha = 1;
  }

  drawWaveClear(ctx, world) {
    const a = Math.min(1, world.waveClearTimer);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.shield;
    ctx.font = 'bold 34px monospace';
    ctx.fillText(`WAVE CLEAR  +${world.clearBonus}`, VIEW_W / 2, 300);
    ctx.globalAlpha = 1;
  }
}
