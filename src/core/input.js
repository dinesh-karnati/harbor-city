// Keyboard and mouse state. Mouse look uses pointer lock, or click-drag if lock is refused.
const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'Space', 'ShiftLeft', 'ShiftRight']);

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let dragging = false;

  addEventListener('keydown', (e) => {
    if (!GAME_KEYS.has(e.code)) return;
    e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    down.add(e.code);
  });
  addEventListener('keyup', (e) => down.delete(e.code));
  addEventListener('blur', () => { down.clear(); dragging = false; });
  canvas.addEventListener('mousedown', () => { dragging = true; });
  addEventListener('mouseup', () => { dragging = false; });
  addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== canvas && !dragging) return;
    mouseX += e.movementX;
    mouseY += e.movementY;
  });

  const axis = (plus, minus) => (down.has(plus) ? 1 : 0) - (down.has(minus) ? 1 : 0);

  return {
    get forward() { return axis('KeyW', 'KeyS'); },
    get side() { return axis('KeyD', 'KeyA'); },
    get sprint() { return down.has('ShiftLeft') || down.has('ShiftRight'); },
    get space() { return down.has('Space'); },
    wasPressed: (code) => pressed.has(code),
    takeMouse() {
      const out = { x: mouseX, y: mouseY };
      mouseX = 0;
      mouseY = 0;
      return out;
    },
    endFrame: () => pressed.clear(),
    lock() {
      // Some embedded browsers refuse pointer lock; drag-to-look still works there.
      try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* drag-to-look */ }
    },
  };
}
