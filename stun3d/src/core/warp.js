// Easter egg: typing "warp" (or the Konami code, or tapping the brand 5 times) triggers a hyperspace jump
// to the next world. Owns a tiny streak scene rendered by core while the warp is at full speed.
import * as THREE from 'three';
import { getAudio, hasAudio, isMuted } from './audio.js';

const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
const DURATION = 2.6; // seconds

export function createWarp({ onTrigger, onPeak, reducedMotion }) {
  // Streak scene
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#02030a');
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 400);
  const COUNT = 1800;
  const pos = new Float32Array(COUNT * 6);
  const col = new Float32Array(COUNT * 6);
  const seeds = [];
  const accent = new THREE.Color('#ff5a1f'), cool = new THREE.Color('#7fd4ff'), white = new THREE.Color('#ffffff');
  for (let i = 0; i < COUNT; i++) {
    const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 30;
    seeds.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -Math.random() * 400 });
    const c = Math.random() < 0.12 ? accent : Math.random() < 0.5 ? cool : white;
    col.set([c.r, c.g, c.b, c.r * 0.1, c.g * 0.1, c.b * 0.1], i * 6);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending }));
  lines.frustumCulled = false;
  scene.add(lines);

  let t = -1; // -1 = idle
  let peaked = false;

  const state = { amount: 0, active: false, scene, camera };

  function trigger() {
    if (t >= 0) return;
    t = 0; peaked = false; state.active = true;
    document.body.classList.add('is-warping');
    whoosh();
    onTrigger && onTrigger();
  }

  function whoosh() {
    if (!hasAudio() || isMuted()) return;
    const { ctx, master } = getAudio();
    const len = ctx.sampleRate * DURATION;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 4;
    const g = ctx.createGain();
    const n = ctx.currentTime;
    bp.frequency.setValueAtTime(200, n); bp.frequency.exponentialRampToValueAtTime(4000, n + DURATION * 0.5); bp.frequency.exponentialRampToValueAtTime(150, n + DURATION);
    g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(0.5, n + DURATION * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, n + DURATION);
    src.connect(bp).connect(g).connect(master);
    src.start(n); src.stop(n + DURATION);
  }

  // Input detection
  let typed = '';
  let kIdx = 0;
  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const k = (e.key || '').toLowerCase();
    kIdx = k === KONAMI[kIdx] ? kIdx + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kIdx === KONAMI.length) { kIdx = 0; trigger(); }
    if (k.length === 1) { typed = (typed + k).slice(-4); if (typed === 'warp') { typed = ''; trigger(); } }
  });
  const brand = document.getElementById('brand');
  let taps = [];
  brand && brand.addEventListener('click', () => {
    const now = performance.now();
    taps = taps.filter((x) => now - x < 1500); taps.push(now);
    if (taps.length >= 5) { taps = []; trigger(); }
  });

  state.trigger = trigger;
  state.update = (dt, aspect) => {
    if (t < 0) { state.amount = 0; return; }
    t += dt;
    const k = t / DURATION;
    // ease in to full speed, hold, ease out
    state.amount = k < 0.4 ? Math.pow(k / 0.4, 2) : k < 0.6 ? 1 : Math.max(0, 1 - (k - 0.6) / 0.4);
    if (reducedMotion) state.amount *= 0.4;
    if (!peaked && k >= 0.5) { peaked = true; onPeak && onPeak(); }
    if (k >= 1) { t = -1; state.amount = 0; state.active = false; document.body.classList.remove('is-warping'); }
    // streaks
    camera.aspect = aspect; camera.updateProjectionMatrix();
    const speed = 40 + state.amount * 360;
    const stretch = 0.5 + state.amount * 24;
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      s.z += speed * dt;
      if (s.z > 0) s.z -= 400;
      pos[i * 6] = s.x; pos[i * 6 + 1] = s.y; pos[i * 6 + 2] = s.z;
      pos[i * 6 + 3] = s.x; pos[i * 6 + 4] = s.y; pos[i * 6 + 5] = s.z - stretch;
    }
    geo.attributes.position.needsUpdate = true;
    camera.rotation.z += dt * 0.3 * state.amount;
  };
  return state;
}
