// Lumen Drift — the entry point. Wires the world, the renderer, the input and the
// sound together, runs the frame loop, and stages a screenshot scene when the
// page is opened with ?shot=start|play|end&seed=N.
import { FIELD, PLAYER } from './config.js';
import { makeWorld, EVENT_PICKUP, EVENT_EMBER, EVENT_GRAZE, EVENT_HIT, EVENT_SHIELD, EVENT_POWERUP, EVENT_WAVE, EVENT_OVER, EVENT_DASH } from './world.js';
import { makeRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const BEST_KEY = 'lumen-drift-best';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

const world = makeWorld(seed);
const renderer = makeRenderer(canvas);
const input = makeInput(canvas);
const audio = makeAudio();

let screen = SCREEN_TITLE;
let paused = false;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
} catch {
  best = 0;
}
world.state.best = best;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  const w = Math.floor(FIELD.width * scale);
  const h = Math.floor(FIELD.height * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - w) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - h) / 2)}px`;
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
}

function announce() {
  if (!status) return;
  const s = world.state;
  status.textContent = `Score ${s.score}, lives ${s.lives}, wave ${s.wave}${s.over ? ', game over' : ''}`;
}

function playEvents(events) {
  const mult = Math.max(1, Math.min(8, world.state.chain));
  for (const e of events) {
    if (e === EVENT_PICKUP) audio.pickup(mult);
    else if (e === EVENT_EMBER) audio.ember();
    else if (e === EVENT_GRAZE) audio.graze();
    else if (e === EVENT_HIT) audio.hit();
    else if (e === EVENT_SHIELD) audio.hit();
    else if (e === EVENT_POWERUP) audio.powerup();
    else if (e === EVENT_WAVE) audio.wave();
    else if (e === EVENT_OVER) audio.gameOver();
    else if (e === EVENT_DASH) audio.dash();
  }
  if (events.includes(EVENT_HIT) || events.includes(EVENT_OVER)) announce();
}

function startGame() {
  audio.unlock();
  world.reset(seed);
  world.state.best = best;
  screen = SCREEN_PLAY;
  paused = false;
  announce();
}

function endGame() {
  screen = SCREEN_OVER;
  if (world.state.score > best) {
    best = world.state.score;
    world.state.best = best;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Best score is a nicety; the game runs without storage.
    }
  }
  announce();
}

// Screenshot mode: stage one scene, draw one frame, stop. No loop, no input.
if (shot) {
  fitCanvas();
  const staged = stageShot(shot, world);
  screen = staged.screen;
  if (world.state.score > best) best = world.state.score;
  world.state.best = best;
  renderer.draw(world.state, screen, false, best);
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (input.consume('KeyM')) {
      const muted = audio.toggleMute();
      if (status) status.textContent = muted ? 'Muted' : 'Sound on';
    }

    if (screen === SCREEN_TITLE) {
      // The title reef drifts in attract mode while the player decides.
      world.stepAttract(dt);
      if (input.startPressed()) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (input.consume('KeyP')) paused = !paused;
      if (!paused) {
        const keys = input.keys();
        let steer = { x: keys[0], y: keys[1] };
        if (steer.x === 0 && steer.y === 0) {
          const target = input.pointerTarget(now);
          if (target) {
            const p = world.state.player;
            const dx = target.x - p.x;
            const dy = target.y - p.y;
            const d = Math.hypot(dx, dy);
            if (d > 8) {
              const sp = Math.min(1, d / 60);
              steer = { x: (dx / d) * sp, y: (dy / d) * sp };
            }
          }
        }
        // Dash only on a fresh press of Space, not while it is held down.
        const dash = input.consume('Space') || input.consume('ShiftLeft') || input.consume('ShiftRight');
        const events = world.step(dt, steer, dash);
        playEvents(events);
        if (events.includes(EVENT_OVER)) endGame();
      }
    } else if (screen === SCREEN_OVER) {
      if (input.consume('KeyR') || input.startPressed()) startGame();
    }

    renderer.draw(world.state, screen, paused, best);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
