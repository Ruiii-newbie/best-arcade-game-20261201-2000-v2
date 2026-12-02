// Lumen Drift — the whole simulation: the wisp, the falling reef, the combo chain,
// the waves, the power-ups. It knows nothing about the DOM or the canvas; main.js
// feeds it a steering direction each frame and render.js draws the state it keeps.
// step() runs on a fixed clock, so the screenshot scenes can play it forward from
// a seed and always land on the same frame.
import { FIELD, PLAYER, SPORE, EMBER, SHARD, POWERUP, COMBO_WINDOW, COMBO_MAX, WAVE_SECONDS, WAVE_CLEAR_BONUS, SPAWN, SPEED, POWER, COLORS } from './config.js';
import { makeRandom } from './random.js';

export const EVENT_PICKUP = 'pickup';
export const EVENT_EMBER = 'ember';
export const EVENT_GRAZE = 'graze';
export const EVENT_HIT = 'hit';
export const EVENT_SHIELD = 'shield';
export const EVENT_POWERUP = 'powerup';
export const EVENT_WAVE = 'wave';
export const EVENT_OVER = 'over';
export const EVENT_DASH = 'dash';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function makeWorld(seed = 1) {
  const rng = makeRandom(seed);
  const state = freshState();

  function freshState() {
    return {
      time: 0,
      wave: 1,
      waveTime: 0,
      score: 0,
      best: 0,
      lives: PLAYER.startLives,
      chain: 0, // consecutive pickups (and grazes) inside the combo window
      comboTimer: 0,
      over: false,
      player: {
        x: FIELD.width / 2,
        y: FIELD.height - 90,
        dirX: 0,
        dirY: -1,
        dashTimer: 0,
        dashCooldown: 0,
        dashDirX: 0,
        dashDirY: -1,
        invulnerable: 0,
        shield: false,
      },
      spores: [],
      shards: [],
      embers: [],
      powerups: [],
      particles: [],
      floaters: [],
      stars: [],
      sporeTimer: 0.4,
      shardTimer: 1.2,
      powerupTimer: SPAWN.powerupEvery,
      sporesSinceEmber: 0,
      slowTimer: 0,
      magnetTimer: 0,
      shake: 0,
      banner: null, // { text, sub, timer }
      stats: { collected: 0, grazed: 0, dashes: 0, bestChain: 0 },
    };
  }

  function spawnSpore() {
    state.spores.push({
      x: rng.range(24, FIELD.width - 24),
      y: -18,
      r: SPORE.radius,
      vy: SPORE.fallSpeed + SPEED.sporePerWave * (state.wave - 1) + rng.range(0, 26),
      vx: rng.range(-14, 14),
      phase: rng.range(0, Math.PI * 2),
    });
  }

  function spawnShard() {
    const speed = Math.min(SPEED.shardMax, SPEED.shardBase + SPEED.shardPerWave * (state.wave - 1));
    state.shards.push({
      x: rng.range(30, FIELD.width - 30),
      y: -24,
      r: SHARD.radius * rng.range(0.85, 1.25),
      vy: speed * rng.range(0.85, 1.25),
      vx: rng.range(-26, 26),
      rot: rng.range(0, Math.PI * 2),
      vr: rng.range(-1.6, 1.6),
      grazed: false,
    });
  }

  function spawnEmber() {
    state.embers.push({
      x: rng.range(30, FIELD.width - 30),
      y: -20,
      r: EMBER.radius,
      vy: EMBER.fallSpeed,
      vx: rng.range(-10, 10),
      phase: rng.range(0, Math.PI * 2),
    });
  }

  function spawnPowerup() {
    const kinds = ['shield', 'magnet', 'slow'];
    if (state.lives < PLAYER.maxLives) kinds.push('heart');
    state.powerups.push({
      x: rng.range(30, FIELD.width - 30),
      y: -20,
      r: POWERUP.radius,
      vy: POWERUP.fallSpeed,
      kind: rng.pick(kinds),
      phase: rng.range(0, Math.PI * 2),
    });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = rng.range(0, Math.PI * 2);
      const v = rng.range(speed * 0.3, speed);
      state.particles.push({
        x, y, color,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: rng.range(0.3, 0.7), maxLife: 0.7, r: rng.range(1.5, 3.5),
      });
    }
  }

  function floater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  function multiplier() {
    return Math.max(1, Math.min(COMBO_MAX, state.chain));
  }

  function addChain(n) {
    state.chain = Math.min(COMBO_MAX, state.chain + n);
    state.comboTimer = COMBO_WINDOW;
    if (state.chain > state.stats.bestChain) state.stats.bestChain = state.chain;
  }

  function reset(seedValue) {
    const keep = state.best;
    Object.assign(state, freshState());
    state.best = keep;
    // A fresh starfield for the background: fixed stars, drifting slowly down.
    for (let i = 0; i < 120; i += 1) {
      state.stars.push({
        x: rng.range(0, FIELD.width),
        y: rng.range(0, FIELD.height),
        r: rng.range(0.6, 2.6),
        phase: rng.range(0, Math.PI * 2),
        fall: rng.range(4, 18),
      });
    }
    state.banner = { text: 'LUMEN DRIFT', sub: 'Ride the reef — catch spores, dodge shards', timer: 2.4 };
    if (seedValue !== undefined) {
      // Re-seed so a staged scene replays identically.
      const fresh = makeRandom(seedValue);
      for (const key of Object.keys(rng)) delete rng[key];
      Object.assign(rng, fresh);
    }
  }

  // One fixed step. `steer` is { x, y } (normalised, or 0,0) and `dash` a boolean.
  // Returns the list of events that happened in this step.
  function step(dt, steer, dash) {
    const events = [];
    if (state.over) return events;
    const p = state.player;
    state.time += dt;
    state.waveTime += dt;

    // Combo window lapses: the chain falls back to x1.
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.chain = 0;
    }
    if (state.slowTimer > 0) state.slowTimer -= dt;
    if (state.magnetTimer > 0) state.magnetTimer -= dt;
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);
    if (state.banner) {
      state.banner.timer -= dt;
      if (state.banner.timer <= 0) state.banner = null;
    }

    // Dash: a short burst in the steering direction (or the last direction) with
    // brief invulnerability, then a cooldown. Risk tool and escape tool in one.
    if (dash && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      const dx = steer.x !== 0 || steer.y !== 0 ? steer.x : p.dirX;
      const dy = steer.x !== 0 || steer.y !== 0 ? steer.y : p.dirY;
      p.dashTimer = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      p.dashDirX = dx;
      p.dashDirY = dy;
      p.invulnerable = Math.max(p.invulnerable, PLAYER.dashTime + 0.1);
      state.stats.dashes += 1;
      events.push(EVENT_DASH);
      burst(p.x, p.y, COLORS.wisp, 8, 160);
    }
    if (p.dashTimer > 0) p.dashTimer -= dt;

    // Steering.
    if (steer.x !== 0 || steer.y !== 0) {
      p.dirX = steer.x;
      p.dirY = steer.y;
    }
    const dashing = p.dashTimer > 0;
    const speed = dashing ? PLAYER.dashSpeed : PLAYER.speed;
    const vx = dashing ? p.dashDirX * speed : steer.x * speed;
    const vy = dashing ? p.dashDirY * speed : steer.y * speed;
    p.x = clamp(p.x + vx * dt, PLAYER.radius, FIELD.width - PLAYER.radius);
    p.y = clamp(p.y + vy * dt, PLAYER.radius, FIELD.height - PLAYER.radius);

    // The world slows while the slow power-up runs; the player never does.
    const slow = state.slowTimer > 0 ? POWER.slowFactor : 1;

    // Spawning, paced per wave.
    const sporeEvery = Math.max(SPAWN.sporeMin, SPAWN.sporeEvery * Math.pow(SPAWN.sporeWaveFactor, state.wave - 1));
    const shardEvery = Math.max(SPAWN.shardMin, SPAWN.shardEvery * Math.pow(SPAWN.shardWaveFactor, state.wave - 1));
    state.sporeTimer -= dt;
    if (state.sporeTimer <= 0) {
      spawnSpore();
      state.sporeTimer = sporeEvery * rng.range(0.7, 1.3);
    }
    state.shardTimer -= dt;
    if (state.shardTimer <= 0) {
      spawnShard();
      state.shardTimer = shardEvery * rng.range(0.75, 1.25);
    }
    state.powerupTimer -= dt;
    if (state.powerupTimer <= 0) {
      spawnPowerup();
      state.powerupTimer = SPAWN.powerupEvery * rng.range(0.9, 1.2);
    }

    // Wave advance: survive the clock, take the bonus, the reef gets meaner.
    if (state.waveTime >= WAVE_SECONDS) {
      state.wave += 1;
      state.waveTime = 0;
      const bonus = WAVE_CLEAR_BONUS * state.wave;
      state.score += bonus;
      state.banner = { text: `WAVE ${state.wave}`, sub: `Wave bonus +${bonus}`, timer: 2.2 };
      events.push(EVENT_WAVE);
    }

    // Magnet pulls nearby spores toward the wisp.
    const magnetR = 240;
    const move = (e, dt2) => {
      e.y += e.vy * slow * dt2;
      e.x += (e.vx || 0) * slow * dt2;
      if (e.x < e.r) { e.x = e.r; e.vx = Math.abs(e.vx || 0); }
      if (e.x > FIELD.width - e.r) { e.x = FIELD.width - e.r; e.vx = -Math.abs(e.vx || 0); }
    };
    for (const s of state.spores) {
      if (state.magnetTimer > 0) {
        const dx = p.x - s.x;
        const dy = p.y - s.y;
        const d = Math.hypot(dx, dy);
        if (d < magnetR && d > 1) {
          s.x += (dx / d) * 260 * dt;
          s.y += (dy / d) * 260 * dt;
        }
      }
      move(s, dt);
    }
    for (const s of state.shards) {
      move(s, dt);
      s.rot += s.vr * dt;
    }
    for (const e of state.embers) move(e, dt);
    for (const u of state.powerups) move(u, dt);

    const hitR = (r) => r + PLAYER.radius;
    const dist = (a) => Math.hypot(a.x - p.x, a.y - p.y);

    // Spores: the points. Each one extends the chain.
    for (let i = state.spores.length - 1; i >= 0; i -= 1) {
      const s = state.spores[i];
      if (s.y > FIELD.height + 30) {
        state.spores.splice(i, 1);
        continue;
      }
      if (dist(s) < hitR(s.r)) {
        addChain(1);
        const pts = SPORE.points * multiplier();
        state.score += pts;
        state.stats.collected += 1;
        state.sporesSinceEmber += 1;
        floater(s.x, s.y - 10, `+${pts}`, COLORS.spore);
        burst(s.x, s.y, COLORS.spore, 6, 120);
        state.spores.splice(i, 1);
        events.push(EVENT_PICKUP);
        if (state.sporesSinceEmber >= EMBER.everySpores) {
          state.sporesSinceEmber = 0;
          spawnEmber();
        }
      }
    }

    // Embers: rare, fat, worth five spores.
    for (let i = state.embers.length - 1; i >= 0; i -= 1) {
      const e = state.embers[i];
      if (e.y > FIELD.height + 30) {
        state.embers.splice(i, 1);
        continue;
      }
      if (dist(e) < hitR(e.r)) {
        addChain(2);
        const pts = EMBER.points * multiplier();
        state.score += pts;
        floater(e.x, e.y - 12, `EMBER +${pts}`, COLORS.ember);
        burst(e.x, e.y, COLORS.ember, 12, 180);
        state.embers.splice(i, 1);
        events.push(EVENT_EMBER);
      }
    }

    // Power-ups.
    for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
      const u = state.powerups[i];
      if (u.y > FIELD.height + 30) {
        state.powerups.splice(i, 1);
        continue;
      }
      if (dist(u) < hitR(u.r)) {
        if (u.kind === 'shield') {
          p.shield = true;
          floater(p.x, p.y - 26, 'SHIELD', COLORS.shield);
        } else if (u.kind === 'magnet') {
          state.magnetTimer = POWER.magnet;
          floater(p.x, p.y - 26, 'MAGNET', COLORS.magnet);
        } else if (u.kind === 'slow') {
          state.slowTimer = POWER.slow;
          floater(p.x, p.y - 26, 'SLOW TIME', COLORS.slow);
        } else if (u.kind === 'heart') {
          state.lives = Math.min(PLAYER.maxLives, state.lives + 1);
          floater(p.x, p.y - 26, '+1 LIFE', COLORS.heart);
        }
        burst(u.x, u.y, COLORS.text, 8, 140);
        state.powerups.splice(i, 1);
        events.push(EVENT_POWERUP);
      }
    }

    // Shards: the threat. A graze pays for risk; a hit costs a life and the chain.
    for (let i = state.shards.length - 1; i >= 0; i -= 1) {
      const s = state.shards[i];
      if (s.y > FIELD.height + 40) {
        state.shards.splice(i, 1);
        continue;
      }
      const d = dist(s);
      if (d < hitR(s.r)) {
        if (p.invulnerable > 0 || dashing) {
          // Dashing through a shard shatters it for free.
          if (dashing) {
            burst(s.x, s.y, COLORS.shard, 10, 200);
            state.shards.splice(i, 1);
          }
          continue;
        }
        if (p.shield) {
          p.shield = false;
          p.invulnerable = PLAYER.invulnerableAfterHit;
          burst(s.x, s.y, COLORS.shield, 14, 220);
          floater(p.x, p.y - 26, 'SHIELD DOWN', COLORS.shield);
          state.shards.splice(i, 1);
          events.push(EVENT_SHIELD);
          continue;
        }
        state.lives -= 1;
        state.chain = 0;
        state.comboTimer = 0;
        p.invulnerable = PLAYER.invulnerableAfterHit;
        state.shake = 1;
        burst(p.x, p.y, COLORS.shard, 18, 260);
        floater(p.x, p.y - 30, 'HIT!', COLORS.shard);
        state.shards.splice(i, 1);
        events.push(EVENT_HIT);
        if (state.lives <= 0) {
          state.over = true;
          if (state.score > state.best) state.best = state.score;
          events.push(EVENT_OVER);
        }
        continue;
      }
      if (!s.grazed && d < hitR(s.r) + SHARD.grazeDistance) {
        s.grazed = true;
        addChain(1);
        const pts = SHARD.points * multiplier();
        state.score += pts;
        state.stats.grazed += 1;
        floater(s.x, s.y - 12, `GRAZE +${pts}`, COLORS.dimText);
        events.push(EVENT_GRAZE);
      }
    }

    // Particles and floaters age out.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.life -= dt;
      f.y -= 26 * dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }
    for (const st of state.stars) {
      st.y += st.fall * dt;
      if (st.y > FIELD.height) {
        st.y = -2;
        st.x = rng.range(0, FIELD.width);
      }
    }
    return events;
  }

  // Attract mode: the reef drifts behind the title card with spores only — no
  // shards, no collisions, no lives lost before the game has even started.
  function stepAttract(dt) {
    state.time += dt;
    state.sporeTimer -= dt;
    if (state.sporeTimer <= 0) {
      spawnSpore();
      state.sporeTimer = 0.7;
    }
    const slow = 1;
    for (let i = state.spores.length - 1; i >= 0; i -= 1) {
      const s = state.spores[i];
      s.y += s.vy * slow * dt;
      s.x += (s.vx || 0) * slow * dt;
      if (s.y > FIELD.height + 30) state.spores.splice(i, 1);
    }
    for (const st of state.stars) {
      st.y += st.fall * dt;
      if (st.y > FIELD.height) {
        st.y = -2;
        st.x = rng.range(0, FIELD.width);
      }
    }
    if (state.banner) {
      state.banner.timer -= dt;
      if (state.banner.timer <= 0) state.banner = null;
    }
  }

  reset();
  return { state, step, stepAttract, reset, multiplier };
}
