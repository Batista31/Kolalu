// ---------- Swara tables, fingerings, raagas ----------
// Positions are semitones from madhya Sa (0). Mandra = negative, tara = 12+.

const SHRUTHIS = {
  'E':  { label: 'E',  western: 'E',  freq5: 659.255 },   // E5 - measured from your recording (~655 Hz)
  'D#': { label: 'D#', western: 'D#', freq5: 622.254 },   // D#5
};

// token -> semitone within octave
const TOKEN_SEMI = { S:0, R1:1, R2:2, R3:3, G1:2, G2:3, G3:4, M1:5, M2:6, P:7, D1:8, D2:9, D3:10, N1:9, N2:10, N3:11 };
// default spelling for each semitone
const DEFAULT_SPELL = ['S','R1','R2','G2','G3','M1','M2','P','D1','D2','N2','N3'];
const FULL_NAME = { S:'Shadjam', R1:'Shuddha Rishabham', R2:'Chatushruti Rishabham', R3:'Shatshruti Rishabham',
  G1:'Shuddha Gandharam', G2:'Sadharana Gandharam', G3:'Antara Gandharam', M1:'Shuddha Madhyamam', M2:'Prati Madhyamam',
  P:'Panchamam', D1:'Shuddha Dhaivatam', D2:'Chatushruti Dhaivatam', D3:'Shatshruti Dhaivatam',
  N1:'Shuddha Nishadam', N2:'Kaisiki Nishadam', N3:'Kakali Nishadam' };
const HINDUSTANI = ['Sa','komal Re','Re','komal Ga','Ga','Ma','tivra Ma','Pa','komal Dha','Dha','komal Ni','Ni'];
const WESTERN = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

// Fingerings: 7 holes top->bottom. 1 closed, 0 open, h half-closed.
// Your flute's natural (all-fingers) scale is S R2 G3 M1 P D2 N2 (Harikambhoji), confirmed from your recording.
const DEFAULT_FINGERING = {
  0: '1110000',  // S
  1: '11h0000',  // R1 (half-hole 3)
  2: '1100000',  // R2
  3: '1h00000',  // G2 (half-hole 2)
  4: '1000000',  // G3
  5: '0000000',  // M1 (all open)
  6: '0110000',  // M2 (cross fingering)
  7: '1111110',  // P
  8: '11111h0',  // D1 (half-hole 6)
  9: '1111100',  // D2
  10:'1111000',  // N2
  11:'111h000',  // N3 (half-hole 4)
  'm5':'1111111', // mandra M1 (7th hole closed)
  'm6':'111111h', // mandra M2
};
const LOWEST = -7, HIGHEST = 19; // mandra M1 .. tara P

function breathFor(semi) {
  if (semi < 7) return { level: 1, text: 'Gentle breath (low register)' };
  if (semi < 19) return { level: 2, text: 'Medium-strong breath (overblow)' };
  return { level: 3, text: 'Strong, focused breath (high register)' };
}

function noteName(semi, spelling) {
  const pc = ((semi % 12) + 12) % 12;
  return spelling && spelling[pc] ? spelling[pc] : DEFAULT_SPELL[pc];
}
function octaveOf(semi) { return Math.floor(semi / 12); } // -1 mandra, 0 madhya, 1 tara

// ---------- Raagas ----------
// aro / ava are space separated tokens. Add ' for tara, . for mandra.
const RAAGAS = [
  { name:'Mayamalavagowla', mela:'15 (Melakarta)', aro:"S R1 G3 M1 P D1 N3 S'", ava:"S' N3 D1 P M1 G3 R1 S", mood:'Devotional, the first raaga taught. Morning.', aka:'Bhairav (Hindustani)', songs:['Sarali Varisai (beginner exercises)','Sri Nathadi Guruguho (Dikshitar)'] },
  { name:'Mohanam', mela:'Janya of 28 Harikambhoji', aro:"S R2 G3 P D2 S'", ava:"S' D2 P G3 R2 S", mood:'Joyful, romantic. Any time. Pentatonic.', aka:'Bhoopali (Hindustani)', songs:['Ninnukori (varnam)','Mohana Rama (Tyagaraja)'] },
  { name:'Shankarabharanam', mela:'29 (Melakarta)', aro:"S R2 G3 M1 P D2 N3 S'", ava:"S' N3 D2 P M1 G3 R2 S", mood:'Grand, majestic. Like the Western major scale.', aka:'Bilawal (Hindustani)', songs:['Swara Raga Sudha (Tyagaraja)','Enduku Peddala (Tyagaraja)'] },
  { name:'Kalyani', mela:'65 (Melakarta)', aro:"S R2 G3 M2 P D2 N3 S'", ava:"S' N3 D2 P M2 G3 R2 S", mood:'Auspicious, evening. Uses prati madhyamam.', aka:'Yaman (Hindustani)', songs:['Vanajakshi (varnam)','Nidhi Chala Sukhama (Tyagaraja)'] },
  { name:'Harikambhoji', mela:'28 (Melakarta)', aro:"S R2 G3 M1 P D2 N2 S'", ava:"S' N2 D2 P M1 G3 R2 S", mood:'Natural scale of the Carnatic flute.', aka:'Khamaj (Hindustani)', songs:['Rama Nannu Brovara (Tyagaraja)','Dinamani Vamsa (Tyagaraja)'] },
  { name:'Kharaharapriya', mela:'22 (Melakarta)', aro:"S R2 G2 M1 P D2 N2 S'", ava:"S' N2 D2 P M1 G2 R2 S", mood:'Deep, karuna (compassion).', aka:'Kafi (Hindustani)', songs:['Chakkani Raja (Tyagaraja)','Rama Nee Samanamevaru (Tyagaraja)'] },
  { name:'Hamsadhwani', mela:'Janya of 29 Shankarabharanam', aro:"S R2 G3 P N3 S'", ava:"S' N3 P G3 R2 S", mood:'Bright, auspicious opener. Pentatonic.', aka:'Hansadhwani', songs:['Vatapi Ganapatim (Dikshitar)','Raghunayaka (Tyagaraja)'] },
  { name:'Hindolam', mela:'Janya of 20 Natabhairavi', aro:"S G2 M1 D1 N2 S'", ava:"S' N2 D1 M1 G2 S", mood:'Serene, devotional. Pentatonic.', aka:'Malkauns (Hindustani)', songs:['Samaja Vara Gamana (Tyagaraja)','Manasuloni (Tyagaraja)'] },
  { name:'Abhogi', mela:'Janya of 22 Kharaharapriya', aro:"S R2 G2 M1 D2 S'", ava:"S' D2 M1 G2 R2 S", mood:'Devotional, sweet. Pentatonic.', aka:'Abhogi Kanada', songs:['Evvari Bodhana (varnam)','Sabhapathikku (Gopalakrishna Bharati)'] },
  { name:'Madhyamavati', mela:'Janya of 22 Kharaharapriya', aro:"S R2 M1 P N2 S'", ava:"S' N2 P M1 R2 S", mood:'Auspicious; concerts often end with it.', aka:'Madhmad Sarang (similar)', songs:['Ramakatha Sudha (Tyagaraja)','Alarulu Kuriyaga (Annamacharya)'] },
  { name:'Shivaranjani', mela:'Janya of 22 Kharaharapriya', aro:"S R2 G2 P D2 S'", ava:"S' D2 P G2 R2 S", mood:'Pathos, longing. Popular in film music.', aka:'Shivranjani', songs:['Many film songs (melancholic)'] },
  { name:'Sriranjani', mela:'Janya of 22 Kharaharapriya', aro:"S R2 G2 M1 D2 N2 S'", ava:"S' N2 D2 M1 G2 R2 S", mood:'Gentle, pleasing.', aka:'Bageshri (close)', songs:['Sogasuga Mridanga Talamu (Tyagaraja)'] },
  { name:'Suddha Dhanyasi', mela:'Janya of 22 Kharaharapriya', aro:"S G2 M1 P N2 S'", ava:"S' N2 P M1 G2 S", mood:'Joyful, light.', aka:'Dhani (Hindustani)', songs:['Subrahmanyena Rakshitoham (Dikshitar)'] },
  { name:'Natabhairavi', mela:'20 (Melakarta)', aro:"S R2 G2 M1 P D1 N2 S'", ava:"S' N2 D1 P M1 G2 R2 S", mood:'Melancholic; natural minor.', aka:'Asavari / Bhairavi (thaat)', songs:['Sri Valli Devasenapathe (Papanasam Sivan)'] },
  { name:'Keeravani', mela:'21 (Melakarta)', aro:"S R2 G2 M1 P D1 N3 S'", ava:"S' N3 D1 P M1 G2 R2 S", mood:'Emotional; harmonic minor.', aka:'Kirwani', songs:['Kaligiyunte (Tyagaraja)'] },
  { name:'Hanumatodi', mela:'8 (Melakarta)', aro:"S R1 G2 M1 P D1 N2 S'", ava:"S' N2 D1 P M1 G2 R1 S", mood:'Profound; heavy gamakas.', aka:'Bhairavi thaat (Hindustani)', songs:['Kaddanu Variki (Tyagaraja)'] },
  { name:'Charukesi', mela:'26 (Melakarta)', aro:"S R2 G3 M1 P D1 N2 S'", ava:"S' N2 D1 P M1 G3 R2 S", mood:'Longing, devotion.', aka:'Charukeshi', songs:['Kripaya Palaya (Swati Tirunal)'] },
  { name:'Chakravakam', mela:'16 (Melakarta)', aro:"S R1 G3 M1 P D2 N2 S'", ava:"S' N2 D2 P M1 G3 R1 S", mood:'Devotional.', aka:'Ahir Bhairav (similar)', songs:['Sugunamule (Tyagaraja)'] },
  { name:'Simhendramadhyamam', mela:'57 (Melakarta)', aro:"S R2 G2 M2 P D1 N3 S'", ava:"S' N3 D1 P M2 G2 R2 S", mood:'Majestic, poignant.', aka:'', songs:['Rama Rama Guna Seema (Swati Tirunal)'] },
  { name:'Shanmukhapriya', mela:'56 (Melakarta)', aro:"S R2 G2 M2 P D1 N2 S'", ava:"S' N2 D1 P M2 G2 R2 S", mood:'Bold, heroic.', aka:'', songs:['Marivere Dikkevvaru (Patnam Subramania Iyer)'] },
  { name:'Pantuvarali', mela:'51 Kamavardhini', aro:"S R1 G3 M2 P D1 N3 S'", ava:"S' N3 D1 P M2 G3 R1 S", mood:'Devotional, pathos.', aka:'Purvi thaat', songs:['Sambho Mahadeva (Tyagaraja)'] },
  { name:'Revati', mela:'Janya of 2 Ratnangi', aro:"S R1 M1 P N2 S'", ava:"S' N2 P M1 R1 S", mood:'Meditative. Pentatonic.', aka:'Bairagi (Hindustani)', songs:['Bho Shambho (Dayananda Saraswati)'] },
  { name:'Hamsanandi', mela:'Janya of 53 Gamanashrama', aro:"S R1 G3 M2 D2 N3 S'", ava:"S' N3 D2 M2 G3 R1 S", mood:'Devotional, late evening.', aka:'Sohini (Hindustani)', songs:['Srinivasa Tiruvenkata (Papanasam Sivan)'] },
  { name:'Amritavarshini', mela:'Janya of 66 Chitrambari', aro:"S G3 M2 P N3 S'", ava:"S' N3 P M2 G3 S", mood:'Said to bring rain.', aka:'', songs:['Anandamritakarshini (Dikshitar)'] },
  { name:'Bilahari', mela:'Janya of 29 Shankarabharanam', aro:"S R2 G3 P D2 S'", ava:"S' N3 D2 P M1 G3 R2 S", mood:'Joyful, morning.', aka:'', songs:['Naa Jeevadhara (Tyagaraja)'] },
  { name:'Kambhoji', mela:'Janya of 28 Harikambhoji', aro:"S R2 G3 M1 P D2 S'", ava:"S' N2 D2 P M1 G3 R2 S", mood:'Rich, majestic.', aka:'', songs:['Maa Janaki (Tyagaraja)'] },
  { name:'Kedaragowla', mela:'Janya of 28 Harikambhoji', aro:"S R2 M1 P N2 S'", ava:"S' N2 D2 P M1 G3 R2 S", mood:'Devotional.', aka:'', songs:['Saraguna Palimpa (Ramnad Srinivasa Iyengar)'] },
  { name:'Arabhi', mela:'Janya of 29 Shankarabharanam', aro:"S R2 M1 P D2 S'", ava:"S' N3 D2 P M1 G3 R2 S", mood:'Heroic, vigorous.', aka:'', songs:['Sadhinchane (Tyagaraja, Pancharatna)'] },
  { name:'Malahari', mela:'Janya of 15 Mayamalavagowla', aro:"S R1 M1 P D1 S'", ava:"S' D1 P M1 G3 R1 S", mood:'Simple; used for beginner geethams.', aka:'', songs:['Sri Gananatha (Purandara Dasa geetham)'] },
  { name:'Saveri', mela:'Janya of 15 Mayamalavagowla', aro:"S R1 M1 P D1 S'", ava:"S' N3 D1 P M1 G3 R1 S", mood:'Karuna, morning.', aka:'', songs:['Karikalabha Mukham (Dikshitar)'] },
  { name:'Vasantha', mela:'Janya of 17 Suryakantam', aro:"S M1 G3 M1 D2 N3 S'", ava:"S' N3 D2 M1 G3 R1 S", mood:'Spring, joy.', aka:'Basant (similar)', songs:['Ramachandram Bhavayami (Dikshitar)'] },
  { name:'Nattai', mela:'Janya of 36 Chalanata', aro:"S R3 G3 M1 P D3 N3 S'", ava:"S' N3 P M1 R3 S", mood:'Vigorous, auspicious start.', aka:'', songs:['Jagadananda Karaka (Tyagaraja, Pancharatna)'] },
];

// ---------- Notation parsing ----------
// Tokens: S R1 R2 R3 G1 G2 G3 M1 M2 P D1 D2 D3 N1 N2 N3 (variant optional), ' = tara, . = mandra
// "," or "-" holds previous note one more unit, ";" two units, "|" "||" bar lines (ignored for timing)
function parseNotation(text, spellCtx) {
  const ctx = spellCtx || {};
  const out = [];
  const re = /([SRGMPDN])([123])?(['’]{1,2}|\.{1,2}|\*)?|([,;\-_])|(\|\|?)/gi;
  let m;
  while ((m = re.exec(text))) {
    if (m[1]) {
      let L = m[1].toUpperCase();
      let tok = L === 'S' || L === 'P' ? L : (m[2] ? L + m[2] : (ctx[L] || defaultVariant(L)));
      let semi = TOKEN_SEMI[tok];
      if (semi === undefined) continue;
      const oct = m[3] || '';
      if (oct.startsWith("'") || oct.startsWith('’') || oct === '*') semi += 12 * (oct === '*' ? 1 : oct.length);
      else if (oct.startsWith('.')) semi -= 12 * oct.length;
      out.push({ type: 'note', tok, semi, dur: 1 });
    } else if (m[4]) {
      const add = m[4] === ';' ? 2 : 1;
      if (out.length && out[out.length - 1].type === 'note') out[out.length - 1].dur += add;
    } else if (m[5]) {
      out.push({ type: 'bar', double: m[5] === '||' });
    }
  }
  return out;
}
function defaultVariant(L) { return { R:'R2', G:'G3', M:'M1', D:'D2', N:'N3' }[L]; }
function raagaSpellCtx(raaga) {
  const ctx = {};
  if (!raaga) return ctx;
  (raaga.aro + ' ' + raaga.ava).split(/\s+/).forEach(t => { const m = t.match(/^([RGMDN])([123])/); if (m && !ctx[m[1]]) ctx[m[1]] = m[1] + m[2]; });
  return ctx;
}
function raagaSpelling(raaga) {
  const sp = DEFAULT_SPELL.slice();
  if (!raaga) return sp;
  (raaga.aro + ' ' + raaga.ava).split(/\s+/).forEach(t => { const tk = t.replace(/['.]/g, ''); if (TOKEN_SEMI[tk] !== undefined) sp[TOKEN_SEMI[tk]] = tk; });
  return sp;
}
function semiToToken(semi, spelling) {
  const base = noteName(semi, spelling), o = octaveOf(semi);
  return base + (o > 0 ? "'".repeat(o) : o < 0 ? '.'.repeat(-o) : '');
}
function eventsToNotation(events, spelling) {
  return events.filter(e => e.type === 'note').map(e => semiToToken(e.semi, spelling) + ' ,'.repeat(Math.max(0, e.dur - 1))).join(' ');
}

// ---------- Exercises ----------
function raagaExercises(r) {
  const ctx = raagaSpellCtx(r);
  const up = parseNotation(r.aro, ctx).filter(e => e.type === 'note');
  const down = parseNotation(r.ava, ctx).filter(e => e.type === 'note');
  const tok = e => semiToToken(e.semi, raagaSpelling(r));
  const asc = up.map(tok), desc = down.map(tok);
  const group = (arr, n) => { const res = []; for (let i = 0; i + n <= arr.length; i++) res.push(arr.slice(i, i + n).join(' ')); return res.join(' | '); };
  return [
    { name: 'Arohanam + Avarohanam', text: asc.join(' ') + ' || ' + desc.join(' ') },
    { name: 'Pairs (jantai style)', text: group(asc, 2) + ' || ' + group(desc, 2) },
    { name: 'Groups of 3', text: group(asc, 3) + ' || ' + group(desc, 3) },
    { name: 'Groups of 4', text: group(asc, 4) + ' || ' + group(desc, 4) },
    { name: 'Long notes (breath control)', text: asc.map(t => t + ' , , ,').join(' ') },
  ];
}
