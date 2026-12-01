// VOID FOUNDRY — tuning constants and palette.
// One clear job: every number the game balances on lives here, so the
// rest of the code can talk about ideas (speed, risk, reward) instead of
// magic literals.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The HUD band at the top; the playfield runs from PLAY_TOP to the floor.
export const HUD_H = 84;
export const PLAY_TOP = 96;
export const PLAY_FLOOR = 696;
export const PLAYER_HOME_Y = 624;

export const PLAYER_RADIUS = 17;
export const PLAYER_SPEED = 520; // px per second, keyboard
export const PLAYER_LIVES = 3;
export const PLAYER_MAX_LIVES = 4;
export const PLAYER_FIRE_INTERVAL = 0.125; // seconds between shots
export const PLAYER_RAPID_INTERVAL = 0.07;
export const PLAYER_BULLET_SPEED = 760;
export const BULLET_RADIUS = 4;

export const ENEMY_BULLET_SPEED = 260;
export const COMBO_WINDOW = 3.0; // seconds a kill chain stays alive
export const DANGER_RANGE = 150; // kills closer than this pay a risk bonus
export const DANGER_BONUS = 0.5; // +50% of the kill's base score

// Neon-on-ink palette. The player is cyan, the nearest threat is always
// hot orange or red, pickups are gold.
export const PALETTE = {
  bgTop: '#0a0620',
  bgBottom: '#160a2e',
  starDim: '#8f86c9',
  starBright: '#e8e4ff',
  nebulaA: '#3b1d6e',
  nebulaB: '#0e3a5c',
  player: '#37e6ff',
  playerCore: '#eafcff',
  playerEngine: '#ff9a3d',
  bullet: '#aef4ff',
  enemyBullet: '#ff5a4e',
  drifter: '#ff7a3d',
  weaver: '#ff4fd8',
  splitter: '#ffc93d',
  mini: '#ffe98a',
  kamikaze: '#ff2e4d',
  gunner: '#b06bff',
  pickup: '#ffd94d',
  shield: '#5cf2b8',
  text: '#f2f0ff',
  textDim: '#9d94d6',
  hudLine: '#3a2f7a',
  danger: '#ff3b30',
};

export const ENEMY_SCORE = {
  drifter: 100,
  weaver: 150,
  splitter: 200,
  mini: 50,
  kamikaze: 250,
  gunner: 300,
};

// What a wave is made of. Each wave unlocks one new trick, so the game
// teaches one rule at a time and the later waves mix everything.
// count: how many hulls spawn; interval: seconds between spawns;
// speed: multiplier on the base drift; mix: weights per enemy kind.
export function waveComp(wave) {
  const comp = {
    count: 6 + wave * 3,
    interval: Math.max(0.45, 1.15 - wave * 0.07),
    speed: 1 + (wave - 1) * 0.09,
    mix: { drifter: 1 },
  };
  if (wave >= 2) comp.mix.weaver = 0.45;
  if (wave >= 3) comp.mix.splitter = 0.4;
  if (wave >= 4) comp.mix.kamikaze = 0.35;
  if (wave >= 5) comp.mix.gunner = 0.3;
  return comp;
}

// Wave-clear bonus: a flat reward plus a per-life bonus, so finishing a
// wave with a full hull pays more than limping through it.
export function waveClearBonus(wave, lives) {
  return 250 + wave * 100 + lives * 150;
}

// Combo multiplier: every 5 kills in the chain adds +1x, capped at 5x.
export function comboMultiplier(combo) {
  return Math.min(5, 1 + Math.floor(combo / 5));
}
