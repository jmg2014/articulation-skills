/* Pure analysis functions: no DOM, no microphone. Everything here is checked by tests/unit.html.

   A recording is a list of frames, one every ~30 ms:  { t: seconds, rms: loudness 0–1, f0: pitch in Hz (0 = no pitch) }
   - pitch():    the pitch of one buffer of samples (YIN algorithm)
   - melody():   how much the voice moves: pitch range in semitones (lively vs flat)
   - ending():   does the last part of the sentence go up (rise), down (fall) or stay level?
   - speech():   when you were speaking, and the pauses between
   - align():    which words of a target sentence were heard by the speech recognizer
   - fillers(), bland(), variety(): what a 60-second talk sounded like
*/
(function(){
"use strict";
const AR = window.AR = window.AR || {};
const A = AR.an = {};

/* ---------- sound ---------- */
A.rms = function(buf){
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
};

/* YIN pitch detection. Returns Hz, or 0 when the sound has no clear pitch (silence, s, f, t…).
   Above 32 kHz the buffer is halved first (averaging pairs), which keeps it fast on a phone. */
A.pitch = function(buf, sr, fmin, fmax){
  fmin = fmin || 65; fmax = fmax || 500;
  if (sr > 32000){
    const half = new Float32Array(buf.length >> 1);
    for (let i = 0; i < half.length; i++) half[i] = (buf[2 * i] + buf[2 * i + 1]) / 2;
    buf = half; sr /= 2;
  }
  const n = buf.length, tauMin = Math.max(2, Math.floor(sr / fmax)), tauMax = Math.min(Math.floor(sr / fmin), Math.floor(n / 2) - 1);
  const W = n - tauMax, d = new Float32Array(tauMax + 2);
  for (let tau = 1; tau <= tauMax + 1; tau++){
    let s = 0;
    for (let i = 0; i < W; i++){ const x = buf[i] - buf[i + tau]; s += x * x; }
    d[tau] = s;
  }
  d[0] = 1;
  let run = 0;
  for (let tau = 1; tau <= tauMax + 1; tau++){ run += d[tau]; d[tau] = run ? d[tau] * tau / run : 1; }
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++){
    if (d[t] < 0.15){ while (t + 1 <= tauMax && d[t + 1] < d[t]) t++; tau = t; break; }
  }
  if (tau < 0) return 0;
  const a = d[tau - 1], b = d[tau], c = d[tau + 1], den = a + c - 2 * b;
  const shift = den ? Math.max(-1, Math.min(1, (a - c) / (2 * den))) : 0;
  return sr / (tau + shift);
};

const quantile = (arr, q) => {
  if (!arr.length) return 0;
  const s = arr.slice().sort((x, y) => x - y), i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
};
A.quantile = quantile;
const median = arr => quantile(arr, .5);
const st = (f, ref) => 12 * Math.log2(f / ref);     // semitones from a reference pitch

/* When was the speaker talking? A frame counts as speech when it's clearly louder than the quiet parts.
   Gaps shorter than 0.15 s (the closure of p, t, k) are joined; a gap of at least minPause (0.2 s) is a pause.
   Returns { thr, segs:[[start,end]…], start, end, talk (seconds from first to last word), pauses:[{t,dur}], long (pauses ≥ 1 s) } */
A.speech = function(frames, minPause){
  minPause = minPause || 0.2;
  const out = { thr:0, segs:[], start:0, end:0, talk:0, pauses:[], long:0 };
  if (frames.length < 3) return out;
  const r = frames.map(f => f.rms), floor = quantile(r, .15), peak = quantile(r, .95);
  /* capped at half the loud level: in a recording with hardly any silence, the "quiet" frames are still speech */
  const thr = out.thr = Math.min(Math.max(floor * 2.5, floor + (peak - floor) * .12, 0.004), Math.max(peak * .5, 0.004));
  let segs = [], cur = null;
  const dt = (frames[frames.length - 1].t - frames[0].t) / (frames.length - 1) || 0.03;
  frames.forEach(f => {
    if (f.rms >= thr){ if (cur && f.t - cur[1] <= 0.15 + dt) cur[1] = f.t; else { cur = [f.t, f.t]; segs.push(cur); } }
  });
  segs = segs.filter(s => s[1] - s[0] >= 0.06 || segs.length === 1);
  if (!segs.length) return out;
  out.segs = segs;
  out.start = segs[0][0]; out.end = segs[segs.length - 1][1] + dt; out.talk = out.end - out.start;
  for (let i = 1; i < segs.length; i++){
    const gap = segs[i][0] - segs[i - 1][1] - dt;
    if (gap >= minPause) out.pauses.push({ t:segs[i - 1][1], dur:gap });
  }
  out.long = out.pauses.filter(p => p.dur >= 1).length;
  return out;
};

/* The frames that really have a voice: loud enough, part of a run of at least 3 pitched frames, and without octave jumps
   (a frame more than 7 semitones away from its neighbours' median is a detection error, not the voice). */
A.voiced = function(frames){
  if (!frames.length) return [];
  const thr = A.speech(frames).thr;
  const keep = frames.map(f => f.f0 > 0 && f.rms >= thr * .7);
  const out = [];
  for (let i = 0; i < frames.length;){
    if (!keep[i]){ i++; continue; }
    let j = i;
    while (j < frames.length && keep[j]) j++;
    if (j - i >= 3) for (let k = i; k < j; k++) out.push(frames[k]);
    i = j;
  }
  return out.filter((f, i) => {
    const near = out.slice(Math.max(0, i - 3), i + 4).map(g => g.f0);
    return Math.abs(st(f.f0, median(near))) <= 7;
  });
};

/* How much the voice moves. range = distance in semitones between the 10% lowest and 10% highest pitches.
   About 3–4 semitones sounds flat; 6+ sounds lively; 9+ very expressive. */
A.melody = function(frames){
  const v = A.voiced(frames);
  if (v.length < 6) return { ok:false, range:0, median:0, sd:0, voiced:v.length };
  const f = v.map(x => x.f0), m = median(f), s = f.map(x => st(x, m));
  const mean = s.reduce((a, b) => a + b, 0) / s.length;
  const sd = Math.sqrt(s.reduce((a, b) => a + (b - mean) * (b - mean), 0) / s.length);
  return { ok:true, range:quantile(s, .9) - quantile(s, .1), median:m, sd, voiced:v.length };
};
A.rangeWord = r => { r = Math.round(r * 10) / 10; return r < 4 ? "flat" : r < 6 ? "a bit flat" : r < 9 ? "lively" : "very lively"; };

/* The shape of the end of the sentence: the last 0.15 s of voice compared with the 0.2 s before.
   Returns { shape:"rise"|"fall"|"level", delta (semitones) } or null if there's too little voice. */
A.ending = function(frames){
  const v = A.voiced(frames);
  if (v.length < 8) return null;
  const m = median(v.map(x => x.f0)), tEnd = v[v.length - 1].t;
  const last = v.filter(x => x.t >= tEnd - 0.15).map(x => st(x.f0, m));
  const before = v.filter(x => x.t >= tEnd - 0.45 && x.t < tEnd - 0.2).map(x => st(x.f0, m));
  if (last.length < 2 || before.length < 2) return null;
  const delta = median(last) - median(before);
  return { shape:delta >= 1.5 ? "rise" : delta <= -1.5 ? "fall" : "level", delta };
};

/* ---------- words ---------- */
const CONTRACTIONS = {
  "i'm":"i am", "you're":"you are", "we're":"we are", "they're":"they are", "he's":"he is", "she's":"she is", "it's":"it is",
  "that's":"that is", "what's":"what is", "where's":"where is", "who's":"who is", "there's":"there is", "here's":"here is",
  "i've":"i have", "you've":"you have", "we've":"we have", "they've":"they have", "i'll":"i will", "you'll":"you will",
  "we'll":"we will", "they'll":"they will", "he'll":"he will", "she'll":"she will", "it'll":"it will", "i'd":"i would",
  "you'd":"you would", "we'd":"we would", "they'd":"they would", "don't":"do not", "doesn't":"does not", "didn't":"did not",
  "can't":"can not", "cannot":"can not", "won't":"will not", "isn't":"is not", "aren't":"are not", "wasn't":"was not",
  "weren't":"were not", "haven't":"have not", "hasn't":"has not", "hadn't":"had not", "wouldn't":"would not",
  "couldn't":"could not", "shouldn't":"should not", "let's":"let us", "how's":"how is"
};
const SPELLING = { colour:"color", favourite:"favorite", centre:"center", theatre:"theater", grey:"gray", okay:"ok",
  mum:"mom", practise:"practice", practised:"practiced", travelling:"traveling", travelled:"traveled", cancelled:"canceled",
  jewellery:"jewelry", neighbour:"neighbor", neighbours:"neighbors", flavour:"flavor", humour:"humor", metre:"meter",
  litre:"liter", programme:"program", favour:"favor", favours:"favors", sarah:"sara", catalogue:"catalog", cheque:"check", tyre:"tire", whisky:"whiskey", alright:"all right", "per cent":"percent" };
const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
function numWords(n){
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
  if (n < 1000) return ONES[Math.floor(n / 100)] + " hundred" + (n % 100 ? " " + numWords(n % 100) : "");
  if (n < 10000 && n % 100 === 0) return numWords(n / 100) + " hundred";
  return String(n);
}
A.numWords = numWords;
/* the words of a text, ready to compare: lower case, no punctuation, contractions opened, numbers in words, US spelling */
A.norm = function(token){
  let w = token.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9']+/g, " ").trim();
  if (!w) return [];
  return w.split(/\s+/).flatMap(x => {
    x = x.replace(/^'+|'+$/g, "");
    if (!x) return [];
    if (/^\d+$/.test(x)) return numWords(+x).split(" ");
    if (/^\d+(st|nd|rd|th)$/.test(x)) return [x];
    if (CONTRACTIONS[x]) return CONTRACTIONS[x].split(" ");
    const s = SPELLING[x] || x.replace(/^(\w{3,})is(e|ed|es|ing)$/, "$1iz$2");
    return s.split(" ");
  });
};
A.words = text => String(text || "").split(/[\s\-–—/]+/).flatMap(A.norm);

/* Which words of the target were heard? Longest common subsequence of the two word lists.
   Returns { tokens:[{ text, ok }] (the target as written), score (0–1, share of target words heard), heard (normalized words) } */
A.align = function(target, heard){
  const tokens = String(target).split(/\s+/).filter(Boolean).map(text => ({ text, w:A.norm(text.replace(/[\/↗↘]/g, " ")) }));
  const flat = [];
  tokens.forEach((t, i) => t.w.forEach(w => flat.push({ w, i, ok:false })));
  const h = A.words(heard), n = flat.length, m = h.length;
  const L = Array.from({ length:n + 1 }, () => new Int16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    L[i][j] = flat[i].w === h[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  for (let i = 0, j = 0; i < n && j < m;){
    if (flat[i].w === h[j]){ flat[i].ok = true; i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  const good = flat.filter(x => x.ok).length;
  return {
    tokens:tokens.filter(t => t.w.length).map(t => ({ text:t.text, ok:flat.filter(x => x.i === tokens.indexOf(t)).every(x => x.ok) })),
    score:n ? good / n : 0,
    heard:h
  };
};

/* Does a transcript contain a phrase? Whole words, after the same normalizing (so "let's" finds "let us", "favour" finds "favor"). */
A.hasPhrase = function(text, phrase){
  const h = " " + A.words(text).join(" ") + " ", p = A.words(phrase).join(" ");
  return !!p && h.includes(" " + p + " ");
};
/* The parts a good answer needs (role-plays). ingredients: [{ name, any:[phrases], none }] → [{ name, ok, found }]
   none: the phrases must NOT be said (ok when none is found; found = the one that was said) */
A.ingredients = function(text, ingredients){
  return ingredients.map(g => {
    const found = g.any.find(p => A.hasPhrase(text, p)) || null;
    return { name:g.name, ok:g.none ? !found : !!found, found, none:!!g.none };
  });
};

/* ---------- a talk ---------- */
const FILLERS = ["um", "uh", "er", "erm", "hmm", "you know", "i mean", "kind of", "sort of", "basically", "actually", "literally", "like i said"];
/* fillers in a transcript: [{ word, n }]. (Speech recognizers often leave out "um" and "uh", so long pauses are counted too.) */
A.fillers = function(text){
  const w = " " + A.words(text).join(" ") + " ";
  return FILLERS.map(f => ({ word:f, n:(w.match(new RegExp(" " + f + "(?= )", "g")) || []).length })).filter(x => x.n);
};

/* safe, overused words, with livelier options to try next time */
const BLAND = [
  ["very", "drop it and use a stronger word: exhausted, huge, delicious, furious…"],
  ["really", "drop it, or use a stronger word"],
  ["good", "great, excellent, solid, impressive, delicious, helpful"],
  ["nice", "lovely, charming, pleasant, kind, cosy"],
  ["bad", "awful, disappointing, terrible, rough"],
  ["big", "huge, massive, enormous, vast"],
  ["small", "tiny, compact, cramped"],
  ["interesting", "fascinating, intriguing, eye-opening"],
  ["thing", "name it: the idea, the problem, the trick, the moment…"],
  ["things", "name them"],
  ["stuff", "name it"],
  ["a lot", "loads, plenty, tons, countless"],
  ["happy", "thrilled, delighted, glad, over the moon"],
  ["sad", "heartbroken, gutted, down"],
  ["beautiful", "stunning, breathtaking, gorgeous"],
  ["fun", "a blast, entertaining, a great laugh"],
  ["hard", "tough, challenging, demanding"],
  ["easy", "effortless, straightforward, a piece of cake"],
  ["tired", "exhausted, drained, worn out"],
  ["boring", "dull, tedious, mind-numbing"],
  ["ok", "decent, solid, not bad at all"],
  ["fine", "decent, solid, perfectly good"],
  ["went", "headed, wandered, rushed, drove"],
  ["got", "became, received, reached, managed to"],
  ["said", "explained, admitted, insisted, whispered"],
  ["i think", "I'd argue, I'm convinced, my guess is"]
];
A.BLAND = BLAND;
/* bland words used: [{ word, n, tip }] */
/* set phrases where a "bland" word is just right */
const SET_PHRASES = ["good morning", "good afternoon", "good evening", "good night", "good luck", "good point", "good question", "good catch",
  "so good to see", "good to see", "good to meet", "nice to meet", "nice to see", "a good time", "very much", "thank you very", "thanks very",
  "i think so", "big fan", "for good", "it is fine", "that is fine", "i am fine"];
A.bland = function(text){
  let w = " " + A.words(text).join(" ") + " ";
  SET_PHRASES.forEach(p => { w = w.split(" " + p + " ").join(" _ "); });
  return BLAND.map(([word, tip]) => ({ word, tip, n:(w.match(new RegExp(" " + word + "(?= )", "g")) || []).length })).filter(x => x.n);
};

const STOP = new Set(("a an the and or but so if then than that this these those to of in on at for with from by about as into over " +
  "i you he she it we they me him her us them my your his its our their is am are was were be been being do does did have has had " +
  "not no yes will would can could should may might must there here what when where who which how why all just also very really " +
  "up out one some any more most much many get got go went like well oh ok").split(" "));
/* share of different words among the "content" words (nouns, verbs, adjectives…): above ~65% is varied */
A.variety = function(text){
  const w = A.words(text).filter(x => !STOP.has(x) && x.length > 2);
  return w.length < 8 ? null : new Set(w).size / w.length;
};

/* everything about a talk, from the recording and transcript */
A.talk = function(frames, text, secs){
  const sp = A.speech(frames, 0.25), mel = A.melody(frames), words = A.words(text);
  const talkSecs = sp.talk || secs || 0;
  return {
    secs:Math.round(talkSecs), words:words.length,
    wpm:talkSecs >= 3 ? Math.round(words.length / (talkSecs / 60)) : 0,
    range:mel.ok ? +mel.range.toFixed(1) : null,
    pauses:sp.pauses.length, long:sp.long,
    fillers:A.fillers(text), bland:A.bland(text), variety:A.variety(text)
  };
};
})();
