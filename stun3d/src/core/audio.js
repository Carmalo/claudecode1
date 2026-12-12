// Lazy shared WebAudio graph: sources -> master (gain) -> analyser -> destination.
// Must first be called from a user gesture (click/tap/keydown) to be audible.
let graph = null;
let muted = true;
const listeners = new Set();

export function getAudio() {
  if (!graph) {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.8;
    master.connect(analyser);
    analyser.connect(ctx.destination);
    graph = { ctx, master, analyser, data: new Uint8Array(analyser.frequencyBinCount) };
  }
  if (graph.ctx.state === 'suspended') graph.ctx.resume();
  return graph;
}

export function hasAudio() { return !!graph; }
export function isMuted() { return muted; }

export function setMuted(m) {
  muted = m;
  if (graph) {
    const g = graph.master.gain;
    g.cancelScheduledValues(graph.ctx.currentTime);
    g.setTargetAtTime(m ? 0 : 0.8, graph.ctx.currentTime, 0.05);
  }
  listeners.forEach((cb) => cb(muted));
}
export function onMuteChange(cb) { listeners.add(cb); return () => listeners.delete(cb); }

// 0..1 loudness of everything routed into master. Cheap; core calls it once per frame.
export function readLevel() {
  if (!graph || muted) return 0;
  graph.analyser.getByteTimeDomainData(graph.data);
  let sum = 0;
  for (let i = 0; i < graph.data.length; i++) { const v = (graph.data[i] - 128) / 128; sum += v * v; }
  return Math.min(1, Math.sqrt(sum / graph.data.length) * 3);
}
