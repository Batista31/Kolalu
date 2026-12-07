# Kolalu – Carnatic flute sargam app

**Kolalu** (ಕೊಳಲು, "flute" in Kannada) is a practice companion for the Carnatic bamboo flute. It listens to you play, shows the swara and its fingering, teaches raagas, and turns songs and handwritten notation into something you can play along with.

It runs as an **Android app** (`Kolalu.apk`, about 65 KB) or as an **installable web app** on any phone. It supports **E** and **D#** shruthi flutes.

---

## Contents
- [Features](#features)
- [How the notation reads](#how-the-notation-reads)
- [Fingering colours](#fingering-colours)
- [AI features and the free key](#ai-features-and-the-free-key)
- [Install](#install)
- [Project structure](#project-structure)
- [How it works](#how-it-works)
- [Build the APK](#build-the-apk)
- [Run on a computer](#run-on-a-computer)
- [Privacy](#privacy)

---

## Features

### Listen (tuner)
- Live pitch detection from the microphone. Shows the swara you play (with mandra and tara dots), its Western note name, and a needle showing how many cents sharp or flat you are.
- Shows the **fingering** (7 holes) and **breath** (gentle, normal or strong) for the note you're on.
- A **raaga filter** names notes using that raaga's variants (for example, G3 in Shankarabharanam).
- **Write down a tune:** play, sing or hum, and Kolalu writes the swaras down. You can save the result, practise it, or have the AI clean it up.

### Swaras
- Every playable note, from mandra Ma up to tara Pa, with its fingering diagram, breath and sound.
- **Note trainer:** play the note shown and the mic checks you.
- **Ear-training quiz:** hear a note and name it. Each quiz can be limited to one raaga.

### Raagas
- 32 major raagas, each with arohanam, avarohanam and fingering for every note. The raagas are Mayamalavagowla, Mohanam, Shankarabharanam, Kalyani, Harikambhoji, Kharaharapriya, Hamsadhwani, Hindolam, Abhogi, Madhyamavati, Shivaranjani, Sriranjani, Suddha Dhanyasi, Natabhairavi, Keeravani, Hanumatodi, Charukesi, Chakravakam, Simhendramadhyamam, Shanmukhapriya, Pantuvarali, Revati, Hamsanandi, Amritavarshini, Bilahari, Kambhoji, Kedaragowla, Arabhi, Malahari, Saveri, Vasantha and Nattai.
- Exercises for each raaga:
  - arohanam and avarohanam
  - pairs (jantai style)
  - groups of 3 and groups of 4
  - long notes for breath control

### Songs
- **AI notation:** type any song name and get flute sargam line by line, with the raaga, tala and playing tips.
- **Transcribe audio:** pick an mp3 or video. It's transcribed on the phone, or by AI for better results.
- **Your own notation:** write or edit a song by hand.
- **Ask the teacher:** ask any flute question in plain language.

### Player (practise any song or exercise)
- **Timeline:** each note is a block whose length shows how long to hold it. The current note, its fingering, its breath and the next notes are shown large.
- **Play along:** the timeline moves forward **only while you play the right note**. It waits for you and marks the note done when you hold it.
- **Listen:** hear the line played with clean flute tones at standard E (659.25 Hz) or D# (622.25 Hz) pitch.
- **Tempo** slider and **loop**.
- **Original song per line:** attach the real song once, either an audio or video file from your phone or a YouTube link. Mark where each line starts, and each line plays its own part of the song.
- Works in **portrait and landscape**. In landscape, the timeline and controls sit on the left and the notation on the right.

### Profile (top-right avatar)
The bottom bar stays simple: Listen, Swaras, Raagas, Songs and Settings. Your own material lives on the Profile page.
- **Notes:** import your **own** notation from a **PDF, photo or text, in any script**: Kannada, Devanagari, Tamil, Telugu, Malayalam or English.
  - The AI importer transcribes **exactly** what is written. It never swaps in a different version of the song.
  - A scale line at the top (for example ಸ ರಿ² ಗ³ ಮ¹ ಪ ದ² ನಿ³) sets the note variants and the raaga.
  - Long vowels and dashes become held notes. Dots above or below become tara or mandra.
  - Bracketed repeats (`} 2`) are kept.
  - Typed or pasted text can also be converted **offline**, with no key needed.
  - Each line keeps its original script beneath the notation.
- **Artifacts:** everything you save (songs, converted notes, recordings), in one list.
  - **Save as artifact** from any song or note.
  - **Export** a piece as a single standalone HTML page that plays when you tap a note. It opens in any browser and you can send it to anyone.
  - **Backup** everything to one file, and **import** it again (or an exported page) on another phone.
  - On Android, exported files are saved to **Downloads/Kolalu** and can be shared.

### Settings
- E or D# flute, also switchable from the header.
- **Auto-calibrate** from your own Sa, plus fine tuning in cents.
- **Editable fingerings** for every note, for flutes that need a different hole pattern.
- **Drone** (tanpura-style Sa–Pa loop), from the header.
- The Gemini API key, with **Test key**.

---

## How the notation reads
Notation is shown without variant numbers, so `R` rather than `R2`. Tap any note to see its full name, number and holes.

| Mark | Meaning |
|------|---------|
| `S R G M P D N` | swaras (the variant comes from the raaga or scale) |
| dot above a note | tara (high octave) |
| dot below a note | mandra (low octave) |
| `,` after a note | hold one extra beat |
| `;` after a note | hold two extra beats |
| thin bar | end of a phrase |
| double bar | end of a line or section |

The internal text format uses `S R1 R2 R3 G1 G2 G3 M1 M2 P D1 D2 D3 N1 N2 N3`, with `'` for tara (`S'`), `.` for mandra (`N.`), `,` and `;` for holds, and `|` and `||` for bars.

## Fingering colours
| Colour | Fingering |
|--------|-----------|
| **Black** | Plain: holes closed from the top, the rest open (the usual Madhyamavati-type notes) |
| **Red** | Uses a **half hole** |
| **Blue** | Cross fingering (any other pattern) |

Hole diagrams show filled dots for closed holes, half-filled for half holes and empty for open holes, from the top hole (1) down to 7.

---

## AI features and the free key
These AI features use **Google Gemini**:
- song notation
- audio transcription and clean-up
- PDF and photo import
- ask the teacher

The free tier is plenty for this app.
1. Open https://aistudio.google.com/apikey and choose **Create API key**.
2. In Kolalu, go to **Settings**, paste the key and tap **Test key**.

The key is stored only on your phone and is sent only to Google's API. Everything else works **without a key**: the tuner, swaras, raagas, exercises, play-along, the offline notes converter, artifacts and export.

---

## Install

### Android (APK)
1. Download `Kolalu.apk` from this repo.
2. Open it on the phone and allow **Install unknown apps** when asked.
3. Allow the microphone the first time you use Listen.

New versions install over the old one and keep your saved data.

### Any phone (web app)
The microphone needs HTTPS, so host the `app/` folder on a free static host:
- **Netlify Drop**: drag the `app` folder onto https://app.netlify.com/drop.
- **GitHub Pages**: serve the `app` folder.

Then:
- **Android (Chrome):** ⋮ → **Install app**.
- **iPhone (Safari):** Share → **Add to Home Screen**.

The web app works offline after the first visit, except for the AI features.

---

## Project structure
```
app/                     the whole app (plain HTML/CSS/JS, no frameworks, no build step)
  index.html             screens: tabs, player, profile, artifact page, sheets
  style.css              beige / brown / black theme, motion, portrait + landscape layouts
  data.js                shruthis, swara names, default fingerings, 32 raagas, notation parser, exercises
  audio.js               pitch detection (YIN), microphone, file transcription, flute tone + drone synthesis
  app.js                 tabs, tuner, swaras, quizzes, raagas, songs, player / timeline / play-along, settings
  library.js             profile, notes import (offline converter), artifacts, export / backup, original-song per line
  ai.js                  Gemini calls: song notation, transcription, notation import, ask the teacher
  sw.js                  offline cache for the web app
  manifest.webmanifest   install info for the web app
  icon.svg, icon-*.png   app icons
android/
  AndroidManifest.xml    package, permissions (mic, internet), app label
  src/.../MainActivity.java  WebView wrapper: serves app/ securely, mic permission, file picker, save/share bridge, back button
  build-apk.sh           builds and signs Kolalu.apk without Gradle
serve.js                 tiny local web server for testing
Kolalu.apk               ready-to-install Android build
```

## How it works
- **Pitch detection:** YIN autocorrelation on the microphone signal, with a clarity threshold. Notes are snapped to the nearest swara relative to your calibrated Sa. File transcription runs the same detector over the decoded audio and groups frames into notes.
- **Sound:** every flute note is rendered once in the background, with a breath "chiff", a soft attack and a gentle delayed vibrato. It's then cached and played through a light compressor, so playback stays smooth. The drone is an 8-second seamless loop of Sa, Pa and low Sa.
- **Play along:** the timeline advances only while the detected pitch is within ±0.4 semitone of the target. A note counts as played once most of its length has been matched.
- **Notes import:**
  - **Offline:** a script converter maps swara syllables, long vowels, dashes and octave dots in five Indian scripts to app notation, and matches the scale line to a raaga.
  - **AI:** PDFs and photos go to Gemini with strict "transcribe exactly" rules.
- **Storage:** settings and artifacts are kept in the browser's local storage, and attached song audio in IndexedDB, all on the device.
- **Android:** a thin WebView shell serves the app from `https://appassets.androidplatform.net/`. That counts as a secure origin, so the microphone works. A small JavaScript bridge saves exported files to Downloads.

---

## Build the APK
You need JDK 17, plus Android SDK **build-tools 34** and **platform 34**. Gradle isn't needed.
```
bash android/build-apk.sh
```
This compiles the Java shell, packs `app/` as assets, dexes, aligns and signs, and writes `Kolalu.apk`. The signing key (`android/kolalu-release.jks`) is created on the first build and is **not** in git. Keep it safe, because updates only install over the existing app when they're signed with the same key.

## Run on a computer
```
node serve.js
```
Open http://localhost:5173/app/. The microphone works on localhost.

## Privacy
- No accounts, no tracking, no analytics.
- Your notes, artifacts, recordings and key stay on your device.
- Only the AI features send data, and only to Google's Gemini API using your own key.
