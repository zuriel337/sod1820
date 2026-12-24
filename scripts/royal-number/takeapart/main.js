import "../forms/style.css";
import "./style.css";
import { TAKEN, WORDS } from "./data.js";
import { PLANS, he } from "./parts.js";
import { createScene } from "./scene.js";

const words = Object.keys(WORDS), app = document.getElementById("app"), reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
document.body.dataset.world = "explode";
app.innerHTML = `
  <header>
    <nav class="methods" aria-label="סוג הפירוק">${PLANS.map(p => `<button type="button" data-plan="${p.id}"><b>${p.name}</b><span>${p.lead}</span></button>`).join("")}</nav>
    <div class="words" role="group" aria-label="בחירת מילה">${words.map(w => `<button type="button" data-word="${w}">${w}</button>`).join("")}</div>
  </header>
  <main class="world">
    <div class="ex-head">
      <p class="big"><output class="ex-num"></output><span class="ex-what"></span></p>
      <div class="seg" role="group" aria-label="שלבי הפירוק"></div>
      <button type="button" class="act play">לנגן את הפירוק</button>
      <label class="slide"><span>לפרק לאט</span><input type="range" class="ex-range" min="0" value="0"></label>
    </div>
    <div class="stage"><canvas role="img"></canvas><div class="tags"></div></div>
    <p class="caption" aria-live="polite"></p>
    <ol class="ledger"></ol>
  </main>
  <footer>דוגמאות בלבד. הערכים נקראו ממנוע הגימטריה של האתר ב־${TAKEN} לארבע־עשרה מילים; הדף אינו מחובר למסד ולכן אין כאן הקלדה חופשית.</footer>`;
const $ = s => app.querySelector(s), range = $(".ex-range");
let plan, word, step = -1, timer = 0;

const scene = createScene($(".stage"), {
  reduced,
  onTap: text => ($(".caption").textContent = text),
  onOpen: id => show(id, word, true),
  onStep(k) {
    range.value = Math.round(scene.depth * 100);
    if (k === step) return;
    step = k;
    const [value, what] = plan.value(word, k);
    $(".ex-num").textContent = typeof value === "number" ? he(value) : value;
    $(".ex-num").classList.toggle("long", String($(".ex-num").textContent).length > 8);
    $(".ex-what").textContent = what;
    $(".stage canvas")?.setAttribute("aria-label", `${word}, ${plan.name}: ${what} ${value}`);
    app.querySelectorAll(".seg button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === k)));
    $(".ledger").innerHTML = plan.ledger(word, k);
  },
});

const stop = () => { clearTimeout(timer); timer = 0; };
const play = (from = 0) => { stop(); const next = k => { scene.to(k); if (k < plan.steps.length - 1) timer = setTimeout(() => next(k + 1), reduced ? 900 : 1900); }; next(from); };

function show(id, w, autoplay = true) {
  stop();
  plan = PLANS.find(p => p.id === id) ?? PLANS[0]; word = w; step = -1;
  app.querySelectorAll("[data-plan]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.plan === plan.id)));
  app.querySelectorAll("[data-word]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.word === word)));
  $(".seg").innerHTML = plan.steps.map((s, i) => `<button type="button" data-k="${i}">${s}</button>`).join("");
  range.max = (plan.steps.length - 1) * 100;
  $(".caption").textContent = plan.id === "all" ? "נוגעים בשיטה כדי לפרק אותה." : "נוגעים בחלק כדי לשאול מה הוא.";
  scene.load(plan, word, 0);
  try { history.replaceState(null, "", `#${plan.id}-${words.indexOf(word)}`); } catch { /* sandboxed preview */ }
  if (autoplay && !reduced) timer = setTimeout(() => scene.to(1), 700);
  else if (reduced) scene.to(1);
}

app.querySelectorAll("[data-plan]").forEach(b => b.addEventListener("click", () => show(b.dataset.plan, word)));
app.querySelectorAll("[data-word]").forEach(b => b.addEventListener("click", () => show(plan.id, b.dataset.word)));
$(".seg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { stop(); scene.to(+b.dataset.k); } });
$(".play").addEventListener("click", () => { stop(); scene.scrub(0); play(0); });
range.addEventListener("input", () => { stop(); scene.scrub(range.value / 100); });
let width = $(".stage").clientWidth;
new ResizeObserver(() => { const w = $(".stage").clientWidth; if (!plan || w === width || !w) return; width = w; step = -1; scene.load(plan, word, Math.round(scene.depth)); }).observe($(".stage"));

Promise.all([document.fonts.load("700 160px Rubik", "אבג"), document.fonts.load("700 160px 'Noto Sans Hebrew'", "אבג")]).catch(() => {}).then(() => {
  const [, id, i] = location.hash.match(/^#([a-z]+)(?:-(\d+))?$/) || [];
  show(id, words[+i] ?? words[0]);
});
