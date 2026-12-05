// ---------- Settings ----------
const Settings = {
  get shruthi() { return localStorage.getItem('shruthi') || 'E'; },
  set shruthi(v) { localStorage.setItem('shruthi', v); },
  get oct() { return +(localStorage.getItem('saOct') || 0); },
  set oct(v) { localStorage.setItem('saOct', v); },
  get fine() { return +(localStorage.getItem('fine_' + this.shruthi) || 0); },
  set fine(v) { localStorage.setItem('fine_' + this.shruthi, v); },
  get names() { return localStorage.getItem('names') === 'long' ? 'long' : 'short'; },
  set names(v) { localStorage.setItem('names', v); },
  get saFreq() { return SHRUTHIS[this.shruthi].freq5 * Math.pow(2, this.oct) * Math.pow(2, this.fine / 1200); },
  get fingering() { try { return { ...DEFAULT_FINGERING, ...JSON.parse(localStorage.getItem('fingering') || '{}') }; } catch (e) { return { ...DEFAULT_FINGERING }; } },
  setFinger(k, v) { const f = JSON.parse(localStorage.getItem('fingering') || '{}'); f[k] = v; localStorage.setItem('fingering', JSON.stringify(f)); },
};

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pc12 = s => ((s % 12) + 12) % 12;
// Playback uses the standard shruthi pitch (E = 659.25 Hz, D# = 622.25 Hz); listening uses your calibrated Sa.
const semiFreq = semi => SHRUTHIS[Settings.shruthi].freq5 * Math.pow(2, Settings.oct) * Math.pow(2, semi / 12);
function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms); }
function loading(text) { return `<div class="loading"><span class="spinner"></span>${esc(text)}</div>`; }

// segmented controls with sliding thumb
function setSeg(seg, attr, val) {
  const btns = [...seg.querySelectorAll('button')];
  btns.forEach(b => b.classList.toggle('on', b.dataset[attr] === String(val)));
  const on = btns.find(b => b.classList.contains('on')), th = seg.querySelector('.thumb');
  if (on && th) requestAnimationFrame(() => { th.style.left = on.offsetLeft + 'px'; th.style.width = on.offsetWidth + 'px'; });
}

// ---------- Fingering helpers ----------
function fingerKey(semi) {
  if (semi < 0 && semi >= -7 && (semi + 12 === 5 || semi + 12 === 6)) return 'm' + (semi + 12);
  return pc12(semi);
}
const fingerFor = semi => Settings.fingering[fingerKey(semi)] || '0000000';
// full = plain fingers (black), half = half-holed (red), cross = cross fingering (blue)
function fingerType(semi) {
  const f = fingerFor(semi);
  if (f.includes('h')) return 'half';
  return /^1*0*$/.test(f) ? 'full' : 'cross';
}
function fingerText(semi) {
  const f = fingerFor(semi), closed = [], half = [];
  [...f].forEach((c, i) => { if (c === '1') closed.push(i + 1); if (c === 'h') half.push(i + 1); });
  const list = a => a.length > 2 && a.every((v, i) => !i || v === a[i - 1] + 1) ? `${a[0]}–${a[a.length - 1]}` : a.join(', ');
  const parts = [];
  parts.push(closed.length ? `Close hole${closed.length > 1 ? 's' : ''} ${list(closed)}` : 'All holes open');
  if (half.length) parts.push(`half-cover hole ${half.join(', ')}`);
  return parts.join(', ');
}

// ---------- Rendering ----------
const LONG = { S: 'Sa', R: 'Ri', G: 'Ga', M: 'Ma', P: 'Pa', D: 'Dha', N: 'Ni' };
function letter(tok) { return Settings.names === 'long' ? LONG[tok[0]] : tok[0]; }
function octClass(semi) { const o = octaveOf(semi); return o >= 2 ? 'tara2' : o === 1 ? 'tara' : o < 0 ? 'mandra' : ''; }
function swaraHTML(semi, spelling, withNum) {
  const tok = noteName(semi, spelling);
  const num = withNum && tok.length > 1 ? `<sub>${tok.slice(1)}</sub>` : '';
  return `<span class="sw t-${fingerType(semi)} ${octClass(semi)}">${letter(tok)}${num}</span>`;
}
function westernName(semi) {
  const saMidi = Math.round(69 + 12 * Math.log2(SHRUTHIS[Settings.shruthi].freq5 * Math.pow(2, Settings.oct) / 440));
  const m = saMidi + semi;
  return WESTERN[pc12(m)] + (Math.floor(m / 12) - 1);
}
function fluteSVG(semi) {
  if (semi < LOWEST || semi > HIGHEST) return `<div class="small muted" style="margin-top:8px">Outside the flute's range</div>`;
  const f = fingerFor(semi), W = 380, y = 26, xs = [104, 142, 180, 236, 274, 312, 352];
  let s = `<svg class="flute" viewBox="0 0 ${W} 58">
    <rect x="6" y="${y - 13}" width="${W - 12}" height="26" rx="13" fill="#e4d2b2" stroke="#8b6340" stroke-width="1"/>
    <ellipse cx="38" cy="${y}" rx="7" ry="5" fill="#6b4423"/>`;
  xs.forEach((x, i) => {
    const c = f[i];
    s += `<circle cx="${x}" cy="${y}" r="8.5" fill="#f8f2e6" stroke="${c === 'h' ? '#b02a1e' : '#6b4423'}" stroke-width="1.5"/>`;
    if (c === '1') s += `<circle cx="${x}" cy="${y}" r="9" fill="#1c1814"/>`;
    if (c === 'h') s += `<path d="M${x} ${y - 9} A9 9 0 0 0 ${x} ${y + 9} Z" fill="#b02a1e"/>`;
    s += `<text x="${x}" y="54" fill="#8a7a66" font-size="10" text-anchor="middle" font-family="system-ui">${i + 1}</text>`;
  });
  return s + `<text x="38" y="54" fill="#8a7a66" font-size="10" text-anchor="middle" font-family="system-ui">blow</text></svg>`;
}
function miniFlute(semi) {
  if (semi < LOWEST || semi > HIGHEST) return '';
  return '<span class="mini">' + [...fingerFor(semi)].map(c => `<i class="${c === '1' ? 'c' : c === 'h' ? 'h' : ''}"></i>`).join('') + '</span>';
}
function breathText(semi) { return breathFor(semi).text; }

// Notation: plain letters, coloured by fingering. Tap any swara for details.
function notationHTML(events, spelling, idxBase = 0) {
  let i = idxBase; const parts = [];
  events.forEach(e => {
    if (e.type === 'break') { parts.push({ html: '<span class="line-break"></span>' }); return; }
    if (e.type === 'bar') {
      for (let k = parts.length - 1; k >= 0; k--) if (parts[k].note) { parts[k].bar = e.double || parts[k].bar === 'bd' ? 'bd' : 'b'; break; } else if (parts[k].html) break;
      return;
    }
    parts.push({ note: true, i: i++, e, tok: e.tok || noteName(e.semi, spelling) });
  });
  return '<div class="notation">' + parts.map(p => p.html || `<span class="n${p.bar ? ' ' + p.bar : ''}" data-i="${p.i}" data-semi="${p.e.semi}" data-tok="${p.tok}">${swaraHTML(p.e.semi, { [pc12(p.e.semi)]: p.tok })}${p.e.dur > 1 ? `<span class="hold">${','.repeat(p.e.dur - 1)}</span>` : ''}</span>`).join('') + '</div>';
}
function bindNotation(root, opts = {}) {
  root.querySelectorAll('.n').forEach(n => n.onclick = () => openNoteSheet(+n.dataset.semi, n.dataset.tok, opts.onStart ? { onStart: () => opts.onStart(+n.dataset.i) } : {}));
}

// ---------- Pages & sheet ----------
let locks = 0;
function lock(on) { locks = Math.max(0, locks + (on ? 1 : -1)); document.body.classList.toggle('locked', locks > 0); }
function openPage(id) { const p = $('#' + id); if (!p.classList.contains('show')) { p.classList.add('show'); p.scrollTop = 0; lock(true); } }
function closePage(id) { const p = $('#' + id); if (p.classList.contains('show')) { p.classList.remove('show'); lock(false); } }
$$('[data-close]').forEach(b => b.onclick = () => closePage(b.dataset.close));

function openNoteSheet(semi, tok, opts = {}) {
  tok = tok || noteName(semi);
  const sp = { [pc12(semi)]: tok };
  const type = fingerType(semi);
  const typeLabel = { full: 'Full fingers', half: 'Half hole', cross: 'Cross fingering' }[type];
  const sthayi = ['Low (mandra)', 'Middle (madhya)', 'High (tara)', 'Very high'][octaveOf(semi) + 1];
  $('#sheetBody').innerHTML = `
    <div class="head">${swaraHTML(semi, sp, true)}
      <div><div class="nm">${esc(FULL_NAME[tok] || tok)}</div><div class="meta">${sthayi} · ${westernName(semi)} · ${semiFreq(semi).toFixed(0)} Hz</div>
      <span class="type t-${type}">${typeLabel}</span></div></div>
    ${fluteSVG(semi)}
    <p class="small" style="text-align:center;margin:8px 0 2px">${fingerText(semi)}</p>
    <p class="small muted" style="text-align:center;margin:0">${breathText(semi)}</p>
    <div class="row" style="margin-top:16px">
      <button class="btn dark grow" id="shPlay">Hear it</button>
      ${opts.onStart ? '<button class="btn grow" id="shStart">Start from here</button>' : ''}
    </div>`;
  $('#shPlay').onclick = () => playTone(semiFreq(semi), 0, 1.1);
  if (opts.onStart) $('#shStart').onclick = () => { closeSheet(); opts.onStart(); };
  $('#scrim').classList.add('show'); $('#sheet').classList.add('show');
  if (P.mode !== 'follow') playTone(semiFreq(semi), 0, 0.8);
}
function closeSheet() { $('#scrim').classList.remove('show'); $('#sheet').classList.remove('show'); }
$('#scrim').onclick = closeSheet;
// swipe sheet down to close
(() => { let y0 = null; const sh = $('#sheet');
  sh.addEventListener('touchstart', e => y0 = e.touches[0].clientY, { passive: true });
  sh.addEventListener('touchmove', e => { if (y0 !== null) { const d = e.touches[0].clientY - y0; if (d > 0) { sh.style.transition = 'none'; sh.style.transform = `translateY(${d}px)`; } } }, { passive: true });
  sh.addEventListener('touchend', e => { const d = (e.changedTouches[0].clientY - (y0 ?? 0)); sh.style.transition = ''; sh.style.transform = ''; if (d > 80) closeSheet(); y0 = null; });
})();

// ---------- Header ----------
function refreshHeader() {
  setSeg($('#shruthiTop'), 's', Settings.shruthi);
  $('#droneBtn').classList.toggle('on', Drone.on);
  $('#pDrone').classList.toggle('on', Drone.on);
}
function setShruthi(s) { Settings.shruthi = s; if (Drone.on) Drone.start(Settings.saFreq); refreshAll(); toast('Sa = ' + s); }
$$('#shruthiTop button').forEach(b => b.onclick = () => setShruthi(b.dataset.s));
function toggleDrone() { Drone.on ? Drone.stop() : Drone.start(Settings.saFreq); refreshHeader(); }
$('#droneBtn').onclick = toggleDrone; $('#pDrone').onclick = toggleDrone;

$$('nav.tabs button').forEach(b => b.onclick = () => {
  $$('nav.tabs button').forEach(x => x.classList.toggle('active', x === b));
  $$('section.tab').forEach(s => s.classList.toggle('active', s.id === 'tab-' + b.dataset.tab));
  window.scrollTo(0, 0);
  if (b.dataset.tab === 'settings') renderSettings();
  if (b.dataset.tab === 'notes') setSeg($('#sthayiSeg'), 'o', notesOct);
});
function raagaOptions(sel) {
  sel.innerHTML = '<option value="">All swaras</option>' + RAAGAS.map((r, i) => `<option value="${i}">${r.name}</option>`).join('');
}
function raagaSemis(r) {
  if (!r) return null;
  const s = new Set();
  parseNotation(r.aro + ' ' + r.ava, raagaSpellCtx(r)).forEach(e => e.type === 'note' && s.add(pc12(e.semi)));
  return s;
}

// ---------- LISTEN ----------
let listenRaaga = null, listening = false, recording = false, recFrames = [], recT0 = 0, recEvents = [];
raagaOptions($('#listenRaaga'));
$('#listenRaaga').onchange = e => { listenRaaga = e.target.value === '' ? null : RAAGAS[+e.target.value]; $('#hdrRaaga').textContent = listenRaaga ? listenRaaga.name : ''; lastShown = null; };

let lastStable = null, stableCount = 0, lastShown = null, lastHeard = 0;
function onPitchListen(r, t) {
  if (recording) recFrames.push({ t: t - recT0, freq: r && r.clarity > 0.8 ? r.freq : 0 });
  const big = $('#tSwara');
  if (!r || r.clarity < 0.8) {
    stableCount = 0;
    if (performance.now() - lastHeard > 700) { big.classList.add('idle'); $('#tNeedle').classList.remove('ok'); }
    return;
  }
  lastHeard = performance.now();
  const x = 12 * Math.log2(r.freq / Settings.saFreq);
  const near = Math.round(x), cents = Math.round((x - near) * 100);
  if (near === lastStable) stableCount++; else { lastStable = near; stableCount = 0; }
  if (stableCount < 2) return;
  const sp = raagaSpelling(listenRaaga);
  big.classList.remove('idle');
  if (lastShown !== near) {
    const allowed = raagaSemis(listenRaaga);
    const out = allowed && !allowed.has(pc12(near));
    big.innerHTML = swaraHTML(near, sp);
    big.firstChild.classList.add('pop');
    big.style.opacity = out ? .35 : 1;
    big.dataset.semi = near; big.dataset.tok = noteName(near, sp);
    $('#tFinger').innerHTML = fluteSVG(near);
    $('#tBreath').textContent = out ? 'Not in ' + listenRaaga.name : breathText(near);
    lastShown = near;
  }
  const nd = $('#tNeedle');
  nd.style.left = (50 + cents) + '%';
  nd.classList.toggle('ok', Math.abs(cents) <= 12);
  $('#tRead').textContent = `${westernName(near)} · ${cents > 0 ? '+' : ''}${cents} cents`;
}
$('#tSwara').onclick = () => { const d = $('#tSwara').dataset; if (d.semi !== undefined) openNoteSheet(+d.semi, d.tok); };
async function ensureMic(cb) {
  try { await Mic.start(cb); listening = true; updateMicBtn(); return true; }
  catch (e) { toast('Microphone blocked. Allow mic access.', 3500); return false; }
}
function updateMicBtn() { $('#micBtn').textContent = listening && Mic.cb === onPitchListen ? 'Stop listening' : 'Start listening'; }
$('#micBtn').onclick = async () => {
  if (listening && Mic.cb === onPitchListen) { Mic.stop(); listening = false; recording = false; resetRecBtn(); updateMicBtn(); return; }
  await ensureMic(onPitchListen);
};
function resetRecBtn() { $('#recBtn').innerHTML = 'Record'; }
$('#recBtn').onclick = async () => {
  if (!recording) {
    if (!(listening && Mic.cb === onPitchListen)) { if (!await ensureMic(onPitchListen)) return; }
    recFrames = []; recT0 = ac().currentTime; recording = true;
    $('#recBtn').innerHTML = '<span class="dot"></span> Stop';
    $('#recOut').innerHTML = '<p class="sub" style="margin:12px 0 0">Listening…</p>';
    $('#recActions').style.display = 'none'; $('#recAIout').innerHTML = '';
  } else {
    recording = false; resetRecBtn();
    const hop = recFrames.length > 1 ? (recFrames[recFrames.length - 1].t - recFrames[0].t) / (recFrames.length - 1) : 1 / 60;
    recEvents = framesToNotes(recFrames, Settings.saFreq, hop || 1 / 60, { fitRange: $('#recFit').checked, unit: 0.3 });
    if (!recEvents.length) { $('#recOut').innerHTML = '<p class="sub" style="margin:12px 0 0">No clear notes heard. Try again closer to the phone.</p>'; return; }
    $('#recOut').innerHTML = notationHTML(recEvents, raagaSpelling(listenRaaga));
    bindNotation($('#recOut'));
    $('#recActions').style.display = 'flex';
  }
};
$('#recPractice').onclick = () => openPlayer('My recording', recEvents, raagaSpelling(listenRaaga));
$('#recSave').onclick = () => {
  const title = prompt('Name this tune', 'My tune ' + new Date().toLocaleDateString());
  if (!title) return;
  saveSong({ title, kind: 'recording', raaga: listenRaaga ? listenRaaga.name : '', lines: [{ cue: '', notation: eventsToNotation(recEvents, raagaSpelling(listenRaaga)) }] });
  toast('Saved to your artifacts');
};
$('#recAI').onclick = async () => {
  const out = $('#recAIout'); out.innerHTML = loading('Finding the raaga…');
  try {
    const song = await aiCleanTranscription(eventsToNotation(recEvents, raagaSpelling(listenRaaga)), listenRaaga ? 'Student thinks raaga is ' + listenRaaga.name : '');
    out.innerHTML = ''; out.appendChild(songCard(song, true));
  } catch (e) { out.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
};

// ---------- SWARAS ----------
let notesOct = 0;
$$('#sthayiSeg button').forEach(b => b.onclick = () => { notesOct = +b.dataset.o; setSeg($('#sthayiSeg'), 'o', notesOct); renderNotesGrid(); });
function renderNotesGrid() {
  let html = '';
  for (let pc = 0; pc < 12; pc++) {
    const semi = notesOct * 12 + pc, ok = semi >= LOWEST && semi <= HIGHEST;
    html += `<div class="cell ${ok ? '' : 'dim'}" style="--i:${pc}" data-semi="${semi}">${swaraHTML(semi)}<br>${miniFlute(semi)}</div>`;
  }
  $('#notesGrid').innerHTML = html;
  $$('#notesGrid .cell').forEach(c => c.onclick = () => openNoteSheet(+c.dataset.semi));
}

raagaOptions($('#quizRaaga'));
let quiz = null;
function quizPool() {
  const r = $('#quizRaaga').value === '' ? null : RAAGAS[+$('#quizRaaga').value];
  const allowed = raagaSemis(r), pool = [];
  for (let s = -5; s <= 12; s++) if (!allowed || allowed.has(pc12(s))) pool.push(s);
  return { pool, sp: raagaSpelling(r) };
}
function stopQuiz() { if (listening && Mic.cb === onPitchQuiz) { Mic.stop(); listening = false; } quiz = null; $('#quizArea').innerHTML = ''; updateMicBtn(); }
$('#quizPlayBtn').onclick = async () => {
  const { pool, sp } = quizPool();
  quiz = { mode: 'play', pool, sp, score: 0, total: 0 };
  nextPlayQuiz();
  if (!await ensureMic(onPitchQuiz)) stopQuiz();
};
function nextPlayQuiz() {
  let t; do { t = quiz.pool[Math.floor(Math.random() * quiz.pool.length)]; } while (quiz.pool.length > 1 && t === quiz.target);
  quiz.target = t; quiz.hold = 0; quiz.total++;
  $('#quizArea').innerHTML = `<div class="card" style="margin-top:14px;text-align:center">
    <div class="small muted">Play this swara</div>
    <div class="big" style="font-size:88px;min-height:110px" id="qBig">${swaraHTML(t, quiz.sp)}</div>
    <div class="status" id="qStatus">Listening…</div>
    <div class="row" style="justify-content:center;margin-top:12px"><button class="btn" id="qShow">Fingering</button><button class="btn" id="qSkip">Skip</button><button class="btn" id="qStop">Stop</button></div>
    <div class="small muted" style="margin-top:10px">Score ${quiz.score} / ${quiz.total - 1}</div></div>`;
  $('#qBig').firstChild.classList.add('pop');
  $('#qShow').onclick = () => openNoteSheet(t, noteName(t, quiz.sp));
  $('#qSkip').onclick = nextPlayQuiz;
  $('#qStop').onclick = stopQuiz;
}
function onPitchQuiz(r) {
  if (!quiz || quiz.mode !== 'play' || quiz.done) return;
  const st = $('#qStatus'); if (!st) return;
  if (!r || r.clarity < 0.8) { quiz.hold = 0; return; }
  const x = 12 * Math.log2(r.freq / Settings.saFreq), near = Math.round(x);
  if (near === quiz.target && Math.abs(x - near) < 0.35) {
    if (++quiz.hold > 12) {
      quiz.score++; quiz.done = true; st.textContent = 'Correct'; st.className = 'status good';
      setTimeout(() => { if (quiz) { quiz.done = false; nextPlayQuiz(); } }, 700);
    }
  } else { quiz.hold = 0; st.innerHTML = 'You played ' + swaraHTML(near, quiz.sp); st.className = 'status'; }
}
$('#quizEarBtn').onclick = () => {
  const { pool, sp } = quizPool();
  if (listening && Mic.cb === onPitchQuiz) { Mic.stop(); listening = false; }
  quiz = { mode: 'ear', pool, sp, score: 0, total: 0 };
  nextEarQuiz();
};
function nextEarQuiz() {
  const t = quiz.pool[Math.floor(Math.random() * quiz.pool.length)];
  quiz.target = t; quiz.total++;
  $('#quizArea').innerHTML = `<div class="card" style="margin-top:14px">
    <div class="row"><span class="grow small muted">You hear Sa, then a mystery swara.</span><span class="small muted">${quiz.score} / ${quiz.total - 1}</span></div>
    <div class="row" style="margin-top:10px"><button class="btn dark grow" id="eAgain">Play again</button><button class="btn" id="eStop">Stop</button></div>
    <div class="quiz-opts">${quiz.pool.map((s, i) => `<div class="cell" style="--i:${i}" data-s="${s}">${swaraHTML(s, quiz.sp)}</div>`).join('')}</div></div>`;
  const play = () => { playTone(semiFreq(0), 0, 0.6); playTone(semiFreq(t), 0.8, 1.0); };
  play(); $('#eAgain').onclick = play; $('#eStop').onclick = stopQuiz;
  $$('#quizArea .cell').forEach(c => c.onclick = () => {
    const s = +c.dataset.s;
    if (s === t) { quiz.score++; c.classList.add('right'); setTimeout(nextEarQuiz, 650); }
    else { c.classList.remove('wrong'); void c.offsetWidth; c.classList.add('wrong'); playTone(semiFreq(s), 0, 0.6); }
  });
}

// ---------- RAAGAS ----------
function scaleHTML(text, r) {
  const ctx = raagaSpellCtx(r), sp = raagaSpelling(r);
  return parseNotation(text, ctx).filter(e => e.type === 'note').map(e => swaraHTML(e.semi, sp)).join(' ');
}
function renderRaagaList() {
  const q = $('#raagaSearch').value.trim().toLowerCase();
  const list = RAAGAS.map((r, i) => ({ r, i })).filter(({ r }) => !q || (r.name + ' ' + r.aka).toLowerCase().includes(q));
  $('#raagaList').innerHTML = list.map(({ r, i }, k) => `<div class="item" style="--i:${Math.min(k, 20)}" data-i="${i}"><div class="grow">
      <div class="name">${r.name}</div><div class="scale">${scaleHTML(r.aro, r)}</div></div><span class="chev">›</span></div>`).join('')
    + (q && !list.length ? `<div class="item" id="raagaAI"><div class="grow"><div class="name">“${esc(q)}”</div><div class="small muted">Not in the list. Ask AI</div></div><span class="chev">›</span></div>` : '');
  $$('#raagaList .item[data-i]').forEach(el => el.onclick = () => showRaaga(RAAGAS[+el.dataset.i]));
  const ai = $('#raagaAI'); if (ai) ai.onclick = () => aiRaaga(q);
}
$('#raagaSearch').oninput = renderRaagaList;
async function aiRaaga(name) {
  $('#rpTitle').textContent = name; $('#rpBody').innerHTML = loading('Asking AI…'); openPage('raagaPage');
  try {
    const r = await AI.call([{ text: `Give the Carnatic raaga "${name}" as JSON: {"name","mela","aro","ava","mood","aka","songs":[string]}. aro/ava use tokens like S R2 G3 M1 P D2 N3 S' (include variant numbers, ' for tara, . for mandra). If it's a Hindustani raag, give the closest Carnatic raaga and put the Hindustani name in aka.` }], { system: notationSystemPrompt() });
    r.songs = r.songs || []; r.aka = r.aka || ''; r.mood = r.mood || ''; r.mela = r.mela || '';
    showRaaga(r);
  } catch (e) { $('#rpBody').innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}
function showRaaga(r) {
  const sp = raagaSpelling(r), ctx = raagaSpellCtx(r);
  const aro = parseNotation(r.aro, ctx), ava = parseNotation(r.ava, ctx);
  const ex = raagaExercises(r);
  $('#rpTitle').textContent = r.name;
  $('#rpBody').innerHTML = `
    <h2 class="title">${esc(r.name)}</h2>
    <p class="sub">${esc(r.mood)}${r.aka ? `<br>Similar to ${esc(r.aka.replace(/ \((similar|close)\)/, ''))}` : ''}</p>
    <div class="card">
      <h3 style="margin-top:0">Arohanam</h3><div id="rAro">${notationHTML(aro, sp)}</div>
      <h3>Avarohanam</h3><div id="rAva">${notationHTML(ava, sp)}</div>
    </div>
    <div class="row"><button class="btn dark grow" id="rPractice">Practise scale</button><button class="btn grow" id="rListen">Use in Listen</button></div>
    <h3>Exercises</h3>
    <div class="list">${ex.map((x, i) => `<div class="item" style="--i:${i}" data-ex="${i}"><div class="grow">${x.name}</div><span class="chev">›</span></div>`).join('')}</div>
    ${(r.songs || []).length ? `<h3>Songs</h3><div class="list">${r.songs.map((s, i) => `<div class="item" style="--i:${i}" data-song="${esc(s)}"><div class="grow">${esc(s)}</div><span class="small muted">Notation ›</span></div>`).join('')}</div>` : ''}
    <button class="btn ghost" id="rMore" style="margin-top:14px">More songs and tips from AI</button>
    <div id="rMoreOut" class="answer"></div>`;
  bindNotation($('#rpBody'));
  $('#rPractice').onclick = () => openPlayer(r.name, [...aro, { type: 'bar', double: true }, { type: 'break' }, ...ava, { type: 'bar', double: true }], sp);
  $('#rListen').onclick = () => {
    const i = RAAGAS.indexOf(r);
    if (i >= 0) { $('#listenRaaga').value = i; $('#listenRaaga').onchange({ target: $('#listenRaaga') }); }
    closePage('raagaPage'); $('nav.tabs button[data-tab=listen]').click();
  };
  $$('#rpBody [data-ex]').forEach(b => b.onclick = () => { const x = ex[+b.dataset.ex]; openPlayer(r.name + ' · ' + x.name, parseNotation(x.text, ctx), sp); });
  $$('#rpBody [data-song]').forEach(b => b.onclick = () => {
    $('#songQuery').value = b.dataset.song + ' (raaga ' + r.name + ')';
    closePage('raagaPage'); $('nav.tabs button[data-tab=songs]').click(); getSongNotation();
  });
  $('#rMore').onclick = async () => {
    const o = $('#rMoreOut'); o.innerHTML = loading('Thinking…');
    try { o.textContent = await aiAsk(`For raaga ${r.name} (aro ${r.aro}, ava ${r.ava}): list 6 well-known songs (classical and film) a flute student can learn, then give key phrases and gamaka tips for the flute. Keep it short.`); }
    catch (e) { o.innerHTML = `<span class="err">${esc(e.message)}</span>`; }
  };
  openPage('raagaPage');
}

// ---------- PRACTICE PAGE ----------
// Timeline: every note is a block whose width = how long to hold it.
// Play along: the playhead only moves while you play the right swara; once you have held it long enough it moves on.
const P = { events: [], notes: [], sp: null, idx: 0, mode: null, timers: [], starts: [], total: 0, progress: 0, raf: 0, song: null };
const PPB = 64; // pixels per beat
const unitSec = () => 60 / +$('#pTempo').value;

function openPlayer(title, events, spelling, song) {
  stopPlayer();
  P.events = events; P.sp = spelling || DEFAULT_SPELL; P.notes = events.filter(e => e.type === 'note'); P.idx = 0; P.progress = 0;
  P.song = song || null;
  $('#pOrig').hidden = !(P.song && P.song.id);
  $('#pTitle').textContent = title;
  $('#pSheet').innerHTML = notationHTML(events, P.sp);
  const startFrom = i => { stopPlayer(); P.idx = i; P.progress = 0; markDone(); showCurrent(true); };
  bindNotation($('#pSheet'), { onStart: startFrom });
  buildTimeline(startFrom);
  showCurrent(true);
  setStatus('Each block shows how long to hold the swara.');
  openPage('player');
}
function buildTimeline(startFrom) {
  let beat = 0; const bars = [];
  P.starts = [];
  P.events.forEach(e => { if (e.type === 'note') { P.starts.push(beat); beat += e.dur; } else if (e.type === 'bar' && beat > 0) bars.push(beat); });
  P.total = beat;
  const semis = P.notes.map(n => n.semi), lo = Math.min(...semis), hi = Math.max(...semis);
  const H = 148, pad = 16, bh = 30;
  const yOf = s => hi === lo ? (H - bh) / 2 : pad + (hi - s) / (hi - lo) * (H - pad * 2 - bh);
  const track = $('#tlTrack');
  track.style.width = (beat * PPB + 600) + 'px';
  track.innerHTML = bars.map(b => `<span class="tl-bar" style="left:${b * PPB}px"></span>`).join('') +
    P.notes.map((n, i) => `<div class="tl-note t-${fingerType(n.semi)}" data-i="${i}" style="left:${P.starts[i] * PPB + 2}px;width:${n.dur * PPB - 4}px;top:${yOf(n.semi)}px">
      <span class="tl-fill"></span>${swaraHTML(n.semi, { [pc12(n.semi)]: n.tok || noteName(n.semi, P.sp) })}</div>`).join('');
  track.querySelectorAll('.tl-note').forEach(b => b.onclick = () => {
    const n = P.notes[+b.dataset.i];
    openNoteSheet(n.semi, n.tok || noteName(n.semi, P.sp), { onStart: () => startFrom(+b.dataset.i) });
  });
}
function setTimeline(beat, jump) {
  const track = $('#tlTrack'), w = $('#pTL').clientWidth;
  track.classList.toggle('jump', !!jump);
  track.style.transform = `translateX(${w * 0.28 - beat * PPB}px)`;
  const u = unitSec(), fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  $('#tlTime').textContent = `${fmt(beat * u)} / ${fmt(P.total * u)}`;
}
function setFill(i, frac) { const b = $(`#tlTrack .tl-note[data-i="${i}"] .tl-fill`); if (b) b.style.width = Math.min(100, frac * 100) + '%'; }
function markDone() {
  $$('#tlTrack .tl-note').forEach(b => { const i = +b.dataset.i; b.classList.toggle('done', i < P.idx); if (i >= P.idx) b.querySelector('.tl-fill').style.width = '0'; });
  $$('#pSheet .n').forEach(c => c.classList.toggle('done', +c.dataset.i < P.idx && P.mode === 'follow'));
}
function showCurrent(jump) {
  const n = P.notes[P.idx];
  $$('#pSheet .n').forEach(c => c.classList.toggle('cur', +c.dataset.i === P.idx));
  $$('#tlTrack .tl-note').forEach(b => b.classList.toggle('cur', +b.dataset.i === P.idx));
  if (jump) setTimeline(n ? P.starts[P.idx] : P.total, true);
  if (!n) { $('#pNow').innerHTML = '<span class="sw pop" style="color:var(--good)">✓</span>'; $('#pFinger').innerHTML = ''; $('#pBreath').textContent = ''; $('#pNext').innerHTML = ''; return; }
  $('#pNow').innerHTML = swaraHTML(n.semi, { [pc12(n.semi)]: n.tok || noteName(n.semi, P.sp) });
  $('#pNow').firstChild.classList.add('pop');
  $('#pNow').onclick = () => openNoteSheet(n.semi, n.tok || noteName(n.semi, P.sp));
  $('#pFinger').innerHTML = fluteSVG(n.semi);
  const secs = n.dur * unitSec();
  $('#pBreath').textContent = `Hold ${secs.toFixed(1)} s · ${breathText(n.semi)}`;
  const nx = P.notes.slice(P.idx + 1, P.idx + 5);
  $('#pNext').innerHTML = nx.length ? 'then ' + nx.map(e => swaraHTML(e.semi, P.sp)).join('') : '';
  const cur = $('#pSheet .n.cur'); if (cur) cur.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function setStatus(t, good) { const s = $('#pStatus'); s.innerHTML = t; s.className = 'status' + (good ? ' good' : ''); }
function stopPlayer() {
  P.timers.forEach(clearTimeout); P.timers = [];
  cancelAnimationFrame(P.raf);
  if (P.mode === 'play') stopTones();
  if (P.mode === 'follow') { Mic.stop(); listening = false; updateMicBtn(); }
  P.mode = null;
  $$('#tlTrack .tl-note').forEach(b => b.classList.remove('hit'));
  $('#pPlay').textContent = 'Listen'; $('#pFollow').textContent = 'Play along';
}
$('#pClose').onclick = () => { stopPlayer(); closePage('player'); };
$('#pOrig').onclick = () => { const n = P.notes[Math.min(P.idx, P.notes.length - 1)]; if (P.song) openSongAudio(P.song, n && n.line != null ? n.line : 0); };
$('#pTempo').oninput = () => { if (P.mode !== 'play') { showCurrent(); setTimeline(P.notes[P.idx] ? P.starts[P.idx] + Math.min(P.progress / unitSec(), P.notes[P.idx].dur) : P.total); } };

// Listen: the app plays, the timeline scrolls in time
$('#pPlay').onclick = async () => {
  if (P.mode === 'play') return stopPlayer();
  stopPlayer(); P.mode = 'play'; $('#pPlay').textContent = 'Stop';
  const unit = unitSec();
  // render every note first, so playback is smooth
  setStatus('Getting the flute ready…');
  await Promise.all(P.notes.map(n => prepareTone(semiFreq(n.semi), Math.max(0.15, n.dur * unit * 0.95))));
  if (P.mode !== 'play') return;
  setStatus('');
  const run = from => {
    P.idx = from; P.progress = 0; markDone();
    let t = 0;
    for (let i = from; i < P.notes.length; i++) {
      const n = P.notes[i], d = n.dur * unit;
      playTone(semiFreq(n.semi), t + 0.05, Math.max(0.15, d * 0.95));
      P.timers.push(setTimeout(() => { P.idx = i; showCurrent(); }, (t + 0.05) * 1000));
      t += d;
    }
    const t0 = performance.now() + 50, b0 = P.starts[from] || 0;
    cancelAnimationFrame(P.raf);
    const tick = () => {
      if (P.mode !== 'play') return;
      const beat = b0 + Math.max(0, (performance.now() - t0) / 1000 / unit);
      setTimeline(Math.min(beat, P.total));
      const i = P.idx, n = P.notes[i];
      if (n) setFill(i, (beat - P.starts[i]) / n.dur);
      $$('#tlTrack .tl-note').forEach(b => b.classList.toggle('done', +b.dataset.i < P.idx));
      P.raf = requestAnimationFrame(tick);
    };
    tick();
    P.timers.push(setTimeout(() => { if ($('#pLoop').checked && P.mode === 'play') run(0); else { stopPlayer(); P.idx = 0; P.progress = 0; markDone(); showCurrent(true); } }, t * 1000 + 300));
  };
  run(P.idx >= P.notes.length - 1 ? 0 : P.idx);
};

// Play along: you play, the timeline waits for you
$('#pFollow').onclick = async () => {
  if (P.mode === 'follow') return stopPlayer();
  stopPlayer();
  if (P.idx >= P.notes.length) P.idx = 0;
  P.mode = 'follow'; P.progress = 0; P.last = 0; P.t0 = performance.now();
  markDone(); showCurrent(true);
  $('#pFollow').textContent = 'Stop';
  setStatus('Play the highlighted swara. The timeline moves while you hold it.');
  if (!await ensureMic(onPitchFollow)) stopPlayer();
};
function onPitchFollow(r) {
  if (P.mode !== 'follow') return;
  const n = P.notes[P.idx]; if (!n) return;
  const now = performance.now(), dt = P.last ? Math.min(0.1, (now - P.last) / 1000) : 0; P.last = now;
  const block = $(`#tlTrack .tl-note[data-i="${P.idx}"]`);
  let ok = false, near = null;
  if (r && r.clarity >= 0.8) {
    const x = 12 * Math.log2(r.freq / Settings.saFreq); near = Math.round(x);
    ok = near === n.semi && Math.abs(x - near) < 0.4;
  }
  if (block) block.classList.toggle('hit', ok);
  const need = n.dur * unitSec();
  if (!ok) {
    setStatus(near === null ? `Waiting for ${swaraHTML(n.semi, P.sp)}` : `Hearing ${swaraHTML(near, P.sp)} · play ${swaraHTML(n.semi, P.sp)}`);
    return;
  }
  P.progress += dt;
  const frac = Math.min(1, P.progress / need);
  setFill(P.idx, frac);
  setTimeline(P.starts[P.idx] + frac * n.dur);
  setStatus(`Hold ${swaraHTML(n.semi, P.sp)} · ${Math.max(0, need - P.progress).toFixed(1)} s`, true);
  if (P.progress < need * 0.9) return;
  // note complete -> next
  P.idx++; P.progress = 0; markDone();
  if (P.idx >= P.notes.length) {
    setStatus(`Finished in ${((performance.now() - P.t0) / 1000).toFixed(1)} s`, true);
    if ($('#pLoop').checked) { P.idx = 0; P.t0 = performance.now(); markDone(); showCurrent(true); }
    else { stopPlayer(); showCurrent(); }
    return;
  }
  showCurrent();
}

// ---------- SONGS / ARTIFACTS ----------
// Every saved notation is an "artifact": kind = song | note | recording
function getSongs() { try { return JSON.parse(localStorage.getItem('songs') || '[]'); } catch (e) { return []; } }
function saveSong(s) {
  const all = getSongs(); s.id = s.id || Date.now(); s.kind = s.kind || 'song'; s.saved = s.saved || new Date().toISOString();
  const i = all.findIndex(x => x.id === s.id); if (i >= 0) all[i] = s; else all.unshift(s);
  localStorage.setItem('songs', JSON.stringify(all)); renderSaved(); return s;
}
function deleteSong(id) { localStorage.setItem('songs', JSON.stringify(getSongs().filter(s => s.id !== id))); if (window.mediaDelete) mediaDelete(id); renderSaved(); }
function songSpelling(song) {
  if (song.scale) return raagaSpelling({ aro: song.scale, ava: '' });
  const r = RAAGAS.find(x => song.raaga && x.name.toLowerCase() === String(song.raaga).toLowerCase());
  return r ? raagaSpelling(r) : DEFAULT_SPELL;
}
function songEvents(song) {
  const ev = [], ctx = song.scale ? raagaSpellCtx({ aro: song.scale, ava: '' }) : null;
  (song.lines || []).forEach((l, li) => {
    const reps = Math.max(1, Math.min(8, +l.repeat || 1));
    for (let r = 0; r < reps; r++) {
      if (ev.length) ev.push({ type: 'break' });
      parseNotation(l.notation || '', ctx).forEach(e => ev.push({ ...e, line: li }));
      const last = ev[ev.length - 1];
      if (last && last.type === 'bar') last.double = true; else ev.push({ type: 'bar', double: true });
    }
  });
  return ev;
}
const PLAY_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>';
function songCard(song, unsaved) {
  const sp = songSpelling(song), ctx = song.scale ? raagaSpellCtx({ aro: song.scale, ava: '' }) : null;
  const div = document.createElement('div'); div.className = 'card'; div.style.cssText = 'margin-top:14px;animation:rise .45s var(--ease) both';
  let idx = 0;
  const conf = song.confidence && song.confidence !== 'high' ? `<span class="tag">${song.confidence === 'low' ? 'Rough guess' : 'Check by ear'}</span>` : '';
  const lines = (song.lines || []).map((l, li) => {
    const ev = parseNotation(l.notation || '', ctx);
    const rep = +l.repeat > 1 ? ` <span class="tag">×${+l.repeat}</span>` : '';
    const ready = song.media && l.t != null;
    const h = `<div class="song-line"><div class="line-head"><span class="cue">${esc(l.cue || 'Line ' + (li + 1))}${rep}</span>
      <button class="mini-btn${ready ? ' ready' : ''}" data-line="${li}">${PLAY_ICON} Song</button></div>
      ${l.original ? `<div class="orig">${esc(l.original)}</div>` : ''}${notationHTML(ev, sp, idx)}</div>`;
    idx += ev.filter(e => e.type === 'note').length; return h;
  }).join('');
  div.innerHTML = `<div class="row"><div class="grow" style="font-family:var(--serif);font-size:22px;font-weight:600">${esc(song.title || 'Untitled')}</div>${conf}</div>
    <div class="small muted">${[song.raaga, song.tala, song.language, 'Sa = ' + Settings.shruthi].filter(Boolean).map(esc).join(' · ')}</div>
    ${lines}
    ${song.notes ? `<p class="small muted" style="white-space:pre-wrap">${esc(song.notes)}</p>` : ''}
    ${song.tips ? `<details style="margin-top:10px"><summary class="small">Playing tips</summary><div class="small muted" style="white-space:pre-wrap;margin-top:8px">${esc(song.tips)}</div></details>` : ''}
    <div class="row" style="margin-top:14px">
      <button class="btn dark grow" data-a="play">Practise</button>
      ${unsaved ? '<button class="btn grow" data-a="save">Save as artifact</button>' : '<button class="btn" data-a="export">Export</button>'}
      <button class="btn" data-a="edit">Edit</button>
      ${unsaved ? '' : '<button class="btn" data-a="del">Delete</button>'}
    </div>`;
  bindNotation(div);
  div.querySelectorAll('.mini-btn[data-line]').forEach(b => b.onclick = () => openSongAudio(song, +b.dataset.line));
  div.querySelector('[data-a=play]').onclick = () => openPlayer(song.title || 'Song', songEvents(song), sp, song);
  const sv = div.querySelector('[data-a=save]');
  if (sv) sv.onclick = () => { saveSong(song); toast('Saved to your artifacts'); sv.outerHTML = '<button class="btn" disabled>Saved</button>'; };
  const ex = div.querySelector('[data-a=export]'); if (ex) ex.onclick = () => exportArtifact(song);
  const dl = div.querySelector('[data-a=del]');
  if (dl) dl.onclick = () => { if (confirm('Delete "' + song.title + '"?')) { deleteSong(song.id); div.remove(); if ($('#artPage').classList.contains('show')) closePage('artPage'); } };
  div.querySelector('[data-a=edit]').onclick = () => editSong(song, div);
  return div;
}
function editSong(song, near) {
  const s = song || { title: '', raaga: '', lines: [] };
  const text = (s.lines || []).map(l => (l.cue ? '# ' + l.cue + '\n' : '') + l.notation).join('\n');
  const wrap = document.createElement('div'); wrap.className = 'card'; wrap.style.animation = 'rise .4s var(--ease) both';
  wrap.innerHTML = `<input type="text" class="eTitle" placeholder="Title" value="${esc(s.title)}">
    <input type="text" class="eRaaga" placeholder="Raaga (optional)" value="${esc(s.raaga || '')}" style="margin-top:8px">
    <textarea class="eText" style="margin-top:8px;min-height:170px" placeholder="S R G P , D | S' , D P ||">${esc(text)}</textarea>
    <p class="small muted">Use S R G M P D N. Add ' for high (S') and . for low (P.). A comma holds the note and | marks a bar. Lines starting with # are lyric cues. You can add a number (R1, G2, M2, D1, N3) when the swara isn't the usual one.</p>
    <div class="row"><button class="btn dark grow eSave">Save</button><button class="btn eCancel">Cancel</button></div>`;
  if (near && near.parentElement) near.before(wrap);
  else { $('nav.tabs button[data-tab=songs]').click(); $('#savedSongs').prepend(wrap); }
  wrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
  wrap.querySelector('.eCancel').onclick = () => wrap.remove();
  wrap.querySelector('.eSave').onclick = () => {
    const lines = []; let cue = '';
    wrap.querySelector('.eText').value.split('\n').forEach(L => { L = L.trim(); if (!L) return; if (L.startsWith('#')) cue = L.slice(1).trim(); else { lines.push({ cue, notation: L }); cue = ''; } });
    const old = s.lines || [];
    const saved = saveSong({ ...s, title: wrap.querySelector('.eTitle').value || 'Untitled', raaga: wrap.querySelector('.eRaaga').value,
      lines: lines.map((l, i) => ({ ...(old[i] || {}), ...l })) });
    Object.assign(s, saved);
    toast('Saved');
    if (near && near.parentElement) near.replaceWith(songCard(saved, false));
    wrap.remove();
  };
}
function renderSaved() {
  const host = $('#savedSongs'); host.innerHTML = '';
  const all = getSongs();
  if (window.renderArtifacts) renderArtifacts();
  if (!all.length) { host.innerHTML = '<p class="sub">Songs and notes you save appear here.</p>'; return; }
  host.appendChild(artifactList(all.slice(0, 3)));
}
$('#newSongBtn').onclick = () => editSong(null);

async function getSongNotation() {
  const q = $('#songQuery').value.trim(); if (!q) return toast('Type a song name');
  const out = $('#songOut'); out.innerHTML = loading('Writing notation for Sa = ' + Settings.shruthi + '…');
  $('#songGo').disabled = true;
  try { const song = await aiSongNotation(q); out.innerHTML = ''; out.appendChild(songCard(song, true)); }
  catch (e) { out.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
  $('#songGo').disabled = false;
}
$('#songGo').onclick = getSongNotation;
$('#songQuery').onkeydown = e => { if (e.key === 'Enter') getSongNotation(); };

$('#fileLocal').onclick = async () => {
  const f = $('#audioFile').files[0]; if (!f) return toast('Choose an audio file first');
  const out = $('#fileOut'); out.innerHTML = loading('Listening to the file…');
  try {
    const { frames, hop } = await trackFile(f);
    const ev = framesToNotes(frames, Settings.saFreq, hop, { fitRange: true, unit: 0.3 });
    if (!ev.length) { out.innerHTML = '<div class="err">No clear melody found. Try "With AI" for full songs.</div>'; return; }
    const lines = []; for (let i = 0; i < ev.length; i += 12) lines.push({ cue: '', notation: eventsToNotation(ev.slice(i, i + 12), DEFAULT_SPELL) });
    const song = { title: f.name.replace(/\.[^.]+$/, ''), lines };
    out.innerHTML = ''; out.appendChild(songCard(song, true));
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Clean up with AI'; b.style.marginTop = '4px'; out.appendChild(b);
    b.onclick = async () => {
      b.disabled = true; b.textContent = 'Asking AI…';
      try { out.appendChild(songCard(await aiCleanTranscription(lines.map(l => l.notation).join(' | '), $('#audioHint').value), true)); }
      catch (e) { out.insertAdjacentHTML('beforeend', `<div class="err">${esc(e.message)}</div>`); }
      b.remove();
    };
  } catch (e) { out.innerHTML = `<div class="err">Could not read this file.</div>`; }
};
$('#fileAI').onclick = async () => {
  const f = $('#audioFile').files[0]; if (!f) return toast('Choose an audio file first');
  if (f.size > 18e6) return toast('File is too big (max about 18 MB). Trim it first.', 3500);
  const out = $('#fileOut'); out.innerHTML = loading('Transcribing with AI…');
  try { out.innerHTML = ''; out.appendChild(songCard(await aiTranscribeAudio(f, $('#audioHint').value), true)); }
  catch (e) { out.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
};
$('#askBtn').onclick = async () => {
  const q = $('#askQ').value.trim(); if (!q) return;
  const o = $('#askOut'); o.innerHTML = loading('Thinking…');
  try { o.textContent = await aiAsk(q); } catch (e) { o.innerHTML = `<span class="err">${esc(e.message)}</span>`; }
};

// ---------- SETTINGS ----------
function renderSettings() {
  setSeg($('#shruthiSeg'), 's', Settings.shruthi);
  setSeg($('#nameSeg'), 'n', Settings.names);
  $('#octLow').checked = Settings.oct === -1;
  $('#fine').value = Settings.fine; $('#fineVal').textContent = Settings.fine + ' cents';
  $('#aiKey').value = AI.key;
  const m = AI.model, sel = $('#aiModel');
  if (![...sel.options].some(o => o.value === m)) sel.insertAdjacentHTML('beforeend', `<option value="${esc(m)}">${esc(m)}</option>`);
  sel.value = m;
  renderFingerEdit();
}
$$('#shruthiSeg button').forEach(b => b.onclick = () => setShruthi(b.dataset.s));
$('#octLow').onchange = e => { Settings.oct = e.target.checked ? -1 : 0; if (Drone.on) Drone.start(Settings.saFreq); refreshAll(); };
$$('#nameSeg button').forEach(b => b.onclick = () => { Settings.names = b.dataset.n; refreshAll(); });
$('#fine').oninput = e => { Settings.fine = +e.target.value; $('#fineVal').textContent = e.target.value + ' cents'; };
$('#fine').onchange = () => { if (Drone.on) Drone.start(Settings.saFreq); };
$('#aiKey').onchange = e => { localStorage.setItem('ai_key', e.target.value.trim()); toast('Key saved'); };
$('#aiModel').onchange = e => localStorage.setItem('ai_model', e.target.value);
$('#aiTest').onclick = async () => {
  localStorage.setItem('ai_key', $('#aiKey').value.trim());
  const o = $('#aiTestOut'); o.innerHTML = loading('Checking…');
  try {
    const models = (await AI.listModels()).filter(m => /gemini/.test(m) && !/embedding|tts|image|live|audio/.test(m));
    const sel = $('#aiModel'), cur = AI.model;
    sel.innerHTML = '<option value="gemini-flash-latest">gemini-flash-latest</option>' + models.filter(m => m !== 'gemini-flash-latest').map(m => `<option>${esc(m)}</option>`).join('');
    sel.value = [...sel.options].some(o => o.value === cur) ? cur : 'gemini-flash-latest';
    o.textContent = 'Key works.';
  } catch (e) { o.innerHTML = `<span class="err">${esc(e.message)}</span>`; }
};
$('#calibBtn').onclick = async () => {
  const o = $('#calibOut'), samples = [];
  o.textContent = 'Play Sa (top three holes closed), long and steady…';
  const prevCb = Mic.cb, wasListening = listening;
  if (!await ensureMic(r => { if (r && r.clarity > 0.85) samples.push(r.freq); })) return;
  setTimeout(() => {
    if (!wasListening) { Mic.stop(); listening = false; } else Mic.cb = prevCb;
    updateMicBtn();
    if (samples.length < 30) { o.textContent = 'Could not hear a steady note. Try again.'; return; }
    samples.sort((a, b) => a - b);
    const f = samples[samples.length >> 1];
    let best = null;
    for (const k of Object.keys(SHRUTHIS)) for (const oc of [0, -1]) {
      const c = 1200 * Math.log2(f / (SHRUTHIS[k].freq5 * Math.pow(2, oc)));
      if (!best || Math.abs(c) < Math.abs(best.c)) best = { k, oc, c };
    }
    if (Math.abs(best.c) > 70) { o.textContent = `Heard ${f.toFixed(0)} Hz, which isn't close to E or D#.`; return; }
    Settings.shruthi = best.k; Settings.oct = best.oc; Settings.fine = Math.round(best.c);
    refreshAll();
    o.textContent = `${best.k} flute, ${best.c > 0 ? '+' : ''}${Math.round(best.c)} cents. Saved.`;
  }, 3000);
};
function renderFingerEdit() {
  const f = Settings.fingering;
  const keys = ['m5', 'm6', 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 6];
  $('#fingerEdit').innerHTML = keys.map(k => {
    const semi = typeof k === 'string' ? +k.slice(1) - 12 : k;
    return `<div class="hole-row">${swaraHTML(semi, null, true)}<span class="holes" data-k="${k}">${[...f[k]].map((c, i) => `<span data-h="${i}" class="${c === '1' ? 'c' : c === 'h' ? 'h' : ''}"></span>`).join('')}</span></div>`;
  }).join('');
  $$('#fingerEdit .holes span').forEach(sp => sp.onclick = () => {
    const k = sp.parentElement.dataset.k, i = +sp.dataset.h;
    const cur = [...Settings.fingering[k]]; cur[i] = { '1': 'h', 'h': '0', '0': '1' }[cur[i]];
    Settings.setFinger(k, cur.join('')); renderFingerEdit(); renderNotesGrid();
  });
  $$('#fingerEdit .sw').forEach((el, j) => { const k = keys[j]; const semi = typeof k === 'string' ? +k.slice(1) - 12 : k; el.style.cursor = 'pointer'; el.onclick = () => playTone(semiFreq(semi), 0, 0.7); });
}
$('#fingerReset').onclick = () => { if (confirm('Reset all fingerings?')) { localStorage.removeItem('fingering'); renderFingerEdit(); renderNotesGrid(); } };

function refreshAll() { refreshHeader(); renderNotesGrid(); renderSettings(); renderRaagaList(); lastShown = null; }
refreshAll();
window.addEventListener('resize', () => { refreshHeader(); setSeg($('#sthayiSeg'), 'o', notesOct); renderSettings(); });

// Android back button (in the APK): close the top-most sheet / page first. Returns true if something closed.
window.kolaluBack = () => {
  if ($('#sheet').classList.contains('show')) { closeSheet(); return true; }
  if ($('#player').classList.contains('show')) { stopPlayer(); closePage('player'); return true; }
  for (const id of ['artPage', 'raagaPage', 'profilePage']) if ($('#' + id).classList.contains('show')) { closePage(id); return true; }
  const listen = $('nav.tabs button[data-tab=listen]');
  if (!listen.classList.contains('active')) { listen.click(); return true; }
  return false;
};
window.venuBack = window.kolaluBack;

const IN_APK = /KolaluApp|VenuApp/.test(navigator.userAgent);
if (!IN_APK && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
