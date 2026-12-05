// ---------- Audio: pitch detection, flute synth, shruthi drone ----------
let AC = null;
function ac() {
  if (!AC) { const C = window.AudioContext || window.webkitAudioContext; try { AC = new C({ latencyHint: 'playback' }); } catch (e) { AC = new C(); } }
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

// ---------- Flute tone ----------
// Each note is rendered once (offline) into a clean buffer and then just played back.
// No live oscillator stacks, so no crackling on phones.
let MASTER = null;
function out() {
  const ctx = ac();
  if (!MASTER) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.25;
    const g = ctx.createGain(); g.gain.value = 0.9;
    comp.connect(g); g.connect(ctx.destination);
    MASTER = comp;
  }
  return MASTER;
}
const TONES = new Map();
const ACTIVE = new Set();
async function renderFlute(freq, dur) {
  const sr = 44100, T = dur + 0.3, len = Math.ceil(T * sr);
  const oc = new OfflineAudioContext(1, len, sr);
  // bamboo-flute spectrum: strong fundamental, soft upper partials
  const real = new Float32Array([0, 0, 0, 0, 0, 0, 0]);
  const imag = new Float32Array([0, 1, 0.13, 0.05, 0.02, 0.008, 0.003]);
  const osc = oc.createOscillator();
  osc.setPeriodicWave(oc.createPeriodicWave(real, imag));
  osc.frequency.setValueAtTime(freq * Math.pow(2, -18 / 1200), 0);   // small scoop into the note
  osc.frequency.exponentialRampToValueAtTime(freq, 0.09);
  const vib = oc.createOscillator(); vib.frequency.value = 5.3;          // gentle, delayed vibrato
  const vibG = oc.createGain();
  const vs = Math.min(0.4, dur * 0.5);
  vibG.gain.setValueAtTime(0, 0); vibG.gain.setValueAtTime(0, vs); vibG.gain.linearRampToValueAtTime(freq * 0.004, Math.max(vs + 0.01, Math.min(1, dur)));
  vib.connect(vibG); vibG.connect(osc.frequency);
  const env = oc.createGain();
  const rel = Math.max(0.1, dur - 0.03);
  env.gain.setValueAtTime(0.0001, 0);
  env.gain.exponentialRampToValueAtTime(1, 0.06);
  env.gain.linearRampToValueAtTime(0.82, 0.22);
  env.gain.setValueAtTime(0.82, rel);
  env.gain.exponentialRampToValueAtTime(0.0001, rel + 0.22);
  osc.connect(env);
  // breath: a soft "chiff" at the start and a little air underneath
  const nb = oc.createBuffer(1, len, sr), nd = nb.getChannelData(0);
  for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
  const ns = oc.createBufferSource(); ns.buffer = nb;
  const bp = oc.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = Math.min(9000, freq * 2.2); bp.Q.value = 1.4;
  const ng = oc.createGain();
  ng.gain.setValueAtTime(0.0001, 0);
  ng.gain.exponentialRampToValueAtTime(0.09, 0.025);
  ng.gain.exponentialRampToValueAtTime(0.018, 0.16);
  ng.gain.setValueAtTime(0.018, rel);
  ng.gain.exponentialRampToValueAtTime(0.0001, rel + 0.18);
  ns.connect(bp); bp.connect(ng);
  const lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(8000, freq * 5); lp.Q.value = 0.4;
  env.connect(lp); ng.connect(lp); lp.connect(oc.destination);
  osc.start(0); vib.start(0); ns.start(0);
  osc.stop(T); vib.stop(T);
  const buf = await oc.startRendering();
  const ch = buf.getChannelData(0); let pk = 0;
  for (let i = 0; i < ch.length; i++) { const a = Math.abs(ch[i]); if (a > pk) pk = a; }
  if (pk > 0) { const k = 0.55 / pk; for (let i = 0; i < ch.length; i++) ch[i] *= k; }
  return buf;
}
function prepareTone(freq, dur) {
  const key = Math.round(freq * 4) + '_' + Math.round(dur * 20);
  if (!TONES.has(key)) {
    if (TONES.size > 300) TONES.delete(TONES.keys().next().value);
    TONES.set(key, renderFlute(freq, Math.round(dur * 20) / 20));
  }
  return TONES.get(key);
}
function playTone(freq, when = 0, dur = 0.6, vol = 0.9) {
  const ctx = ac(), target = ctx.currentTime + when;
  return prepareTone(freq, dur).then(buf => {
    const src = ctx.createBufferSource(); src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(g); g.connect(out());
    src.start(Math.max(target, ctx.currentTime + 0.01));
    ACTIVE.add(src); src.onended = () => ACTIVE.delete(src);
  });
}
function stopTones() { ACTIVE.forEach(s => { try { s.stop(); } catch (e) {} }); ACTIVE.clear(); }

// ---------- Shruthi drone (tanpura-like), rendered once as a seamless loop ----------
const DRONES = new Map();
async function renderDrone(sa) {
  const sr = 44100, T = 8, oc = new OfflineAudioContext(2, sr * T, sr);
  const base = sa / 2;
  const strings = [[base * 0.75, 0.55, -0.4], [base, 0.7, 0.3], [base, 0.6, -0.1], [base * 0.5, 0.5, 0.4]]; // Pa, Sa, Sa, low Sa
  strings.forEach(([f, amp, pan], si) => {
    const q = Math.round(f * T) / T; // whole cycles in the loop -> no click when it repeats
    const sum = oc.createGain(); sum.gain.value = 0;
    const lfo = oc.createOscillator(); lfo.frequency.value = (si + 1) / T; // breathing swell, also whole cycles
    const lg = oc.createGain(); lg.gain.value = amp * 0.35; lfo.connect(lg); lg.connect(sum.gain);
    const dc = oc.createConstantSource(); dc.offset.value = amp * 0.6; dc.connect(sum.gain);
    for (let h = 1; h <= 8; h++) {
      const o = oc.createOscillator(); o.frequency.value = q * h;
      const g = oc.createGain(); g.gain.value = 1 / Math.pow(h, 1.25) * (h === 1 ? 1 : 0.8);
      o.connect(g); g.connect(sum); o.start(0); o.stop(T);
    }
    const p = oc.createStereoPanner(); p.pan.value = pan;
    sum.connect(p); p.connect(oc.destination);
    lfo.start(0); dc.start(0); lfo.stop(T); dc.stop(T);
  });
  const buf = await oc.startRendering();
  let pk = 0;
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); }
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= 0.5 / pk; }
  return buf;
}
const Drone = {
  on: false, src: null, gain: null,
  async start(saFreq) {
    this.stop();
    this.on = true;
    const key = Math.round(saFreq * 10);
    if (!DRONES.has(key)) DRONES.set(key, renderDrone(saFreq));
    const buf = await DRONES.get(key);
    if (!this.on) return;
    const ctx = ac();
    this.src = ctx.createBufferSource(); this.src.buffer = buf; this.src.loop = true;
    this.gain = ctx.createGain(); this.gain.gain.setValueAtTime(0, ctx.currentTime); this.gain.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 1.2);
    this.src.connect(this.gain); this.gain.connect(ac().destination); this.src.start();
  },
  stop() {
    this.on = false;
    if (this.src) {
      const ctx = ac(), g = this.gain, s = this.src;
      g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(g.gain.value, ctx.currentTime); g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
      setTimeout(() => { try { s.stop(); } catch (e) {} }, 400);
    }
    this.src = null;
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
