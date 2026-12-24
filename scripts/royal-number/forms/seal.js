// World 3: every word has a seal. The 22 letters stand on a wheel and the word is the line that visits
// them in order. On this wheel atbash is a mirror and albam is a half turn: same shape, moved.
import { ALEF, WORDS, base } from "./data.js";
import { he, ease } from "./kit.js";

const MODES = {
  plain: { button: "כמו שהיא", value: "ragil", what: "רגיל", map: i => i, say: w => `הקו מבקר באותיות של ${w} לפי הסדר. זה החותם שלה.` },
  atbash: { button: "אתבש = מראה", value: "atbash", what: "אתבש", map: i => 21 - i, say: () => "אתבש הופך א בת, ב בש. על הגלגל הזה זו מראה: כל נקודה קופצת לצד השני של הקו המקווקו, והצורה נשארת." },
  albam: { button: "אלבם = חצי סיבוב", value: "albam", what: "אלבם", map: i => (i + 11) % 22, say: () => "אלבם מחליף א בל, ב במ. על הגלגל זה חצי סיבוב: כל הצורה מסתובבת, בלי להשתנות." },
};
const R = 104, RP = 88;
const point = (i, r = RP) => { const a = (i + .5) / 22 * Math.PI * 2; return [r * Math.sin(a), -r * Math.cos(a)]; };
const indices = word => [...word].map(c => ALEF.indexOf(base(c)));
const f = n => n.toFixed(1);
// chords bow towards the middle, so a letter that repeats still shows as a loop
function path(pts) {
  return pts.map((p, i) => {
    if (!i) return `M${f(p[0])} ${f(p[1])}`;
    const q = pts[i - 1], same = Math.hypot(p[0] - q[0], p[1] - q[1]) < 1;
    if (same) return `C${f(p[0] * .45 - p[1] * .28)} ${f(p[1] * .45 + p[0] * .28)} ${f(p[0] * .45 + p[1] * .28)} ${f(p[1] * .45 - p[0] * .28)} ${f(p[0])} ${f(p[1])}`;
    return `Q${f((p[0] + q[0]) * .28)} ${f((p[1] + q[1]) * .28)} ${f(p[0])} ${f(p[1])}`;
  }).join("");
}

export function mountSeal(root, { reduced, pick }) {
  const words = Object.keys(WORDS);
  root.innerHTML = `
    <div class="se-grid">
      <div class="se-side">
        <p class="big"><output class="se-num"></output><span class="se-what"></span></p>
        <p class="se-word"></p>
        <div class="seg" role="group" aria-label="מה עושים לחותם">${Object.entries(MODES).map(([k, m]) => `<button type="button" data-m="${k}">${m.button}</button>`).join("")}</div>
        <p class="caption se-cap" aria-live="polite"></p>
        <label class="over">להניח עליו עוד מילה <select class="se-over"><option value="">בלי</option>${words.map(w => `<option>${w}</option>`).join("")}</select></label>
      </div>
      <div class="se-wheel">
        <svg viewBox="-122 -122 244 244" role="img">
          <circle class="ring" r="${R}"/><circle class="ring thin" r="${RP}"/>
          <g class="guide"></g>
          <path class="other"/><path class="trace"/><circle class="start" r="4"/><g class="dots"></g>
          <g class="alef">${[...ALEF].map((c, i) => { const [x, y] = point(i, R + 10); return `<text x="${f(x)}" y="${f(y)}" data-i="${i}">${c}</text>`; }).join("")}</g>
        </svg>
      </div>
    </div>
    <h2 class="se-h">ארבעה־עשר חותמים</h2>
    <p class="caption">לכל מילה צורה משלה. משיח ונחש שווים 358, והחותמים שלהם לא דומים בכלל.</p>
    <ul class="gallery"></ul>`;
  const $ = s => root.querySelector(s), svg = $("svg");
  let word, mode = "plain", over = "", now = [], raf = 0;

  const targets = () => indices(word).map(i => point(MODES[mode].map(i)));
  function draw(pts) {
    now = pts;
    $(".trace").setAttribute("d", path(pts));
    $(".start").setAttribute("cx", pts[0][0]); $(".start").setAttribute("cy", pts[0][1]);
    $(".dots").innerHTML = pts.map((p, i) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="7.5"/><text x="${f(p[0])}" y="${f(p[1])}">${i + 1}</text>`).join("");
  }
  function move() {
    cancelAnimationFrame(raf);
    const from = now, to = targets(), started = performance.now(), turning = mode === "albam" || from.turned;
    if (reduced || from.length !== to.length) return draw(to);
    const step = t => {
      const k = ease((t - started) / 1100);
      // a mirror moves straight across; a half turn travels around the wheel
      draw(from.map((p, i) => {
        if (!turning) return [p[0] + (to[i][0] - p[0]) * k, p[1] + (to[i][1] - p[1]) * k];
        const a = Math.atan2(p[1], p[0]); let d = Math.atan2(to[i][1], to[i][0]) - a;
        while (d <= 0) d += Math.PI * 2; while (d > Math.PI * 2) d -= Math.PI * 2;
        return [RP * Math.cos(a + d * k), RP * Math.sin(a + d * k)];
      }));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  function words_() {
    const M = MODES[mode], D = WORDS[word];
    const turned = indices(word).map(i => ALEF[M.map(i)]).join("");
    $(".se-num").textContent = he(D[M.value]); $(".se-what").textContent = M.what;
    $(".se-word").innerHTML = mode === "plain" ? word : `${word} <span>נעשית</span> ${turned}`;
    $(".se-cap").textContent = M.say(word);
    $(".guide").innerHTML = mode === "atbash" ? `<line x1="0" y1="${-R}" x2="0" y2="${R}"/>`
      : mode === "albam" ? `<path d="M0 -26A26 26 0 0 1 0 26"/><path d="M6 20L0 26L7 31"/>` : "";
    const used = new Set(indices(word).map(M.map));
    svg.querySelectorAll(".alef text").forEach(t => t.classList.toggle("on", used.has(+t.dataset.i)));
    root.querySelectorAll(".seg button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.m === mode)));
    const second = over && over !== word ? indices(over).map(i => point(M.map(i))) : null;
    $(".other").setAttribute("d", second ? path(second) : "");
    if (second) $(".se-cap").textContent += ` בוורוד: ${over}, ${M.what} ${he(WORDS[over][M.value])}.`;
    svg.setAttribute("aria-label", `החותם של ${word}, ${M.what} ${D[M.value]}`);
    $(".gallery").innerHTML = words.map(w => {
      const d = path(indices(w).map(i => point(M.map(i), 40)));
      return `<li><button type="button" data-w="${w}" aria-pressed="${w === word}"><svg viewBox="-46 -46 92 92" aria-hidden="true"><circle r="40"/><path d="${d}"/></svg><b>${w}</b><span>${he(WORDS[w][M.value])}</span></button></li>`;
    }).join("");
  }

  root.querySelectorAll(".seg button").forEach(b => b.addEventListener("click", () => {
    const turned = mode === "albam"; mode = b.dataset.m; words_(); now.turned = turned; move();
  }));
  $(".se-over").addEventListener("change", e => { over = e.target.value; words_(); });
  $(".gallery").addEventListener("click", e => { const b = e.target.closest("button"); if (b) pick(b.dataset.w); });

  return {
    setWord(w) {
      const first = !word; word = w; words_(); cancelAnimationFrame(raf); draw(targets());
      if (!first || !reduced) { const p = $(".trace"), len = p.getTotalLength(); if (!reduced) p.animate([{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }], { duration: 1600, easing: "ease-in-out" }); }
    },
    dispose() { cancelAnimationFrame(raf); word = null; },
  };
}

