/* The exercise engine: helpers, the play screen, the four kinds of exercise, results, and the topic page.
   Load after analyze.js, progress.js and audio.js.

   An exercise is an object made by a skill's make(level):
     kind "say"     say a word, a pair or a sentence; the speech recognizer checks the words.
                    text, min (share of words that must be heard, 0–1), alternatives (true: single word, ask for several guesses),
                    other (the word it may be confused with), wpm (minimum speed, tongue twisters level 3)
     kind "melody"  say a sentence with a given music; the pitch is measured.
                    goal: "range" (min semitones) · "rise"/"fall" (the end of the sentence) · "pauses" (pauses = how many /)
                          "stress" (min semitones + you judge) · "mood" (moodRange: "wide" ≥ min, "narrow" ≤ max, "self")
                    text (CAPS or *word* = stressed, / = pause, ↗ ↘), say (what the model voice says), listen (show 🔊), meaning
     kind "choice"  pick the vivid word; then say the example with feeling. prompt, choices, answer, explain, example
     kind "talk"    speak for secs seconds about prompt, following card { name, steps }
     kind "roleplay" answer a situation out loud; need = [{ name, any:[phrases] }] (the parts a good answer has), models = example answers
   Every exercise can have tip (HTML) and key (to avoid repeats in a round).
*/
(function(){
"use strict";
const AR = window.AR;
const P = AR.prog, AU = AR.audio, A = AR.an;

/* ---------- helpers ---------- */
const $ = AR.$ = s => document.querySelector(s);
const esc = AR.esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
AR.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
AR.pick = arr => arr[Math.floor(Math.random() * arr.length)];
AR.sample = (arr, n) => AR.shuffle(arr.slice()).slice(0, n);
AR.weightedPick = function(items, weights){
  const tot = weights.reduce((s, x) => s + x, 0);
  let r = Math.random() * tot, i = 0;
  while (i < weights.length - 1 && r >= weights[i]){ r -= weights[i]; i++; }
  return items[i];
};
/* a sentence for display: CAPS and *word* in bold (stressed), / as a pause mark, ↗ ↘ coloured */
AR.markup = text => esc(text)
  .replace(/\*([^*]+)\*/g, "<b>$1</b>")
  .replace(/\b([A-Z][A-Z']+)\b/g, "<b>$1</b>")
  .replace(/ \/ /g, ' <span class="sl">/</span> ')
  .replace(/↗/g, '<span class="up">↗</span>').replace(/↘/g, '<span class="down">↘</span>');
AR.show = function(id){
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
  window.scrollTo(0, 0);
};
const wait = ms => new Promise(r => setTimeout(r, ms));
let session = 0;                                   // goes up when a session starts or is left
/* show buttons and wait for one: buttons = [[key, label, class]] → the key */
function ask(box, buttons){
  return new Promise(res => {
    box.innerHTML = `<div class="btnrow">${buttons.map(([k, label, cls]) => `<button class="btn ${cls || ""}" data-k="${k}">${label}</button>`).join("")}</div>`;
    box.querySelectorAll("button").forEach(b => b.onclick = () => { box.innerHTML = ""; res(b.dataset.k); });
  });
}

/* ---------- sound effects & confetti ---------- */
let fx = null;
function tone(freqs){
  if (!P.sound) return;
  try {
    fx = fx || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = fx.currentTime;
    freqs.forEach((f, i) => {
      const o = fx.createOscillator(), g = fx.createGain(), t = t0 + i * .1;
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.15, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .2);
      o.connect(g); g.connect(fx.destination); o.start(t); o.stop(t + .22);
    });
  } catch(e){}
}
AR.good = () => tone([660, 880]);
AR.bad = () => tone([300, 220]);
AR.confetti = function(){
  const c = document.createElement("div"); c.className = "confetti";
  for (let i = 0; i < 40; i++){
    const s = document.createElement("span");
    s.textContent = AR.pick(["🎉", "⭐", "✨", "🎙", "🔥"]);
    s.style.left = Math.random() * 100 + "vw"; s.style.animationDelay = Math.random() * .8 + "s"; s.style.fontSize = (1 + Math.random() * 1.5) + "rem";
    c.appendChild(s);
  }
  document.body.appendChild(c); setTimeout(() => c.remove(), 3500);
};

/* ---------- pitch pictures ---------- */
/* After a take: grey bars = loudness, the line = your pitch (semitones around your usual pitch), shaded = pauses */
AR.pitchSVG = function(frames, opt){
  opt = opt || {};
  if (!frames || frames.length < 5) return "";
  const W = 600, H = 150, pad = 8;
  const sp = A.speech(frames, opt.minPause || .2), v = A.voiced(frames);
  const tLast = frames[frames.length - 1].t;
  const t0 = Math.max(0, (sp.segs.length ? sp.start : 0) - .15), t1 = Math.min(tLast, (sp.segs.length ? sp.end : tLast) + .15), dur = Math.max(.5, t1 - t0);
  const x = t => (pad + (t - t0) / dur * (W - 2 * pad)).toFixed(1);
  const fs = v.map(f => f.f0), m = fs.length ? A.quantile(fs, .5) : 150;
  const y = s => (H / 2 - Math.max(-10, Math.min(10, s)) / 10 * (H / 2 - pad)).toFixed(1);
  const peak = A.quantile(frames.map(f => f.rms), .98) || 1, bw = Math.max(1, (W - 2 * pad) / (dur / .03) * .8);
  let bars = "", line = "", prev = null;
  frames.forEach(f => { if (f.t >= t0 && f.t <= t1) bars += `<rect x="${x(f.t)}" y="${(H - Math.min(1, f.rms / peak) * H * .35).toFixed(1)}" width="${bw.toFixed(1)}" height="${(Math.min(1, f.rms / peak) * H * .35).toFixed(1)}"/>`; });
  v.forEach(f => {
    const s = 12 * Math.log2(f.f0 / m);
    line += (prev && f.t - prev.t < .1 ? "L" : "M") + x(f.t) + " " + y(s);
    prev = f;
  });
  const pauses = (opt.pauses ? sp.pauses : []).map(p => `<rect class="pz" x="${x(p.t)}" y="0" width="${(p.dur / dur * (W - 2 * pad)).toFixed(1)}" height="${H}"/>`).join("");
  return `<svg class="pitch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your pitch over time">
    ${pauses}<g class="en">${bars}</g>
    <line class="g" x1="0" x2="${W}" y1="${y(6)}" y2="${y(6)}"/><line class="g mid" x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}"/><line class="g" x1="0" x2="${W}" y1="${y(-6)}" y2="${y(-6)}"/>
    <path class="pl" d="${line}"/>
    <text x="${W - 4}" y="${+y(6) - 4}" text-anchor="end">+6</text><text x="${W - 4}" y="${+y(-6) + 14}" text-anchor="end">−6</text>
  </svg>`;
};

/* While recording: a scrolling picture of loudness and pitch */
function scope(canvas){
  const g = canvas.getContext("2d"), cs = getComputedStyle(document.body);
  const ink = cs.getPropertyValue("--accent").trim() || "#4f46e5", grey = cs.getPropertyValue("--grey").trim() || "#ccc";
  const W = canvas.width = 600, H = canvas.height = 110, step = 4;
  const recent = [];
  return {
    push(f){
      g.drawImage(canvas, -step, 0);
      g.clearRect(W - step, 0, step, H);
      const h = Math.min(1, f.rms * 12) * H * .4;
      g.fillStyle = grey; g.fillRect(W - step, H - h, step - 1, h);
      if (f.f0 > 0 && f.rms > .006){
        recent.push(f.f0); if (recent.length > 120) recent.shift();
        const m = A.quantile(recent, .5), s = Math.max(-10, Math.min(10, 12 * Math.log2(f.f0 / m)));
        g.fillStyle = ink; g.beginPath(); g.arc(W - step / 2, H / 2 - s / 10 * (H / 2 - 6), 3, 0, 7); g.fill();
      }
    }
  };
}

/* ---------- the microphone button ----------
   Resolves with the take's result when it stops (by itself or by a second tap). */
function micBlock(box, o){
  return new Promise(resolve => {
    box.innerHTML = `<button class="mic" aria-label="Record">🎙</button><div class="micnote">${o.label || "Tap and speak"}</div>
      <canvas class="scope" hidden></canvas><div class="live"></div>`;
    const btn = box.querySelector(".mic"), note = box.querySelector(".micnote"), live = box.querySelector(".live"), cv = box.querySelector(".scope");
    let take = null, sc = null;
    btn.onclick = async () => {
      if (take){ take.stop(); return; }
      AU.hush();
      btn.disabled = true;
      cv.hidden = false; sc = scope(cv);
      take = await AU.start(Object.assign({}, o, {
        onLive:f => sc.push(f),
        onText:(fin, int) => { live.textContent = (fin + " " + int).trim(); },
        onStop:() => { btn.disabled = true; btn.classList.remove("on"); note.textContent = "…"; }
      }));
      AR.activeTake = take;
      btn.disabled = false; btn.classList.add("on"); btn.textContent = "⏹";
      note.textContent = o.liveLabel || "Listening… tap ⏹ when you've finished";
      take.done.then(res => { AR.activeTake = null; box.innerHTML = ""; resolve(res); });
    };
  });
}
AR.micBlock = micBlock;

function micProblem(res){
  const e = res.errors.join(" ");
  if (/NotAllowed|not-allowed/.test(e)) return "🎙 The microphone is blocked. Tap the 🔒 next to the address and allow the microphone, then try again.";
  if (/NotFound/.test(e)) return "🎙 No microphone found.";
  if (/network/.test(e)) return "📶 Speech recognition needs internet. The recording and pitch still work.";
  return "";
}
const tipBox = tip => tip ? `<details class="rule"><summary>💡 How</summary><div>${tip}</div></details>` : "";
const listenRow = (text, show) => show === false ? "" :
  `<div class="sayrow"><button class="sayBtn" data-say="${esc(text)}" data-rate=".9" aria-label="Listen">🔊</button><button class="sayBtn slow" data-say="${esc(text)}" data-rate=".6" aria-label="Listen slowly">🐢</button></div>`;
function wireListen(root){ root.querySelectorAll("[data-say]").forEach(b => b.onclick = () => AU.speak(b.dataset.say, +b.dataset.rate)); }
function wirePlay(root, url){ root.querySelectorAll("[data-playme]").forEach(b => b.onclick = () => AU.play(url)); }
const playMe = url => url ? `<button class="btn small" data-playme>▶ Hear yourself</button>` : "";
const marked = al => `<div class="marks">${al.tokens.map(t => `<span class="${t.ok ? "hit" : "miss"}">${esc(t.text.replace(/[*\/↗↘]/g, ""))}</span>`).join(" ")}</div>`;
function selfCheck(box, question){
  return ask(box, [["y", "👍 " + (question || "Yes"), "primary"], ["n", "👎 Not really"]]).then(k => k === "y");
}

/* ---------- kind: say ---------- */
async function doSay(q, st){
  const target = A.words(q.text);
  st.innerHTML = `${tipBox(q.tip)}<div class="q ${q.text.length < 14 ? "huge" : q.text.length < 40 ? "big" : ""}">${AR.markup(q.text)}</div>
    ${q.other ? `<div class="muted">not <i>${esc(q.other)}</i></div>` : ""}
    ${listenRow(q.text)}<div class="micbox"></div><div class="out"></div><div class="ctl"></div>`;
  wireListen(st);
  const out = st.querySelector(".out"), ctl = st.querySelector(".ctl");
  let ok = false;
  for (let tries = 1; ; tries++){
    const res = await micBlock(st.querySelector(".micbox"), { alternatives:q.alternatives ? 5 : 1, autoStop:true, maxSec:q.wpm || q.text.length > 60 ? 15 : 10 });
    let pass = false, html = "";
    if (res.textOK){
      const al = A.align(q.text, res.text);
      pass = al.score >= q.min - 1e-9;
      let speed = "";
      if (q.wpm){
        const talk = A.speech(res.frames).talk || res.dur, wpm = talk > .5 ? Math.round(target.length / (talk / 60)) : 0;
        speed = `<div class="metric">🏃 ${wpm} words a minute <small>(goal ${q.wpm}+)</small></div>`;
        if (wpm < q.wpm) pass = false;
      }
      const alsoHeard = q.alternatives && !pass && res.alts.some(a => A.words(a).join(" ") === target.join(" "));
      html = `${marked(al)}<div class="heard">I heard: “${esc(res.text)}”</div>${speed}` +
        (pass ? `<div class="feedback good">✓ Clear!</div>`
              : alsoHeard ? `<div class="feedback near">Almost: “${esc(q.text)}” was my second guess. Exaggerate the sound.</div>`
              : `<div class="feedback bad">Not quite${q.other && A.words(res.text).includes(A.words(q.other)[0]) ? `: that sounded like <b>${esc(q.other)}</b>` : ""}. Listen 🔊 and try again.</div>`);
      out.innerHTML = html + playMe(res.url);
    } else {
      const why = micProblem(res);
      out.innerHTML = `<div class="muted">${why || "The speech recognizer didn't catch anything, so listen back and judge yourself."}</div>${playMe(res.url)}`;
      wirePlay(out, res.url);
      if (res.url) pass = await selfCheck(ctl, "It sounded right");
    }
    wirePlay(out, res.url);
    if (pass){ AR.good(); if (tries <= 2) ok = true; } else AR.bad();
    const k = await ask(ctl, pass ? [["next", "Next ▶", "primary"], ["again", "🎙 Again"]] : tries >= 3 ? [["next", "Next ▶", "primary"], ["again", "🎙 Once more"]] : [["again", "🎙 Try again", "primary"], ["next", "Skip ▶"]]);
    if (k === "next") return { ok };
    out.innerHTML = "";
  }
}

/* ---------- kind: melody ---------- */
function rangeMeter(r, min, max){
  const pos = Math.min(100, r / 12 * 100);
  return `<div class="meter"><div class="zones"><span style="width:${4 / 12 * 100}%">flat</span><span style="width:${2 / 12 * 100}%"></span><span style="width:${3 / 12 * 100}%">lively</span><span>very</span></div>
    ${min ? `<i class="goal" style="left:${min / 12 * 100}%"></i>` : ""}${max ? `<i class="goal" style="left:${max / 12 * 100}%"></i>` : ""}
    <b style="left:${pos}%"></b></div>`;
}
async function doMelody(q, st){
  st.innerHTML = `${tipBox(q.tip)}${q.meaning ? `<div class="meaning">${q.meaning}</div>` : ""}
    <div class="q ${q.text.length < 40 ? "big" : ""}">${AR.markup(q.text)}</div>${listenRow(q.say, q.listen)}
    <div class="micbox"></div><div class="out"></div><div class="ctl"></div>`;
  wireListen(st);
  const out = st.querySelector(".out"), ctl = st.querySelector(".ctl");
  let ok = false;
  for (let tries = 1; ; tries++){
    const res = await micBlock(st.querySelector(".micbox"), { autoStop:true, maxSec:q.text.length > 80 ? 20 : 12, keepOpen:q.goal === "pauses" });
    const mel = A.melody(res.frames), al = res.textOK ? A.align(q.plain || q.text, res.text) : null;
    let pass = false, msg = "", extra = "";
    if (!res.pitchOK || !mel.ok){
      out.innerHTML = `<div class="feedback bad">${micProblem(res) || "I couldn't hear a clear voice. Hold the phone closer and speak up."}</div>`;
      AR.bad();
      if (await ask(ctl, [["again", "🎙 Try again", "primary"], ["next", "Skip ▶"]]) === "next") return { ok:false };
      continue;
    }
    const range = mel.range;
    const wordsOK = !al || al.score >= .6;
    if (q.goal === "range"){
      pass = range >= q.min;
      msg = pass ? `Pitch range <b>${range.toFixed(1)}</b> semitones: ${A.rangeWord(range)}! 🎵` : `Pitch range <b>${range.toFixed(1)}</b> semitones: ${A.rangeWord(range)}. Go higher on the CAPITAL words (goal ${q.min}).`;
      extra = rangeMeter(range, q.min);
    } else if (q.goal === "rise" || q.goal === "fall"){
      const e = A.ending(res.frames);
      const said = !e ? "unclear" : e.shape === "rise" ? `up ↗ (${e.delta.toFixed(1)} semitones)` : e.shape === "fall" ? `down ↘ (${(-e.delta).toFixed(1)} semitones)` : "level →";
      pass = !!e && e.shape === q.goal;
      msg = `Your ending went <b>${said}</b>. ${pass ? "✓" : `It should go <b>${q.goal === "rise" ? "up ↗" : "down ↘"}</b>: glide on the last word.`}`;
    } else if (q.goal === "pauses"){
      const n = A.speech(res.frames, .2).pauses.length, need = q.pauses >= 3 ? q.pauses - 1 : q.pauses;
      pass = n >= need && n <= q.pauses + 3;
      msg = `I heard <b>${n}</b> pause${n === 1 ? "" : "s"} (the sentence has ${q.pauses} /). ` +
        (pass ? "✓ Nicely chunked." : n < need ? "Stop for a breath at each /: a short silence is fine." : "Too many stops: keep each chunk together.");
    } else if (q.goal === "stress"){
      msg = `Pitch range <b>${range.toFixed(1)}</b> semitones. ${range >= q.min ? "There's a clear jump." : "Make the stressed word jump higher."}`;
      extra = rangeMeter(range, q.min);
    } else if (q.goal === "mood"){
      if (q.moodRange === "wide"){ pass = range >= q.min; msg = `Pitch range <b>${range.toFixed(1)}</b> semitones. ${pass ? "✓ That's lively!" : `More! Exaggerate the ups and downs (goal ${q.min}+).`}`; extra = rangeMeter(range, q.min); }
      else if (q.moodRange === "narrow"){ pass = range <= q.max; msg = `Pitch range <b>${range.toFixed(1)}</b> semitones. ${pass ? "✓ Nice and flat. Notice how different it feels." : `Flatter! Keep every word on the same note (under ${q.max}).`}`; extra = rangeMeter(range, 0, q.max); }
      else msg = `Pitch range <b>${range.toFixed(1)}</b> semitones.`;
    }
    out.innerHTML = AR.pitchSVG(res.frames, { pauses:q.goal === "pauses" }) + extra +
      `<div class="feedback">${msg}</div>` + (al ? marked(al) + (wordsOK ? "" : `<div class="feedback bad">Some words were missing: say the whole sentence.</div>`) : "") +
      `<div class="btnrow">${playMe(res.url)}${q.listen !== false ? `<button class="btn small" data-say="${esc(q.say)}" data-rate=".9">🔊 Model</button>` : ""}</div>`;
    wirePlay(out, res.url); wireListen(out);
    if (q.goal === "stress"){
      AU.play(res.url);
      const self = await selfCheck(ctl, "The word jumped out");
      pass = self && range >= q.min;
    } else if (q.goal === "mood" && q.moodRange === "self"){
      AU.play(res.url);
      pass = await selfCheck(ctl, `It sounded ${q.mood}`);
    }
    pass = pass && wordsOK;
    if (pass){ AR.good(); if (tries <= 2) ok = true; } else AR.bad();
    const k = await ask(ctl, pass ? [["next", "Next ▶", "primary"], ["again", "🎙 Again"]] : [["again", "🎙 Try again", "primary"], ["next", tries >= 2 ? "Next ▶" : "Skip ▶"]]);
    if (k === "next") return { ok };
    out.innerHTML = "";
  }
}

/* ---------- kind: choice ---------- */
async function doChoice(q, st){
  st.innerHTML = `${tipBox(q.tip)}<div class="q">${q.prompt}</div>
    <div class="choices">${q.choices.map(c => `<button class="choice${c.length > 18 ? " long" : ""}">${esc(c)}</button>`).join("")}</div>
    <div class="out"></div><div class="micbox"></div><div class="ctl"></div>`;
  const out = st.querySelector(".out"), ctl = st.querySelector(".ctl");
  const ok = await new Promise(res => {
    st.querySelectorAll(".choice").forEach(b => b.onclick = () => {
      const right = b.textContent === q.answer;
      st.querySelectorAll(".choice").forEach(x => { x.disabled = true; if (x.textContent === q.answer) x.classList.add("right"); });
      if (!right) b.classList.add("wrongpick");
      right ? AR.good() : AR.bad();
      res(right);
    });
  });
  out.innerHTML = `<div class="feedback ${ok ? "good" : "bad"}">${ok ? "✓ " : ""}${q.explain}</div>
    <div class="example">“${esc(q.example)}” <button class="sayBtn mini" data-say="${esc(q.example)}" data-rate=".9" aria-label="Listen">🔊</button></div>
    <div class="muted">${q.sayLabel || "Now say it out loud, with feeling 🎭"}</div>`;
  wireListen(out);
  const micbox = st.querySelector(".micbox");
  const go = micBlock(micbox, { autoStop:true, maxSec:10, label:"Say the example" }).then(res => {
    const mel = A.melody(res.frames);
    micbox.innerHTML = mel.ok ? `<div class="metric">🎵 Pitch range ${mel.range.toFixed(1)} semitones: ${A.rangeWord(mel.range)}</div>${playMe(res.url)}` : "";
    wirePlay(micbox, res.url);
  });
  await ask(ctl, [["next", "Next ▶", "primary"]]);
  if (AR.activeTake) AR.activeTake.abort();
  void go;
  return { ok };
}

/* ---------- kind: talk ---------- */
const sum = arr => arr.reduce((s, x) => s + x.n, 0);
AR.talkVerdicts = function(m, secs){
  const v = [];
  v.push({ k:"⏱", label:"Spoke", val:`${m.secs} s`, sub:`of ${secs}`, good:m.secs >= secs * .8 });
  if (m.wpm) v.push({ k:"🏃", label:"Pace", val:`${m.wpm}`, sub:"words/min",
    good:m.wpm >= 110 && m.wpm <= 170, note:m.wpm < 110 ? "On the slow side: keep it moving, pause between ideas instead of inside them." : m.wpm > 170 ? "Fast! Slow down and let the pauses do the work." : "" });
  if (m.range !== null) v.push({ k:"🎵", label:"Pitch range", val:`${m.range}`, sub:`semitones · ${A.rangeWord(m.range)}`, good:m.range >= 6,
    note:m.range < 6 ? "Your voice stayed in a narrow band. Pick one word per sentence to make higher and louder." : "" });
  const perMin = m.secs ? m.pauses / (m.secs / 60) : 0;
  v.push({ k:"⏸", label:"Pauses", val:`${m.pauses}`, sub:m.long ? `${m.long} long (1 s+)` : "none too long", good:perMin >= 4 && m.long <= 2,
    note:perMin < 4 ? "Few pauses: stop between ideas, it sounds confident." : m.long > 2 ? "Some long hesitations. Buy time with a phrase: “Let me think…”, “The thing is…”" : "" });
  const f = sum(m.fillers);
  v.push({ k:"🧩", label:"Fillers", val:`${f}`, sub:m.fillers.map(x => `${x.word} ×${x.n}`).join(", ") || "none heard", good:f <= 2,
    note:f > 2 ? "Replace fillers with a short silence." : "" });
  const b = sum(m.bland);
  v.push({ k:"🎨", label:"Bland words", val:`${b}`, sub:m.bland.map(x => `${x.word} ×${x.n}`).join(", ") || "none", good:b <= 3 });
  if (m.variety !== null) v.push({ k:"📚", label:"Variety", val:`${Math.round(m.variety * 100)}%`, sub:"different words", good:m.variety >= .65,
    note:m.variety < .65 ? "You repeated words a lot; reach for a synonym." : "" });
  return v;
};
async function doTalk(q, st){
  const sid = session;
  st.innerHTML = `<div class="q big">${esc(q.prompt)}</div>
    <div class="card"><b>${esc(q.card.name)}</b><ol>${q.card.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol></div>
    ${tipBox(q.tip)}<div class="timer" hidden></div><div class="micbox"></div><div class="out"></div><div class="ctl"></div>`;
  const ctl = st.querySelector(".ctl"), out = st.querySelector(".out"), timer = st.querySelector(".timer");
  const k = await ask(ctl, [["think", "⏳ Think 15 s, then speak", "primary"], ["now", "🎙 Speak now"]]);
  await AU.prepare();
  if (k === "think"){
    timer.hidden = false;
    for (let s = 15; s > 0; s--){ timer.innerHTML = `Think… <b>${s}</b>`; await wait(1000); if (sid !== session) return { ok:false }; }
  }
  timer.hidden = false;
  const micbox = st.querySelector(".micbox");
  let t0 = null;
  const tick = setInterval(() => { if (t0) timer.innerHTML = `<b>${Math.max(0, Math.ceil(q.secs - (Date.now() - t0) / 1000))}</b> s`; }, 250);
  const resP = micBlock(micbox, { continuous:true, maxSec:q.secs, label:"Tap to start", liveLabel:"Speak! Tap ⏹ to finish early" });
  micbox.querySelector(".mic").click();
  t0 = Date.now();
  const res = await resP;
  clearInterval(tick);
  if (sid !== session) return { ok:false };        // left during the talk: don't save it
  timer.hidden = true;
  const m = A.talk(res.frames, res.text, res.dur);
  const verdicts = AR.talkVerdicts(m, q.secs);
  let tx = esc(res.text || "");
  m.bland.forEach(b => { tx = tx.replace(new RegExp("\\b(" + b.word.replace(" ", "\\s+") + ")\\b", "gi"), "<mark>$1</mark>"); });
  const focus = verdicts.find(v => !v.good && v.note);
  out.innerHTML = `<div class="chips">${verdicts.map(v => `<div class="chip ${v.good ? "ok" : "warn"}"><small>${v.k} ${v.label}</small><b>${v.val}</b><small>${esc(v.sub)}</small></div>`).join("")}</div>
    ${AR.pitchSVG(res.frames, { pauses:true, minPause:.25 })}
    <div class="btnrow">${playMe(res.url)}</div>
    ${res.text ? `<div class="transcript"><small class="muted">What I heard (bland words <mark>marked</mark>):</small><p>${tx}</p></div>` :
      `<div class="muted">${micProblem(res) || "No transcript this time, so words, pace and fillers aren't shown."}</div>`}
    ${m.bland.length ? `<div class="swaps">${m.bland.map(b => `<div><b>${esc(b.word)}</b> → ${esc(b.tip)}</div>`).join("")}</div>` : ""}
    ${focus ? `<div class="note">🎯 Next time: ${esc(focus.note)}</div>` : `<div class="note">🌟 Great talk! Next time, try the same prompt at the next level.</div>`}
    <h3>How lively did it sound when you listened back?</h3>`;
  wirePlay(out, res.url);
  const ok = m.secs >= q.secs * .7;
  P.addTalk({ prompt:q.prompt, target:q.secs, secs:m.secs, words:m.words, wpm:m.wpm, range:m.range, pauses:m.pauses, long:m.long,
              fillers:sum(m.fillers), bland:sum(m.bland), variety:m.variety });
  ok ? AR.good() : AR.bad();
  const r = await ask(ctl, [1, 2, 3, 4, 5].map(n => [String(n), ["😐", "🙂", "😊", "😃", "🤩"][n - 1] + " " + n]));
  P.rateLastTalk(+r);
  await ask(ctl, [["next", "Next ▶", "primary"]]);
  return { ok };
}

/* ---------- kind: roleplay ---------- */
async function doRoleplay(q, st){
  st.innerHTML = `<div class="situation">🎭 ${esc(q.situation)}</div>
    <div class="card"><b>A good answer has:</b><ol>${q.need.map(g => `<li>${esc(g.name)}</li>`).join("")}</ol>
      <details><summary class="muted">💡 Useful words</summary><div class="hints">${q.need.map(g => `<div><b>${esc(g.name)}:</b> ${g.none ? "avoid " : ""}${g.any.slice(0, 4).map(esc).join(" · ")}</div>`).join("")}</div></details></div>
    ${tipBox(q.tip)}<div class="micbox"></div><div class="out"></div><div class="ctl"></div>`;
  const out = st.querySelector(".out"), ctl = st.querySelector(".ctl");
  const models = `<div class="models"><h3>How a native speaker might say it</h3>${q.models.map(m =>
    `<div class="model">“${esc(m)}” <button class="sayBtn mini" data-say="${esc(m)}" data-rate=".95" aria-label="Listen">🔊</button></div>`).join("")}</div>`;
  let ok = false;
  for (let tries = 1; ; tries++){
    const res = await micBlock(st.querySelector(".micbox"), { continuous:true, maxSec:q.secs, label:"Tap and answer", liveLabel:"Speak! Tap ⏹ when you've finished" });
    const mel = A.melody(res.frames), sp = A.speech(res.frames);
    let pass;
    if (res.textOK){
      const got = A.ingredients(res.text, q.need), n = got.filter(g => g.ok).length, b = A.bland(res.text);
      /* words to avoid are a must; of the rest, one may be missing */
      pass = got.every(g => !g.none || g.ok) && n >= q.need.length - 1 && sp.talk >= 3;
      out.innerHTML = `<div class="checks">${got.map(g => `<div class="${g.ok ? "hit" : "miss"}">${g.ok ? "✅" : g.none ? "❌" : "⬜"} ${esc(g.name)}${g.found ? ` <small>${g.none ? "you said " : ""}“${esc(g.found)}”</small>` : ""}</div>`).join("")}</div>
        <div class="feedback ${pass ? "good" : "bad"}">${pass ? (n === q.need.length ? "✓ Everything's there!" : "✓ Good, nearly everything's there.") : `Missing: ${got.filter(g => !g.ok).map(g => esc(g.name).toLowerCase()).join(", ")}.`}</div>
        ${mel.ok ? rangeMeter(mel.range, 6) + `<div class="metric">🎵 Pitch range ${mel.range.toFixed(1)} semitones: ${A.rangeWord(mel.range)}</div>` : ""}
        <div class="transcript"><small class="muted">What I heard:</small><p>${esc(res.text)}</p></div>
        ${b.length ? `<div class="swaps">${b.map(x => `<div><b>${esc(x.word)}</b> → ${esc(x.tip)}</div>`).join("")}</div>` : ""}
        <div class="btnrow">${playMe(res.url)}</div>${models}`;
    } else {
      out.innerHTML = `<div class="muted">${micProblem(res) || "No transcript this time: listen back, compare with the models, and judge yourself."}</div><div class="btnrow">${playMe(res.url)}</div>${models}`;
    }
    wirePlay(out, res.url); wireListen(out);
    if (!res.textOK) pass = res.url ? await selfCheck(ctl, "Mine had all the parts") : false;
    if (pass){ AR.good(); if (tries <= 2) ok = true; } else AR.bad();
    const k = await ask(ctl, pass ? [["next", "Next ▶", "primary"], ["again", "🎙 Try again"]] : [["again", "🎙 Try again", "primary"], ["next", tries >= 2 ? "Next ▶" : "Skip ▶"]]);
    if (k === "next") return { ok };
    out.innerHTML = "";
  }
}

const KINDS = { say:doSay, melody:doMelody, choice:doChoice, talk:doTalk, roleplay:doRoleplay };

/* ---------- play a list of exercises ----------
   opts: { title, items, mix (true in the daily session), skill & lv & name (a round of one skill), again() } */
AR.play = async function(opts){
  const id = ++session;
  if (location.hash !== "#play") location.hash = "#play";
  AR.show("play");
  $("#playTitle").textContent = opts.title;
  const st = $("#stage"), results = [], msgs = [];
  for (let i = 0; i < opts.items.length; i++){
    const q = opts.items[i];
    $("#progress").textContent = `${i + 1} / ${opts.items.length}`;
    $("#tag").textContent = q.tag || "";
    $("#bar").style.width = (i / opts.items.length * 100) + "%";
    st.innerHTML = ""; window.scrollTo(0, 0);
    const t0 = Date.now();
    AR.current = q;
    let r;
    try { r = await KINDS[q.kind](q, st); } catch(e){ console.error(e); r = { ok:false }; }
    if (id !== session) return;                              // left the session
    P.record(q._skill, r.ok, Date.now() - t0);
    if (opts.mix){ const m = P.mixProgress(q._skill, q._lv, r.ok, q._name); if (m) msgs.push(m); }
    results.push({ q, ok:r.ok });
  }
  AU.closeMic();
  const right = results.filter(r => r.ok).length;
  if (!opts.mix && opts.skill){ const m = P.roundDone(opts.skill, opts.lv, right, results.length, opts.name); if (m) msgs.push(m); }
  if (opts.mix && P.dailyDone()) msgs.unshift(`🔥 ${P.daily.streak} ${P.daily.streak === 1 ? "day" : "days"} in a row!`);
  showResults(opts, results, msgs);
};
AR.quit = function(){
  session++;
  if (AR.activeTake) AR.activeTake.abort();
  AU.hush(); AU.closeMic();
};
function label(q){
  if (q.kind === "choice") return q.answer;
  if (q.kind === "talk") return q.prompt;
  if (q.kind === "roleplay") return q.situation;
  return (q.plain || q.text).replace(/[*↗↘]/g, "").replace(/ \/ /g, " ");
}
function showResults(opts, results, msgs){
  const right = results.filter(r => r.ok).length, n = results.length;
  const miss = results.filter(r => !r.ok);
  $("#bar").style.width = "100%";
  const pic = AR.art ? AR.art(AR.pick(["bigben", "bus", "phonebox", "eye", "bridge", "tea"]), "resart") : "";
  $("#resBody").innerHTML = `${pic}<h1>${right >= n - 1 ? AR.pick(["Brilliant! 🎉", "Smashing! 🎉", "Spot on! 🎉", "Top notch! 🎉"]) : right >= n / 2 ? AR.pick(["Good work! 💪", "Not bad at all! 💪", "Nicely done! 💪"]) : AR.pick(["Keep going! 🌱", "Keep calm and carry on! 🌱"])}</h1>
    <div class="bigscore">${right} / ${n}</div>
    ${msgs.map(m => `<div class="note">${esc(m)}</div>`).join("")}
    ${miss.length ? `<h3>To practise again</h3><div class="miss">${miss.map(r => `<div>${esc(label(r.q))}</div>`).join("")}</div>` : ""}
    <div class="btnrow"><button class="btn primary" id="resHome">🏠 Home</button>${opts.again ? `<button class="btn" id="resAgain">↻ Again</button>` : ""}</div>`;
  AR.show("results");
  if (msgs.length || right === n) AR.confetti();
  $("#resHome").onclick = () => { location.hash = opts.back || ""; };
  if (opts.again) $("#resAgain").onclick = opts.again;
}

/* ---------- a topic page: skill tabs, tip, 3 levels ---------- */
const ROUND = 5;
AR.makeRound = function(T, s, lv, n){
  const items = [], keys = new Set();
  for (let g = 0; g < 200 && items.length < n; g++){
    const q = s.make(lv);
    if (keys.has(q.key)) continue;
    keys.add(q.key);
    items.push(Object.assign(q, { _skill:s.id, _lv:lv, _name:s.name }));
  }
  return items;
};
AR.topicPage = function(topicId, skillId){
  const T = AR.TOPICS.find(t => t.id === topicId);
  if (!T) { location.hash = ""; return; }
  const s = T.skills.find(x => x.id === skillId) || T.skills[0];
  const rec = P.skill(s.id), n = s.id === "talk" ? 1 : ROUND;
  $("#topicBody").innerHTML = `<div class="top"><h1 class="thead">${AR.art ? AR.art(AR.TOPIC_ART[T.id] || "flag", "tart") : ""}${T.emoji} ${esc(T.title)}</h1><a class="ghost" href="#">🏠</a></div>
    <div class="tabs">${T.skills.map(x => { const r = P.peek(x.id); return `<a class="tab ${x === s ? "on" : ""}" href="#topic=${T.id}&skill=${x.id}">${esc(x.name)}${r && r.star ? " ⭐" : ""}</a>`; }).join("")}</div>
    <h2>${esc(s.title)}</h2><div class="rule">${s.tip}</div>
    <div class="llist">${[1, 2, 3].map(lv => `<button class="lbtn" data-lv="${lv}" ${lv > rec.level ? "disabled" : ""}>
      <b>${lv > rec.level ? "🔒" : lv < rec.level || rec.star ? "✅" : "▶"} Level ${lv}</b>
      <small>${n === 1 ? ["", "45 seconds", "60 seconds", "90 seconds"][lv] : `${n} exercises · ${n - 1} right to pass`}${lv === 3 ? " · ⭐" : ""}</small></button>`).join("")}</div>`;
  $("#topicBody").querySelectorAll(".lbtn").forEach(b => b.onclick = () => {
    const lv = +b.dataset.lv, back = `#topic=${T.id}&skill=${s.id}`;
    const start = () => AR.play({ title:`${T.emoji} ${s.name} · L${lv}`, items:AR.makeRound(T, s, lv, n), skill:s.id, lv, name:s.name, back, again:start });
    start();
  });
  AR.show("topic");
};
})();
