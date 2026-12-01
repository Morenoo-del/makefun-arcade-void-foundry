// VOID FOUNDRY — the rules.
// One clear job: the state machine (title / playing / paused / game over),
// wave spawning, collisions and scoring. It owns the score, the lives
// and the wave number the HUD shows.

import {
  VIEW_W,
  VIEW_H,
  PLAY_TOP,
  PLAY_FLOOR,
  PLAYER_LIVES,
  PLAYER_MAX_LIVES,
  PLAYER_FIRE_INTERVAL,
  PLAYER_RAPID_INTERVAL,
  PLAYER_BULLET_SPEED,
  ENEMY_BULLET_SPEED,
  COMBO_WINDOW,
  DANGER_RANGE,
  DANGER_BONUS,
  ENEMY_SCORE,
  waveComp,
  waveClearBonus,
  comboMultiplier,
} from './config.js';
import { Player, Bullet, Enemy, Pickup, Particle, Floater, burst } from './entities.js';
import { mulberry32, pickWeighted, range, chance } from './random.js';

export const ENEMY_HP = {
  drifter: 1,
  weaver: 2,
  splitter: 3,
  mini: 1,
  kamikaze: 1,
  gunner: 3,
};

const ENEMY_SPEED = {
  drifter: 95,
  weaver: 110,
  splitter: 70,
  mini: 170,
  kamikaze: 120,
  gunner: 60,
};

export class World {
  constructor(sound) {
    this.sound = sound;
    this.state = 'title'; // title | playing | paused | gameover
    this.rng = mulberry32((Math.random() * 0xffffffff) >>> 0);
    this.player = new Player();
    this.bullets = [];
    this.enemies = [];
    this.pickups = [];
    this.particles = [];
    this.floaters = [];
    this.stars = this.makeStars();
    this.score = 0;
    this.best = 0;
    this.lives = PLAYER_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.shake = 0;
    this.time = 0;
    this.waveBanner = 0; // seconds the "WAVE N" banner shows
    this.waveClearTimer = 0; // seconds the clear bonus shows
    this.clearBonus = 0;
    this.spawnTimer = 0;
    this.toSpawn = 0;
    this.spawnDeck = [];
    this.finalScore = 0;
    this.finalWave = 0;
    this.overAt = 0;
    this.autoFire = false;
  }

  makeStars() {
    const stars = [];
    const rng = mulberry32(1337);
    for (let i = 0; i < 130; i++) {
      stars.push({
        x: rng() * VIEW_W,
        y: rng() * VIEW_H,
        z: 0.3 + rng() * 0.7, // depth: nearer stars drift faster
        r: 0.6 + rng() * 1.6,
        tw: rng() * Math.PI * 2,
      });
    }
    return stars;
  }

  startGame() {
    this.player.reset();
    this.bullets = [];
    this.enemies = [];
    this.pickups = [];
    this.particles = [];
    this.floaters = [];
    this.score = 0;
    this.lives = PLAYER_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.shake = 0;
    this.state = 'playing';
    this.beginWave(1);
    this.sound.unlock();
  }

  beginWave(n) {
    this.wave = n;
    const comp = waveComp(n);
    this.toSpawn = comp.count;
    this.spawnDeck = [];
    for (let i = 0; i < comp.count; i++) {
      this.spawnDeck.push(pickWeighted(this.rng, comp.mix));
    }
    this.spawnTimer = 0.6;
    this.waveBanner = 2.2;
  }

  spawnEnemy(kind) {
    const comp = waveComp(this.wave);
    const x = range(this.rng, 60, VIEW_W - 60);
    const y = PLAY_TOP + range(this.rng, -40, 10);
    const speed = ENEMY_SPEED[kind] * comp.speed * range(this.rng, 0.9, 1.15);
    this.enemies.push(new Enemy(kind, x, y, ENEMY_HP[kind], speed, ENEMY_SCORE[kind]));
  }

  update(dt, input) {
    this.time += dt;
    // The starfield always drifts, even on the title screen.
    for (const s of this.stars) {
      s.y += s.z * 14 * dt;
      s.tw += dt * 2;
      if (s.y > VIEW_H) {
        s.y = -4;
        s.x = this.rng() * VIEW_W;
      }
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.waveBanner > 0) this.waveBanner -= dt;
    if (this.waveClearTimer > 0) this.waveClearTimer -= dt;

    if (this.state === 'title') {
      if (input.confirmPressed) this.startGame();
      this.stepParticles(dt);
      return;
    }
    if (this.state === 'gameover') {
      if (input.confirmPressed && this.time - this.overAt > 0.9) this.startGame();
      this.stepParticles(dt);
      this.stepFloaters(dt);
      return;
    }
    if (this.state === 'paused') {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape')) this.state = 'playing';
      return;
    }

    // --- playing ---
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      this.state = 'paused';
      return;
    }
    if (input.wasPressed('KeyM')) this.sound.toggleMute();
    if (input.wasPressed('KeyF')) this.autoFire = !this.autoFire;

    this.player.move(dt, input, { left: 30, right: VIEW_W - 30 });
    this.player.fireTimer -= dt;
    if ((input.firing || this.autoFire) && this.player.fireTimer <= 0) {
      this.firePlayerBullets();
    }

    // Spawn the wave's deck on its timer.
    if (this.toSpawn > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const kind = this.spawnDeck.pop();
        this.spawnEnemy(kind);
        this.toSpawn--;
        this.spawnTimer = waveComp(this.wave).interval * range(this.rng, 0.7, 1.3);
      }
    }

    for (const e of this.enemies) {
      e.step(dt, this.player.x, this.player.y);
      if (e.kind === 'gunner' && e.y > PLAY_TOP + 60 && e.y < 320) {
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.fireTimer = 1.6 + this.rng() * 1.2;
          const dx = this.player.x - e.x;
          const dy = this.player.y - e.y;
          const d = Math.hypot(dx, dy) || 1;
          this.bullets.push(
            new Bullet(e.x, e.y + 14, (dx / d) * ENEMY_BULLET_SPEED, (dy / d) * ENEMY_BULLET_SPEED, false),
          );
        }
      }
    }

    for (const b of this.bullets) b.step(dt);
    for (const p of this.pickups) p.step(dt);
    this.stepParticles(dt);
    this.stepFloaters(dt);
    this.collide();

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Wave cleared: bonus, banner, next wave.
    if (this.toSpawn === 0 && this.enemies.length === 0 && this.state === 'playing') {
      this.clearBonus = waveClearBonus(this.wave, this.lives);
      this.score += this.clearBonus;
      this.waveClearTimer = 2.0;
      this.sound.waveClear();
      this.beginWave(this.wave + 1);
    }

    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.pickups = this.pickups.filter((p) => !p.dead);
    this.particles = this.particles.filter((p) => !p.dead);
    this.floaters = this.floaters.filter((f) => !f.dead);
  }

  stepParticles(dt) {
    for (const p of this.particles) p.step(dt);
    this.particles = this.particles.filter((p) => !p.dead);
  }

  stepFloaters(dt) {
    for (const f of this.floaters) f.step(dt);
    this.floaters = this.floaters.filter((f) => !f.dead);
  }

  firePlayerBullets() {
    const p = this.player;
    const interval = p.hasRapid ? PLAYER_RAPID_INTERVAL : PLAYER_FIRE_INTERVAL;
    p.fireTimer = interval;
    const bx = p.x;
    const by = p.y - 22;
    this.bullets.push(new Bullet(bx, by, 0, -PLAYER_BULLET_SPEED, true));
    if (p.hasSpread) {
      this.bullets.push(new Bullet(bx - 10, by + 4, -140, -PLAYER_BULLET_SPEED * 0.92, true));
      this.bullets.push(new Bullet(bx + 10, by + 4, 140, -PLAYER_BULLET_SPEED * 0.92, true));
    }
    this.sound.shoot();
    // A muzzle spark so every shot reads on screen.
    this.particles.push(new Particle(bx, by, 0, -60, 0.12, 3, '#aef4ff'));
  }

  collide() {
    const p = this.player;
    // Friendly bullets vs enemies.
    for (const b of this.bullets) {
      if (b.dead || !b.friendly) continue;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        const rr = e.radius + b.radius;
        if (dx * dx + dy * dy < rr * rr) {
          b.dead = true;
          e.hp -= 1;
          e.flash = 0.08;
          burst(this.particles, this.rng, b.x, b.y, '#aef4ff', 3, 120);
          if (e.hp <= 0) this.killEnemy(e);
          break;
        }
      }
    }
    if (!p.alive) return;
    // Enemies vs the player, and enemy bullets vs the player.
    for (const e of this.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const rr = e.radius + p.radius - 6;
      if (dx * dx + dy * dy < rr * rr) {
        this.killEnemy(e, true);
        this.hitPlayer(e.x, e.y);
      }
    }
    for (const b of this.bullets) {
      if (b.dead || b.friendly) continue;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const rr = p.radius + b.radius - 4;
      if (dx * dx + dy * dy < rr * rr) {
        b.dead = true;
        this.hitPlayer(b.x, b.y);
      }
    }
    // Pickups vs the player.
    for (const pk of this.pickups) {
      if (pk.dead) continue;
      const dx = pk.x - p.x;
      const dy = pk.y - p.y;
      const rr = pk.radius + p.radius;
      if (dx * dx + dy * dy < rr * rr) {
        pk.dead = true;
        this.applyPickup(pk);
      }
    }
  }

  killEnemy(e, rammed = false) {
    if (e.dead) return;
    e.dead = true;
    this.kills++;
    this.combo++;
    this.comboTimer = COMBO_WINDOW;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    // Score: base x combo multiplier, plus a risk bonus for a close kill.
    const dist = Math.hypot(e.x - this.player.x, e.y - this.player.y);
    const danger = !rammed && dist < DANGER_RANGE;
    let pts = e.score * comboMultiplier(this.combo);
    if (danger) pts = Math.round(pts * (1 + DANGER_BONUS));
    this.score += pts;
    const color = danger ? '#ffd94d' : '#f2f0ff';
    this.floaters.push(
      new Floater(e.x, e.y - 10, `+${pts}${danger ? ' DANGER!' : ''}`, color),
    );
    const colors = {
      drifter: '#ff7a3d',
      weaver: '#ff4fd8',
      splitter: '#ffc93d',
      mini: '#ffe98a',
      kamikaze: '#ff2e4d',
      gunner: '#b06bff',
    };
    burst(this.particles, this.rng, e.x, e.y, colors[e.kind] || '#ffffff', e.kind === 'splitter' ? 22 : 14, 260);
    this.sound.enemyDown();
    if (e.kind === 'splitter') {
      // A splitter breaks into two minis that scatter sideways.
      for (const dir of [-1, 1]) {
        const mini = new Enemy('mini', e.x + dir * 18, e.y, ENEMY_HP.mini, ENEMY_SPEED.mini, ENEMY_SCORE.mini);
        mini.vx = dir * 120;
        this.enemies.push(mini);
      }
    }
    // One pickup in eight kills, on average.
    if (chance(this.rng, 0.12)) {
      const kinds = ['spread', 'rapid', 'hull', 'shield'];
      const kind = kinds[Math.floor(this.rng() * kinds.length)];
      this.pickups.push(new Pickup(kind, e.x, e.y));
    }
  }

  applyPickup(pk) {
    const p = this.player;
    if (pk.kind === 'spread') p.spreadTimer = 10;
    if (pk.kind === 'rapid') p.rapidTimer = 10;
    if (pk.kind === 'shield') p.shield = true;
    if (pk.kind === 'hull' && this.lives < PLAYER_MAX_LIVES) this.lives++;
    const labels = {
      spread: 'TRIPLE SHOT!',
      rapid: 'RAPID FIRE!',
      hull: '+1 HULL!',
      shield: 'SHIELD UP!',
    };
    this.floaters.push(new Floater(p.x, p.y - 34, labels[pk.kind], '#ffd94d'));
    burst(this.particles, this.rng, pk.x, pk.y, '#ffd94d', 12, 180);
    this.sound.pickup();
  }

  hitPlayer(x, y) {
    const p = this.player;
    if (p.invuln > 0 || !p.alive) return;
    if (p.shield) {
      // The shield eats the hit and pops, with a clear flash.
      p.shield = false;
      p.invuln = 1.2;
      burst(this.particles, this.rng, p.x, p.y, '#5cf2b8', 18, 240);
      this.floaters.push(new Floater(p.x, p.y - 34, 'SHIELD DOWN!', '#5cf2b8'));
      this.sound.playerHit();
      return;
    }
    this.lives--;
    this.combo = 0;
    this.comboTimer = 0;
    this.shake = 12;
    burst(this.particles, this.rng, p.x, p.y, '#37e6ff', 26, 320);
    burst(this.particles, this.rng, p.x, p.y, '#ff5a4e', 14, 220);
    this.sound.playerHit();
    if (this.lives <= 0) {
      this.gameOver();
    } else {
      p.invuln = 2.0;
      p.spreadTimer = 0;
      p.rapidTimer = 0;
    }
  }

  gameOver() {
    this.player.alive = false;
    this.finalScore = this.score;
    this.finalWave = this.wave;
    this.overAt = this.time;
    if (this.score > this.best) this.best = this.score;
    this.state = 'gameover';
    this.sound.gameOver();
    burst(this.particles, this.rng, this.player.x, this.player.y, '#37e6ff', 40, 380);
  }
}
