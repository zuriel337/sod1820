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

const SITE = "https://sod1820.co.il", out = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`, num1 = n => out(`${SITE}/number/${n}`, he(n));
const CHANGE = { up: "▲ עלה", down: "▼ ירד", same: "יציב", new: "חדש השבוע", "": "" }, lvl = n => n ? `<i class="meter" role="img" aria-label="עוצמה ${n} מתוך 3">${[1, 2, 3].map(i => `<u class="${i <= n ? "on" : ""}"></u>`).join("")}</i>` : "";
const items = l => `<ul class="items">${l.map(([t, h, n, c]) => `<li>${out(h, t)}<span>${lvl(n)}${CHANGE[c || ""]}</span></li>`).join("")}</ul>`;
const places = [1, 2, 3].map(p => D.sought.filter(x => x[1] === p)), big = `<ul class="seals">${D.sought.map(([n, p, t]) => `<li class="p${p}">${num1(n)}${t ? " <small>▲</small>" : ""}</li>`).join("")}</ul>`;
// One board: every room says its direction first; a press opens what was looked for in it.
const ROOMS = [
  { id: "books", name: "ספרים", href: "/books", lead: "החדר היחיד שעלה השבוע", open: () => `<div><h3>מה פתחו כאן</h3><p class="quiet">היום נמדדת רק הכניסה להיכל הספרים. איזה ספר נפתח עדיין לא נמדד, ולכן אין כאן רשימה. זו התוספת הראשונה בתוכנית.</p></div>` },
  { id: "number", name: "מספרים", href: "/numbers", lead: `${he(D.sought[0][0])} מוביל ובעלייה`, open: () => `<div><h3>הכי נחקרים בשבועיים</h3>${big}</div><div><h3>נפתחו גם השבוע</h3><ul class="seals words">${D.open.number.filter(n => !D.sought.some(x => x[0] === n)).map(n => `<li>${num1(n)}</li>`).join("")}</ul><p class="quiet">מבחר מתוך ${D.open.items.number} דפי מספר, בסדר קבוע ולא לפי כמות.</p></div>` },
  { id: "calculator", name: "גימטריה", href: "/gematria", week: D.week.compute, unit: "חישובים", lead: `${he(D.now.calc)} חישובים בשבוע האחרון`, open: () => `<div><h3>ביטויים שמחפשים</h3><ul class="seals">${D.phrases.map(([t, v]) => `<li>${out(`${SITE}/number/${v}`, `${t} <bdi>${he(v)}</bdi>`)}</li>`).join("")}</ul><p class="quiet">רק ביטוי שכבר פורסם באתר, ושלושה אנשים שונים לפחות חקרו אותו. ביטוי אחר אינו מוצג.</p></div>` },
  { id: "els", name: "צפנים", href: "/codes", week: D.week.els, unit: "חיפושי צופן", lead: "רוב החיפושים ממקור אחד, לכן אין חץ", open: () => `<div><h3>צפנים שנפתחו השבוע</h3>${items(D.open.cipher)}<p class="quiet">״ירד״: צופן שעבר את סף הפופולריות בשבוע שעבר, והשבוע לא.</p></div><p class="quiet">המילים שמחפשים בצופן אינן מותרות להצגה היום. ראו ״מה חיפשו לאחרונה״.</p>` },
  { id: "posts", name: "מאמרים", href: "/", lead: "שני מאמרים חדשים נכנסו למובילים", open: () => `<div><h3>המאמרים המובילים</h3>${items(D.open.post)}</div>` },
  { id: "topic", name: "נושאים", href: "", none: 1, lead: "סוד החשמל עלה לראש", open: () => `<div><h3>נושאים שנפתחו השבוע</h3>${items(D.open.topic)}</div>` },
  { id: "videos", name: "סרטונים", href: "/videos", lead: "רוב הכניסות ממקור אחד, לכן אין חץ", open: () => `<div><h3>מה צפו</h3><p class="quiet">השבוע לא נפתח דף סרטון שאפשר להציג בשמו. הכניסות הן לעמוד הסרטונים כולו.</p></div>` },
  { id: "world", name: "עולם", href: "/world", lead: "מגיעים אליו בעיקר מדף המספר", open: () => `<div><h3>מה פתחו בעולם</h3><p class="quiet">היום נמדדת רק הכניסה לעולם. איזה נושא או מספר נפתח בתוכו עדיין לא נמדד. התוספת כלולה בתוכנית.</p></div>` },
  { id: "community", name: "קהילה", href: "/community", lead: `${D.added.messages} הודעות חדשות בשבוע האחרון`, open: () => `<div><h3>מה חדש</h3><p>${D.added.messages} הודעות אושרו ופורסמו בשבעת הימים האחרונים.</p><p class="quiet">תוכן של הודעה אינו נתון סטטיסטי ואינו מנותח כאן.</p></div>` },
  { id: "heichal", name: "היכל", href: "/heichal", lead: "עוד אין שבועות קודמים להשוואה", open: () => `<div><h3>מה פתחו בהיכל</h3><p class="quiet">נמדדת הכניסה להיכל. השוואה תופיע אחרי ארבעה שבועות מלאים.</p></div>` }
];
const siteNow = D.week.views[0] / D.week.views[1], pct = r => Math.round(Math.abs(1 - r) * 100);
const factsOf = r => { const s = D.rooms[r.id]; if (r.week) return { w: r.week[0], avg: r.week[1], turn: r.week[2], unit: r.unit }; return s ? { w: s.w, avg: s.avg, turn: s.turn, unit: "כניסות" } : { w: null, avg: null, turn: null }; };
// Raziel, by rules only: the same figures, compared with the whole site, and what stays unknown.
function razielSays(r, f) {
  if (r.none) return ["״סוד החשמל״ עבר השבוע את סף הפופולריות, ובשבוע שלפניו לא. יתר הנושאים נפתחו מעט, ולכן אין להם מגמה.", "10 פתיחות ו־5 מבקרים לפחות, בשבוע מלא", "מה הביא את הקוראים לנושא."];
  if (!f.avg) return [`${he(f.w)} ${f.unit} השבוע. עוד אין שבועות קודמים, ולכן אי אפשר לומר אם זה הרבה או מעט.`, "שבוע מלא אחד", "הכיוון."];
  const ratio = f.w / f.avg, say = `${he(f.w)} ${f.unit} השבוע, מול ${he(f.avg)} בממוצע שבועי קודם. `;
  if (f.turn === 0) return [say + "יותר ממחצית הפעילות הגיעה ממקור אחד, ולכן השינוי מספר עליו ולא על האתר.", "שבוע מלא מול שלושת השבועות שלפניו", "איך נראית הפעילות של שאר המבקרים."];
  if (ratio > 1.1) return [say + `העלייה שייכת לחדר עצמו, כי הכניסות לכלל האתר ירדו באותו שבוע ב־${pct(siteNow)}%.`, "שבוע מלא מול שלושת השבועות שלפניו, וכלל האתר", "המספרים קטנים. צריך עוד שבוע כדי לדעת אם המגמה נמשכת."];
  if (ratio > siteNow - .08) return [say + `הירידה דומה לירידה של כלל האתר (${pct(siteNow)}%). נראה שהיו פחות ביקורים, ולא שהחדר נזנח.`, "שבוע מלא מול שלושת השבועות שלפניו, וכלל האתר", "למה היו השבוע פחות ביקורים."];
  return [say + `הירידה כאן (${pct(ratio)}%) חדה מזו של כלל האתר (${pct(siteNow)}%). כדאי לבדוק מה השתנה בחדר.`, "שבוע מלא מול שלושת השבועות שלפניו, וכלל האתר", "הסיבה. הנתון מראה מתי, לא למה."];
}
const depth = document.createElement("div"); depth.id = "depth"; depth.setAttribute("aria-live", "polite");
let at = "number"; const wideBoard = matchMedia("(min-width:901px)"), rows = $("#rooms");
rows.innerHTML = ROOMS.map(r => { const f = factsOf(r), up = f.turn === 1 || r.none, k = f.avg ? Math.max(-1, Math.min(1, Math.log2(f.w / f.avg))) : 0, x = 50 + k * 46, word = r.none ? "▲ חידוש" : f.turn === 1 ? "▲ עולה" : f.turn === -1 ? "▼ יורד" : f.turn === 0 ? "בלי חץ" : "אין בסיס";
  const scale = r.none || !f.avg ? '<span class="scale"></span>' : `<span class="scale"><u style="inset-inline-start:${Math.min(50, x)}%;width:${Math.abs(x - 50)}%"></u><i style="inset-inline-start:${x}%"></i></span>`;
  return `<li><button class="row ${up ? "is-up" : f.turn === -1 ? "is-down" : "is-none"}" data-id="${r.id}" aria-expanded="false"><b>${r.name}</b>${scale}<span class="turn">${word}</span><small>${r.lead}</small></button></li>`; }).join("");
$("#lead").innerHTML = `הכניסות לאתר ירדו השבוע ב־${pct(siteNow)}% מול הממוצע, והיכל הספרים עלה. לחצו על חדר כדי לראות מה חיפשו ופתחו בו. <span style="white-space:nowrap">הסימון באמצע כל קו הוא הממוצע.</span>`;
function openRoom() {
  all("#rooms .row").forEach(b => b.setAttribute("aria-expanded", b.dataset.id === at));
  if (!at) { depth.remove(); return; }
  const r = ROOMS.find(x => x.id === at), [s, on, no] = razielSays(r, factsOf(r));
  depth.innerHTML = r.open() + `<div class="raz"><h3>רזיאל מסביר</h3><p>${s}</p><p class="quiet">נשען על: ${on}. לא ידוע: ${no}</p></div>` + (r.href ? out(SITE + r.href, r.id === "posts" ? "לדף הבית ולמאמרים" : `לחדר ${r.name}`).replace("<a ", '<a class="door" ') : "");
  if (wideBoard.matches) $(".board").append(depth); else $(`#rooms [data-id=${at}]`).after(depth);
}
all("#rooms .row").forEach(b => b.addEventListener("click", () => { at = at === b.dataset.id && !wideBoard.matches ? null : b.dataset.id; openRoom(); })); wideBoard.addEventListener("change", () => { at ||= "number"; openRoom(); });
if (!wideBoard.matches) at = "books"; openRoom();

// The wall. Today: public items that were opened. After a decision: single searches, here only as examples.
const TODAY = [...D.open.number.map(n => ["number", he(n), `${SITE}/number/${n}`]), ...D.open.cipher.map(x => ["cipher", x[0], x[1]]), ...D.open.topic.map(x => ["topic", x[0], x[1]]), ...[...D.open.post, ...D.open.seenPost].map(x => ["post", x[0], x[1]])];
const NEXT = [["late", "word", "משיח", 358], ["late", "cipher", "אור הגאולה", 257], ["late", "number", null, 787], ["late", "new", null, 424], ["late", "word", "בראשית ברא אלהים", 1202], ["day", "word", "בית המקדש", 861], ["day", "number", null, 14], ["day", "cipher", "ירושלים", 596], ["day", "new", null, 611], ["day", "word", "שמע ישראל", 951], ["day", "word", "תורה", 611], ["day", "cipher", null, 743], ["day", "number", null, 1237], ["day", "word", "אמת", 441], ["day", "new", null, 1073]];
const KINDS = { now: [["all", "הכול"], ["number", "מספרים"], ["cipher", "צפנים"], ["topic", "נושאים"], ["post", "מאמרים"]], next: [["all", "הכול"], ["word", "גימטריה"], ["cipher", "צופן"], ["number", "מספרים"], ["new", "חישוב חדש"]] };
let mode = "now", wk = "all";
const inscription = ([when, k, t, v]) => `<li class="${when}">${k === "number" ? num1(v) : t ? `${out(`${SITE}/number/${v}`, `${t} <bdi>${he(v)}</bdi>`)}${k === "cipher" ? "<em>בצופן</em>" : ""}` : `<em>${k === "cipher" ? "חיפוש חדש בצופן" : "חישוב חדש"}</em> ${out(`${SITE}/number/${v}`, `<bdi>${he(v)}</bdi>`)}`}</li>`;
function drawWall() {
  $("#wkind").innerHTML = KINDS[mode].map(([k, w]) => `<button data-k="${k}" aria-pressed="${k === wk}">${w}</button>`).join(""); all("#wkind button").forEach(b => b.addEventListener("click", () => { wk = b.dataset.k; drawWall(); $(`#wkind [data-k=${wk}]`).focus(); }));
  $("#wall-lead").textContent = mode === "now" ? `מה פתחו השבוע באתר, גם כשרק אדם אחד פתח. בלי שעה, בלי כמות ובלי סימן מי פתח מה. השבוע ${D.open.from} עד ${D.open.to}.` : "כל חיפוש ציבורי בודד, גם של אדם אחד. מוצג באיחור של שעה לפחות ובסדר מעורבב, כדי שאי אפשר יהיה לקשר שני חיפושים לאותו אדם.";
  if (mode === "now") { const l = TODAY.filter(x => wk === "all" || x[0] === wk), names = Object.fromEntries(KINDS.now); $("#wall").innerHTML = ["number", "cipher", "topic", "post"].map(k => { const g = l.filter(x => x[0] === k); return g.length ? `<div class="hour"><h3>${names[k]}</h3><ul class="words337">${(wk === "all" ? g.slice(0, k === "post" ? 5 : 9) : g).map(x => `<li>${out(x[2], x[1])}</li>`).join("")}</ul></div>` : ""; }).join("") + '<p class="state">החוק כבר מתיר, והנתונים כבר נמדדים. מבחר מתוך הרשימה המלאה.</p>'; return; }
  const l = NEXT.filter(x => wk === "all" || x[1] === wk); $("#wall").innerHTML = '<p class="example">לדוגמה בלבד. אלה אינם חיפושים אמיתיים.</p>' + [["late", "בשעות האחרונות"], ["day", "היום"]].map(([w, n]) => { const g = l.filter(x => x[0] === w); return g.length ? `<div class="hour"><h3>${n}</h3><ul class="words337">${g.map(inscription).join("")}</ul></div>` : ""; }).join("") + '<p class="state ask">הכיוון אושר ב־26.12. ההפעלה דורשת אישור של החוק, מדיניות הפרטיות והתוספת בשרת.</p>';
}
choose("#mode", k => { mode = k; wk = "all"; drawWall(); }); drawWall();
const VALUE = Object.fromEntries([..."אבגדהוזחטיכלמנסעפצקרשת"].map((c, i) => [c, i < 10 ? i + 1 : i < 19 ? (i - 8) * 10 : (i - 17) * 100])), FINAL = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" }, sum = t => [...t].reduce((s, c) => s + (VALUE[FINAL[c] || c] || 0), 0);
const KNOWN = new Set(["משיח", "אור הגאולה", "בראשית ברא אלהים", "בית המקדש", "ירושלים", "שמע ישראל", "תורה", "אמת", "אברהם"]), safe = t => t.replace(/[<>&"]/g, "");
function fate() {
  const t = $("#term").value.trim().replace(/\s+/g, " "), v = sum(t), say = (a, b) => { $("#fate").innerHTML = `<p>${a}</p><p class="quiet">${b}</p>`; };
  if ($("#priv").checked) return say("לא יופיע בשום מקום", "האתר סופר שהייתה פעולה. הביטוי, המספר והצופן אינם נשמרים ואינם מוצגים, גם לא במגמות.");
  if (!t) return say("…", "כתבו מילה, שם, פסוק או מספר.");
  if (/@|:\/\/|www\.|\d[\d -]{4,}\d/.test(t)) return say("לא יופיע", "טלפון, דוא״ל, קישור ומספר של שש ספרות ומעלה אינם מוצגים בשום צורה.");
  if (/^\d{1,5}$/.test(t)) return say(`<bdi>${he(Number(t))}</bdi>`, "מספר מוצג עם קישור לדף שלו.");
  if (KNOWN.has(t)) return say(`${safe(t)} <bdi>${he(v)}</bdi>`, "ביטוי שכבר פורסם באתר או פסוק מזוהה מוצג במלואו.");
  if (!v) return say("לא יופיע", "אין כאן ביטוי שאפשר לחשב.");
  say(`חישוב חדש <bdi>${he(v)}</bdi>`, "הביטוי אינו פורסם באתר, ולכן המילים לא יוצאות מהשרת. מוצג הערך בלבד. כך שם פרטי שלא פורסם באתר אינו נחשף.");
}
$("#term").addEventListener("input", fate); $("#priv").addEventListener("change", fate); fate();
const looks = v => { document.documentElement.dataset.look = v; all("#look button").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === v)); };
choose("#look", looks); looks(document.documentElement.dataset.theme === "light" ? "day" : "night");
const views = v => { for (const k of ["tour", "audit"]) { $("#t-" + k).setAttribute("aria-selected", k === v); $("#" + k).hidden = k !== v; } $(".tour-only").hidden = v !== "tour"; draw(); };
for (const k of ["tour", "audit"]) $("#t-" + k).addEventListener("click", () => { views(k); history.replaceState(null, "", "#" + k); });
$("nav.views").addEventListener("keydown", e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { const next = $("#tour").hidden ? "tour" : "audit"; views(next); $("#t-" + next).focus(); } });
$("#stamp").textContent = `נתונים של בני אדם בלבד, לפי ספי הפרטיות. צולמו ב־${new Date(D.at).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}. מחקר פרטי אינו נכלל.`;
function draw() { if (!$("#tour").hidden) { drawMap(); drawDays(); } }
sayRoom(); drawNumbers(); views(location.hash === "#audit" ? "audit" : "tour");
let wide = innerWidth; addEventListener("resize", () => { if (innerWidth !== wide) { wide = innerWidth; draw(); } });
}
