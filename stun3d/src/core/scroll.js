// Scroll math: which section is active, each section's pinned progress, and the transition dip near boundaries.
import { clamp, smoothstep } from './utils.js';

export function createScroll(els) {
  let layout = [];
  const measure = () => {
    const y = window.scrollY;
    layout = els.map((el) => { const r = el.getBoundingClientRect(); return { top: r.top + y, height: el.offsetHeight }; });
  };
  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);

  const out = { active: 0, progress: els.map(() => 0), fade: 0, measure };
  out.compute = () => {
    const y = window.scrollY, vh = window.innerHeight, center = y + vh / 2;
    let active = 0;
    for (let i = 0; i < layout.length; i++) if (center >= layout[i].top) active = i;
    for (let i = 0; i < layout.length; i++) {
      const L = layout[i];
      out.progress[i] = clamp((y - L.top) / Math.max(1, L.height - vh), 0, 1);
    }
    const L = layout[active];
    let d = Infinity;
    if (active > 0) d = Math.min(d, center - L.top);
    if (active < layout.length - 1) d = Math.min(d, L.top + L.height - center);
    out.fade = 1 - smoothstep(0, vh * 0.32, d);
    out.active = active;
    return out;
  };
  out.scrollToIndex = (i, smooth = true) => {
    measure();
    const L = layout[(i + layout.length) % layout.length];
    window.scrollTo({ top: L.top + 2, behavior: smooth ? 'smooth' : 'instant' });
  };
  return out;
}
