// VOID FOUNDRY — boot and game loop.
// One clear job: wire the canvas, input, world and renderer together,
// run the frame loop, and offer the deterministic ?shot= and ?selftest=
// modes the screenshots and the headless check use.

import { VIEW_W, VIEW_H } from './config.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { SHOT_BUILDERS, runSelfTest } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const sound = new SoundBank();
const world = new World(sound);
const renderer = new Renderer(canvas);
const input = new Input(canvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const selftest = params.get('selftest');

if (shot && SHOT_BUILDERS[shot]) {
  // Deterministic screenshot mode: build the frozen state and draw one
  // frame. No loop, no input, no sound — the same render path as play.
  SHOT_BUILDERS[shot](world);
  renderer.draw(world);
  document.title = `VOID FOUNDRY — shot ${shot}`;
} else if (selftest) {
  const report = runSelfTest(world, input);
  renderer.draw(world);
  const pre = document.createElement('pre');
  pre.id = 'selftest-report';
  pre.textContent = JSON.stringify(report);
  document.body.appendChild(pre);
  document.title = 'VOID FOUNDRY — selftest done';
} else {
  // Live play: unlock audio on the first gesture, then run the loop.
  const unlock = () => sound.unlock();
  window.addEventListener('keydown', unlock, { once: true });
  window.addEventListener('mousedown', unlock, { once: true });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    world.update(dt, input);
    renderer.draw(world);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// A tiny hook for the browser console: window.__voidFoundry.
window.__voidFoundry = { world, input, sound };

// Any uncaught error during boot is painted on the page, so a headless
// screenshot run shows it instead of a silent black canvas.
window.addEventListener('error', (e) => {
  const pre = document.createElement('pre');
  pre.id = 'boot-error';
  pre.textContent = `BOOT ERROR: ${e.message}`;
  document.body.appendChild(pre);
});
