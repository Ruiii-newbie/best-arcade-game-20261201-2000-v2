// Lumen Drift — the screenshot scenes behind ?shot=start|play|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { FIELD } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 30;
const WAVE_SECONDS = 42;
const END_LIMIT_SECONDS = 600;
const STEP = 1 / 60;

// The autopilot scores a move by how close it gets to the nearest spore minus how
// close it gets to the nearest shard, and dashes when a shard is nearly on top
// of the wisp. The play pilot weights spores more; the end pilot is timid and
// slow, so it is caught out once the reef speeds up, as a hurried player is.
function autopilot(state, brave) {
  const p = state.player;
  let spore = null;
  let bestD = Infinity;
  for (const s of state.spores) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < bestD) {
      bestD = d;
      spore = s;
    }
  }
  let dx = 0;
  let dy = 0;
  if (spore) {
    dx += (spore.x - p.x) / Math.max(1, bestD);
    dy += (spore.y - p.y) / Math.max(1, bestD);
  }
  // Shards push the wisp away, harder the closer they are.
  for (const s of state.shards) {
    const ddx = p.x - s.x;
    const ddy = p.y - s.y;
    const d = Math.hypot(ddx, ddy);
    if (d < 130 && d > 1) {
      const w = (brave ? 1.6 : 2.4) * (1 - d / 130);
      dx += (ddx / d) * w;
      dy += (ddy / d) * w;
    }
  }
  // Stay inside the field, off the floor, and clear of the score bar at the top.
  if (p.x < 70) dx += 0.8;
  if (p.x > FIELD.width - 70) dx -= 0.8;
  if (p.y > FIELD.height - 60) dy -= 0.9;
  if (p.y < 100) dy += 1.6;
  const len = Math.hypot(dx, dy);
  if (len < 0.01) return { x: 0, y: 0, dash: false };
  let dash = false;
  if (brave) {
    for (const s of state.shards) {
      if (Math.hypot(s.x - p.x, s.y - p.y) < 46) {
        dash = true;
        break;
      }
    }
  }
  return { x: dx / len, y: dy / len, dash };
}

// Set `world` to the named scene (start, play or end; any other name is start) and
// return the screen to draw over it.
export function stageShot(name, world) {
  world.reset(1);
  if (name !== 'play' && name !== 'end' && name !== 'wave') {
    // Title: the reef drifts in attract mode, nothing can hurt the wisp yet.
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.stepAttract(STEP);
    }
    return { screen: SCREEN_TITLE };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'wave' ? WAVE_SECONDS : PLAY_SECONDS;
  const brave = name === 'play' || name === 'wave';
  for (let i = 0; i < limit / STEP; i += 1) {
    // The end scene's pilot gives up after 90 seconds and stands still, so the
    // reef catches it and the frame is a real game over, not a long survival.
    const move = i > 90 / STEP ? { x: 0, y: 0, dash: false } : autopilot(world.state, brave);
    const events = world.step(STEP, { x: move.x, y: move.y }, move.dash);
    if (events.includes('over')) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY };
}
