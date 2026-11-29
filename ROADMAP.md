# 🎙 Articulate – Roadmap

Goal: an app like math / lengua / mandarin for an **adult non-native speaker whose English is correct but sounds bland**.
A short session every day (~15 min). Over a few months: clearer sounds, a voice that moves, stronger words, and the habit of
speaking for a minute with structure.

### Why English sounds "bland", and what each topic trains
| Cause | What it sounds like | Trained in |
|---|---|---|
| Narrow pitch range | every word on the same note, "robotic" | 🎵 Shadowing, Moods, Stress; measured in every talk |
| No stress contrast | every word equally strong, nothing stands out | 🎵 Stress (and the CAPITAL words in Shadowing) |
| Wrong endings | questions that don't sound like questions, statements that sound unsure | 🎵 Up or down? |
| No pauses / pauses in the wrong place | rushed, or hesitant | 🎵 Pauses; long hesitations counted in talks |
| Unclear sounds | "sink" for think, "berry" for very, "ship" for sheep | 👄 Sounds |
| Safe words | very good, nice, thing, a lot | 🎨 Words; bland words highlighted in talks |
| No structure | rambling, ideas without signposts | 🗣 Talk cards; 🎨 Linking phrases |
| Wrong register / translated phrases | “I have 30 years”, “Give me the salmon”, “assist to the dinner” | 💬 Situations |
| Missing the hidden meaning | apologising for everything, blunt requests, not noticing “quite nice” means average | 🧠 Pragmatics |

### Principles
1. **Speak every exercise out loud.** Even the word-choice drills end with saying the sentence with feeling.
2. **Hear yourself.** Every take can be played back: most people don't know they sound flat until they hear it.
3. **Exaggerate.** What feels over the top to a non-native speaker usually sounds natural to a native one.
4. **Measure what can be measured honestly** (pitch, pauses, pace, words heard) and let you judge the rest (stress, sarcasm).
5. **Short and daily beats long and rare.** Streak 🔥, minutes, and trend lines of your talks.

## ✅ v1 (built)
- 6 topics, 27 skills × 3 levels, daily practice of 13 exercises (~15 min), progress, trends, settings, mic check, backup, offline.
- Fully on-device analysis: YIN pitch every 30 ms, pitch range, rising/falling ending, pauses, pace, fillers, bland words, variety.
- Speech recognition from Chrome for word checks and talk transcripts. No AI service, no account.

## Next
0. **More situations**: phone calls, the doctor, complaining in a shop or restaurant, emails out loud, giving directions, job interview questions.
1. **Tune the thresholds** after a couple of weeks of real use (range goals, ending ±1.5 st, pause 0.2 s). Maybe make the range
   goals relative to your own first week (e.g. +30%), since natural range differs between voices.
2. **Record your own model**: let a native friend (or a YouTube clip you like) record a sentence once, and show their pitch line
   next to yours (speechSynthesis output can't be captured, so the device voice can't be used for this).
3. **Word stress drills** (PHOtograph · phoTOgraphy · photoGRAPHic): needs syllable timing; possible with the loudness curve.
4. **Linking & weak forms** (*wanna*, *gonna*, *I'd've*, *fish 'n' chips*): listening + shadowing.
5. **Reading aloud**: a short paragraph a day (news, a story), measured like a talk, to train pace and pauses with good input.
6. **Repeat a talk**: same prompt a week later, side by side: "last time 4.8 semitones, 12 bland words → today 6.9, 4".
7. **My own word list**: save the bland words you use most and their replacements; bring them back as drills.
8. Optional, later: an AI coach (e.g. Claude) that rewrites your talk transcript more vividly. Off by default: v1 is deliberately offline.

## Known limits
- Speech recognizers **leave out "um" and "uh"** and auto-correct towards real words, so fillers are under-counted (long pauses are
  counted instead), and a mispronounced word is sometimes still "heard" right. Minimal pairs on their own (level 1) are the strictest check.
- On some Android phones the recognizer and the recorder can't share the microphone: the mic check shows it, and the
  "Separate" setting or the self-check fallback still let you practise.
- The microphone needs https (GitHub Pages) or localhost.
