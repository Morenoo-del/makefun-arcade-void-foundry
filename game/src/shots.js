// VOID FOUNDRY — deterministic screenshot states.
// One clear job: build a fixed, seeded world for each screenshot the
// entry ships. These are real renders of the game's own code: the same
// update and draw path as live play, frozen at a chosen moment with a
// fixed seed, so the screenshots are reproducible.

import { VIEW_W, PLAY_TOP, ENEMY_SCORE } from './config.js';
import { Enemy, Bullet, Pickup, Floater, burst } from './entities.js';
import { mulberry32, range } from './random.js';
import { ENEMY_HP } from './world.js';

function seedWorld(world, seed) {
  world.rng = mulberry32(seed);
  world.bullets = [];
  world.enemies = [];
  world.pickups = [];
  world.particles = [];
  world.floaters = [];
}

// A busy mid-wave frame: the ship firing, three enemy kinds on screen,
// a pickup drifting down, a combo running. This is the cover shot.
export function buildActionShot(world) {
  seedWorld(world, 7);
  world.state = 'playing';
  world.score = 2450;
  world.lives = 3;
  world.wave = 3;
  world.kills = 18;
  world.combo = 7;
  world.comboTimer = 2.4;
  world.bestCombo = 7;
  world.player.reset();
  world.player.x = 640;
  world.player.y = 580;
  world.player.spreadTimer = 6;
  const kinds = [
    ['drifter', 300, 220, 1],
    ['drifter', 700, 180, 1],
    ['weaver', 480, 260, 2],
    ['weaver', 880, 300, 2],
    ['splitter', 640, 150, 3],
    ['kamikaze', 980, 200, 1],
    ['drifter', 180, 320, 1],
  ];
  for (const [kind, x, y, hp] of kinds) {
    const e = new Enemy(kind, x, y, hp, 90, ENEMY_SCORE[kind]);
    e.t = 1.3;
    world.enemies.push(e);
  }
  world.bullets.push(new Bullet(640, 540, 0, -760, true));
  world.bullets.push(new Bullet(620, 520, -140, -700, true));
  world.bullets.push(new Bullet(660, 520, 140, -700, true));
  world.bullets.push(new Bullet(640, 460, 0, -760, true));
  world.bullets.push(new Bullet(880, 330, -60, 260, false));
  world.pickups.push(new Pickup('shield', 420, 420));
  world.floaters.push(new Floater(830, 140, '+300 DANGER!', '#ffd94d'));
  world.floaters.push(new Floater(480, 240, '+150', '#f2f0ff'));
  burst(world.particles, world.rng, 700, 180, '#ff7a3d', 10, 200);
  burst(world.particles, world.rng, 300, 220, '#37e6ff', 6, 140);
  world.waveBanner = 0;
  world.waveClearTimer = 0;
}

// The title screen, with the starfield and the launch prompt.
export function buildTitleShot(world) {
  seedWorld(world, 21);
  world.state = 'title';
  world.score = 0;
  world.lives = 3;
  world.wave = 1;
  world.kills = 0;
  world.combo = 0;
  world.best = 5280;
  world.time = 1.0; // blink phase: the launch prompt shows
}

// A wave-clear frame: the bonus banner over a quiet field.
export function buildWaveClearShot(world) {
  seedWorld(world, 42);
  world.state = 'playing';
  world.score = 4100;
  world.lives = 2;
  world.wave = 4;
  world.kills = 31;
  world.combo = 0;
  world.bestCombo = 9;
  world.clearBonus = 1050;
  world.waveClearTimer = 1.6;
  world.waveBanner = 0;
  world.player.reset();
  world.player.x = 640;
  world.player.y = 580;
  world.player.shield = true;
  world.pickups.push(new Pickup('rapid', 760, 380));
  burst(world.particles, world.rng, 640, 500, '#5cf2b8', 12, 180);
}

// The game-over screen with a final score, wave reached and best combo.
export function buildGameOverShot(world) {
  seedWorld(world, 99);
  world.state = 'gameover';
  world.score = 5280;
  world.finalScore = 5280;
  world.finalWave = 5;
  world.wave = 5;
  world.kills = 47;
  world.bestCombo = 11;
  world.best = 5280;
  world.lives = 0;
  world.time = 1.0;
  world.overAt = 0;
  world.player.alive = false;
  world.player.x = 640;
  world.player.y = 580;
  burst(world.particles, world.rng, 640, 580, '#37e6ff', 24, 320);
  burst(world.particles, world.rng, 640, 580, '#ff5a4e', 12, 200);
}

export const SHOT_BUILDERS = {
  action: buildActionShot,
  title: buildTitleShot,
  waveclear: buildWaveClearShot,
  gameover: buildGameOverShot,
};

// A headless self-test: drive the world with scripted input for a fixed
// number of frames and report what happened. main.js runs it when the
// page loads with ?selftest=1 and writes the report into the document,
// so a headless browser run can prove the game plays without a human.
export function runSelfTest(world, input) {
  const report = { frames: 0, score: 0, kills: 0, state: '', errors: [] };
  try {
    world.startGame();
    // Hold fire and wiggle the ship for 600 frames (~10s at 60fps).
    for (let i = 0; i < 600; i++) {
      input.keys.add('Space');
      if (i % 120 < 60) input.keys.add('KeyA');
      else input.keys.add('KeyD');
      if (i % 120 === 60) input.keys.delete('KeyA');
      if (i % 120 === 0) input.keys.delete('KeyD');
      world.update(1 / 60, input);
      input.endFrame();
      if (world.state === 'gameover') break;
    }
    report.frames = 600;
    report.score = world.score;
    report.kills = world.kills;
    report.state = world.state;
    report.wave = world.wave;
    report.lives = world.lives;
    report.enemiesLeft = world.enemies.length;
    report.bullets = world.bullets.length;
  } catch (err) {
    report.errors.push(String(err && err.message ? err.message : err));
  }
  return report;
}
