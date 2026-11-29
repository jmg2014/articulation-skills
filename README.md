# 🎙 Articulate

A daily speaking trainer for an adult who speaks English well but sounds **flat**: clear sounds, a lively voice, vivid words.
About **15 minutes a day**. You speak into the phone; the app listens, measures your **pitch**, **pauses** and **pace**,
checks your words with speech recognition, and lets you hear yourself back.
It's built like `~/math`, `~/git/lengua` and `~/git/mandarin` (same look, levels, daily mix, offline, backup).
See [ROADMAP.md](ROADMAP.md) for what's built and what comes next.

| Topic | Skills | How it's checked |
|---|---|---|
| 👄 Sounds | TH · B/V/W · ship/sheep · SH/CH · J/Y · word endings · tongue twisters | speech recognition: were the right words heard? (twisters L3: also 140+ words/min) |
| 🎵 Melody | Shadowing · Up or down? · Stress · Pauses · Moods | pitch from the microphone: range in semitones, rising/falling ending, number of pauses; stress and some moods you judge by listening back |
| 🎨 Words | Strong adjectives · Precise verbs · Linking phrases · Idioms | choose the vivid word, then say the example with feeling (pitch range shown) |
| 💬 Situations | Introductions · Apologies · Small talk · Requests & saying no · Meetings · Thanks & praise | L1 pick the natural phrase (the wrong ones are too blunt, too formal, or word-for-word translations, each explained) · L2 upgrade a bland line · L3 role-play: speak your answer, the app ticks off the parts a good answer needs, then you hear model answers |
| 🧠 Pragmatics | Sorry → Thanks · Softening · Hidden meaning (British understatement) · Formal or casual | same formats as Situations, organised by technique instead of moment; some role-plays also have words you must **avoid** (e.g. “sorry” when the task is to thank) |
| 🗣 Talk | Speak for 45 / 60 / 90 s with a structure card (describe, story, opinion, explain, persuade) | time, pace, pitch range, pauses, fillers, bland words (with better options), word variety; you rate how lively it sounded |

Every skill has 3 levels: 4 out of 5 right unlocks the next, passing level 3 gives a ⭐.
**🌞 Daily practice** (~15 min): a tongue twister + 3 sounds → shadowing + 3 melody → 2 words → 1 situation → 1 pragmatics → one talk. Skills you missed come
back most; mastered ones return after a week. **📈 My progress** shows your streak, minutes, and how your talks' pitch range,
pace and bland words change over time.

### What "flat" means here, and the numbers
- **Pitch range** = distance between your lowest 10% and highest 10% pitch, in semitones. Under 4 sounds flat; 6–9 lively; 9+ very expressive.
  Shadowing goals: L1 5, L2 6, L3 7. A talk counts as lively at 6+.
- **Ending**: the last 0.15 s of voice vs the 0.2 s before; ±1.5 semitones = rise / fall.
- **Pauses**: silences of 0.2 s+ (0.25 s in talks); 1 s+ counts as a long hesitation.
- **Pace**: 110–170 words a minute is the comfortable range.
These are first guesses: tune them in `shared/skills.js` (goals) and `shared/analyze.js` once you've used the app for a while.

## Phone setup (Android, Chrome)
- Allow the **microphone** the first time (or 🔒 next to the address → Microphone).
- Speech recognition is done by Chrome (Google's service) and **needs internet**. Recording, pitch and everything else stay on the phone.
- Everything is **British English**: the model voice and the recognizer use en-GB, the content uses UK words and spelling (US can be chosen in settings).
- The model voice is the phone's text-to-speech: Settings → Text-to-speech → *Speech Services by Google* → install **English (United Kingdom)**.
- ⚙️ *Settings & microphone* → **Microphone check**: say a sentence and see that recording, pitch and transcript all work.
  If the transcript never appears while recording, switch *Speech recognition and recording together* to **Separate**.

## How to start it on the home network
```bash
cd ~/git/articulation-skills
python3 -m http.server 8003
```
Then on the phone (same Wi-Fi) open **http://192.168.1.206:8003**. Port 8003 so it runs next to math (8000), lengua (8001), mandarin (8002).
If the phone can't reach it: `sudo ufw allow from 192.168.1.0/24 to any port 8003 proto tcp`

⚠️ **The microphone only works on `https://` or `localhost`.** On `http://192.168.1.206:8003` Chrome blocks it. Either:
- publish it on **GitHub Pages** like the other apps: **https://jmg2014.github.io/articulation-skills/** (https, works offline after the first visit; recommended), or
- on the phone open `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, add `http://192.168.1.206:8003`, enable, restart Chrome.

Optional: *Add to Home screen* so it opens like an app. Progress is saved under its own key (`articulate-en-v1`) and `sw.js`
only deletes its own old caches (`articulate-en-…`), so it can share a GitHub Pages address with the other apps.

## How it's organised
```
index.html          main page: daily practice, topic tiles, progress & trends, settings & mic check, backup; page routing (#topic=…, #play)
sw.js               offline support (add new files to FILES and change the number in CACHE)
shared/analyze.js   pure analysis: YIN pitch, pitch range, rising/falling ending, pauses, word matching, fillers, bland words, variety
shared/audio.js     model voice (speechSynthesis), microphone: recording + pitch every 30 ms + speech recognition at the same time
shared/engine.js    play screen and the 4 kinds of exercise (say, melody, choice, talk), pitch picture, results, topic page
shared/progress.js  saving, levels, stars, daily streak, talk history, settings, backup
shared/skills.js    sounds, melody, words and talk: skills and content (word pairs, sentences, word banks, talk prompts)
shared/situations.js  💬 situations: phrase choices, upgrades and role-plays with their checklists and model answers (AR.phraseSkill)
shared/pragmatics.js  🧠 pragmatics: sorry → thanks, softening, hidden meaning, formal vs casual (same format)
tests/              unit.html (run by check.py)
```

### The app icon
`icon.svg` (the Union Flag over a pitch line, kept inside the central circle so Android's round crop never cuts it) is the source.
Render it with Chrome (ImageMagick doesn't handle the flag's clip paths):
```bash
printf '<body style="margin:0"><img src="file://%s/icon.svg" width="512" height="512">' "$PWD" > /tmp/icon.html
google-chrome --headless=new --allow-file-access-from-files --window-size=512,512 --hide-scrollbars --screenshot=icon-512.png file:///tmp/icon.html
convert icon-512.png -resize 192x192 icon-192.png
```
Then change the number in `CACHE` in `sw.js`. A phone that already added the app to its home screen keeps the old icon until it's removed and added again.

## Tests
```bash
python3 tests/check.py
```
Runs `tests/unit.html` in headless Chrome: pitch detection on synthetic tones, range / ending / pause detection on synthetic
takes, word matching (contractions, numbers, UK/US spelling), ~12,000 generated exercises (every role-play model answer must tick its own checklist) checked for well-formedness, and a
play-through of every skill and level with a pretend microphone, tapping the real buttons.
