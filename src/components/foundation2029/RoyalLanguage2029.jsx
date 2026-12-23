// OWNER PREVIEW ONLY · "one language, five rooms" (ZURIEL 337, 23.12.2026). One journey, from 358 to 878, through five real rooms of the site.
// The same pieces (RoyalPieces2029.jsx) behave the same everywhere. The light, the material and the composition belong to the room.
// Today's calculator only: the calculator that is being built in its own session is not shown here. No gemstones for now (journal 36d875b0).
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Bridge, Defs, Ladder, LetterSpheres, Light, Medal, MirrorMedal, NumberPulse, NumberRings, Station, StationMedal, Text, ValueWheel, mirrorOf, ringPoints, rowsOf } from "./RoyalPieces2029.jsx";
import { CODE, DATA, IN, LABEL, TAU, clamp, he, hues, lettersOf, pressable, useRoll, useStill, useWide, valueOf } from "./royalLanguageKit2029.js";
import { createSky, createTower, riverPaths, riverPick, skyStars, towerTones } from "./royalLanguageArt2029.js";
import VERDICTS from "../../../docs/reviews/royal-foundation-library-337-20261223/language-verdicts.json";
import "./royalLanguage2029.css";

const ROUTE = [["home", "דף הבית", 358], ["number", "דף המספר", 358], ["calculator", "מחשבון", 878], ["books", "ספרים", 878], ["world", "עולם", 878]];
const many = (n, one, more) => (n === 1 ? one : `${he(n)} ${more}`);

function Scene({ id, name, shared, className = "", style, children }) {
  return <section className={`rl-scene ${className}`} style={style} id={`rl-${id}`} data-language-room={id} aria-labelledby={`rl-${id}-t`}>
    <div className="rl-air" aria-hidden="true"><i /><b /></div>
    <header className="rl-name"><h3 id={`rl-${id}-t`} tabIndex={-1}>{name}</h3><p>{shared}</p></header>
    {children}
  </section>;
}

// ═══ 1 · Home: a palace under a curtain of light. Five lights hang over the horizon, and the pulse of the number is the horizon itself ═══
const HANG = [["משיח", "רגיל", .5, 0], ["נחש", "רגיל", .84, .2], ["סולם", "ריבוע", .16, .16], ["צינור", "מסתתר", .69, .5], ["טבעת", "אתבש", .31, .46]];
function Home({ go, royal, calm }) {
  const [ref, w] = useWide(), [year, setYear] = useState(2019), small = w < 700, years = DATA.numbers[358].years, [a, b] = years[year];
  const h = small ? 700 : 700, cx = w / 2, r = small ? 58 : 82, my = small ? 214 : 214, mid = small ? 470 : 452, inner = Math.min(w, 1180), x0 = (w - inner) / 2 + (small ? 4 : 40);
  const lamps = HANG.slice(1).map(([word, method, at, dy]) => ({ word, method, x: small ? cx + (at - .5) * w * 1.02 : cx + (at - .5) * Math.min(w, 1120), y: (small ? 112 : 104) + dy * (small ? 400 : 250) }));
  return <Scene id="home" name="דף הבית" shared="אורות תלויים, מעבר אור, דופק" className="rl-home">
    <div ref={ref} className="rl-wide">{w ? <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="group" aria-label="358 תלוי באור מעל אופק הארמון">
      {royal ? <g aria-hidden="true" className="rl-curtain">{[-2, -1, 0, 1, 2].map(i => <path key={i} d={`M${cx + i * 10 - 4},-170L${cx + i * 10 + 4},-170L${cx + i * r * .95 + r * .32},${h * .74}L${cx + i * r * .95 - r * .32},${h * .74}Z`} style={{ opacity: 1 - Math.abs(i) * .3 }} />)}<circle cx={cx} cy={my} r={r * 2.9} fill="url(#rl-warm)" /></g> : null}
      {lamps.map(l => <g key={l.word} className="rl-lamp rl-press" {...pressable(`${l.word} ${IN[l.method]}, 358. להיכנס לדף המספר`, event => go("number", event, { method: l.method }))}>
        <rect x={l.x - .6} y="-150" width="1.2" height={l.y + 142} fill="url(#rl-cord)" /><rect x={l.x - 48} y={l.y - 24} width="96" height="64" fill="transparent" />
        <Light x={l.x} y={l.y} r={small ? 6 : 7} code={CODE[l.method]} royal={royal} /><Text x={l.x} y={l.y + 28} s={small ? 17 : 21} w={600} halo>{l.word}</Text></g>)}
      <rect x={cx - .8} y="-20" width="1.6" height={my - r + 20} fill="url(#rl-cord)" />
      <g className="rl-press rl-door" {...pressable("358, להיכנס לאור", event => go("number", event, { method: "רגיל" }))}><Medal x={cx} y={my} r={r} value={358} royal={royal} /></g>
      <Text x={cx} y={my + r + 30} s={small ? 21 : 25} w={600} halo>משיח</Text>
      <NumberPulse {...{ years, w, mid, x0, x1: w - x0, up: small ? 9 : 11, down: small ? 6.2 : 7.4, year, onYear: setYear, royal, small, labels: h - 26, name: "הדופק של 358" }} />
    </svg> : null}</div>
    <p className="rl-say" aria-live="polite"><b>{year}</b> {a || b ? <>358 הוביל {many(a, "פרסום אחד", "פרסומים")}, ועמד לצד מספר אחר ב־{he(b)}</> : "שנה בלי פרסום"}</p>
    <Station value={358} why="ארבע מילים תלויות כאן באור, וכולן 358. לחיצה על אחת פותחת את השיטה שלה." go="להיכנס לאור" onGo={event => go("number", event, { method: "רגיל" })} />
  </Scene>;
}

// ═══ 2 · the number page: the number is the body, and it lights the room by itself ═══
const TWINS = ["משיח", "חשים", "שם חי"];
function NumberRoom({ go, royal, calm, at, setAt }) {
  const [ref, w] = useWide(), [flip, setFlip] = useState(false), { n, method } = at, small = w < 700, by = DATA.numbers[n].by, cur = by[method] ? method : "רגיל", other = n === 358 ? 878 : 358, home = n === 358 ? "רגיל" : "מילוי";
  useEffect(() => setFlip(false), [n]);
  const R = small ? Math.min(w / 2 - 16, 186) : clamp(w * .225, 200, 282), r0 = R * .4, cx = small ? w / 2 : w * .54, cy = small ? R + 26 : R + 44, h = small ? cy + R + 292 : cy + R + 40;
  const ring = ringPoints(rowsOf(by), R, r0).find(item => item.key === cur), list = by[cur].phrases.filter(p => !(cur === home && TWINS.includes(p)));
  const near = (angle, pool) => pool.reduce((best, p) => { const d = q => Math.abs(Math.atan2(Math.sin(q.a - angle), Math.cos(q.a - angle))); return d(p) < d(best) ? p : best; });
  const sx = small ? w / 2 : Math.max(96, w * .085), sy = small ? h - 62 : cy, sr = small ? 46 : 74;
  const threads = TWINS.map((word, i) => { const q = i - 1, p = near(small ? Math.PI / 2 - q * .62 : Math.PI + q * -.46, ring.at), px = cx + p.x, py = cy + p.y;
    if (small) { const x = w / 2 + q * w * .32, y = cy + R + 92 + (q ? 0 : 16); return { word, x, y, s: 21, d: [`M${px},${py}C${px},${py + 36} ${x},${y - 66} ${x},${y - 19}`, `M${x},${y + 18}C${x},${y + 52} ${sx + q * 14},${sy - sr - 44} ${sx + q * 14},${sy - sr + 6}`] }; }
    const ex = sx + sr - 6, x = (ex + cx - R) / 2 + 6, y = cy + q * 112, half = word.length * 6.6 + 9, a = (px - x - half) * .55, b = (x - half - ex) * .62; return { word, x, y, s: 26, d: [`M${px},${py}C${px - a},${py} ${x + half + a},${y} ${x + half},${y}`, `M${x - half},${y}C${x - half - b},${y} ${ex + b},${sy + q * 12} ${ex},${sy + q * 10}`] }; });
  const right = small ? [] : list.slice(0, 7).map((word, i, all) => { const y = cy + (i - (all.length - 1) / 2) * Math.min(68, R * 1.9 / all.length), p = near(Math.asin(clamp((y - cy) / R, -.96, .96)), ring.at); return { word, y, p, x: cx + R + 58 }; });
  const swap = event => { setAt({ n: other, method: other === 358 ? "רגיל" : "מילוי" }); event.currentTarget?.blur?.(); };
  const mirror = mirrorOf(n), found = DATA.found[mirror];
  return <Scene id="number" name="דף המספר" shared="טבעות, מראה, גשר" className="rl-number" style={{ "--room": `var(--rl-${CODE[cur]})` }}>
    <div className="rl-tabs" role="group" aria-label={`השיטות של ${n}`}>{rowsOf(by).reverse().map(row => <button key={row.key} type="button" aria-pressed={row.key === cur} style={{ "--m": `var(--rl-${CODE[row.key]})` }} onClick={() => setAt({ n, method: row.key })}><i aria-hidden="true" />{row.key} <bdi>{row.count}</bdi></button>)}</div>
    <div ref={ref}>{w && royal ? <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="group" aria-label={`${n} במרכז, וסביבו ${Object.keys(by).length} טבעות של ביטויים`}>
      <Bridge threads={threads} royal />
      <NumberRings key={n} {...{ cx, cy, R, r0, by, method: cur, onMethod: key => setAt({ n, method: key }), value: n, flip, onFlip: () => setFlip(v => !v), calm }} />
      {right.map(o => <g key={o.word} className="rl-leader"><path d={`M${cx + o.p.x},${cy + o.p.y}C${cx + R + 18},${cy + o.p.y} ${o.x - 34},${o.y} ${o.x - 8},${o.y}`} /><Text x={o.x} y={o.y} a="end" s={21} w={500}>{o.word}</Text></g>)}
      <g className="rl-press rl-door" {...pressable(`לעבור אל ${other}`, swap)}><Medal x={sx} y={sy} r={sr} value={other} /></g>
      {small ? null : <Text x={sx} y={sy + sr + 28} s={17} c="var(--rl-weak)">{IN[home === "רגיל" ? "מילוי" : "רגיל"]}</Text>}
    </svg> : w ? <Ticks {...{ w, by, cur, n, other, small, flip, swap, onMethod: key => setAt({ n, method: key }), onFlip: () => setFlip(v => !v) }} /> : null}</div>
    <p className="rl-say" aria-live="polite">{flip ? <><b>{mirror}</b> {mirror === n ? "נקרא אותו דבר משני הצדדים" : `הוא המראה של ${n}. ${many(found, "ביטוי אחד", "ביטויים")} במאגר`}</> : <><b>{many(by[cur].count, "ביטוי אחד", "ביטויים")}</b> {IN[cur]} עומדים על {n}</>}</p>
    {small || !royal ? <p className="rl-words-row">{list.slice(0, 9).map(word => <span key={word} style={{ "--m": `var(--rl-${CODE[cur]})` }}>{word}</span>)}</p> : null}
    <Station value={other} why="משיח, חשים ושם חי מחזיקים את שני המספרים: 358 ברגיל, 878 במילוי." go="לראות איך זה מחושב" onGo={event => go("calculator", event)} />
  </Scene>;
}
// The Observatory reads the same rings as rows of ticks, exactly as in the source.
function Ticks({ w, by, cur, n, other, small, flip, swap, onMethod, onFlip }) {
  const rows = rowsOf(by).reverse(), rh = 52, top = small ? 150 : 24, L = small ? 86 : 124, left = small ? 0 : 300, max = Math.max(...rows.map(r => r.count)), st = Math.min(15, (w - left - L - 64) / max), h = top + rows.length * rh + (small ? 16 : 24), my = small ? 66 : h / 2;
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="group" aria-label={`שורות של ביטויים על ${n}`}>
    <MirrorMedal x={small ? w * .7 : 212} y={my} r={small ? 56 : 74} value={n} royal={false} flip={flip} onFlip={onFlip} calm />
    <g className="rl-press" {...pressable(`לעבור אל ${other}`, swap)}><Medal x={small ? w * .26 : 62} y={my} r={small ? 40 : 46} value={other} royal={false} /></g>
    <line x1={small ? w * .26 + 40 : 108} x2={small ? w * .7 - 56 : 138} y1={my} y2={my} stroke="var(--rl-ink)" opacity=".5" />
    {rows.map((m, i) => { const y = top + i * rh + rh / 2, on = m.key === cur; return <g key={m.key} className="rl-press" {...pressable(`${m.key}: ${m.count}`, () => onMethod(m.key), on)}><rect x={left} y={y - rh / 2} width={w - left} height={rh} fill="transparent" /><line x1={left} x2={w} y1={y + rh / 2} y2={y + rh / 2} stroke="var(--rl-line)" />
      <Text x={w} y={y} a="start" s={17} w={on ? 650 : 400}>{m.key}</Text>{Array.from({ length: m.count }, (_, k) => <rect key={k} x={w - L - (k + 1) * st} y={y - 11} width={Math.max(2, st - 2)} height="22" fill={`var(--rl-${CODE[m.key]})`} opacity={on ? 1 : .5} />)}<Text x={w - L - m.count * st - 10} y={y} a="start" s={16} w={600}>{m.count}</Text></g>; })}
  </svg>;
}

// ═══ 3 · today's calculator: a table of light. Letters fall into the sum, and the wheel closes when nothing is missing ═══
const WAYS = ["רגיל", "מילוי", "ריבוע", "גדול", "קדמי"];
const TWO = [["סולם", "ריבוע"], ["סולם יעקב", "גדול"]];
function Calculator({ go, royal, calm }) {
  const [ref, w] = useWide(), [phrase, setPhrase] = useState("משיח"), [method, setMethod] = useState("רגיל"), [off, setOff] = useState(() => new Set()), small = w < 760, timers = useRef([]);
  const letters = useMemo(() => lettersOf(phrase, method).map(l => ({ ...l, on: !off.has(l.at) })), [phrase, method, off]);
  const total = letters.reduce((n, l) => n + l.v, 0), sum = letters.reduce((n, l) => n + (l.on ? l.v : l.base), 0);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => stop, []);
  const put = (words, way) => { stop(); setPhrase(words); setMethod(way); setOff(new Set()); };
  // Opening is a small ceremony: the letters open one after another, from right to left.
  const open = () => { const all = lettersOf(phrase, "מילוי").map(l => l.at); stop(); setMethod("מילוי"); if (calm) return setOff(new Set()); setOff(new Set(all)); timers.current = all.map((at, i) => setTimeout(() => setOff(old => { const next = new Set(old); next.delete(at); return next; }), 420 + i * 460)); return undefined; };
  const flip = at => { stop(); setOff(old => { const next = new Set(old); next.has(at) ? next.delete(at) : next.add(at); return next; }); };
  const side = small ? 0 : Math.min(420, w * .34), main = w - side, ox = side, ro = small ? 92 : 124, ri = ro * .7, wx = ox + main / 2;
  const probe = LetterSpheres({ letters: letters.length ? letters : [{ at: 0, w: 0, c: "", v: 0, base: 0 }], w: main, y0: 0, max: small ? 88 : 104, minStep: small ? 60 : 46, royal, method, onLetter: flip, target: () => ({ x: 0, y: 0, nx: 0, ny: -1 }) });
  const y0 = 12, wy = y0 + probe.bottom + (small ? 60 : 78) + ro, tall = wy + ro + 34, ladderH = small ? 390 : 452, h = small ? tall + ladderH + 24 : Math.max(tall, ladderH + 30);
  const pour = letters.length ? LetterSpheres({ letters, w: main, y0, max: small ? 88 : 104, minStep: small ? 60 : 46, royal, method, onLetter: flip, target: () => ({ x: main / 2, y: wy - ro - 15, nx: 0, ny: -1 }) }) : null;
  const closed = sum === total && total > 0, isOpen = method === "מילוי", word = letters.length > 0;
  return <Scene id="calculator" name="מחשבון" shared="כדורי אותיות, גלגל, סולמות" className="rl-calc">
    <div className="rl-field"><label htmlFor="rl-phrase">מה לחשב?</label><input id="rl-phrase" value={phrase} maxLength={22} dir="rtl" autoComplete="off" onChange={event => { stop(); setOff(new Set()); setPhrase(event.target.value.replace(/[^א-ת\s]/g, "").slice(0, 22)); }} /></div>
    <div className="rl-tabs" role="group" aria-label="שיטה">{WAYS.map(key => <button key={key} type="button" aria-pressed={method === key} style={{ "--m": `var(--rl-${CODE[key]})` }} onClick={() => (key === "מילוי" && word ? open() : put(phrase, key))}><i aria-hidden="true" />{LABEL[key] || key} <bdi>{word ? he(valueOf(phrase, key)) : ""}</bdi></button>)}</div>
    <div ref={ref}>{w ? <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="group" aria-label={`${phrase} ${IN[method]}: ${sum}`}>
      {royal ? <g aria-hidden="true" className="rl-table"><ellipse cx={wx} cy={wy + ro + 10} rx={main * .46} ry="30" /><ellipse cx={wx} cy={wy + ro + 10} rx={main * .3} ry="15" /></g> : null}
      <g transform={`translate(${ox},0)`}>{pour?.node}</g>
      {word ? <ValueWheel {...{ cx: wx, cy: wy, ri, ro, letters, total, sum, method, royal, calm, onLetter: flip }} /> : <Text x={wx} y={wy} s={20} c="var(--rl-weak)">כתבו מילה</Text>}
      {TWO.map(([title, way], i) => { const segs = lettersOf(title, way).map(l => l.v), box = small ? w : side; return <Ladder key={title} x={small ? w * (i ? .24 : .73) : box * (i ? .22 : .7)} y={small ? tall + 20 : 14} h={ladderH} width={small ? 92 : 116} rungs={segs} value={valueOf(title, way)} method={way} title={title} royal={royal} small={small} on={phrase === title && method === way} onPick={() => put(title, way)} />; })}
    </svg> : null}</div>
    <p className="rl-say" aria-live="polite">{!word ? "כל אות שתיכתב תיפול אל הסכום" : closed ? <><b>{phrase}</b> {IN[method]}: {he(total)}. הגלגל נסגר</> : <>חסרים <b>{he(total - sum)}</b> כדי לסגור את הגלגל</>}</p>
    <div className="rl-do"><button type="button" className="r29-btn is-primary" onClick={() => (isOpen ? put(phrase, "רגיל") : open())} disabled={!word}>{isOpen ? "לסגור את האותיות" : "לפתוח את האותיות"}</button></div>
    <Station value={878} why="משיח הוא 358. כשכל אות נפתחת לשמה, אותה מילה נעשית 878." go="למצוא פסוק שערכו 878" onGo={event => go("books", event)} />
  </Scene>;
}

// ═══ 4 · Books: one page in lamp light. The hand carries the lamp; the words light the strings, and the tower stands beside the book ═══
function Strings({ words, w, royal, calm, onWord, struck }) {
  const total = words.reduce((n, q) => n + q.v, 0), max = Math.max(...words.map(q => q.v)), rh = 47, h = words.length * rh + 58, X0 = w - 96, X1 = 56, scale = (X0 - X1) / max; let run = 0;
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`המילים כמיתרים, יחד ${total}`} className="rl-strings">
    {words.map((q, i) => { const y = 26 + i * rh, x = X0 - q.v * scale; if (q.on) run += q.v; let v = 0; return <g key={i} data-on={q.on || undefined} className="rl-string" onClick={() => onWord(i)}>
      <rect x="0" y={y - rh / 2} width={w} height={rh} fill="transparent" /><Text x={w - 2} y={y} a="start" s={20} w={600} c="var(--rl-page-ink)">{q.text}</Text>
      <line x1={X0} x2={X1} y1={y} y2={y} stroke="var(--rl-page-line)" />
      <path key={struck.i === i ? struck.t : 0} d={`M${X0},${y}Q${(X0 + x) / 2},${y} ${x},${y}`} className={`rl-cord${struck.i === i && !calm ? " is-struck" : ""}`} style={{ "--a": `path("M${X0},${y}Q${(X0 + x) / 2},${y + 20} ${x},${y}")`, "--b": `path("M${X0},${y}Q${(X0 + x) / 2},${y - 13} ${x},${y}")` }} stroke={q.on ? "var(--rl-page-gold)" : "var(--rl-page-line)"} strokeWidth={q.on ? (royal ? 4 : 3) : 2} />
      {q.parts.map((p, j) => { v += p; return <circle key={j} cx={X0 - v * scale} cy={y} r={j === q.parts.length - 1 ? 5 : 2.6} fill={q.on ? "var(--rl-page-gold)" : "var(--rl-page-line)"} />; })}
      <Text x="2" y={y} a="start" s={17} w={500} c={q.on ? "var(--rl-page-ink)" : "var(--rl-page-line)"} style={{ direction: "ltr" }}>{q.on ? run : ""}</Text></g>; })}
  </svg>;
}
function Tower({ theme, royal, calm }) {
  const canvas = useRef(null), art = useRef(null), [apart, setApart] = useState(false), [pick, setPick] = useState(-1), [spots, setSpots] = useState([]), tones = towerTones(theme), names = useRef([]);
  const place = useCallback(list => list.forEach((s, i) => { const el = names.current[i]; if (el) el.style.transform = `translate(${s.x}px,${s.y}px) translate(-100%,-50%)`; }), []);
  useEffect(() => { art.current = createTower(canvas.current, { theme, royal, calm, books: DATA.tower, onSpots: place }); art.current.set({ apart, pick }); return () => art.current?.stop(); }, [theme, royal, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { art.current?.set({ apart, pick }); }, [apart, pick]);
  return <figure className="rl-tower" data-apart={apart || undefined}>
    <div><canvas ref={canvas} role="img" aria-label="מגדל של 1,820 חלקים, אחד לכל פעם שהשם בא בתורה, בחמישה צבעים" />
      {DATA.tower.map(([name, n], i) => <button key={name} type="button" ref={el => { names.current[i] = el; }} aria-pressed={pick === i} onClick={() => setPick(pick === i ? -1 : i)} style={{ "--m": tones[i] }}>{name}</button>)}</div>
    <figcaption aria-live="polite"><b>{pick < 0 ? "1,820" : DATA.tower[pick][1]}</b> {pick < 0 ? "פעמים בא השם בתורה" : `פעמים בספר ${DATA.tower[pick][0]}`}</figcaption>
    <button type="button" className="rl-go" aria-pressed={apart} onClick={() => setApart(v => !v)}>{apart ? "להחזיר למקום" : "להפריד לחומשים"}</button>
  </figure>;
}
function Books({ go, theme, royal, calm }) {
  const [ref, w] = useWide(), [off, setOff] = useState(() => new Set()), [struck, setStruck] = useState({ i: -1, t: 0 }), room = useRef(null);
  const words = useMemo(() => DATA.verse.text.split(" ").map((text, i) => ({ text, v: valueOf(text), parts: lettersOf(text).map(l => l.v), on: !off.has(i) })), [off]);
  const sum = words.reduce((n, q) => n + (q.on ? q.v : 0), 0), now = useRoll(sum, calm);
  const touch = i => { setStruck({ i, t: Date.now() }); setOff(old => { const next = new Set(old); next.has(i) ? next.delete(i) : next.add(i); return next; }); };
  const lamp = event => { if (calm || !royal || !room.current) return; const box = room.current.getBoundingClientRect(); room.current.style.setProperty("--lx", `${event.clientX - box.left}px`); room.current.style.setProperty("--ly", `${event.clientY - box.top}px`); };
  return <Scene id="books" name="ספרים" shared="אותה לחיצה על אותיות, מיתרים, מגדל" className="rl-books">
    <div className="rl-study" ref={room} onPointerMove={lamp}>
      <div className="rl-book">
        <div className="rl-page is-verse"><p className="rl-verse">{words.map((q, i) => <React.Fragment key={i}><button type="button" aria-pressed={q.on} aria-label={`${q.text}, ${q.v}`} onClick={() => touch(i)}>{q.text}</button> </React.Fragment>)}</p><p className="rl-ref">{DATA.verse.ref}</p>
          <p className="rl-sum" aria-live="polite">{now}</p></div>
        <div className="rl-page"><div ref={ref}>{w ? <Strings {...{ words, w, royal, calm, onWord: touch, struck }} /> : null}</div></div>
      </div>
      <Tower {...{ theme, royal, calm }} />
    </div>
    <Station value={878} why="פסוק שלם שערכו 878, ובו הים נבקע. החיבור הוא פירוש, והחישוב נבדק." go="לראות את 878 בשמיים" onGo={event => go("world", event)} />
  </Scene>;
}

// ═══ 5 · the World: the sky turns to a number, and under the horizon runs the river of years ═══
function World({ go, theme, royal, calm }) {
  const canvas = useRef(null), sky = useRef(null), [value, setValue] = useState(878), [stream, setStream] = useState(null), [ref, w] = useWide(), small = w < 700;
  const { stars, stops, count } = useMemo(() => skyStars(DATA.sky), []), names = count[value] ? [...count[value]] : [];
  const seen = useRef(false);
  useEffect(() => { sky.current = createSky(canvas.current, { theme, royal, calm, phrases: DATA.sky, onTurn: setValue });
    const watch = new IntersectionObserver(list => { if (list.some(e => e.isIntersecting)) { watch.disconnect(); seen.current = true; sky.current?.turn(878); } }, { threshold: .25 });
    if (seen.current) sky.current.turn(value); else watch.observe(canvas.current);
    return () => { watch.disconnect(); sky.current?.stop(); }; }, [theme, royal, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  const turn = v => { setValue(v); sky.current?.turn(v); }, near = d => { const l = stops.filter(v => (d > 0 ? v > value : v < value)); turn(l.length ? (d > 0 ? l[0] : l.at(-1)) : d > 0 ? stops[0] : stops.at(-1)); };
  const rh = small ? 210 : 270, bands = useMemo(() => (w ? riverPaths(DATA.river.numbers, w, rh, small ? 4 : 20) : []), [w, rh, small]), now = bands.find(b => b.key === stream), years = DATA.river.years;
  const series = DATA.series, step = w / series.steps.length;
  return <Scene id="world" name="עולם" shared="כיפת הכוכבים, סדרה, נהר, תחנות" className="rl-world">
    <div className="rl-dome"><canvas ref={canvas} role="img" aria-label={`כיפה של שבע שיטות. ${value}: ${names.join(", ") || "אין כאן ביטוי"}`} />
      <button type="button" className="rl-turn is-a" onClick={() => near(-1)}>היישור הקודם</button><button type="button" className="rl-turn is-b" onClick={() => near(1)}>היישור הבא</button></div>
    <div ref={ref} className="rl-under"><p className="rl-say" aria-live="polite">{names.length > 1 ? <><b>{names.length} ביטויים</b> על קו אחד, {he(value)}</> : names.length ? <><b>{names[0]}</b> {he(value)}</> : <>אין כאן ביטוי מהמסע. אפשר לסובב עוד</>}</p>
    {w ? <>
      <svg width={w} height={small ? 150 : 186} viewBox={`0 0 ${w} ${small ? 150 : 186}`} role="group" aria-label="סובב עולם, אותו ביטוי בארבע שיטות" data-piece="series">
        <path d={`M${w - step / 2},${small ? 62 : 84}Q${w / 2},${small ? 30 : 26} ${step / 2},${small ? 62 : 84}`} fill="none" className="rl-thread is-glow" /><path d={`M${w - step / 2},${small ? 62 : 84}Q${w / 2},${small ? 30 : 26} ${step / 2},${small ? 62 : 84}`} fill="none" className="rl-thread" />
        {series.steps.map(([n, m], i) => { const x = w - step * (i + .5), y = (small ? 62 : 84) - ([0, 1, 1, 0][i]) * (small ? 14 : 26), r = small ? [30, 27, 34, 32][i] : [46, 38, 54, 48][i]; return <g key={n} className="rl-press rl-door" {...pressable(`${n}, ${IN[m]}. לסובב את השמיים`, () => turn(n), value === n)}>
          {value === n ? <circle cx={x} cy={y} r={r + 7} fill="none" stroke="var(--rl-metal)" strokeWidth="2" strokeDasharray="1 6" strokeLinecap="round" /> : null}<Medal x={x} y={y} r={r} value={n} royal={royal} /><Text x={x} y={y + r + 24} s={small ? 15 : 17} halo>{IN[m]}</Text></g>; })}
      </svg>
      <p className="rl-say"><b>סובב עולם</b> ביטוי אחד, ארבע שיטות</p>
      <svg width={w} height={rh + 34} viewBox={`0 0 ${w} ${rh + 34}`} role="group" aria-label="נהר המספרים, 2015 עד 2026" className="rl-river" onClick={event => { const box = event.currentTarget.getBoundingClientRect(), key = riverPick(bands, event.clientX - box.left, event.clientY - box.top); setStream(key === stream ? null : key); }}>
        <rect width={w} height={rh} fill="transparent" />
        {bands.map(b => <path key={b.key} d={b.d} data-river={b.key} data-dim={stream && stream !== b.key ? true : undefined} {...pressable(`${b.key}, הרבה פורסם ב־${years[b.peak]}`, () => setStream(stream === b.key ? null : b.key), stream === b.key)} onClick={undefined} />)}
        {bands.filter(b => b.tall > (small ? 22 : 25)).map(b => <Text key={b.key} x={b.x} y={b.y} s={b.s} w={600} c="#fff" className="rl-onriver" data-dim={stream && stream !== b.key ? true : undefined}>{b.key}</Text>)}
        {years.map((y, j) => (small && j % 2 ? null : <Text key={y} x={(small ? 4 : 20) + (w - (small ? 8 : 40)) * j / (years.length - 1)} y={rh + 20} s={14} c="var(--rl-weak)" a={j === 0 ? "start" : j === years.length - 1 ? "end" : "middle"} style={{ direction: "ltr" }}>{y}</Text>))}
      </svg>
      <p className="rl-say" aria-live="polite">{now ? <><b>{now.key}</b> בשיא ב־{years[now.peak]}, עם {he(DATA.river.numbers[now.key][now.peak])} רמזים</> : <><b>נהר המספרים</b> רוחב הזרם הוא מספר הרמזים בשנה</>}</p></> : null}</div>
    <Station value={878} why="סוף המסע: אותם רכיבים, חמישה חדרים. הכוכבים הם אותם ביטויים שעמדו על הטבעות." go="לחזור אל דף הבית" last onGo={event => go("home", event)} />
  </Scene>;
}

// ═══ the verdicts ═══
function Verdicts() {
  return <div className="rl-verdicts"><h3>מה נשאר משותף, ומה של החדר</h3>
    <table><thead><tr><th scope="col">רכיב</th><th scope="col">פסק</th><th scope="col">למה</th><th scope="col">מי יצר</th><th scope="col">מי יישא אותו</th></tr></thead>
      <tbody>{VERDICTS.map(row => <tr key={row.name} data-verdict={row.verdict}><th scope="row">{row.name}</th><td><b>{row.verdict}</b></td><td>{row.why}</td><td data-label>{row.by}</td><td data-label>{row.owner}</td></tr>)}</tbody></table>
    <p className="rfl-measure">הנתונים ציבוריים והוקפאו ב־23.12.2026. הערכים מחושבים במנוע הגימטריה של האתר.</p></div>;
}

// ─── the passage of light: it opens from the place that was pressed and lands on the next room ───
export default function RoyalLanguage2029({ theme, mode }) {
  const royal = mode !== "observatory", stillness = useStill(), calm = stillness || !royal, [light, setLight] = useState(null), [at, setAt] = useState({ n: 358, method: "רגיל" }), box = useRef(null), timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // The rooms use the full width of the page, measured, so no scroll bar is ever created.
  useLayoutEffect(() => { const el = box.current, page = el.closest(".sod29-root") || document.documentElement; const fit = () => { const a = page.getBoundingClientRect(), b = el.getBoundingClientRect(); el.style.setProperty("--rl-page", `${page.clientWidth}px`); el.style.setProperty("--rl-from", `${b.right - a.left - page.clientWidth}px`); }; fit(); const ro = new ResizeObserver(fit); ro.observe(page); return () => ro.disconnect(); }, []);
  const go = useCallback((id, event, next) => {
    const room = document.getElementById(`rl-${id}`), align = () => room?.scrollIntoView({ block: "start", behavior: "instant" });
    const land = () => { if (next) setAt({ n: 358, ...next }); align(); document.getElementById(`rl-${id}-t`)?.focus({ preventScroll: true }); };
    if (calm) return land();
    const from = event?.currentTarget?.getBoundingClientRect?.() || { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    timers.current.forEach(clearTimeout); setLight({ x: from.left + from.width / 2, y: from.top + Math.min(from.height / 2, 200), phase: "open" });
    timers.current = [setTimeout(() => { land(); setLight({ x: innerWidth / 2, y: innerHeight * .46, phase: "land" }); }, 640), setTimeout(align, 760), setTimeout(() => setLight(null), 1640)];
    return undefined;
  }, [calm]);
  const list = hues(theme), vars = Object.fromEntries(Object.entries(list).map(([key, hue]) => [`--rl-${key}`, hue])), shared = { go, theme, royal, calm };
  return <div className="rl" ref={box} data-light={theme} data-royal={royal || undefined} style={vars}>
    <Defs theme={theme} />
    <nav className="rl-route" aria-label="המסע בחמישה חדרים">{ROUTE.map(([id, name, n]) => <button key={id} type="button" onClick={event => go(id, event)}><StationMedal value={n} size={62} /><span>{name}</span></button>)}</nav>
    <Home {...shared} /><NumberRoom {...shared} at={at} setAt={setAt} /><Calculator {...shared} /><Books {...shared} /><World {...shared} />
    <Verdicts />
    {light ? <div className="rl-passage" data-phase={light.phase} aria-hidden="true" style={{ "--px": `${light.x}px`, "--py": `${light.y}px` }}><i /></div> : null}
  </div>;
}
