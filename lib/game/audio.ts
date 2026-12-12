let ctx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

export function resumeAudio(): void {
  const c = ac();
  if (c && c.state === "suspended") void c.resume().catch(() => {});
}

function noise(c: AudioContext): AudioBuffer {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

function burst(opts: { dur: number; vol: number; freq: number; q?: number; type?: BiquadFilterType; sweepTo?: number }) {
  const c = ac();
  if (!c || c.state !== "running") return;
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const f = c.createBiquadFilter();
  f.type = opts.type ?? "lowpass";
  f.frequency.setValueAtTime(opts.freq, t);
  if (opts.sweepTo) f.frequency.exponentialRampToValueAtTime(opts.sweepTo, t + opts.dur);
  f.Q.value = opts.q ?? 1;
  const g = c.createGain();
  g.gain.setValueAtTime(opts.vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + opts.dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t, Math.random() * 0.5, opts.dur);
}

function tone(freq: number, endFreq: number, dur: number, vol: number, type: OscillatorType = "sine") {
  const c = ac();
  if (!c || c.state !== "running") return;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur);
}

const atten = (dist: number) => 1 / (1 + dist * 0.08);

export function playGunshot(): void {
  burst({ dur: 0.18, vol: 0.5, freq: 5000, sweepTo: 400 });
  tone(140, 40, 0.12, 0.5);
}
export function playEnemyShot(dist: number): void {
  const v = atten(dist);
  burst({ dur: 0.14, vol: 0.35 * v, freq: 3500, sweepTo: 600, type: "bandpass", q: 2 });
  tone(900, 300, 0.1, 0.12 * v, "square");
}
export function playHit(): void {
  tone(1200, 600, 0.05, 0.2, "triangle");
}
export function playReload(): void {
  tone(300, 200, 0.05, 0.2, "square");
  setTimeout(() => tone(220, 150, 0.08, 0.25, "square"), 900);
  setTimeout(() => burst({ dur: 0.06, vol: 0.3, freq: 2500, type: "highpass" }), 1800);
}
export function playFootstep(): void {
  burst({ dur: 0.08, vol: 0.12, freq: 400, sweepTo: 120 });
}
export function playExplosion(dist: number): void {
  const v = atten(dist);
  burst({ dur: 0.9, vol: 0.8 * v, freq: 1200, sweepTo: 60 });
  tone(90, 25, 0.7, 0.6 * v);
}
