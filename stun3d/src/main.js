// Core boot. Owned by the architect. Builders: read CONTRACT.md, edit only src/sections/<name>.{js,css}.
import './style.css';
import * as THREE from 'three';
import { createPointer } from './core/pointer.js';
import { getAudio, hasAudio, readLevel } from './core/audio.js';
import { createPost } from './core/post.js';
import { createScroll } from './core/scroll.js';
import { createWarp } from './core/warp.js';
import { createLoader, toast, setActiveNav, bindSoundButton, bindQualityButton, createFps, createCursorTrail } from './core/ui.js';
import { disposeObject, clamp, lerp, damp, smoothstep } from './core/utils.js';

import { createSection as createHero } from './sections/hero.js';
import { createSection as createLab } from './sections/lab.js';
import { createSection as createSculpt } from './sections/sculpt.js';
import { createSection as createCity } from './sections/city.js';
import { createSection as createSound } from './sections/sound.js';

const SECTIONS = [
  { id: 'hero', create: createHero },
  { id: 'lab', create: createLab },
  { id: 'sculpt', create: createSculpt },
  { id: 'city', create: createCity },
  { id: 'sound', create: createSound },
];

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
let quality = isMobile || (navigator.hardwareConcurrency || 8) <= 4 ? 'low' : 'high';

const loader = createLoader();
const pointer = createPointer();

// Renderer
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
renderer.setClearColor(0x04050c, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;

const size = { w: window.innerWidth, h: window.innerHeight, aspect: window.innerWidth / window.innerHeight, pixelRatio: 1 };
const pixelRatioFor = (q) => Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : 1);
const post = createPost(renderer, size.w, size.h);

const qualityListeners = new Set();
const resizeListeners = new Set();
const fallbackCamera = new THREE.PerspectiveCamera(55, size.aspect, 0.1, 2000);

function applySize() {
  size.w = window.innerWidth; size.h = window.innerHeight; size.aspect = size.w / size.h;
  size.pixelRatio = pixelRatioFor(quality);
  renderer.setPixelRatio(size.pixelRatio);
  renderer.setSize(size.w, size.h, false);
  const samples = quality === 'high' && size.pixelRatio < 2 ? 4 : 0;
  for (const rt of [post.composer.renderTarget1, post.composer.renderTarget2]) {
    if (rt.samples !== samples) { rt.samples = samples; rt.dispose(); }
  }
  post.setSize(size.w, size.h, size.pixelRatio, quality);
  for (const s of live) {
    const cam = s.camera;
    if (cam && cam.isPerspectiveCamera) { cam.aspect = size.aspect; cam.updateProjectionMatrix(); }
    s.api.onResize && s.api.onResize(size.w, size.h);
  }
  resizeListeners.forEach((cb) => cb(size.w, size.h));
}

function setQuality(q) {
  if (q === quality) return;
  quality = q;
  applySize();
  qualityListeners.forEach((cb) => cb(quality));
  syncQualityBtn();
  toast(quality === 'high' ? 'High quality' : 'Low quality: lighter on your device');
}

// Shared per-frame state handed to section.update(dt, t, state)
const state = {
  progress: 0,       // active section scroll progress 0..1 (pinned range)
  enter: 0,          // 0..1 eased ramp over ~1.2s after the section became active
  transition: 0,     // 0..1 how close we are to a section boundary (screen dims + zoom blur)
  warp: 0,           // 0..1 hyperspace easter egg intensity
  audioLevel: 0,     // 0..1 loudness of master bus (0 when muted or audio never started)
  time: 0,
  pointer,
  quality,
  reducedMotion,
};

const live = []; // { id, el, api, scene, camera, ctx, enterT }

function makeCtx(def, el) {
  const pin = el.querySelector('.world-pin');
  const idx = SECTIONS.indexOf(def);
  const ctx = {
    THREE,
    id: def.id,
    renderer,
    el, pin,
    stage: el.querySelector('[data-stage]'),
    controls: el.querySelector('[data-controls]'),
    camera: new THREE.PerspectiveCamera(55, size.aspect, 0.1, 2000),
    pointer,
    size,
    reducedMotion,
    isMobile,
    get quality() { return quality; },
    get progress() { return scroll.progress[idx]; },
    get isActive() { return scroll.active === idx; },
    onQuality(cb) { qualityListeners.add(cb); return () => qualityListeners.delete(cb); },
    onResize(cb) { resizeListeners.add(cb); return () => resizeListeners.delete(cb); },
    setBloom: (b) => { if (scroll.active === idx) post.setBloom(b); },
    audio: getAudio,
    hasAudio,
    toast,
    pointerRay(camera = ctx.camera, target = new THREE.Raycaster()) {
      target.setFromCamera(new THREE.Vector2(pointer.x, pointer.y), camera);
      return target;
    },
    utils: { disposeObject, clamp, lerp, damp, smoothstep },
  };
  ctx.camera.position.set(0, 0, 10);
  return ctx;
}

const scroll = createScroll(SECTIONS.map((s) => document.getElementById(s.id)));

async function boot() {
  const steps = 1 + SECTIONS.length * 2;
  let done = 0;
  const step = async (label) => { done++; loader.set(done / steps, label); await new Promise((r) => setTimeout(r, 16)); };

  loader.set(0.02, 'Loading type');
  await Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]);
  await step('Type ready');
  applySize();

  for (const def of SECTIONS) {
    const el = document.getElementById(def.id);
    const ctx = makeCtx(def, el);
    let api;
    try {
      api = await def.create(ctx);
    } catch (err) {
      console.error(`[stun3d] section "${def.id}" failed to start`, err);
      api = { scene: new THREE.Scene() };
    }
    const entry = { id: def.id, el, ctx, api, scene: api.scene || new THREE.Scene(), camera: api.camera || ctx.camera, enterT: 0 };
    if (entry.camera.isPerspectiveCamera) { entry.camera.aspect = size.aspect; entry.camera.updateProjectionMatrix(); }
    live.push(entry);
    await step(`Built ${def.id}`);
    try { renderer.compile(entry.scene, entry.camera); } catch (e) { console.error(`[stun3d] compile ${def.id}`, e); }
    await step(`Compiled ${def.id}`);
  }
  loader.set(1, 'Ready');
  setTimeout(() => loader.done(), 250);
  start();
}

let current = -1;
let syncQualityBtn = () => {};
let lowFpsTime = 0;
const fps = createFps();
const trail = createCursorTrail(pointer, reducedMotion);
const warp = createWarp({
  reducedMotion,
  onPeak: () => scroll.scrollToIndex(scroll.active + 1, false),
});

function setActive(i) {
  if (i === current) return;
  const prev = live[current];
  if (prev && prev.api.onExit) prev.api.onExit();
  current = i;
  const next = live[i];
  post.setBloom(next.api.bloom);
  next.enterT = 0;
  if (next.api.onEnter) next.api.onEnter();
  setActiveNav(next.id);
}

function start() {
  bindSoundButton();
  syncQualityBtn = bindQualityButton(() => quality, setQuality);
  window.addEventListener('resize', applySize);
  const timer = new THREE.Timer();
  timer.connect(document);

  renderer.setAnimationLoop((ts) => {
    timer.update(ts);
    const dt = Math.min(timer.getDelta(), 0.05);
    state.time += dt;
    pointer.tick(dt);
    fps.tick(dt);
    trail.tick(dt);

    scroll.compute();
    setActive(scroll.active);
    const s = live[current];
    s.enterT += dt;

    warp.update(dt, size.aspect);
    state.progress = scroll.progress[current];
    state.enter = smoothstep(0, 1.2, s.enterT);
    state.transition = scroll.fade;
    state.warp = warp.amount;
    state.quality = quality;
    state.audioLevel = hasAudio() ? readLevel() : 0;

    if (s.api.update) s.api.update(dt, state.time, state);

    const u = post.final.uniforms;
    u.uTime.value = state.time;
    u.uFade.value = reducedMotion ? scroll.fade * 0.5 : scroll.fade;
    u.uWarp.value = warp.amount;
    u.uGrain.value = quality === 'high' ? 0.05 : 0.03;

    if (warp.amount > 0.45) post.render(warp.scene, warp.camera, dt);
    else post.render(s.scene, s.camera, dt);

    // auto-drop quality if the device is struggling
    if (quality === 'high' && state.time > 5 && fps.value < 28) {
      lowFpsTime += dt;
      if (lowFpsTime > 4) { lowFpsTime = 0; setQuality('low'); }
    } else lowFpsTime = 0;
  });
}

// Pause cleanly if the page is torn down
window.addEventListener('pagehide', (e) => { if (e.persisted) return; for (const s of live) s.api.dispose && s.api.dispose(); });

boot();
