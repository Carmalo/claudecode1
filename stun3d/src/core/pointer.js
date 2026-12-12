// Global pointer state, shared by every section via ctx.pointer.
// Coordinates are viewport-normalized: x,y in -1..1 (y up, like three NDC).
export function createPointer() {
  const p = {
    x: 0, y: 0,          // NDC -1..1
    px: 0, py: 0,        // CSS pixels from top-left of viewport
    vx: 0, vy: 0,        // smoothed velocity in NDC units per second
    down: false,         // primary button / finger is down
    type: 'mouse',       // 'mouse' | 'touch' | 'pen'
    moved: false,        // has moved at least once (false until first interaction)
    fine: window.matchMedia('(pointer: fine)').matches,
  };
  let lastX = 0, lastY = 0, lastT = performance.now();

  function setPos(e) {
    const now = performance.now();
    const w = window.innerWidth, h = window.innerHeight;
    p.px = e.clientX; p.py = e.clientY;
    const nx = (e.clientX / w) * 2 - 1;
    const ny = -(e.clientY / h) * 2 + 1;
    const dt = Math.max(1, now - lastT) / 1000;
    if (p.moved) {
      p.vx = p.vx * 0.6 + ((nx - lastX) / dt) * 0.4;
      p.vy = p.vy * 0.6 + ((ny - lastY) / dt) * 0.4;
    }
    p.x = nx; p.y = ny; lastX = nx; lastY = ny; lastT = now;
    p.type = e.pointerType || 'mouse';
    p.moved = true;
  }

  window.addEventListener('pointermove', setPos, { passive: true });
  window.addEventListener('pointerdown', (e) => { setPos(e); p.down = true; }, { passive: true });
  const up = () => { p.down = false; };
  window.addEventListener('pointerup', up, { passive: true });
  window.addEventListener('pointercancel', up, { passive: true });
  window.addEventListener('blur', up);

  // Called once per frame by core: decays velocity when the pointer is idle.
  p.tick = (dt) => {
    const k = Math.exp(-dt * 6);
    p.vx *= k; p.vy *= k;
  };
  return p;
}
