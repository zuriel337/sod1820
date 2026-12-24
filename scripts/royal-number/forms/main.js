import "./style.css";
import { WORDS, TAKEN } from "./data.js";

const WORLDS = {
  explode: { name: "פירוק", lead: "מה מסתתר בתוך כל אות", load: () => import("./explode.js").then(m => m.mountExplode) },
  ridge: { name: "רכס", lead: "המסתתר הוא הדרך בין הפסגות", load: () => import("./ridge.js").then(m => m.mountRidge) },
  seal: { name: "חותם", lead: "הצורה של מילה על גלגל האותיות", load: () => import("./seal.js").then(m => m.mountSeal) },
};
const words = Object.keys(WORDS), app = document.getElementById("app"), reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
app.innerHTML = `
  <header>
    <nav class="worlds" aria-label="שלוש המחשות">${Object.entries(WORLDS).map(([k, w]) => `<button type="button" data-world="${k}"><b>${w.name}</b><span>${w.lead}</span></button>`).join("")}</nav>
    <div class="words" role="group" aria-label="בחירת מילה">${words.map(w => `<button type="button" data-word="${w}">${w}</button>`).join("")}</div>
  </header>
  <main></main>
  <footer>דוגמאות בלבד. הערכים נקראו ממנוע הגימטריה של האתר ב־${TAKEN} לארבע־עשרה מילים; הדף אינו מחובר למסד ולכן אין כאן הקלדה חופשית.</footer>`;
const main = app.querySelector("main");
let world, word, live, turn = 0;

const parse = () => { const [, k, i] = location.hash.match(/^#(explode|ridge|seal)(?:-(\d+))?$/) || []; return [k || "explode", words[+i] || words[0]]; };
const mark = () => {
  app.querySelectorAll("[data-world]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.world === world)));
  app.querySelectorAll("[data-word]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.word === word)));
  try { history.replaceState(null, "", `#${world}-${words.indexOf(word)}`); } catch { /* sandboxed preview */ }
};
async function show(k) {
  const mine = ++turn; world = k; document.body.dataset.world = k; mark();
  const mount = await WORLDS[k].load();
  await Promise.all([document.fonts.load("700 160px Rubik", "אבג"), document.fonts.load("700 160px 'Noto Sans Hebrew'", "אבג")]).catch(() => {});
  if (mine !== turn) return;
  live?.dispose();
  const root = document.createElement("section"); root.className = `world ${k}`; main.replaceChildren(root);
  live = mount(root, { reduced, pick: choose });
  live.setWord(word);
}
function choose(w) { word = w; mark(); live?.setWord(w); }
app.querySelectorAll("[data-world]").forEach(b => b.addEventListener("click", () => b.dataset.world !== world && show(b.dataset.world)));
app.querySelectorAll("[data-word]").forEach(b => b.addEventListener("click", () => choose(b.dataset.word)));
const [first, start] = parse();
word = start;
show(first);
