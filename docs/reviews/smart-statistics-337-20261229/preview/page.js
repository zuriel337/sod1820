{
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)], he = n => n.toLocaleString("he-IL"), NS = "http://www.w3.org/2000/svg";
const el = (tag, at = {}, kids = []) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
const choose = (id, done) => all(`${id} button`).forEach(b => b.addEventListener("click", () => { all(`${id} button`).forEach(x => x.setAttribute("aria-pressed", x === b)); done(b.dataset.k); }));
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const NAMES = { home: "דף הבית", posts: "מאמרים", number: "דף המספר", calculator: "מחשבון", community: "קהילה", heichal: "היכל", els: "צופן תנ״כי", cipher: "ספריית הצפנים", world: "עולם", books: "ספרים", videos: "סרטונים" };
const WIDE = { home: [.5, .5], posts: [.71, .25], community: [.87, .5], videos: [.93, .14], calculator: [.29, .26], number: [.15, .57], world: [.36, .83], heichal: [.5, .1], els: [.66, .8], cipher: [.86, .87], books: [.07, .15] };
const TALL = { home: [.5, .46], posts: [.82, .28], community: [.84, .56], videos: [.86, .07], calculator: [.18, .29], number: [.16, .58], world: [.24, .85], heichal: [.5, .09], els: [.62, .75], cipher: [.84, .91], books: [.14, .07] };
const map = $("#map"), svg = $("#map svg"); let span = "w", room = null;

const TURN = { 1: ["▲", "יותר מהממוצע"], "-1": ["▼", "פחות מהממוצע"], 0: ["", "אין מגמה ברורה: רוב הפעילות ממקור אחד"] };
function drawMap() {
  const W = map.clientWidth, H = map.clientHeight, P = W < 640 ? TALL : WIDE, max = Math.max(...Object.values(D.rooms).map(r => r[span] || 0));
  const near = new Set([room, ...D.flows.filter(f => f.includes(room)).flatMap(f => [f[0], f[1]])]);
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.replaceChildren();
  for (const [a, b, n] of D.flows) {
    const [x1, y1] = [P[a][0] * W, P[a][1] * H], [x2, y2] = [P[b][0] * W, P[b][1] * H], dx = x2 - x1, dy = y2 - y1, k = .13, d = `M${x1},${y1}Q${(x1 + x2) / 2 - dy * k},${(y1 + y2) / 2 + dx * k} ${x2},${y2}`, off = room && a !== room && b !== room ? " off" : "";
    svg.append(el("path", { d, class: "vein" + off, "stroke-width": [0, .7, 1.1, 1.8, 2.8][n], "stroke-opacity": .75 }));
    if (!off) svg.append(el("path", { d, class: "run", pathLength: 1, "stroke-width": [0, 1.6, 2.2, 3, 4.2][n], "stroke-dasharray": `.0${n + 3} ${(1 / n - (n + 3) / 100).toFixed(3)}`, style: `--t:${[0, 11, 9, 7, 5][n]}s;stroke-dashoffset:-.4` }));
  }
  all("#map .room").forEach(b => { const id = b.dataset.id, v = D.rooms[id][span], r = v ? 10 + 34 * Math.sqrt(v / max) : 12, i = b.firstChild;
    b.style.left = P[id][0] * 100 + "%"; b.style.top = P[id][1] * H + 21 + "px"; i.style.width = i.style.height = r + "px"; b.style.setProperty("translate", `-50% ${-21 - r / 2}px`);
    b.classList.toggle("dark", !v); b.classList.toggle("dim", Boolean(room) && !near.has(id)); b.setAttribute("aria-pressed", id === room); b.querySelector("small").textContent = v ? he(v) : "מעט מדי להצגה"; });
}
const meter = n => `<span class="meter" role="img" aria-label="עוצמה ${n} מתוך 4">${[1, 2, 3, 4].map(i => `<u class="${i <= n ? "on" : ""}"></u>`).join("")}</span>`;
function sayRoom() {
  if (!room) { const strong = D.flows.filter(f => f[2] === 4).map(f => `<li>${meter(4)}${NAMES[f[0]]} ← ${NAMES[f[1]]}</li>`).join(""), first = Object.keys(D.rooms).sort((a, b) => D.rooms[b].w - D.rooms[a].w);
    $("#say").innerHTML = `<div><strong>כל הארמון</strong><p>השבוע נכנסו הכי הרבה אל ${NAMES[first[0]]}, ${NAMES[first[1]]} ו${NAMES[first[2]]}. הקשר החזק ביותר הוא בין המחשבון לדף המספר, לשני הכיוונים.</p></div><div><h3>הזרמים החזקים</h3><ul>${strong}</ul></div><div><h3>איך קוראים את המפה</h3><p class="quiet">האור הנע הוא כיוון המעבר, ועוביו העוצמה. מעבר מוצג רק מעל סף הפרטיות, 14 ימים.</p></div>`; return; }
  const r = D.rooms[room], [mark, word] = TURN[r.turn] || ["", ""], list = (own, other) => D.flows.filter(f => f[own] === room).sort((a, b) => b[2] - a[2]).slice(0, 3).map(f => `<li>${meter(f[2])}${NAMES[f[other]]}</li>`).join("") || "<li>אין זרם מעל הסף</li>";
  $("#say").innerHTML = `<div><strong>${NAMES[room]}</strong><p>${he(r.w)} כניסות ב־7 ימים שלמים${r.avg ? `. בשלושת השבועות שלפניהם: ${he(r.avg)} בממוצע לשבוע` : ". אין עדיין בסיס להשוואה"}.</p>${r.avg ? `<p><span class="arrow">${mark}</span> ${word}</p>` : ""}</div><div><h3>מכאן ממשיכים אל</h3><ul>${list(0, 1)}</ul></div><div><h3>מאין מגיעים לכאן</h3><ul>${list(1, 0)}</ul></div>`;
}
for (const id in NAMES) { const b = document.createElement("button"); b.className = "room"; b.dataset.id = id; b.innerHTML = `<i></i><b>${NAMES[id]}</b><small></small>`; b.addEventListener("click", () => { room = room === id ? null : id; drawMap(); sayRoom(); }); map.append(b); }
choose("#span", k => { span = k; drawMap(); });
new IntersectionObserver(l => map.classList.toggle("live", l[0].isIntersecting && !document.hidden)).observe(map);

const daysSvg = $("#days"), DAY = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"], WORD = { 1: "חישובים", 2: "חיפושי צופן", 3: "כניסות" }, KEY = { 1: "compute", 2: "els", 3: "views" };
let kind = 1, day = 27;
function drawDays() {
  const W = daysSvg.clientWidth, H = 270, foot = H - 28, top = 26, max = Math.max(...D.days.map(d => d[kind] || 0)), step = (W - 20) / 27, x = i => W - 10 - i * step, y = v => foot - (foot - top) * v / max, week = D.week[KEY[kind]];
  daysSvg.setAttribute("viewBox", `0 0 ${W} ${H}`); daysSvg.replaceChildren(el("path", { d: `M0,${foot}H${W}`, class: "ground" }), el("path", { d: `M0,${y(week[1] / 7)}H${W}`, class: "avg" }));
  D.days.forEach((d, i) => { const v = d[kind], c = i > 20 ? "pole is-week" : "pole";
    if (v === null) daysSvg.append(el("circle", { cx: x(i), cy: foot, r: 3.5, class: "void" }));
    else daysSvg.append(el("line", { x1: x(i), x2: x(i), y1: foot, y2: y(v), class: c }), ...(i === day ? [el("circle", { cx: x(i), cy: y(v), r: 13, class: "halo" })] : []), el("circle", { cx: x(i), cy: y(v), r: i === day ? 6 : 3.2, class: "bead" })); });
  for (const i of [0, 7, 14, 21, 27]) { const t = el("text", { x: x(i), y: H - 6, class: "tick", "text-anchor": i === 0 ? "start" : i === 27 ? "end" : "middle", direction: "ltr" }); if (i === 0) t.setAttribute("text-anchor", "end"); if (i === 27) t.setAttribute("text-anchor", "start"); t.textContent = D.days[i][0].slice(8) + "." + D.days[i][0].slice(5, 7); daysSvg.append(t); }
  const [iso, v] = [D.days[day][0], D.days[day][kind]], name = `יום ${DAY[new Date(iso + "T00:00:00Z").getUTCDay()]}, ${iso.slice(8)}.${iso.slice(5, 7)}`, text = v === null ? "מעט מדי להצגה" : `${he(v)} ${WORD[kind]}`;
  daysSvg.setAttribute("aria-valuenow", day + 1); daysSvg.setAttribute("aria-valuetext", `${name}: ${text}`);
  $("#dayside").innerHTML = `<p class="big">${v === null ? "·" : he(v)}</p><p>${v === null ? "מעט מדי להצגה" : WORD[kind]}<br><span class="quiet">${name}</span></p><p>${he(week[0])} בשבעת הימים האחרונים, מול ${he(week[1])} בממוצע שבועי קודם. ${week[2] ? (week[2] > 0 ? "▲ יותר" : "▼ פחות") : "אין חץ: רוב הפעילות השבוע ממקור אחד"}.</p><p class="quiet">הקו המקווקו הוא הממוצע היומי הקודם.${kind === 2 ? " עיגול ריק הוא יום שלא עבר את סף הפרטיות." : ""}</p>`;
}
const pickDay = e => { const b = daysSvg.getBoundingClientRect(), i = Math.round((b.right - 10 - e.clientX) / ((b.width - 20) / 27)); day = Math.max(0, Math.min(27, i)); drawDays(); };
daysSvg.addEventListener("pointermove", pickDay); daysSvg.addEventListener("pointerdown", pickDay);
daysSvg.addEventListener("keydown", e => { const by = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (by) { e.preventDefault(); day = Math.max(0, Math.min(27, day + by)); drawDays(); } });
choose("#kind", k => { kind = Number(k); drawDays(); });

let layer = "joined", num = 1237;
const pressNum = n => { num = n; drawNumbers(); };
function drawNumbers() {
  $("#sought").innerHTML = D.sought.map(([n, p, t]) => `<li><button class="p${p}" data-n="${n}" aria-pressed="${n === num}">${he(n)}${t ? '<svg width="16" height="14" viewBox="0 0 16 14" role="img" aria-label="בעלייה"><path d="M8 0l8 14H0z" fill="var(--good)"/></svg>' : ""}</button></li>`).join("");
  $("#phr").textContent = `וגם ביטויים ציבוריים: ${D.phrases.map(p => p[0]).join(", ")}.`;
  $("#threads").innerHTML = D.awake[layer].slice(0, 5).map(x => `<li><button data-n="${x.n}" aria-pressed="${x.n === num}"><bdi>${he(x.n)}</bdi><span class="thread">${x.marks.map(m => `<i class="k-${m[1]}${m[0] < 30 ? " new" : ""}" style="--at:${(1 - m[0] / D.awake.span).toFixed(3)}"></i>`).join("")}</span><small>${x.why}. ${x.src.replaceAll(" · ", ", ")}</small></button></li>`).join("");
  all("#sought button,#threads button").forEach(b => b.addEventListener("click", () => pressNum(Number(b.dataset.n))));
  const s = D.sought.find(x => x[0] === num), a = D.awake.joined.find(x => x.n === num) || D.awake.reality.find(x => x.n === num) || D.awake.research.find(x => x.n === num);
  $("#meet").textContent = `${he(num)}: ` + (s && a ? `גם מחפשים אותו (מקום ${s[1]}) וגם הוא ${a.where}. שני הנתונים נמדדו בנפרד, והמפגש ביניהם הוא רק נקודה לבדיקה.` : s ? `מחפשים אותו (מקום ${s[1]}${s[2] ? ", בעלייה" : ""}), אבל אין לו עכשיו די ימים במציאות או במחקר כדי להיחשב מתעורר.` : `${a.where}. בחיפושים הוא אינו בין המובילים.`);
}
choose("#layer", k => { layer = k; drawNumbers(); });

$("#news").innerHTML = [[D.added.messages, "הודעות בקהילה"], [D.added.posts, "מאמרים חדשים"], [D.added.ciphers, "צופן שפורסם"], [D.added.findings, "ממצא שנוסף"]].map(([n, w]) => `<div><dt>${w}</dt><dd>${he(n)}</dd></div>`).join("") + '<div style="align-self:end"><dt>ב־7 הימים האחרונים</dt></div>';
$("#way").innerHTML = D.stages.map(([w, n]) => `<li><span>${w}</span><i style="--w:${(n / D.stages[0][1] * 100).toFixed(1)}%"></i><b>${he(n)}</b></li>`).join("");

const up = D.rooms.books, c = D.week.compute, e = D.week.els, lead = D.sought[0][0], both = D.sought.map(x => x[0]).find(n => D.awake.joined.some(x => x.n === n)), bw = D.awake.joined.find(x => x.n === both);
const ASK = [
  [`למה ${he(lead)} ראשון?`, `${he(lead)} הוא המספר שהכי הרבה מבקרים שונים חיפשו או פתחו ב־14 הימים האחרונים, והוא בעלייה מול השבוע שלפניו.`, ["רשימת המגמות הקיימת, מתעדכנת פעם ביום", "לפחות שלושה מבקרים שונים לכל מספר"], "לא ידוע למה חיפשו אותו. האתר אינו שומר סיבה."],
  [`מה מיוחד ב־${he(both)}?`, `${he(both)} הוא היחיד מבין המובילים בחיפוש שגם ${bw.where}. נרשמו לו ${bw.src.replaceAll(" · ", ", ")}.`, [`${bw.days} ימים שונים ב־90 יום`, "חיפושים אינם משפיעים על ההתעוררות"], "המפגש אינו הוכחה לקשר. הוא מסמן מה כדאי לבדוק."],
  ["למה יש פחות חישובים?", `השבוע נעשו ${he(c[0])} חישובים, לעומת ${he(c[1])} בממוצע בשלושת השבועות הקודמים. גם הכניסות לדפים ירדו, ולכן נראה שיש פחות ביקורים, ולא שהמחשבון נזנח.`, ["7 ימים שלמים מול 21 ימים שלפניהם", "הירידה נשארת גם בלי המבקר הפעיל ביותר"], "לא ידוע מה הוריד את הביקורים."],
  ["מה קורה בספרים?", `מבין החדרים שיש להם בסיס להשוואה, רק היכל הספרים עלה השבוע: ${he(up.w)} כניסות, לעומת ${he(up.avg)} בממוצע.`, ["כניסות של בני אדם בלבד", "העלייה נשארת גם בלי המבקר הפעיל ביותר"], "המספרים קטנים, ולכן זו תחילת מגמה."],
  ["למה אין חץ בצופן?", `נעשו ${he(e[0])} חיפושי צופן השבוע, אבל יותר ממחציתם ממקור אחד. חץ היה מספר על אדם אחד ולא על האתר, ולכן הוא אינו מוצג.`, ["כלל מוצע: מקור אחד אינו קובע מגמה"], "הכלל דורש אישור ושורה בחוק המדידה."]
];
$("#asks").innerHTML = ASK.map((a, i) => `<button data-k="${i}" aria-pressed="${i === 1}">${a[0]}</button>`).join("");
const answer = i => { const [, s, on, no] = ASK[i]; $("#answer").innerHTML = `<div class="say"><p>${s}</p></div><div><h3>על מה זה נשען</h3><ul>${on.map(x => `<li>${x}</li>`).join("")}</ul><h3>מה לא ידוע</h3><p class="quiet">${no}</p></div>`; };
choose("#asks", answer); answer(1);

const mins = $("#mins"), age = $("#age"), fresh = t => ((t + 4.25) % 10) + .75;
function drawAge() {
  const W = age.clientWidth, H = 210, x = t => W - 8 - t / 120 * (W - 46), y = a => H - 24 - a / 120 * (H - 40), t = Number(mins.value), d = [];
  for (let i = 0; i <= 480; i++) d.push(`${i ? "L" : "M"}${x(i / 4).toFixed(1)},${y(fresh(i / 4)).toFixed(1)}`);
  age.setAttribute("viewBox", `0 0 ${W} ${H}`); age.replaceChildren(el("path", { d: `M${x(0)},${y(0)}H${x(120)}`, class: "ground" }), el("path", { d: `M${x(0)},${y(5)}L${x(120)},${y(125)}`, class: "old" }), el("path", { d: d.join(""), class: "neu" }), el("circle", { cx: x(t), cy: y(t + 5), r: 6, fill: "var(--link)" }), el("circle", { cx: x(t), cy: y(fresh(t)), r: 6, class: "bead" }));
  for (const [m, w] of [[0, "פתיחה"], [60, "שעה"], [120, "שעתיים"]]) { const l = el("text", { x: x(m), y: H - 4, class: "tick", "text-anchor": "middle" }); if (m === 0) l.setAttribute("text-anchor", "start"); l.textContent = w; age.append(l); }
  const say = a => (a < 1.5 ? "בן דקה" : `בן ${Math.round(a)} דקות`); $("#a-old").textContent = say(t + 5); { const at = new Date(Date.parse(D.at) + Math.round(t + 5 - fresh(t)) * 6e4); $("#a-say").textContent = `נכון ל־${at.toLocaleTimeString("he-IL", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit" })}`; } $("#a-new").textContent = say(fresh(t));
}
mins.addEventListener("input", drawAge);

const looks = v => { document.documentElement.dataset.look = v; all("#look button").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === v)); };
choose("#look", looks); looks(document.documentElement.dataset.theme === "light" ? "day" : "night");
const views = v => { for (const k of ["tour", "audit"]) { $("#t-" + k).setAttribute("aria-selected", k === v); $("#" + k).hidden = k !== v; } $(".tour-only").hidden = v !== "tour"; draw(); };
for (const k of ["tour", "audit"]) $("#t-" + k).addEventListener("click", () => { views(k); history.replaceState(null, "", "#" + k); });
$("nav.views").addEventListener("keydown", e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { const next = $("#tour").hidden ? "tour" : "audit"; views(next); $("#t-" + next).focus(); } });
$("#stamp").textContent = `נתונים אמיתיים של בני אדם בלבד, מעל סף הפרטיות. צולמו ב־${new Date(D.at).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}. מחקר פרטי אינו נכלל.`;
function draw() { if (!$("#tour").hidden) { drawMap(); drawDays(); drawAge(); } }
sayRoom(); drawNumbers(); views(location.hash === "#audit" ? "audit" : "tour");
let wide = innerWidth; addEventListener("resize", () => { if (innerWidth !== wide) { wide = innerWidth; draw(); } });
}
