// DOM chrome owned by core: loader, toast, nav highlighting, quality/sound buttons, FPS readout, cursor trail.
import { getAudio, setMuted, isMuted } from './audio.js';

export function createLoader() {
  const el = document.getElementById('loader');
  const fill = document.getElementById('loader-fill');
  const pct = document.getElementById('loader-pct');
  const label = document.getElementById('loader-label');
  document.body.classList.add('is-loading');
  return {
    set(p, text) {
      const v = Math.round(Math.min(1, Math.max(0, p)) * 100);
      fill.style.width = v + '%'; pct.textContent = v + '%';
      if (text) label.textContent = text;
    },
    done() {
      el.classList.add('is-done');
      document.body.classList.remove('is-loading');
    },
  };
}

let toastTimer = 0;
export function toast(msg, ms = 2200) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), ms);
}

export function setActiveNav(id) {
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === id));
}

export function bindSoundButton() {
  const btn = document.getElementById('btn-sound');
  const sync = () => { btn.textContent = isMuted() ? 'Sound off' : 'Sound on'; btn.setAttribute('aria-pressed', String(!isMuted())); };
  btn.addEventListener('click', () => { getAudio(); setMuted(!isMuted()); sync(); });
  sync();
  return sync;
}

export function bindQualityButton(getQ, setQ) {
  const btn = document.getElementById('btn-quality');
  const sync = () => { btn.textContent = getQ() === 'high' ? 'High' : 'Low'; btn.title = 'Rendering quality: ' + getQ(); };
  btn.addEventListener('click', () => { setQ(getQ() === 'high' ? 'low' : 'high'); });
  sync();
  return sync;
}

export function createFps() {
  const el = document.getElementById('fps');
  let frames = 0, acc = 0, value = 60;
  return {
    get value() { return value; },
    tick(dt) {
      frames++; acc += dt;
      if (acc >= 0.5) { value = frames / acc; frames = 0; acc = 0; el.textContent = Math.round(value) + ' fps'; }
    },
  };
}

// Desktop-only glowing cursor trail drawn on a 2D canvas above everything.
export function createCursorTrail(pointer, reducedMotion) {
  const canvas = document.getElementById('cursor-trail');
  if (!pointer.fine || reducedMotion) { canvas.style.display = 'none'; return { tick() {} }; }
  const g = canvas.getContext('2d');
  const pts = [];
  let w = 0, h = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
  };
  resize();
  window.addEventListener('resize', resize);
  let lx = -1, ly = -1;
  return {
    tick(dt) {
      if (pointer.moved && (pointer.px !== lx || pointer.py !== ly)) { pts.push({ x: pointer.px, y: pointer.py, life: 1 }); lx = pointer.px; ly = pointer.py; }
      if (pts.length > 28) pts.shift();
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      for (const p of pts) p.life -= dt * 2.4;
      while (pts.length && pts[0].life <= 0) pts.shift();
      if (pts.length < 2) return;
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const k = i / pts.length;
        g.strokeStyle = `rgba(255, ${Math.round(90 + 120 * k)}, ${Math.round(31 + 160 * k)}, ${b.life * k})`;
        g.lineWidth = 1 + k * 5;
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
      const head = pts[pts.length - 1];
      g.fillStyle = 'rgba(255, 240, 225, 0.95)';
      g.beginPath(); g.arc(head.x, head.y, pointer.down ? 6 : 3.5, 0, Math.PI * 2); g.fill();
    },
  };
}
