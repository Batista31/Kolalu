// ---------- Audio: pitch detection, flute synth, shruthi drone ----------
let AC = null;
function ac() {
  if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
  if (AC.state === 'suspended') AC.resume();
  return AC;
}

// YIN pitch detector. Returns {freq, clarity} or null.
function yinDetect(buf, sr, minF = 80, maxF = 2600, thresh = 0.15) {
  const maxT = Math.min(Math.floor(sr / minF), Math.floor(buf.length / 2) - 1);
  const minT = Math.max(2, Math.floor(sr / maxF));
  const W = buf.length - maxT - 1;
  if (W < 64) return null;
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / buf.length);
  if (rms < 0.008) return null;
  const d = new Float32Array(maxT + 2);
  for (let t = 1; t <= maxT + 1; t++) {
    let s = 0;
    for (let i = 0; i < W; i++) { const v = buf[i] - buf[i + t]; s += v * v; }
    d[t] = s;
  }
  let run = 0; const c = new Float32Array(maxT + 2); c[0] = 1;
  for (let t = 1; t <= maxT + 1; t++) { run += d[t]; c[t] = run ? d[t] * t / run : 1; }
  let best = -1;
  for (let t = minT; t <= maxT; t++) {
    if (c[t] < thresh) { while (t + 1 <= maxT && c[t + 1] < c[t]) t++; best = t; break; }
  }
  if (best < 0) return null;
  const a = c[best - 1], b = c[best], cc = c[best + 1] ?? b;
  const den = a - 2 * b + cc;
  const tau = den ? best + (a - cc) / (2 * den) : best;
  return { freq: sr / tau, clarity: 1 - b, rms };
}

// Live microphone listener
const Mic = {
  stream: null, analyser: null, buf: null, running: false, cb: null, raf: 0,
  async start(cb) {
    this.cb = cb;
    if (this.running) return;
    const ctx = ac();
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const src = ctx.createMediaStreamSource(this.stream);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    src.connect(this.analyser);
    this.buf = new Float32Array(this.analyser.fftSize);
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.analyser.getFloatTimeDomainData(this.buf);
      const r = yinDetect(this.buf, ctx.sampleRate);
      if (this.cb) this.cb(r, ctx.currentTime);
      this.raf = requestAnimationFrame(loop);
    };
    loop();
  },
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    this.stream = null;
  }
};

// Flute-like synth
function playTone(freq, when = 0, dur = 0.6, vol = 0.35) {
  const ctx = ac();
  const t0 = ctx.currentTime + when;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, t0);
  out.gain.linearRampToValueAtTime(vol, t0 + 0.06);
  out.gain.setValueAtTime(vol, t0 + Math.max(0.07, dur - 0.08));
  out.gain.linearRampToValueAtTime(0, t0 + dur);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(6000, freq * 4);
  out.connect(lp); lp.connect(ctx.destination);
  // vibrato
  const vib = ctx.createOscillator(), vibG = ctx.createGain();
  vib.frequency.value = 5; vibG.gain.value = freq * 0.004;
  vib.connect(vibG);
  [[1, 1], [2, 0.18], [3, 0.06]].forEach(([h, g]) => {
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq * h; og.gain.value = g;
    vibG.connect(o.frequency);
    o.connect(og); og.connect(out);
    o.start(t0); o.stop(t0 + dur + 0.05);
  });
  vib.start(t0); vib.stop(t0 + dur + 0.05);
  // breath noise
  const nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * 0.04;
  const ns = ctx.createBufferSource(); ns.buffer = nb;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 2;
  ns.connect(bp); bp.connect(out); ns.start(t0);
}

// Shruthi box drone: Sa (low), Pa, Sa, Sa'
const Drone = {
  nodes: [], on: false,
  start(saFreq) {
    this.stop();
    const ctx = ac();
    const master = ctx.createGain(); master.gain.value = 0.0;
    master.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.8);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2500;
    master.connect(lp); lp.connect(ctx.destination);
    const base = saFreq / 2;
    // mandra Pa, Sa, Pa, Sa' (like a tanpura / shruthi box)
    [[base * 0.75, 0.5], [base, 0.7], [base * 1.5, 0.5], [base * 2, 0.35]].forEach(([f, g], i) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = (i - 1.5) * 1.5;
      const og = ctx.createGain(); og.gain.value = g * 0.25;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.15 + i * 0.07;
      const lg = ctx.createGain(); lg.gain.value = g * 0.12; lfo.connect(lg); lg.connect(og.gain);
      o.connect(og); og.connect(master); o.start(); lfo.start();
      this.nodes.push(o, lfo);
    });
    this.nodes.push(master);
    this.master = master;
    this.on = true;
  },
  stop() {
    this.nodes.forEach(n => { try { n.stop ? n.stop() : n.disconnect(); } catch (e) {} });
    if (this.master) this.master.disconnect();
    this.nodes = []; this.on = false;
  }
};

// Decode an audio file and track pitch offline -> [{t, freq}]
async function trackFile(file, onProgress) {
  const arr = await file.arrayBuffer();
  const ctx = ac();
  const ab = await ctx.decodeAudioData(arr);
  const sr = ab.sampleRate;
  const ch = ab.getChannelData(0);
  let mono = ch;
  if (ab.numberOfChannels > 1) { const r = ab.getChannelData(1); mono = new Float32Array(ch.length); for (let i = 0; i < ch.length; i++) mono[i] = (ch[i] + r[i]) / 2; }
  const win = 2048, hop = Math.floor(sr * 0.02), out = [];
  for (let i = 0; i + win < mono.length; i += hop) {
    const r = yinDetect(mono.subarray(i, i + win), sr);
    out.push({ t: i / sr, freq: r && r.clarity > 0.8 ? r.freq : 0 });
    if (out.length % 200 === 0) { onProgress && onProgress(i / mono.length); await new Promise(z => setTimeout(z)); }
  }
  return { frames: out, duration: ab.duration, hop: hop / sr };
}

// Turn pitch frames into note events (semitones relative to Sa)
function framesToNotes(frames, saFreq, hopSec, opts = {}) {
  const semis = frames.map(f => f.freq ? 12 * Math.log2(f.freq / saFreq) : null);
  // median smoothing (5)
  const sm = semis.map((v, i) => {
    const w = semis.slice(Math.max(0, i - 2), i + 3).filter(x => x !== null);
    if (v === null || w.length < 3) return null;
    w.sort((a, b) => a - b); return w[w.length >> 1];
  });
  const notes = []; let cur = null;
  const minFrames = Math.max(2, Math.round((opts.minNote || 0.08) / hopSec));
  sm.forEach((v, i) => {
    const r = v === null ? null : Math.round(v);
    if (cur && r === cur.semi) { cur.n++; cur.end = i; return; }
    if (cur && cur.n >= minFrames) notes.push(cur);
    cur = r === null ? null : { semi: r, n: 1, start: i, end: i };
  });
  if (cur && cur.n >= minFrames) notes.push(cur);
  // merge repeats separated by tiny gaps
  const merged = [];
  notes.forEach(n => {
    const last = merged[merged.length - 1];
    if (last && last.semi === n.semi && (n.start - last.end) * hopSec < 0.12) { last.n += n.n; last.end = n.end; }
    else merged.push({ ...n });
  });
  // bring into flute range (for singing/humming in a different octave)
  if (opts.fitRange && merged.length) {
    const sorted = merged.map(n => n.semi).sort((a, b) => a - b);
    const med = sorted[sorted.length >> 1];
    const shift = -12 * Math.floor((med + 2) / 12); // put the median note in madhya sthayi
    merged.forEach(n => n.semi += shift);
  }
  const unit = opts.unit || 0.25;
  return merged.map(n => ({ type: 'note', semi: n.semi, dur: Math.max(1, Math.round(n.n * hopSec / unit)), t: n.start * hopSec }));
}
