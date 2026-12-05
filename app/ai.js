// ---------- AI (Google Gemini - free tier from aistudio.google.com) ----------
const AI = {
  get key() { return localStorage.getItem('ai_key') || ''; },
  get model() { return localStorage.getItem('ai_model') || 'gemini-flash-latest'; },

  async call(parts, { json = true, system } = {}) {
    if (!this.key) throw new Error('Add your free Gemini API key in Settings first.');
    const body = {
      contents: [{ role: 'user', parts }],
      generationConfig: json ? { responseMimeType: 'application/json', temperature: 0.4 } : { temperature: 0.6 },
    };
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    const tryModel = async (model) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.key }, body: JSON.stringify(body),
    });
    let res = await tryModel(this.model);
    if (res.status === 404 && this.model !== 'gemini-2.5-flash') res = await tryModel('gemini-2.5-flash');
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data.error?.message || res.statusText;
      if (res.status === 429) throw new Error('Free-tier limit reached for now. Wait a minute and try again. (' + msg + ')');
      throw new Error(msg);
    }
    const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    if (!text) throw new Error('AI returned no answer (' + (data.candidates?.[0]?.finishReason || data.promptFeedback?.blockReason || 'unknown') + ')');
    if (!json) return text;
    try { return JSON.parse(text.replace(/^```(json)?|```$/g, '').trim()); }
    catch (e) { throw new Error('Could not read AI answer. Try again.'); }
  },

  async listModels() {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': this.key } });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Key check failed');
    return (data.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace('models/', ''));
  },
};

function notationSystemPrompt() {
  const sh = Settings.shruthi;
  return `You are an expert Carnatic flute teacher. The student plays a Carnatic bamboo flute with Sa = ${sh} (${sh} shruthi).
Write notation ONLY with these tokens: S R1 R2 R3 G1 G2 G3 M1 M2 P D1 D2 D3 N1 N2 N3.
Always include the variant number (R2 not R). Octave marks: add ' after a note for tara sthayi (S'), add . after for mandra sthayi (P.).
Playable flute range is mandra M1 (M1.) up to tara P (P'). Transpose if needed so the melody fits.
Use "," after a note to hold it one extra beat-unit, ";" for two extra. Use | between bars and || at the end of a section.
Keep each line short (one musical phrase). Do NOT reproduce full song lyrics: for each line give only a 2-4 word cue so the student knows where they are.
Be honest: if you don't know the exact tune, give your best reconstruction and set confidence to "low".`;
}

const SONG_SCHEMA_TEXT = `Return JSON: {"title": string, "raaga": string (Carnatic name, or closest), "tala": string, "confidence": "high"|"medium"|"low",
"about": string (1-2 sentences), "lines": [{"cue": string, "notation": string}], "tips": string (flute-specific playing tips: gamakas, breath, tricky fingerings)}`;

async function aiSongNotation(query) {
  return AI.call([{ text: `Give me the flute notation (sargam) for this song: "${query}".\n${SONG_SCHEMA_TEXT}` }], { system: notationSystemPrompt() });
}

async function aiCleanTranscription(rawNotation, extra) {
  return AI.call([{ text: `I recorded a melody and an automatic pitch tracker produced this rough swara sequence (relative to Sa=${Settings.shruthi}):\n${rawNotation}\n${extra ? 'Extra info: ' + extra + '\n' : ''}` +
    `Clean it up: remove pitch-tracker glitches (very short wrong notes, octave jumps), group into musical phrases, identify the most likely raaga, and if you recognise the song, name it.\n${SONG_SCHEMA_TEXT}` }],
    { system: notationSystemPrompt() });
}

async function aiTranscribeAudio(file, hint) {
  const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1]); r.onerror = rej; r.readAsDataURL(file); });
  return AI.call([
    { inline_data: { mime_type: file.type || 'audio/mpeg', data: b64 } },
    { text: `Listen to this audio and transcribe the main melody as Carnatic flute notation for Sa=${Settings.shruthi}. If the song is in a different key, transpose so it fits the flute.${hint ? ' Hint from student: ' + hint : ''}\n${SONG_SCHEMA_TEXT}` },
  ], { system: notationSystemPrompt() });
}

async function aiAsk(question, context) {
  return AI.call([{ text: (context ? 'Context: ' + context + '\n\n' : '') + question }], {
    json: false,
    system: notationSystemPrompt() + '\nAnswer concisely in plain text, suitable for a phone screen. Use the notation format above when writing swaras.',
  });
}

// ---------- Import the student's own notation (PDF / photo / text, any script) ----------
const IMPORT_RULES = `You convert a flute student's OWN swara notation into app notation. Transcribe EXACTLY what is written:
never replace it with a different or "better known" version of the song, never add, drop or correct notes.
The notation may be handwritten and in any script. Swara syllables:
Kannada ಸ ರಿ ಗ ಮ ಪ ದ/ಧ ನಿ · Devanagari स रे/रि ग म प ध नि · Tamil ஸ/ச ரி க ம ப த/த நி · Telugu స రి గ మ ప ద/ధ ని · Malayalam സ രി ഗ മ പ ധ നി · English Sa Ri/Re Ga Ma Pa Da/Dha Ni.
Output tokens: S R G M P D N with the variant number (R1 R2 R3 G1 G2 G3 M1 M2 D1 D2 D3 N1 N2 N3).
- If a scale is written at the top (e.g. ಸ ರಿ² ಗ³ ಮ¹ ಪ ದ² ನಿ³ ಸ), use those variants for every note and return it in "scale" as tokens (e.g. "S R2 G3 M1 P D2 N3 S'"). Do not include the scale as a notation line.
- A long vowel (ಸಾ, पा, ரா, సా, ദാ …) or a dash "-" after a note = hold one extra beat: write "," after the note.
- A dot ABOVE a letter = high octave: add ' (S'). A dot BELOW = low octave: add . (N.).
- Gaps between groups of notes = bar: write "|". End each written line with "||".
- A bracket with a number next to some lines (e.g. "} 2") = repeat those lines that many times: set "repeat" on each of those lines. Do not write them out twice.
- Keep one output line per written line, in the same order.
- If a word is unclear, give your best reading and mention it in "notes".`;
const IMPORT_SCHEMA = `Return JSON: {"title": string (song name if written or recognisable, else ""), "language": string, "scale": string, "raaga": string (Carnatic name matching the scale, or ""),
"lines": [{"original": string (the line exactly as written, in its original script), "notation": string, "repeat": number}], "notes": string}`;

async function aiImportNotation(fileOrText) {
  const parts = [];
  if (typeof fileOrText === 'string') parts.push({ text: 'Notation text:\n' + fileOrText });
  else {
    const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1]); r.onerror = rej; r.readAsDataURL(fileOrText); });
    parts.push({ inline_data: { mime_type: fileOrText.type || 'application/pdf', data: b64 } });
  }
  parts.push({ text: IMPORT_SCHEMA });
  return AI.call(parts, { system: IMPORT_RULES });
}
