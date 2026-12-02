// Lumen Drift — every sound is synthesised with WebAudio, no audio files. The
// context is created on the first user gesture, so the page stays silent until
// the player starts, and M mutes everything.
export function makeAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, slideTo, delay = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || !master) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.9, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Sound is garnish; a failure here must never break the game.
    }
  }

  return {
    unlock() {
      ensure();
      if (context && context.state === 'suspended') context.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    // Pickup pitch climbs with the combo multiplier: the chain is audible.
    pickup(multiplier) {
      const base = 520 + Math.min(multiplier, 8) * 55;
      tone(base, 0.12, 'sine', base * 1.5);
    },
    ember() {
      tone(660, 0.1, 'triangle', 990);
      tone(990, 0.16, 'triangle', 1320, 0.07);
    },
    graze() {
      tone(1500, 0.05, 'square', 1900);
    },
    dash() {
      tone(300, 0.14, 'sawtooth', 900);
    },
    hit() {
      tone(160, 0.3, 'sawtooth', 50);
      tone(90, 0.35, 'square', 40, 0.02);
    },
    powerup() {
      tone(440, 0.1, 'triangle', 660);
      tone(660, 0.1, 'triangle', 880, 0.08);
      tone(880, 0.18, 'triangle', 1320, 0.16);
    },
    wave() {
      tone(523, 0.14, 'triangle');
      tone(659, 0.14, 'triangle', undefined, 0.1);
      tone(784, 0.22, 'triangle', undefined, 0.2);
    },
    gameOver() {
      tone(392, 0.25, 'triangle', 370);
      tone(311, 0.25, 'triangle', 294, 0.22);
      tone(233, 0.5, 'triangle', 196, 0.44);
    },
  };
}
