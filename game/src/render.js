// Lumen Drift — everything the player sees, drawn on one canvas. The HUD is drawn
// in the same pass as the game (score at the top, lives in a corner, the wave
// number, the combo chain), so a screenshot always shows a complete arcade game.
import { FIELD, PLAYER, COLORS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 10, size / 10);
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-6, -3, -11, 2, -5, 7);
  ctx.bezierCurveTo(-2, 9, 0, 10, 0, 10);
  ctx.bezierCurveTo(0, 10, 2, 9, 5, 7);
  ctx.bezierCurveTo(11, 2, 6, -3, 0, 3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function shardPath(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.15);
  ctx.lineTo(r * 0.75, -r * 0.45);
  ctx.lineTo(r * 1.05, r * 0.35);
  ctx.lineTo(r * 0.3, r * 1.05);
  ctx.lineTo(-r * 0.45, r * 0.8);
  ctx.lineTo(-r * 1.0, r * 0.1);
  ctx.lineTo(-r * 0.6, -r * 0.8);
  ctx.closePath();
  ctx.restore();
}

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground(state) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, COLORS.backgroundTop);
    grad.addColorStop(1, COLORS.backgroundBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Starfield.
    for (const st of state.stars) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 1.4 + st.phase));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillStyle = '#cfe8ff';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Reef silhouette along the bottom: soft glowing humps the wisp flies over.
    ctx.fillStyle = COLORS.reef;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height);
    for (let x = 0; x <= FIELD.width; x += 60) {
      const h = 26 + 18 * Math.sin(x * 0.011 + 1.2) + 10 * Math.sin(x * 0.027);
      ctx.lineTo(x, FIELD.height - h);
    }
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.closePath();
    ctx.fill();
    // A faint glow line on the reef crest.
    ctx.strokeStyle = 'rgba(125, 255, 212, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 60) {
      const h = 26 + 18 * Math.sin(x * 0.011 + 1.2) + 10 * Math.sin(x * 0.027);
      if (x === 0) ctx.moveTo(x, FIELD.height - h);
      else ctx.lineTo(x, FIELD.height - h);
    }
    ctx.stroke();
  }

  function drawSpore(s, time) {
    const pulse = 1 + 0.18 * Math.sin(time * 5 + s.phase);
    ctx.save();
    ctx.shadowColor = COLORS.spore;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.spore;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(s.x - 2.5, s.y - 2.5, s.r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEmber(e, time) {
    const pulse = 1 + 0.22 * Math.sin(time * 6 + e.phase);
    ctx.save();
    ctx.shadowColor = COLORS.ember;
    ctx.shadowBlur = 18;
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + time;
      const r = i % 2 === 0 ? e.r * 1.25 * pulse : e.r * 0.55;
      const x = e.x + Math.cos(a) * r;
      const y = e.y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawShard(s) {
    ctx.save();
    shardPath(ctx, s.x, s.y, s.r, s.rot);
    ctx.fillStyle = '#2b0a18';
    ctx.fill();
    ctx.strokeStyle = COLORS.shardEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.shard;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPowerup(u, time) {
    const bob = Math.sin(time * 4 + u.phase) * 2;
    const y = u.y + bob;
    const color = u.kind === 'shield' ? COLORS.shield : u.kind === 'magnet' ? COLORS.magnet : u.kind === 'slow' ? COLORS.slow : COLORS.heart;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(10, 16, 40, 0.85)';
    ctx.beginPath();
    ctx.arc(u.x, y, u.r + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyph = u.kind === 'shield' ? 'S' : u.kind === 'magnet' ? 'M' : u.kind === 'slow' ? 'T' : '+';
    if (u.kind === 'heart') heart(ctx, u.x, y, 15, COLORS.heart);
    else ctx.fillText(glyph, u.x, y + 0.5);
    ctx.restore();
  }

  function drawPlayer(state) {
    const p = state.player;
    const blink = p.invulnerable > 0 && Math.floor(state.time * 14) % 2 === 0;
    if (blink && !state.over) return; // invulnerability blink
    const trail = 0.35 + 0.1 * Math.sin(state.time * 9);
    ctx.save();
    // Trail glow.
    ctx.globalAlpha = trail;
    ctx.fillStyle = COLORS.wisp;
    ctx.beginPath();
    ctx.arc(p.x - p.dirX * 16, p.y - p.dirY * 16, PLAYER.radius * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Shield ring.
    if (p.shield) {
      ctx.strokeStyle = COLORS.shield;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.radius + 8 + 2 * Math.sin(state.time * 5), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.shadowColor = COLORS.wisp;
    ctx.shadowBlur = 22;
    ctx.fillStyle = COLORS.wisp;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.wispCore;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Eyes give the wisp a face and a direction.
    ctx.fillStyle = '#1b2a4a';
    const ex = p.dirX * 3;
    const ey = p.dirY * 3;
    ctx.beginPath();
    ctx.arc(p.x - 4.5 + ex, p.y - 1 + ey, 2.2, 0, Math.PI * 2);
    ctx.arc(p.x + 4.5 + ex, p.y - 1 + ey, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHud(state, screen) {
    const mult = Math.max(1, Math.min(8, state.chain));
    ctx.save();
    // Top bar.
    ctx.fillStyle = 'rgba(6, 10, 28, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, 52);
    ctx.textBaseline = 'middle';
    // Lives, top-left, as hearts.
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('LIVES', 16, 14);
    for (let i = 0; i < state.lives; i += 1) heart(ctx, 28 + i * 24, 34, 15, COLORS.heart);
    // Score, top-centre, big.
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(String(state.score), FIELD.width / 2, 22);
    ctx.fillStyle = COLORS.dimText;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('SCORE', FIELD.width / 2, 44);
    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 16, 20);
    ctx.fillStyle = COLORS.dimText;
    ctx.font = 'bold 11px system-ui, sans-serif';
    const waveLeft = Math.max(0, 24 - Math.floor(state.waveTime));
    ctx.fillText(`next wave ${waveLeft}s`, FIELD.width - 16, 42);
    // Combo meter under the score.
    if (state.chain >= 2) {
      const w = 130;
      const x = FIELD.width / 2 - w / 2;
      const y = 58;
      ctx.fillStyle = 'rgba(6, 10, 28, 0.55)';
      roundRect(ctx, x - 8, y - 8, w + 16, 30, 8);
      ctx.fill();
      ctx.fillStyle = COLORS.ember;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`COMBO x${mult}`, FIELD.width / 2, y + 7);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x, y + 16, w, 4);
      ctx.fillStyle = COLORS.ember;
      ctx.fillRect(x, y + 16, w * (state.comboTimer / 2.6), 4);
    }
    // Dash cooldown, bottom-centre.
    if (screen === SCREEN_PLAY) {
      const p = state.player;
      const ready = p.dashCooldown <= 0;
      const w = 120;
      const x = FIELD.width / 2 - w / 2;
      const y = FIELD.height - 18;
      ctx.fillStyle = 'rgba(6, 10, 28, 0.55)';
      roundRect(ctx, x - 34, y - 6, w + 68, 16, 8);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillStyle = ready ? COLORS.wisp : COLORS.dimText;
      ctx.fillText(ready ? 'DASH READY [SPACE]' : 'DASH …', FIELD.width / 2, y + 2);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x, y + 8, w, 3);
      ctx.fillStyle = COLORS.wisp;
      ctx.fillRect(x, y + 8, w * (1 - Math.max(0, p.dashCooldown) / 1.5), 3);
    }
    // Active power-up timers, bottom-left.
    let ty = FIELD.height - 22;
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px system-ui, sans-serif';
    if (state.magnetTimer > 0) {
      ctx.fillStyle = COLORS.magnet;
      ctx.fillText(`MAGNET ${Math.ceil(state.magnetTimer)}s`, 16, ty);
      ty -= 16;
    }
    if (state.slowTimer > 0) {
      ctx.fillStyle = COLORS.slow;
      ctx.fillText(`SLOW ${Math.ceil(state.slowTimer)}s`, 16, ty);
      ty -= 16;
    }
    ctx.restore();
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const b = state.banner;
    const alpha = Math.min(1, b.timer * 2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = COLORS.wisp;
    ctx.shadowBlur = 18;
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(b.text, FIELD.width / 2, FIELD.height / 2 - 60);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.dimText;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(b.sub, FIELD.width / 2, FIELD.height / 2 - 24);
    ctx.restore();
  }

  function drawFloaters(state) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px system-ui, sans-serif';
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  function drawTitle(state, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 10, 28, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = COLORS.wisp;
    ctx.shadowBlur = 26;
    ctx.fillStyle = COLORS.wisp;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('LUMEN DRIFT', FIELD.width / 2, 150);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.spore;
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('Ride the reef. Catch the light. Dodge the dark.', FIELD.width / 2, 198);
    ctx.fillStyle = COLORS.text;
    ctx.font = '16px system-ui, sans-serif';
    const lines = [
      'Move:  Arrow keys / WASD  or  mouse  —  Dash:  Space (dash through shards!)',
      'Catch spores to build a combo up to x8  •  Graze a shard for bonus points',
      'Golden embers are worth 50  •  S, M, T power-ups: shield, magnet, slow time',
      'Survive each 24-second wave — every wave the reef gets faster and busier.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 248 + i * 26));
    if (best > 0) {
      ctx.fillStyle = COLORS.ember;
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillText(`BEST  ${best}`, FIELD.width / 2, 368);
    }
    const pulse = 0.7 + 0.3 * Math.sin(state.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press ENTER or click to start', FIELD.width / 2, 414);
    ctx.restore();
  }

  function drawOver(state) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 10, 28, 0.68)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.shard;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('GAME OVER', FIELD.width / 2, 140);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 196);
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText(String(state.score), FIELD.width / 2, 240);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText(`Best ${state.best}   •   Wave ${state.wave}   •   Spores ${state.stats.collected}   •   Grazes ${state.stats.grazed}   •   Best combo x${Math.max(1, state.stats.bestChain)}`, FIELD.width / 2, 296);
    const pulse = 0.7 + 0.3 * Math.sin(state.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press R to drift again', FIELD.width / 2, 348);
    ctx.restore();
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 10, 28, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 28);
    ctx.restore();
  }

  // Draw one frame. `screen` is title | play | over; `paused` overlays the pause card.
  function draw(state, screen, paused, best) {
    ctx.save();
    if (state.shake > 0) {
      const m = state.shake * 7;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    drawBackground(state);
    for (const s of state.spores) drawSpore(s, state.time);
    for (const e of state.embers) drawEmber(e, state.time);
    for (const u of state.powerups) drawPowerup(u, state.time);
    for (const s of state.shards) drawShard(s);
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawPlayer(state);
    drawFloaters(state);
    drawBanner(state);
    drawHud(state, screen);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_OVER) drawOver(state);
    if (paused) drawPaused();
    ctx.restore();
  }

  return { draw };
}
