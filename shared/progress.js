/* Saved progress (kept in this browser, on this device).
   Stored under "articulate-en-v1", a different key from math ("y4-v1"), lengua ("lengua4-v1") and mandarin ("mandarin-tw-v1"),
   because the apps can live on the same address (github.io) and so share the same browser storage. */
(function(){
"use strict";
const AR = window.AR = window.AR || {};
AR.TOPICS = AR.TOPICS || [];
const KEY = "articulate-en-v1";

function read(k){ try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e){ return null; } }
function write(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
function blank(){
  return { skills:{}, sound:true, days:{}, talks:[], daily:{ last:null, streak:0, best:0 },
           settings:{ accent:"uk", voice:"", speed:1, v:2 } };
}
function load(obj){
  const d = Object.assign(blank(), obj || {});
  if (!d.skills || typeof d.skills !== "object") d.skills = {};
  if (!d.days) d.days = {};
  if (!Array.isArray(d.talks)) d.talks = [];
  if (!d.daily) d.daily = blank().daily;
  if (d.settings && !d.settings.v){ d.settings.accent = "uk"; d.settings.voice = ""; }   // v2: British English by default
  d.settings = Object.assign(blank().settings, d.settings || {}, { v:2 });
  return d;
}
let data = load(read(KEY));
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = () => dayKey(new Date());

const P = AR.prog = {
  save(){ write(KEY, data); },
  get sound(){ return data.sound !== false; },
  set sound(v){ data.sound = !!v; P.save(); },
  /* accent: "uk" (default) or "us" (model voice and speech recognition); voice: a voice name, "" = the best one for the accent;
     speed: multiplies the model voice's speed (0.8–1.2) */
  get settings(){ return data.settings; },
  setSetting(k, v){ data.settings[k] = v; P.save(); },

  /* one record per skill: level unlocked (1–3), ⭐ when level 3 is passed, and answer history */
  skill(id){ return data.skills[id] || (data.skills[id] = { level:1, star:false, seen:0, correct:0, last:null, lastDate:null }); },
  peek(id){ return data.skills[id] || null; },
  record(id, ok, ms){
    const s = P.skill(id);
    s.seen++; s.last = ok ? 1 : 0; s.lastDate = today();
    if (ok) s.correct++;
    P.logDay(ok, ms);
  },
  /* a finished round of one skill: n−1 right (4 of 5) passes the level. Returns a message or null. */
  roundDone(id, lv, right, n, name){
    const s = P.skill(id);
    if (right < n - 1 || lv !== s.level) { P.save(); return null; }
    let msg = null;
    if (s.level < 3){ s.level++; msg = `🔓 ${name}: level ${s.level} unlocked!`; }
    else if (!s.star){ s.star = true; msg = `⭐ ${name} mastered!`; }
    P.save();
    return msg;
  },
  /* in the daily mix: 3 right in a row at a skill's current level unlocks the next level, 5 at level 3 earns the ⭐ */
  mixProgress(id, lv, ok, name){
    const s = P.skill(id);
    if (s.mixLv !== s.level){ s.mixLv = s.level; s.mixRun = 0; }
    if (lv !== s.level || s.star && s.level === 3) return null;
    s.mixRun = ok ? (s.mixRun || 0) + 1 : 0;
    let msg = null;
    if (s.level < 3 && s.mixRun >= 3){ s.level++; s.mixLv = s.level; s.mixRun = 0; msg = `🔓 ${name}: level ${s.level} unlocked!`; }
    else if (s.level === 3 && !s.star && s.mixRun >= 5){ s.star = true; s.mixRun = 0; msg = `⭐ ${name} mastered!`; }
    P.save();
    return msg;
  },
  /* practice per day: { "2026-11-29": { n, ok, ms } } */
  logDay(ok, ms){
    const d = data.days[today()] || (data.days[today()] = { n:0, ok:0, ms:0 });
    d.n++; if (ok) d.ok++; d.ms += Math.min(ms || 0, 240000);
    const keys = Object.keys(data.days).sort();
    while (keys.length > 400) delete data.days[keys.shift()];
    P.save();
  },
  get days(){ return data.days; },

  /* the 60-second talks: { date, prompt, secs, words, wpm, range, pauses, long, fillers, bland, variety, self } */
  addTalk(t){ data.talks.push(Object.assign({ date:today() }, t)); while (data.talks.length > 300) data.talks.shift(); P.save(); },
  get talks(){ return data.talks; },
  rateLastTalk(n){ const t = data.talks[data.talks.length - 1]; if (t){ t.self = n; P.save(); } },

  get daily(){ return data.daily; },
  dailyDone(){
    const d = data.daily, t = today(), y = dayKey(new Date(Date.now() - 864e5));
    if (d.last === t) return false;
    d.streak = d.last === y ? d.streak + 1 : 1;
    d.best = Math.max(d.best || 0, d.streak); d.last = t;
    P.save();
    return true;
  },
  today, dayKey,
  topicStars(topic){ return topic.skills.filter(s => { const r = P.peek(s.id); return r && r.star; }).length; },

  backup(){ return { app:"articulate-en", version:1, savedAt:new Date().toISOString(), data }; },
  restore(obj){
    if (!obj || obj.app !== "articulate-en" || !obj.data || typeof obj.data.skills !== "object") throw new Error("not a backup");
    data = load(obj.data); P.save();
  },
  resetAll(){ data = blank(); P.save(); }
};
})();
