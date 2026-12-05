# Kolalu – Carnatic flute sargam app

A phone app (installable web app) for an **E** or **D#** Carnatic flute.

- **Listen**: live tuner that shows the swara you play (with mandra and tara dots), how many cents off you are, and the fingering and breath for it. You can filter by raaga. The **notation recorder** writes down any tune you play, sing or hum.
- **Notes**: all swaras from mandra Ma to tara Pa, each with its fingering and sound. A note trainer checks you with the mic, and there's an ear-training quiz.
- **Raagas**: 32 major raagas with arohanam, avarohanam and fingerings. There are exercises for each (pairs, groups of 3 and 4, long notes) and a practice-along mode that waits for you to hit each note.
- **Songs**: AI notation for any song, transcription from audio files (on the phone, or with AI), your own notation editor, and an "ask the teacher" box.
- **Player**: a timeline shows how long to hold each note, and play-along moves on only when you play the right swara. Listen uses clean standard E / D# flute tones. Each line can also play its part of the original song, from an mp3 or video on your phone, or at a time in a YouTube link.
- **Profile** (top-right avatar):
  - **Notes**: import your own notation from a PDF, photo or text, in any language (Kannada, Hindi, Tamil, Telugu, Malayalam, English). It's transcribed exactly as written.
  - **Artifacts**: everything you've saved. You can export a piece as a standalone HTML page you can share, or back up and import everything.
- **Settings**: E / D# flute, auto-calibrate from your Sa, fine tuning, editable fingerings, and the Gemini key.

Your recording `Flute saregama.mpeg` measured Sa = 655 Hz (E5). The notes were S R2 G3 M1 P D2 N2 Ṡ, and the default fingerings and pitch use that.

## AI key (free)
Use **Google Gemini**: go to https://aistudio.google.com/apikey and choose **Create API key**. Paste the key into Settings and tap **Test key**. The free tier covers this app's use, and it can also listen to audio files. The key stays on your phone.

## Put it on your phone
The microphone needs HTTPS, so host the `app` folder on a free static host:
1. **Netlify Drop** (easiest): open https://app.netlify.com/drop and drag the `app` folder in. You get an https link.
2. Or **GitHub Pages**: push the `app` folder to a repo and turn on Pages.

Open the link in Chrome on Android and choose ⋮ → **Install app**. On iPhone, use Safari → Share → **Add to Home Screen**.

## Android app (APK)
`Kolalu.apk` is ready to install. Copy it to your phone, open it, and allow "Install unknown apps" when asked.

To rebuild it after changing the app (needs JDK 17 and Android SDK build-tools 34 + platform 34):
```
bash android/build-apk.sh
```
The signing key `android/kolalu-release.jks` is created on the first build and is not in git. Keep it, because updates only install over the old app when they're signed with the same key.

## Test on this PC
```
node serve.js
```
Then open http://localhost:5173/app/
