/* British pictures, drawn as inline SVG (no image files: they work offline and stay sharp).
   AR.art(name, cls)  → one picture: flag, phonebox, bigben, bridge, bus, tea, eye
   AR.banner()        → the London skyline for the main page
   AR.TOPIC_ART       → which picture goes with each topic */
(function(){
"use strict";
const AR = window.AR = window.AR || {};
const RED = "#C8102E", DARKRED = "#9E0B22", BLUE = "#012169";
let uid = 0;

/* each picture: [viewBox width, height, inner SVG] */
const P = {
  /* the Union Flag (standard construction, 2:1) */
  flag:() => {
    const s = "f" + (++uid);
    return [60, 30, `<clipPath id="${s}a"><rect width="60" height="30"/></clipPath>
      <clipPath id="${s}b"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath>
      <g clip-path="url(#${s}a)"><rect width="60" height="30" fill="${BLUE}"/>
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/>
      <path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#${s}b)" stroke="${RED}" stroke-width="4"/>
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/>
      <path d="M30,0 v30 M0,15 h60" stroke="${RED}" stroke-width="6"/></g>`];
  },
  /* a red telephone box */
  phonebox:() => [100, 100, `
    <rect x="45" y="5" width="10" height="6" rx="2" fill="${DARKRED}"/>
    <rect x="27" y="10" width="46" height="9" rx="4" fill="${DARKRED}"/>
    <rect x="30" y="18" width="40" height="75" rx="2" fill="${RED}"/>
    <rect x="33" y="22" width="34" height="6" fill="#fff"/>
    <text x="50" y="26.8" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="4.6" fill="#222" letter-spacing=".3">TELEPHONE</text>
    <rect x="35" y="32" width="30" height="42" fill="#fde9a8"/>
    <path d="M45,32 v42 M55,32 v42 M35,42.5 h30 M35,53 h30 M35,63.5 h30" stroke="${RED}" stroke-width="1.8"/>
    <rect x="35" y="78" width="30" height="11" fill="${DARKRED}" opacity=".35"/>
    <rect x="27" y="92" width="46" height="5" rx="1" fill="${DARKRED}"/>`],
  /* Elizabeth Tower ("Big Ben") */
  bigben:() => [100, 100, `
    <path d="M50,1 L53,12 L47,12 Z" fill="#c9a24a"/>
    <path d="M38,26 L50,6 L62,26 Z" fill="#5d7183"/>
    <rect x="37" y="25" width="26" height="9" fill="#d8b874"/>
    <path d="M40,27 v6 M44,27 v6 M48,27 v6 M52,27 v6 M56,27 v6 M60,27 v6" stroke="#9c7a3c" stroke-width="1.2"/>
    <rect x="34" y="33" width="32" height="22" fill="#c9a66b"/>
    <circle cx="50" cy="44" r="9" fill="#fffaf0" stroke="#4a3b1f" stroke-width="1.6"/>
    <path d="M50,44 L50,38 M50,44 L54,46" stroke="#222" stroke-width="1.4" stroke-linecap="round"/>
    <rect x="38" y="55" width="24" height="39" fill="#c9a66b"/>
    <path d="M42,58 v34 M46,58 v34 M50,58 v34 M54,58 v34 M58,58 v34" stroke="#a8864c" stroke-width="1"/>
    <rect x="34" y="92" width="32" height="6" fill="#a8864c"/>`],
  /* Tower Bridge */
  bridge:() => [120, 100, `
    <rect class="water" x="0" y="80" width="120" height="20" fill="#9cc3dd" opacity=".55"/>
    <path d="M0,46 Q12,70 23,38 M97,38 Q108,70 120,46" fill="none" stroke="#4f78a3" stroke-width="2.5"/>
    <rect x="40" y="33" width="40" height="5" fill="#4f78a3"/>
    <rect x="0" y="68" width="120" height="6" fill="#4f78a3"/>
    ${[22, 80].map(x => `
      <rect x="${x}" y="30" width="18" height="52" fill="#e3d3ad"/>
      <rect x="${x - 1}" y="26" width="20" height="5" fill="#d1bd8f"/>
      ${[x - 1, x + 15].map(t => `<rect x="${t}" y="18" width="4" height="9" fill="#e3d3ad"/><path d="M${t},18 l2,-6 l2,6 z" fill="#3e5a7a"/>`).join("")}
      <path d="M${x + 4},26 l5,-12 l5,12 z" fill="#3e5a7a"/>
      <rect x="${x + 6}" y="40" width="6" height="10" rx="3" fill="#6b5a3a" opacity=".7"/>
      <rect x="${x + 6}" y="56" width="6" height="8" rx="3" fill="#6b5a3a" opacity=".7"/>`).join("")}`],
  /* a red double-decker bus */
  bus:() => [120, 80, `
    <rect x="6" y="8" width="108" height="58" rx="9" fill="${RED}"/>
    <rect x="12" y="11" width="26" height="6" rx="1" fill="#111"/>
    <text x="25" y="15.6" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="4.4" fill="#ffd24d">FLUENCY</text>
    ${[42, 60, 78, 96].map(x => `<rect x="${x}" y="13" width="14" height="14" rx="2" fill="#dbeaf5"/>`).join("")}
    <rect x="12" y="20" width="26" height="9" rx="2" fill="#dbeaf5"/>
    <rect x="6" y="31" width="108" height="4" fill="#f3e6c4"/>
    <rect x="11" y="38" width="16" height="22" rx="2" fill="#dbeaf5"/>
    ${[32, 52, 72, 92].map(x => `<rect x="${x}" y="38" width="16" height="13" rx="2" fill="#dbeaf5"/>`).join("")}
    ${[28, 92].map(x => `<circle cx="${x}" cy="66" r="9" fill="#222"/><circle cx="${x}" cy="66" r="3.5" fill="#9aa"/>`).join("")}`],
  /* a cup of tea */
  tea:() => [100, 100, `
    <path d="M38,30 q-6,-8 0,-16 q6,-8 0,-14 M52,30 q-6,-8 0,-16 q6,-8 0,-14 M66,30 q-6,-8 0,-16 q6,-8 0,-14" fill="none" stroke="#9aa3b5" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="50" cy="86" rx="38" ry="8" fill="#fff" stroke="#c9cfdd" stroke-width="1.5"/>
    <path d="M77,50 a11,11 0 1 1 0,20" fill="none" stroke="#fff" stroke-width="6"/>
    <path d="M77,50 a11,11 0 1 1 0,20" fill="none" stroke="#c9cfdd" stroke-width="1.2"/>
    <path d="M22,40 h56 v10 a28,28 0 0 1 -56,0 z" fill="#fff" stroke="#c9cfdd" stroke-width="1.5"/>
    <path d="M24,56 a28,28 0 0 0 52,0" fill="none" stroke="${BLUE}" stroke-width="3"/>
    <path d="M23,51 h54" stroke="${RED}" stroke-width="2.5"/>
    <ellipse cx="50" cy="40" rx="28" ry="5" fill="#a0603a"/>`],
  /* the London Eye */
  eye:() => {
    const caps = [...Array(16)].map((_, i) => { const a = i / 16 * 2 * Math.PI; return [50 + 36 * Math.cos(a), 42 + 36 * Math.sin(a)]; });
    return [100, 100, `
      <rect class="water" x="0" y="88" width="100" height="12" fill="#9cc3dd" opacity=".55"/>
      ${caps.map(([x, y]) => `<line x1="50" y1="42" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#a9b6c6" stroke-width=".8"/>`).join("")}
      <circle cx="50" cy="42" r="33" fill="none" stroke="#7a8ca0" stroke-width="2.6"/>
      <circle cx="50" cy="42" r="36" fill="none" stroke="#7a8ca0" stroke-width="1.2"/>
      ${caps.map(([x, y]) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3.4" ry="2.6" fill="#fff" stroke="#5d6f84" stroke-width="1"/>`).join("")}
      <path d="M50,42 L30,90 M50,42 L40,90" stroke="#5d6f84" stroke-width="2.4"/>
      <circle cx="50" cy="42" r="4" fill="#5d6f84"/>`];
  }
};
AR.art = function(name, cls){
  const [w, h, inner] = P[name]();
  return `<svg class="${cls || "art"}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${name}">${inner}</svg>`;
};
AR.ART_NAMES = Object.keys(P);

/* the London skyline: the Thames, then Big Ben, the Eye, Tower Bridge, a bus and a phone box */
AR.banner = function(){
  const place = (name, x, y, s) => { const [, , inner] = P[name](); return `<g transform="translate(${x},${y}) scale(${s})">${inner}</g>`; };
  return `<svg class="skyline" viewBox="0 0 600 150" role="img" aria-label="London skyline">
    <circle cx="452" cy="34" r="15" fill="#ffd24d" opacity=".85"/>
    <path d="M70,40 q10,-12 24,-6 q8,-10 20,-2 q12,0 10,10 h-56 z M380,30 q8,-10 20,-4 q8,-8 18,0 q10,0 8,8 h-48 z" fill="#fff" opacity=".8"/>
    <rect x="0" y="128" width="600" height="22" fill="#9cc3dd" opacity=".6"/>
    <path d="M0,136 q15,-4 30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0" fill="none" stroke="#fff" stroke-width="1.5" opacity=".7"/>
    ${place("bigben", 20, 2, 1.3)}
    ${place("eye", 135, 12, 1.2)}
    ${place("bridge", 255, 28, 1.05)}
    ${place("bus", 395, 78, .62)}
    ${place("phonebox", 500, 46, .86)}
  </svg>`;
};

AR.TOPIC_ART = { sounds:"phonebox", melody:"bigben", words:"bridge", situations:"bus", pragmatics:"tea", talk:"eye" };
})();
