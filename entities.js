// VOID FOUNDRY — the things that fly.
// One clear job: plain data + movement for the player, bullets, enemies,
// pickups, particles and floating score text. No rules live here; the
// world decides what happens when two of them meet.

import { VIEW_W, VIEW_H, PLAY_TOP, PLAY_FLOOR, PLAYER_RADIUS, PLAYER_SPEED, PLAYER_HOME_Y } from './config.js';

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = VIEW_W / 2;
    this.y = PLAYER_HOME_Y;
    this.radius = PLAYER_RADIUS;
    this.invuln = 0; // seconds of post-hit grace
    this.fireTimer = 0;
    this.spreadTimer = 0; // triple-shot power-up, seconds left
    this.rapidTimer = 0; // rapid-fire power-up, seconds left
    this.shield = false; // one free hit
    this.enginePhase = 0;
    this.alive = true;
  }

  get hasSpread() {
    return this.spreadTimer > 0;
  }

  get hasRapid() {
    return this.rapidTimer > 0;
  }

  move(dt, input, bounds) {
    if (!this.alive) return;
    // Mouse steers: the ship glides toward the pointer. Keys steer too,
    // and whichever moved last wins the frame — both answer at once.
    if (input.mouseX !== null && input.mouseY !== null) {
      const tx = input.mouseX;
      const ty = Math.max(PLAY_TOP + 60, Math.min(PLAY_FLOOR - 10, input.mouseY));
      const dx = tx - this.x;
      const dy = ty - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const step = Math.min(dist, PLAYER_SPEED * 1.6 * dt);
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
      }
    }
    const mx = input.moveX;
    const my = input.moveY;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my) || 1;
      this.x += (mx / len) * PLAYER_SPEED * dt;
      this.y += (my / len) * PLAYER_SPEED * dt;
    }
    this.x = Math.max(bounds.left, Math.min(bounds.right, this.x));
    this.y = Math.max(PLAY_TOP + 40, Math.min(PLAY_FLOOR - 8, this.y));
    if (this.invuln > 0) this.invuln -= dt;
    if (this.spreadTimer > 0) this.spreadTimer -= dt;
    if (this.rapidTimer > 0) this.rapidTimer -= dt;
    this.enginePhase += dt * 30;
  }
}

export class Bullet {
  constructor(x, y, vx, vy, friendly) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.friendly = friendly;
    this.radius = friendly ? 4 : 6;
    this.dead = false;
  }

  step(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y < PLAY_TOP - 30 || this.y > VIEW_H + 20 || this.x < -20 || this.x > VIEW_W + 20) {
      this.dead = true;
    }
  }
}

export class Enemy {
  constructor(kind, x, y, hp, speed, score) {
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.hp = hp;
    this.maxHp = hp;
    this.speed = speed;
    this.score = score;
    this.radius = kind === 'mini' ? 12 : kind === 'splitter' ? 26 : 22;
    this.t = Math.random() * Math.PI * 2; // wobble phase
    this.vx = 0;
    this.vy = speed;
    this.flash = 0; // white flash on hit, seconds
    this.fireTimer = 1.2 + Math.random() * 1.5;
    this.dead = false;
  }

  step(dt, playerX, playerY) {
    this.t += dt;
    if (this.flash > 0) this.flash -= dt;
    switch (this.kind) {
      case 'weaver': {
        this.vx = Math.sin(this.t * 2.4) * 170;
        this.x += this.vx * dt;
        this.y += this.speed * 0.7 * dt;
        break;
      }
      case 'kamikaze': {
        // Locks onto the player and dives, telegraphing with a faster blink.
        const dx = playerX - this.x;
        const dy = playerY - this.y;
        const d = Math.hypot(dx, dy) || 1;
        this.x += (dx / d) * this.speed * 1.9 * dt;
        this.y += (dy / d) * this.speed * 1.9 * dt;
        break;
      }
      case 'gunner': {
        this.y += this.speed * 0.45 * dt;
        if (this.y > 240) this.vy = 0;
        break;
      }
      default: {
        this.y += this.speed * dt;
        break;
      }
    }
    if (this.x < 24) this.x = 24;
    if (this.x > VIEW_W - 24) this.x = VIEW_W - 24;
    if (this.y > PLAY_FLOOR + 60) this.dead = true; // slipped past the line
  }
}

export class Pickup {
  // kind: 'spread' (triple shot), 'rapid' (fast fire), 'hull' (+1 life),
  // 'shield' (one free hit).
  constructor(kind, x, y) {
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.radius = 15;
    this.t = 0;
    this.dead = false;
  }

  step(dt) {
    this.t += dt;
    this.y += 95 * dt;
    if (this.y > PLAY_FLOOR + 30) this.dead = true;
  }
}

export class Particle {
  constructor(x, y, vx, vy, life, size, color) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
    this.dead = false;
  }

  step(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.985;
    this.vy *= 0.985;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }
}

export class Floater {
  // Floating score text that rises and fades where a kill happened.
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 1.1;
    this.dead = false;
  }

  step(dt) {
    this.y -= 46 * dt;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }
}

export function burst(particles, rng, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const v = speed * (0.35 + rng() * 0.65);
    particles.push(
      new Particle(
        x,
        y,
        Math.cos(a) * v,
        Math.sin(a) * v,
        0.4 + rng() * 0.5,
        2 + rng() * 3.5,
        color,
      ),
    );
  }
}
