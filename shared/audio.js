/* Voice and microphone.
   - AR.audio.speak(text, rate)   the model voice (the device's English text-to-speech, US or UK by the accent setting)
   - AR.audio.start(opts)         record a take: the recording (to play back), pitch + loudness every 30 ms, and a transcript
                                  from the browser's speech recognition (Chrome sends the audio to Google for this; it needs internet)
   - AR.audio.closeMic()          release the microphone (the app does this when a session ends)

   Recording and speech recognition at the same time: newer Chrome takes our microphone track (recognition.start(track));
   older Chrome ignores it and opens the microphone a second time, which works on most phones. If recognition fails, the
   take still has the recording and the pitch, and the pages fall back to "listen and judge yourself".
*/
(function(){
"use strict";
const AR = window.AR = window.AR || {};
const A = AR.an;
const AU = AR.audio = {};
const REC = window.SpeechRecognition || window.webkitSpeechRecognition;

AU.canRecognize = !!REC;
AU.canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
AU.lang = () => AR.prog.settings.accent === "us" ? "en-US" : "en-GB";

/* ---------- the model voice ---------- */
const langOf = v => v.lang.replace("_", "-").toLowerCase();
AU.voices = () => (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(v => langOf(v).startsWith("en"));
AU.voice = function(){
  const all = AU.voices(), want = AU.lang().toLowerCase(), name = AR.prog.settings.voice;
  return all.find(v => v.name === name) ||
    all.find(v => langOf(v) === want && /google|natural|enhanced|premium/i.test(v.name)) ||
    all.find(v => langOf(v) === want) || all[0] || null;
};
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => document.dispatchEvent(new Event("voices"));
AU.speak = function(text, rate){
  return new Promise(res => {
    if (!window.speechSynthesis){ res(); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/[\/↗↘]/g, " "));
    const v = AU.voice();
    u.lang = v ? v.lang : AU.lang(); if (v) u.voice = v;
    u.rate = (rate || .95) * (AR.prog.settings.speed || 1);
    let done = false;
    const end = () => { if (!done){ done = true; res(); } };
    u.onend = end; u.onerror = end;
    setTimeout(end, 2000 + text.length * 130 / u.rate);     // some devices never fire onend
    speechSynthesis.speak(u);
  });
};
AU.hush = () => { if (window.speechSynthesis) speechSynthesis.cancel(); };

/* ---------- the microphone ---------- */
let stream = null, ctx = null, analyser = null, current = null;
async function openMic(){
  const tr = stream && stream.getAudioTracks()[0];
  if (tr && tr.readyState === "live") return;
  stream = await navigator.mediaDevices.getUserMedia({ audio:{ echoCancellation:true, noiseSuppression:true } });
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") await ctx.resume();
  const src = ctx.createMediaStreamSource(stream);
  analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
  src.connect(analyser);
}
/* open the microphone now (call it from a tap: browsers only allow audio to start after one) */
AU.prepare = () => openMic().then(() => true, () => false);
AU.closeMic = function(){
  if (current) current.abort();
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null;
};

/* Start a take. opts:
     transcript  false: no speech recognition
     continuous  true for a long talk (recognition restarts itself after silences)
     alternatives  how many guesses the recognizer returns for a short phrase (to tell "ship" from "sheep")
     maxSec      stop by itself after this many seconds
     autoStop    stop by itself after ~1.3 s of silence once you've started speaking (short phrases)
     onLive(frame), onText(final, interim), onStop()
   Returns a take: { done: Promise<result>, stop() → Promise<result>, abort() }.
   result: { frames, url (the recording), text, alts, dur, errors, pitchOK, textOK } */
AU.start = async function(o){
  o = o || {};
  if (current) current.abort();
  const take = { frames:[], final:"", interim:"", alts:[], errors:[], pitchOK:false, textOK:false, stopped:false };
  current = take;
  let timer = null, mr = null, chunks = [], recog = null, recDone = null, mrDone = null, t0 = performance.now();

  try { await openMic(); take.pitchOK = true; } catch(e){ take.errors.push("mic: " + (e.name || e)); }

  if (take.pitchOK){
    try {
      mr = new MediaRecorder(stream);
      mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      mrDone = new Promise(r => { mr.onstop = r; });
      mr.start();
    } catch(e){ mr = null; }
    const buf = new Float32Array(analyser.fftSize), sr = ctx.sampleRate;
    let noise = null, spoke = false, quietSince = null;
    t0 = performance.now();
    timer = setInterval(() => {
      analyser.getFloatTimeDomainData(buf);
      const rms = A.rms(buf), f = { t:(performance.now() - t0) / 1000, rms, f0:rms > 0.002 ? A.pitch(buf, sr) : 0 };
      take.frames.push(f);
      if (o.onLive) o.onLive(f);
      if (o.maxSec && f.t >= o.maxSec) take.stop();
      if (o.autoStop){
        if (f.t < 0.3){ noise = noise === null ? rms : Math.max(noise, rms); return; }
        const loud = rms > Math.max(noise * 3, 0.012);
        if (loud){ spoke = true; quietSince = null; }
        else if (spoke){ quietSince = quietSince || f.t; if (f.t - quietSince > 1.3) take.stop(); }
      }
    }, 30);
  }

  if (o.transcript !== false && REC){
    let sessionFinals = [], done = [], trackMode = take.pitchOK && AR.prog.settings.shareTrack !== false;
    recDone = new Promise(resolve => {
      const begin = (useTrack) => {
        const r = recog = new REC();
        r.lang = AU.lang(); r.interimResults = true; r.continuous = !!o.continuous; r.maxAlternatives = o.alternatives || 1;
        let got = false;
        sessionFinals = [];
        r.onresult = e => {
          got = true; take.textOK = true;
          let interim = "";
          for (let i = e.resultIndex; i < e.results.length; i++){
            const res = e.results[i], t = res[0].transcript.trim();
            if (res.isFinal){
              /* some Android versions repeat the earlier words in every new final result: keep the longest */
              const prev = sessionFinals[sessionFinals.length - 1];
              if (prev && t.toLowerCase().startsWith(prev.toLowerCase())) sessionFinals[sessionFinals.length - 1] = t;
              else sessionFinals.push(t);
              for (let k = 0; k < res.length; k++) take.alts.push(res[k].transcript.trim());
            } else interim += res[0].transcript;
          }
          take.final = done.concat(sessionFinals).join(" ").trim();
          take.interim = interim.trim();
          if (o.onText) o.onText(take.final, take.interim);
        };
        r.onerror = e => {
          take.errors.push("rec: " + e.error);
          if (useTrack && !got && /audio-capture|not-allowed|service-not-allowed|invalid/.test(e.error)) r._retry = true;
        };
        r.onend = () => {
          done = done.concat(sessionFinals); sessionFinals = [];
          if (r._retry && !take.stopped){ trackMode = false; begin(false); return; }   // the track wasn't accepted: open the mic normally
          if (!take.stopped && o.continuous){ setTimeout(() => { if (!take.stopped) begin(trackMode); else resolve(); }, 50); return; }
          if (!take.stopped && !o.continuous && !o.keepOpen) take.stop();  // the recognizer heard the end of the phrase
          resolve();
        };
        try {
          const tr = useTrack && stream && stream.getAudioTracks()[0];
          if (tr) r.start(tr); else r.start();
        } catch(e){
          if (useTrack){ trackMode = false; begin(false); return; }
          take.errors.push("rec: " + (e.name || e)); resolve();
        }
      };
      begin(trackMode);
    });
  }

  let result = null, resolveDone;
  take.done = new Promise(r => { resolveDone = r; });     // resolves with the result when the take stops, however it stops
  take.stop = function(){
    if (result) return result;
    take.stopped = true;
    clearInterval(timer);
    if (recog) try { recog.stop(); } catch(e){}
    if (mr && mr.state !== "inactive") try { mr.stop(); } catch(e){}
    const wait = (p, ms) => p ? Promise.race([p, new Promise(r => setTimeout(r, ms))]) : Promise.resolve();
    result = Promise.all([wait(recDone, 3000), wait(mrDone, 1500)]).then(() => {
      if (current === take) current = null;
      const url = chunks.length ? URL.createObjectURL(new Blob(chunks, { type:chunks[0].type || "audio/webm" })) : null;
      const last = take.frames[take.frames.length - 1];
      return { frames:take.frames, url, text:(take.final + " " + take.interim).trim(), alts:take.alts,
               dur:last ? last.t : 0, errors:take.errors, pitchOK:take.pitchOK && take.frames.length > 5, textOK:take.textOK };
    });
    result.then(resolveDone);
    if (o.onStop) o.onStop();
    return result;
  };
  take.abort = function(){ take.stopped = true; o.onText = o.onLive = null; if (recog) try { recog.abort(); } catch(e){} take.stop(); };
  return take;
};

/* play a recording; resolves when it ends */
let player = null;
AU.play = function(url){
  return new Promise(res => {
    if (!url){ res(); return; }
    if (player) player.pause();
    player = new Audio(url);
    player.onended = player.onerror = () => res();
    player.play().catch(() => res());
  });
};
})();
