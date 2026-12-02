// Lumen Drift — keyboard, mouse and touch in one place. The world only ever asks
// this module three things: which way to move, whether dash was just pressed, and
// which one-shot keys (pause, restart, mute) fired since the last frame.
const MOVE_KEYS = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
};

export function makeInput(canvas) {
  const down = new Set();
  const pressed = new Set(); // one-shot keys, drained by consume()
  const pointer = { x: null, y: null, active: false, down: false };
  let lastPointerMs = -1e9;

  function toGame(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 960 / rect.width;
    const scaleY = 540 / rect.height;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  }

  window.addEventListener('keydown', (event) => {
    if (event.code in MOVE_KEYS || event.code === 'Space' || event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      event.preventDefault();
    }
    if (!event.repeat) {
      down.add(event.code);
      pressed.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    down.delete(event.code);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event.clientX, event.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    lastPointerMs = performance.now();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toGame(event.clientX, event.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    pointer.down = true;
    lastPointerMs = performance.now();
    pressed.add('Pointer');
  });
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });
  window.addEventListener('blur', () => {
    down.clear();
    pointer.down = false;
  });

  return {
    // Normalised keyboard direction; [0, 0] when no move key is held.
    keys() {
      let x = 0;
      let y = 0;
      for (const code of down) {
        const d = MOVE_KEYS[code];
        if (d) {
          x += d[0];
          y += d[1];
        }
      }
      if (x === 0 && y === 0) return [0, 0];
      const len = Math.hypot(x, y);
      return [x / len, y / len];
    },
    // The pointer steers only while it moved recently; keys always win a tie.
    pointerTarget(nowMs) {
      if (!pointer.active || nowMs - lastPointerMs > 2500) return null;
      return { x: pointer.x, y: pointer.y };
    },
    dashPressed() {
      return down.has('Space') || down.has('ShiftLeft') || down.has('ShiftRight');
    },
    consume(code) {
      if (!pressed.has(code)) return false;
      pressed.delete(code);
      return true;
    },
    // Any start gesture: Enter, Space, click, or tap.
    startPressed() {
      return this.consume('Enter') || this.consume('Space') || this.consume('Pointer');
    },
  };
}
