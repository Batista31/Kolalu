// ---------- Kolalu: profile, notes import, artifacts, original-song audio ----------

// ---- small IndexedDB store for song audio files ----
const IDB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('kolalu', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('media');
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async op(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction('media', mode); const q = fn(tx.objectStore('media')); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); },
  put(k, v) { return this.op('readwrite', s => s.put(v, k)); },
  get(k) { return this.op('readonly', s => s.get(k)); },
  del(k) { return this.op('readwrite', s => s.delete(k)); },
};
window.mediaDelete = id => IDB.del(String(id)).catch(() => {});

function openExternal(url) {
  if (IN_APK) location.href = url; // the app hands it to YouTube / the browser
  else window.open(url, '_blank', 'noopener');
}
const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function parseTime(str) {
  const m = String(str).trim().match(/^(?:(\d+):)?(\d{1,2})(?:\.\d+)?$/);
  return m ? (+(m[1] || 0)) * 60 + +m[2] : null;
}
function youtubeId(url) {
  const m = String(url).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : null;
}
function ensureSaved(song) {
  if (!getSongs().some(s => s.id === song.id)) { saveSong(song); toast('Saved to your artifacts'); }
  return song;
}
function persist(song) { saveSong(song); }

// ---- hear the original song for one line ----
let segTimer = null;
function playSegment(audio, start, end) {
  clearInterval(segTimer);
  audio.currentTime = start;
  audio.play();
  segTimer = setInterval(() => { if (audio.currentTime >= end || audio.paused) { audio.pause(); clearInterval(segTimer); } }, 120);
}
function lineEnd(song, li, start) {
  for (let k = li + 1; k < song.lines.length; k++) { const t = song.lines[k].t; if (t != null && t > start) return t; }
  return start + 20;
}
async function openSongAudio(song, li) {
  const line = song.lines[li] || {};
  const media = song.media || null;
  const t = line.t;
  const label = line.cue || 'Line ' + (li + 1);
  const yt = media && media.type === 'youtube' ? youtubeId(media.url) : null;
  let html = `<div class="nm">Original song</div><div class="meta">${esc(song.title || 'Untitled')} · ${esc(label)}${t != null ? ' · starts ' + fmtTime(t) : ''}</div>`;
  if (media && media.type === 'file') {
    html += `<audio id="saAudio" controls preload="auto"></audio>
      <div class="row" style="margin-top:10px">
        <button class="btn dark grow" id="saPlayLine" ${t == null ? 'disabled' : ''}>Play this line</button>
        <button class="btn grow" id="saMark">Line starts here</button>
      </div>
      <p class="small muted" style="margin:8px 0 0">Play the song, pause where this line begins, then tap "Line starts here".</p>`;
  } else if (yt) {
    html += `<div class="row" style="margin-top:14px">
        <button class="btn dark grow" id="saYt" ${t == null ? 'disabled' : ''}>Open this line on YouTube</button></div>
      <div class="row" style="margin-top:10px"><input type="text" id="saTime" placeholder="Line starts at (e.g. 1:05)" value="${t != null ? fmtTime(t) : ''}" class="grow" style="width:auto"><button class="btn" id="saSetTime">Set</button></div>`;
  } else {
    html += `<p class="small muted" style="margin:10px 0 0">Add the song once and every line can play its own part.</p>`;
  }
  html += `<div style="margin-top:12px">
      <label class="opt" for="saFile"><div class="grow">Add the song from your phone<small>An mp3 or video you already have</small></div><span class="chev">›</span></label>
      <input type="file" id="saFile" accept="audio/*,video/*" hidden>
      <div class="opt" id="saLink"><div class="grow">Paste a YouTube link<small>Opens YouTube at this line</small></div><span class="chev">›</span></div>
      <div class="opt" id="saSearch"><div class="grow">Search this line on YouTube<small>${esc(song.title || '')} ${esc(line.cue || '')}</small></div><span class="chev">›</span></div>
      ${media ? '<div class="opt" id="saRemove"><div class="grow">Remove the song</div></div>' : ''}
    </div>`;
  $('#sheetBody').innerHTML = html;
  $('#scrim').classList.add('show'); $('#sheet').classList.add('show');

  const refresh = () => { openSongAudio(song, li); $$('.mini-btn[data-line]').forEach(b => { const l = song.lines[+b.dataset.line]; b.classList.toggle('ready', !!(song.media && l && l.t != null)); }); };
  if (media && media.type === 'file') {
    const blob = await IDB.get(String(song.id)).catch(() => null);
    const a = $('#saAudio');
    if (blob && a) {
      a.src = URL.createObjectURL(blob);
      if (t != null) a.addEventListener('loadedmetadata', () => { a.currentTime = t; }, { once: true });
      $('#saPlayLine').onclick = () => playSegment(a, t, lineEnd(song, li, t));
      $('#saMark').onclick = () => { line.t = Math.round(a.currentTime * 10) / 10; persist(song); toast(`${label} starts at ${fmtTime(line.t)}`); a.pause(); refresh(); };
    } else if (a) a.outerHTML = '<p class="err">The song file is missing. Add it again.</p>';
  }
  if (yt) {
    $('#saYt').onclick = () => openExternal(`https://www.youtube.com/watch?v=${yt}&t=${Math.floor(t)}s`);
    $('#saSetTime').onclick = () => {
      const v = parseTime($('#saTime').value);
      if (v == null) return toast('Type a time like 1:05');
      line.t = v; persist(song); toast(`${label} starts at ${fmtTime(v)}`); refresh();
    };
  }
  $('#saFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    ensureSaved(song);
    await IDB.put(String(song.id), f);
    song.media = { type: 'file', name: f.name }; persist(song);
    toast('Song added'); refresh();
  };
  $('#saLink').onclick = () => {
    const url = prompt('Paste the YouTube link of this song', song.media && song.media.url || '');
    if (!url) return;
    if (!youtubeId(url)) return toast('That doesn\'t look like a YouTube link');
    ensureSaved(song);
    song.media = { type: 'youtube', url: url.trim() }; persist(song); refresh();
  };
  $('#saSearch').onclick = () => openExternal('https://www.youtube.com/results?search_query=' + encodeURIComponent(`${song.title || ''} ${line.cue || ''} song`.trim()));
  const rm = $('#saRemove');
  if (rm) rm.onclick = () => { delete song.media; IDB.del(String(song.id)).catch(() => {}); persist(song); refresh(); };
}

// ---- profile ----
const Profile = {
  get name() { return localStorage.getItem('profile_name') || ''; },
  set name(v) { localStorage.setItem('profile_name', v); },
};
function renderAvatar() {
  const ch = (Profile.name.trim()[0] || 'K').toUpperCase();
  $('#profileBtn').textContent = ch; $('#pfAvatar').textContent = ch;
}
let pfView = 'notes';
function showPfView(v) {
  pfView = v;
  setSeg($('#pfSeg'), 'v', v);
  $('#pfNotes').hidden = v !== 'notes';
  $('#pfArtifacts').hidden = v !== 'artifacts';
}
function openProfile(view) {
  $('#pfName').value = Profile.name;
  renderNotesList(); renderArtifacts();
  openPage('profilePage');
  showPfView(view || pfView);
}
$('#profileBtn').onclick = () => openProfile();
$('#pfName').oninput = e => { Profile.name = e.target.value; renderAvatar(); };
$$('#pfSeg button').forEach(b => b.onclick = () => showPfView(b.dataset.v));
$('#openArtifacts').onclick = () => openProfile('artifacts');

// ---- artifacts ----
const KIND = { song: 'Song', note: 'Notes', recording: 'Recording' };
function artifactList(arr) {
  const list = document.createElement('div'); list.className = 'list';
  arr.forEach((s, i) => {
    const row = document.createElement('div'); row.className = 'item'; row.style.setProperty('--i', i);
    row.innerHTML = `<div class="grow"><div class="kind">${KIND[s.kind] || 'Song'}</div><div class="name" style="font-size:17px">${esc(s.title || 'Untitled')}</div>
      <div class="small muted">${[s.raaga, s.media ? 'with song audio' : ''].filter(Boolean).map(esc).join(' · ')}</div></div><span class="chev">›</span>`;
    row.onclick = () => openArtifact(s);
    list.appendChild(row);
  });
  return list;
}
function openArtifact(s) {
  $('#artTitle').textContent = s.title || 'Untitled';
  const body = $('#artBody'); body.innerHTML = '';
  body.appendChild(songCard(s, false));
  openPage('artPage');
}
function renderArtifacts() {
  const host = $('#artList'); if (!host) return;
  const all = getSongs();
  host.innerHTML = '';
  if (!all.length) { host.innerHTML = '<p class="sub">Nothing saved yet. Use "Save as artifact" on any song or notes.</p>'; return; }
  host.appendChild(artifactList(all));
  renderNotesList();
}
function renderNotesList() {
  const host = $('#notesList'); if (!host) return;
  const notes = getSongs().filter(s => s.kind === 'note');
  host.innerHTML = '';
  if (!notes.length) { host.innerHTML = '<p class="sub">Converted notes you save appear here.</p>'; return; }
  host.appendChild(artifactList(notes));
}

// ---- export / import ----
function b64encode(text) {
  const bytes = new TextEncoder().encode(text); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function saveFileOut(name, mime, text, share) {
  if (window.KolaluAndroid && KolaluAndroid.saveFile) {
    const where = KolaluAndroid.saveFile(name, mime, b64encode(text), !!share);
    toast(where ? 'Saved to ' + where : 'Could not save the file', 3500);
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
const fileSafe = s => (s || 'Kolalu').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) || 'Kolalu';
async function exportArtifact(song) {
  const css = await fetch('style.css').then(r => r.text()).catch(() => '');
  const sp = songSpelling(song), ctx = song.scale ? raagaSpellCtx({ aro: song.scale, ava: '' }) : null;
  let idx = 0;
  const lines = (song.lines || []).map((l, li) => {
    const ev = parseNotation(l.notation || '', ctx);
    const h = `<div class="song-line"><div class="cue">${esc(l.cue || 'Line ' + (li + 1))}${+l.repeat > 1 ? ' ×' + +l.repeat : ''}</div>${l.original ? `<div class="orig">${esc(l.original)}</div>` : ''}${notationHTML(ev, sp, idx)}</div>`;
    idx += ev.filter(e => e.type === 'note').length; return h;
  }).join('');
  const data = JSON.stringify({ kolalu: 1, artifact: song }).replace(/</g, '\\u003c');
  const sa = SHRUTHIS[Settings.shruthi].freq5 * Math.pow(2, Settings.oct);
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(song.title || 'Notation')} · Kolalu</title><style>${css}
body{padding:0} main{padding:28px 20px 40px} .n{cursor:pointer}</style></head><body><main>
<div class="brand">Kolalu</div>
<h2 class="title" style="margin-top:14px">${esc(song.title || 'Untitled')}</h2>
<p class="sub">${[song.raaga, song.tala, 'Sa = ' + Settings.shruthi].filter(Boolean).map(esc).join(' · ')}</p>
<div class="legend" style="margin-bottom:14px"><span><i style="background:var(--ink)"></i>Full fingers</span><span><i style="background:var(--half)"></i>Half hole</span><span><i style="background:var(--cross)"></i>Cross fingering</span></div>
<div class="card">${lines}</div>
${song.notes ? `<p class="small muted" style="white-space:pre-wrap">${esc(song.notes)}</p>` : ''}
<p class="small muted">Tap a swara to hear it. To practise, open the Kolalu app → Profile → Artifacts → Import file.</p>
</main>
<script type="application/json" id="kolalu-data">${data}</script>
<script>(function(){var A;var SA=${sa.toFixed(3)};document.addEventListener('click',function(e){var n=e.target.closest('.n');if(!n)return;
A=A||new (window.AudioContext||window.webkitAudioContext)();var f=SA*Math.pow(2,(+n.dataset.semi)/12),t=A.currentTime,o=A.createOscillator(),g=A.createGain();
o.frequency.value=f;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.3,t+0.05);g.gain.exponentialRampToValueAtTime(0.0001,t+0.8);
o.connect(g);g.connect(A.destination);o.start(t);o.stop(t+0.85);});})();</script>
</body></html>`;
  saveFileOut(fileSafe(song.title) + ' - Kolalu.html', 'text/html', html, true);
}
$('#artBackup').onclick = () => {
  const all = getSongs();
  if (!all.length) return toast('Nothing to back up yet');
  saveFileOut('Kolalu backup ' + new Date().toISOString().slice(0, 10) + '.json', 'application/json', JSON.stringify({ kolalu: 1, artifacts: all }, null, 1), false);
};
$('#artImport').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const text = await f.text();
    let obj;
    const m = text.match(/<script type="application\/json" id="kolalu-data">([\s\S]*?)<\/script>/);
    obj = JSON.parse(m ? m[1] : text);
    const items = Array.isArray(obj) ? obj : obj.artifacts || (obj.artifact ? [obj.artifact] : []);
    if (!items.length) throw new Error('empty');
    const ids = new Set(getSongs().map(s => s.id));
    [...items].reverse().forEach((s, k) => {
      if (!s || !Array.isArray(s.lines)) return;
      const copy = { ...s }; delete copy.media;
      if (!copy.id || ids.has(copy.id)) copy.id = Date.now() + k;
      saveSong(copy);
    });
    toast(`Imported ${items.length} artifact${items.length > 1 ? 's' : ''}`);
    renderArtifacts();
  } catch (err) { toast('This file isn\'t a Kolalu artifact', 3000); }
};

// ---- notes: convert notation in any script (offline) ----
const SWARA_CHARS = { S: 'ಸसசஸసസ', R: 'ರरரరര', G: 'ಗगகగഗ', M: 'ಮमமమമ', P: 'ಪपபపപ', D: 'ದಧदधதదధദധ', N: 'ನनநனనന' };
const CHAR2L = {}; Object.entries(SWARA_CHARS).forEach(([L, cs]) => [...cs].forEach(c => CHAR2L[c] = L));
const LONG_SIGNS = 'ಾೀाीாீాీാീ';
const SUPS = { '¹': '1', '²': '2', '³': '3', '1': '1', '2': '2', '3': '3', '₁': '1', '₂': '2', '₃': '3' };
const LANGS = [['Kannada', /[ಀ-೿]/], ['Hindi', /[ऀ-ॿ]/], ['Tamil', /[஀-௿]/], ['Telugu', /[ఀ-౿]/], ['Malayalam', /[ഀ-ൿ]/]];

function convertIndicLine(line) {
  const ch = [...line], groups = []; let cur = [];
  for (let i = 0; i < ch.length;) {
    const c = ch[i];
    if (CHAR2L[c]) {
      let tok = CHAR2L[c], hold = false, j = i + 1, oct = '';
      while (j < ch.length && /\p{M}/u.test(ch[j])) { if (LONG_SIGNS.includes(ch[j])) hold = true; j++; }
      if (j < ch.length && SUPS[ch[j]] && tok !== 'S' && tok !== 'P') { tok += SUPS[ch[j]]; j++; }
      while (j < ch.length && (ch[j] === "'" || ch[j] === '.')) { oct += ch[j]; j++; }
      cur.push(tok + oct); if (hold) cur.push(',');
      i = j; continue;
    }
    if ('-–—_'.includes(c)) { cur.push(','); i++; continue; }
    if (c === ',' || c === ';') { cur.push(c); i++; continue; }
    if (/\s|\|/.test(c)) { if (cur.length) groups.push(cur); cur = []; i++; continue; }
    i++; // ignore anything else (arrows, brackets…)
  }
  if (cur.length) groups.push(cur);
  // if every group is one swara, spaces only separate notes; otherwise a space is a bar
  const singles = groups.every(g => g.filter(t => t !== ',').length <= 1);
  return groups.map(g => g.join(' ')).join(singles ? ' ' : ' | ');
}
function latinToNotation(line) {
  return line.replace(/\b(Sa|Ri|Re|Ga|Ma|Pa|Dha|Da|Ni)\b/gi, w => ({ sa: 'S', ri: 'R', re: 'R', ga: 'G', ma: 'M', pa: 'P', dha: 'D', da: 'D', ni: 'N' }[w.toLowerCase()]));
}
function matchRaaga(scaleText) {
  const want = new Set(parseNotation(scaleText).filter(e => e.type === 'note').map(e => pc12(e.semi)));
  const r = RAAGAS.find(r => { const s = raagaSemis(r); return s.size === want.size && [...s].every(x => want.has(x)); });
  return r ? r.name : '';
}
function convertNotesText(text) {
  const lang = (LANGS.find(([, re]) => re.test(text)) || ['English'])[0];
  const indic = lang !== 'English';
  const out = { title: '', kind: 'note', language: lang, scale: '', raaga: '', lines: [] };
  text.split(/\r?\n/).forEach(raw => {
    const original = raw.trim(); if (!original) return;
    const notation = (indic ? convertIndicLine(original) : latinToNotation(original)).replace(/\s+/g, ' ').trim();
    const notes = parseNotation(notation).filter(e => e.type === 'note');
    if (!notes.length) return;
    const numbered = (notation.match(/[RGMDN][123]/g) || []).length;
    if (!out.scale && numbered >= 3 && notes.length >= 5 && notes.length <= 9 && notes[0].semi === 0) {
      out.scale = notes.map((e, k) => k === notes.length - 1 && e.semi === 0 && k > 0 ? "S'" : e.tok).join(' ');
      return;
    }
    out.lines.push({ original, notation });
  });
  if (out.scale) out.raaga = matchRaaga(out.scale);
  return out;
}

function showConverted(song, host) {
  song.kind = 'note';
  if (!song.title) song.title = 'My notes ' + new Date().toLocaleDateString();
  host.innerHTML = '';
  if (!song.lines || !song.lines.length) { host.innerHTML = '<div class="err">No swaras found. Check the file or text.</div>'; return; }
  const t = document.createElement('input'); t.type = 'text'; t.value = song.title; t.placeholder = 'Title';
  t.style.marginTop = '16px'; t.oninput = () => { song.title = t.value; const h = host.querySelector('.card .grow'); if (h) h.textContent = t.value || 'Untitled'; };
  host.appendChild(t);
  host.appendChild(songCard(song, true));
}
$('#noteConvertText').onclick = () => {
  const text = $('#noteText').value.trim(); if (!text) return toast('Type or paste your notation first');
  showConverted(convertNotesText(text), $('#noteOut'));
};
$('#noteConvertTextAI').onclick = async () => {
  const text = $('#noteText').value.trim(); if (!text) return toast('Type or paste your notation first');
  const out = $('#noteOut'); out.innerHTML = loading('Converting…');
  try { showConverted(await aiImportNotation(text), out); } catch (e) { out.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
};
$('#noteConvertFile').onclick = async () => {
  const f = $('#noteFile').files[0]; if (!f) return toast('Choose a PDF or photo first');
  if (f.size > 18e6) return toast('File is too big (max about 18 MB)', 3000);
  const out = $('#noteOut'); out.innerHTML = loading('Reading your notes…');
  try { showConverted(await aiImportNotation(f), out); } catch (e) { out.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
};

renderAvatar();
renderSaved();
