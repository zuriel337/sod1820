// The stations of the number. Each one exists only when the number has material for it, and each shows something that is built from the number itself.
import React, { useEffect, useMemo, useRef, useState } from "react";
import RoyalSapphire2029 from "../../src/components/books2029/royal/RoyalSapphire2029.jsx";
import { createTower } from "../../src/components/books2029/royal/towerScene2029.js";
import { passage } from "../../src/components/books2029/royal/museumModel2029.js";
import { printed, reference, verseAt } from "../../src/components/books2029/royal/torahRoom2029.js";
import { startsFrom, START_STATES } from "../royal-books/world/starts.js";
import { GEM, factorText, he, lettersOf, marksOf, profile, ringOptions, stoneModel, sumOf as sum, torahVerse, trueVerses } from "./value.js";

const SITE = "https://sod1820.co.il";

/* A kept choice: what the reader chose at a station of a number comes back with them. */
export function useKept(store, key, initial) {
  const [value, set] = useState(() => (store.has(key) ? store.get(key) : initial));
  useEffect(() => { store.set(key, value); }, [store, key, value]);
  return [value, set];
}

/* The number as a tower of stones: the books' own tower, fed with the number instead of a book's occurrences. */
export function Tower({ n, rings, arranged, calm, chosen, onPick }) {
  const canvas = useRef(null), scene = useRef(null), pick = useRef(onPick);
  pick.current = onPick;
  const per = Math.max(1, Math.ceil(n / 2600)), stones = Math.round(n / per);
  useEffect(() => {
    const { room, marks } = stoneModel(stones, rings);
    scene.current = createTower(canvas.current, { room, marks, onPick: i => pick.current?.(i), still: calm, arranged, selected: 0 });
    return () => { scene.current.destroy(); scene.current = null; };
  }, [stones, rings, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { scene.current?.arrange(arranged); }, [arranged]);
  useEffect(() => { if (chosen != null) scene.current?.select(chosen); }, [chosen]);
  return <canvas className="rn-tower" ref={canvas} role="img" aria-label={arranged ? `${he(n)} אבנים ב־${rings} טבעות` : `מגדל של ${he(n)} אבנים, 26 בנדבך`} />;
}

/* 1. The essence: the number itself, laid as stones. */
function Essence({ n, store, calm }) {
  const options = useMemo(() => ringOptions(n), [n]);
  const [rings, setRings] = useKept(store, `${n}:rings`, 0), [stone, setStone] = useKept(store, `${n}:stone`, 0);
  const p = profile(n), a = p.arithmetic, per = Math.max(1, Math.ceil(n / 2600));
  const notes = [
    a.prime ? "ראשוני: אין לו טבעות, רק מגדל." : factorText(n),
    ...(p.figurate || []).map(f => `${f.label} מספר ${he(f.index)}`),
    p.powers?.square_root ? `ריבוע של ${he(p.powers.square_root)}` : null,
    `${he(a.divisor_count)} מחלקים`,
  ].filter(Boolean);
  return <>
    <div className="rn-choose" role="group" aria-label="סידור האבנים">
      <button type="button" className="r29-btn" aria-pressed={!rings} onClick={() => setRings(0)}>כ״ו בנדבך</button>
      {options.map(r => <button key={r} type="button" className="r29-btn" aria-pressed={rings === r} onClick={() => setRings(r)}>{r} טבעות של {he(n / r)}</button>)}
    </div>
    <Tower n={n} rings={rings || options[0] || 0} arranged={!!rings} calm={calm} chosen={stone} onPick={setStone} />
    <p className="rn-said" aria-live="polite">אבן {he(stone * per + 1)} מתוך {he(n)}{rings ? `, בטבעת ${he(Math.floor(stone / (n / rings)) + 1)}` : `, בנדבך ${he(Math.floor(stone / 26) + 1)}`}{per > 1 ? `. כל אבן כאן היא ${he(per)}` : ""}</p>
    <ul className="rn-facts">{notes.map(t => <li key={t}>{t}</li>)}</ul>
  </>;
}

/* 2. In the Torah: every place that carries the number, lit on the board of all its letters. */
function InTorah({ n, room, places, store }) {
  const marks = useMemo(() => marksOf(room, places, `ערך ${n}`), [room, places, n]);
  const [at, setAt] = useKept(store, `${n}:at`, places[0].at);
  const here = passage(room, at, marks), index = here.index;
  const forms = useMemo(() => { const m = new Map(); places.forEach(p => { if (p.word) m.set(p.word, [...(m.get(p.word) || []), p]); }); return [...m].sort((a, b) => b[1].length - a[1].length); }, [places]);
  const step = by => { const i = Math.max(0, Math.min(places.length - 1, index + by)); setAt(places[i].at); };
  return <>
    <RoyalSapphire2029 room={room} marks={marks} at={at} go={c => c.at != null && setAt(c.at)} />
    <div className="rn-verse"><p>{here.cutStart && "… "}{here.before.map(printed).join(" ")} {here.covered ? <mark>{printed(here.word)}</mark> : <b>{printed(here.word)}</b>} {here.after.map(printed).join(" ")}{here.cutEnd && " …"}</p>
      <div className="rn-step"><button type="button" className="r29-btn" disabled={index <= 0} onClick={() => step(-1)}>הקודם</button><p aria-live="polite">{reference(room, verseAt(room, at))} · {he(index + 1)} מתוך {he(places.length)}</p><button type="button" className="r29-btn" disabled={index >= places.length - 1} onClick={() => step(1)}>הבא</button></div></div>
    {forms.length > 0 && <div className="rn-choose" role="group" aria-label="התיבות ששוות למספר">{forms.map(([word, list]) => <button key={word} type="button" className="r29-btn" aria-pressed={here.word === word && here.covered} onClick={() => setAt((list.find(p => p.at > at) || list[0]).at)}>{printed(word)} · {list.length}</button>)}</div>}
  </>;
}

/* 3. Equal phrases on a balance: the letters are the weights. */
function Pan({ x, y, letters, mark, onMark }) {
  const step = Math.min(34, 190 / Math.max(1, letters.length));
  return <g transform={`translate(${x} ${y})`}>
    <path className="rn-rope" d="M0 0L-95 112M0 0L95 112" /><path className="rn-dish" d="M-105 112H105Q92 140 0 140Q-92 140 -105 112Z" />
    {letters.map((c, i) => { const h = 16 + Math.sqrt(GEM[c]) * 4.2, left = (letters.length * step) / 2 - (i + 1) * step; return <g key={i} className="rn-weight" data-on={mark === i || undefined} onClick={() => onMark?.(i)}>
      <rect x={left + 1} y={110 - h} width={step - 2} height={h} rx="3" />{step >= 17 && <text x={left + step / 2} y={104}>{c}</text>}</g>; })}
  </g>;
}
function Scales({ n, data, store, calm }) {
  const phrases = useMemo(() => data.phrases.filter(p => sum(lettersOf(p)) === n), [data, n]);
  const [chosen, setChosen] = useKept(store, `${n}:phrase`, 0), [other, setOther] = useKept(store, `${n}:other`, -1);
  const left = lettersOf(phrases[chosen]), right = other >= 0 ? lettersOf(phrases[other]) : null;
  const [dropped, setDropped] = useState(calm ? left.length : 0), [mark, setMark] = useState(null);
  useEffect(() => { setMark(null); if (calm) { setDropped(left.length); return undefined; } setDropped(0); const t = setInterval(() => setDropped(d => { if (d + 1 >= left.length) clearInterval(t); return d + 1; }), 150); return () => clearInterval(t); }, [chosen, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = left.slice(0, dropped), weight = sum(shown), tilt = Math.max(-1, Math.min(1, (weight - n) / n)) * 46;
  return <>
    <svg className="rn-scale" viewBox="0 0 640 340" role="img" aria-label={weight === n ? `המאזניים שקולים: ${phrases[chosen]} שווה ${he(n)}` : `${he(weight)} מתוך ${he(n)}`}>
      <path className="rn-post" d="M320 70V300M260 318H380M290 300H350" />
      <path className="rn-beam" d={`M490 ${70 - tilt}L320 70L150 ${70 + tilt}`} /><circle cx="320" cy="70" r="8" />
      <Pan x={490} y={70 - tilt} letters={shown} mark={mark} onMark={setMark} />
      {right ? <Pan x={150} y={70 + tilt} letters={right} /> : <g transform={`translate(150 ${70 + tilt})`}><path className="rn-rope" d="M0 0L-95 112M0 0L95 112" /><path className="rn-dish" d="M-105 112H105Q92 140 0 140Q-92 140 -105 112Z" /><text className="rn-target" x="0" y="100">{he(n)}</text></g>}
    </svg>
    <p className="rn-said rn-weighed" aria-live="polite">{mark != null && shown[mark] ? `${shown[mark]} שוקלת ${GEM[shown[mark]]}` : weight === n ? `שקול: ${right ? `״${phrases[chosen]}״ ו״${phrases[other]}״` : `״${phrases[chosen]}״`} שווים ${he(n)}` : `${he(weight)} מתוך ${he(n)}`}</p>
    <div className="rn-letters" role="group" aria-label="אותיות הביטוי">{left.map((c, i) => <button key={i} type="button" className="rn-letter" style={i < shown.length ? undefined : { visibility: "hidden" }} aria-pressed={mark === i} onClick={() => setMark(mark === i ? null : i)}><b>{c}</b><span>{GEM[c]}</span></button>)}</div>
    <div className="rn-choose" role="group" aria-label="ביטוי על הכף">{phrases.map((p, i) => <button key={p} type="button" className="r29-btn" aria-pressed={chosen === i} onClick={() => { setChosen(i); if (other === i) setOther(-1); }}>{p}</button>)}</div>
    {phrases.length > 1 && <div className="rn-choose" role="group" aria-label="מה על הכף השנייה"><button type="button" className="r29-btn" aria-pressed={other < 0} onClick={() => setOther(-1)}>מול המספר</button>{phrases.map((p, i) => i !== chosen && <button key={p} type="button" className="r29-btn" aria-pressed={other === i} onClick={() => setOther(i)}>מול {p}</button>).filter(Boolean).slice(0, 3)}</div>}
    {data.phrasesTotal > phrases.length && <p className="rn-note">כאן {he(phrases.length)} מתוך {he(data.phrasesTotal)} ביטויים פומביים. כולם בדף המספר.</p>}
  </>;
}

/* 4. Verses: a course of letter-stones whose heights add up to the number. */
function Verses({ n, data, room, store }) {
  const list = useMemo(() => trueVerses(n, data.verses), [n, data]), dropped = data.verses.filter(x => !list.includes(x));
  const [v, setV] = useKept(store, `${n}:verse`, 0), verse = list[Math.min(v, list.length - 1)], letters = lettersOf(verse.text), [upto, setUpto] = useKept(store, `${n}:upto:${v}`, letters.length - 1);
  const end = Math.min(upto, letters.length - 1), running = sum(letters.slice(0, end + 1)), top = Math.max(...letters.map(c => GEM[c]));
  const torah = room && torahVerse(room, verse.ref) != null;
  return <>
    <div className="rn-choose" role="group" aria-label="פסוק">{list.map((x, i) => <button key={x.ref} type="button" className="r29-btn" aria-pressed={v === i} onClick={() => setV(i)}>{x.ref}</button>)}</div>
    <p className="rn-verse-text">{verse.text}</p>
    <div className="rn-course" aria-hidden="true" dir="rtl">{letters.map((c, i) => <span key={i} data-on={i <= end || undefined} style={{ "--h": Math.sqrt(GEM[c] / top) }} onClick={() => setUpto(i)}><i /><b>{c}</b></span>)}</div>
    <label className="rn-walk"><span>ללכת אות אות</span><input type="range" min={0} max={letters.length - 1} value={end} onChange={e => setUpto(Number(e.target.value))} aria-valuetext={`עד האות ${letters[end]}, הסכום ${he(running)}`} /></label>
    <p className="rn-said" aria-live="polite"><strong>{he(running)}</strong> אחרי {he(end + 1)} אותיות{running === n ? ". זה המספר." : ""}{torah ? " · הפסוק בתורה." : ""}</p>
    {dropped.length > 0 && <p className="rn-note">{dropped.map(x => x.ref).join(" · ")}: המאגר מחזיר אותם ל־{he(n)} רק כי סימן הפרשה בסוף הפסוק נספר כאות. הם לא מוצגים כאן.</p>}
    {data.versesTotal > data.verses.length && <p className="rn-note">כאן {he(list.length)} מתוך {he(data.versesTotal)}.</p>}
  </>;
}

/* 5. Books: the pages of אהבת תורה where the number stands. */
function Books({ n, finds, store }) {
  const [id, setId] = useKept(store, `${n}:find`, finds[0].id), f = finds.find(x => x.id === id) || finds[0];
  const pages = useMemo(() => { const m = new Map(); finds.forEach(x => m.set(x.page, [...(m.get(x.page) || []), x])); return m; }, [finds]);
  return <>
    <div className="rn-leaves" aria-hidden="true" dir="rtl">{Array.from({ length: 99 }, (_, i) => <i key={i} data-found={pages.has(i + 1) || undefined} data-on={f.page === i + 1 || undefined} />)}</div>
    <div className="rn-choose" role="group" aria-label="עמודים בספר">{[...pages].sort((a, b) => a[0] - b[0]).map(([page, list]) => <button key={page} type="button" className="r29-btn" aria-pressed={f.page === page} onClick={() => setId(list[(list.indexOf(f) + 1) % list.length].id)}>עמוד {page}{list.length > 1 ? ` · ${list.length}` : ""}</button>)}</div>
    <div className="rn-page" aria-live="polite"><h3>{f.title}</h3><p>{f.text}</p><p className="rn-state" data-state={f.state}>{START_STATES[f.state]}{f.control ? `. ${f.control}` : ""}</p>
      <a className="r29-btn" href={`${SITE}/book/ahavat-torah/museum?lens=${f.go.lens}`} target="_blank" rel="noreferrer">לפתוח בחדר הספר</a></div>
  </>;
}

/* 6. Ciphers: the letters of the Torah read at the recorded skip. */
function Ciphers({ n, data, room, store }) {
  const [c, setC] = useKept(store, `${n}:cipher`, 0), [cell, setCell] = useKept(store, `${n}:cell`, 0), x = data.ciphers[Math.min(c, data.ciphers.length - 1)];
  const rows = [...x.term].map((_, i) => x.start + i * x.skip), at = rows[Math.min(cell, rows.length - 1)];
  return <>
    <div className="rn-choose" role="group" aria-label="צופן">{data.ciphers.map((k, i) => <button key={k.slug} type="button" className="r29-btn" aria-pressed={c === i} onClick={() => { setC(i); setCell(0); }}>{k.title}</button>)}</div>
    <div className="rn-grid" dir="rtl" role="group" aria-label={`${x.term.length} אותיות בדילוג ${he(Math.abs(x.skip))}`}>{rows.map((pos, i) => <div key={i} className="rn-row">{Array.from({ length: 9 }, (_, j) => { const p = pos + j - 4, letter = room.letters[p] || ""; return j === 4 ? <button key={j} type="button" aria-pressed={cell === i} onClick={() => setCell(i)}>{letter}</button> : <span key={j} aria-hidden="true">{letter}</span>; })}</div>)}</div>
    <p className="rn-said" aria-live="polite">{room.letters[at]} · {reference(room, verseAt(room, at))} · אות {he(at + 1)} בתורה</p>
    <p className="rn-note">{x.why}. {x.skip < 0 ? "נקרא לאחור. " : ""}צופן הוא דפוס באותיות, לא ראיה בפני עצמה.</p>
  </>;
}

/* 7. Findings from the world: each topic is a star, its numbers around it. */
const around = (i, count, r, turn = -90) => { const a = (turn + (i * 360) / count) * Math.PI / 180; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; };
function Sky({ nodes, center, chosen, onChoose, label }) {
  return <div className="rn-sky" role="group" aria-label={label}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{nodes.map(k => <line key={k.id} x1="50" y1="50" x2={k.x} y2={k.y} data-kind={k.kind} data-on={chosen === k.id || undefined} />)}</svg>
    <strong className="rn-core">{center}</strong>
    {nodes.map(k => <button key={k.id} type="button" data-kind={k.kind} aria-pressed={chosen === k.id} style={{ left: `${k.x}%`, top: `${k.y}%` }} onClick={() => onChoose(k.id)}>{k.label}</button>)}
  </div>;
}
function World({ n, data, store, go }) {
  const [slug, setSlug] = useKept(store, `${n}:topic`, data.topics[0].slug), t = data.topics.find(x => x.slug === slug) || data.topics[0];
  const nodes = data.topics.map((k, i) => { const [x, y] = around(i, data.topics.length, 36); return { id: k.slug, x, y, label: k.title.split(" — ")[1]?.split(" (")[0] || k.title.split(" — ")[0] }; });
  return <>
    <Sky nodes={nodes} center={he(n)} chosen={slug} onChoose={setSlug} label="ממצאים שהמספר נמצא בהם" />
    <div className="rn-page" aria-live="polite"><h3>{t.title}</h3><p>{t.sub}</p><p className="rn-state" data-state="open">פרשנות, לא עובדה · {t.by === "ai" ? "נוסח על ידי בינה מלאכותית" : t.by}</p>
      <div className="rn-choose" role="group" aria-label="המספרים של הממצא">{t.numbers.filter(m => m !== n).map(m => <button key={m} type="button" className="r29-btn" onClick={() => go(m, "world")}>{he(m)}</button>)}</div>
      <a className="r29-btn" href={`${SITE}/topic/${encodeURIComponent(t.slug)}`} target="_blank" rel="noreferrer">לפתוח את הממצא באתר</a></div>
    {data.topicsTotal > data.topics.length && <p className="rn-note">כאן {he(data.topics.length)} מתוך {he(data.topicsTotal)}.</p>}
  </>;
}

/* 8. Ties to other numbers: arithmetic inside, recorded relations outside. */
const KIND = { factor: "גורם", related: "קשר רשום באתר", scale_x10: "פי עשרה" };
function Ties({ n, data, store, go }) {
  const factors = profile(n).arithmetic.factorization.factors?.map(f => f.prime).filter(p => p !== n) || [];
  const list = [...factors.map(m => ({ to: m, kind: "factor" })), ...(data?.relations || [])];
  const [pick, setPick] = useKept(store, `${n}:tie`, null), chosen = list.find(k => `${k.kind}:${k.to}` === pick);
  const inner = list.filter(k => k.kind === "factor"), outer = list.filter(k => k.kind !== "factor");
  const nodes = [...inner.map((k, i) => { const [x, y] = around(i, inner.length, 23, -40); return { ...k, x, y }; }), ...outer.map((k, i) => { const [x, y] = around(i, outer.length, 39); return { ...k, x, y }; })].map(k => ({ ...k, id: `${k.kind}:${k.to}`, label: he(k.to) }));
  return <>
    <Sky nodes={nodes} center={he(n)} chosen={pick} onChoose={setPick} label="קשרים למספרים אחרים" />
    <div className="rn-said" aria-live="polite">{chosen ? <><span>{he(chosen.to)} · {KIND[chosen.kind]}{chosen.kind === "factor" && <> (<bdi dir="ltr">{he(n)} ÷ {he(chosen.to)} = {he(n / chosen.to)}</bdi>)</>}</span> <button type="button" className="r29-btn is-primary" onClick={() => go(chosen.to, "ties")}>להיכנס ל־{he(chosen.to)}</button></> : "נוגעים במספר כדי לראות את הקשר."}</div>
  </>;
}

export function buildStations({ n, data, room, places }) {
  const finds = room && places ? startsFrom(room).filter(f => f.numbers.includes(n)) : [];
  const S = (id, name, render, see, how, from) => ({ id, name, render, see, how, from });
  return [
    S("essence", "מהות", p => <Essence {...p} />, "אבן לכל יחידה. המספר עומד כמגדל, ומתפרק לטבעות לפי הגורמים שלו.", "פירוק לגורמים, ספרות וצורות: פרופיל המספר של האתר (number-math-profile-v1).", "חשבון. בלי פרשנות."),
    places?.length && S("torah", "בתורה", p => <InTorah {...p} places={places} />, "כל אות בתורה היא נקודה. הזהב הוא המקומות שהמספר נמצא בהם.", "גימטריה רגילה (calcGem) לכל תיבה כפי שנכתבה, ופסוקים שלמים מרשימת הפסוקים.", "נוסח התורה של חדר הספרים. ללא שינוי."),
    data?.phrases.length && S("scales", "ביטויים שווים", p => <Scales {...p} />, "מאזניים. האותיות הן המשקולות.", "כל אות שוקלת את ערכה בגימטריה רגילה.", "ביטויים פומביים ומאומתים מ־gematria_words."),
    data && trueVerses(n, data.verses).length && S("verses", "פסוקים", p => <Verses {...p} />, "פסוק כשורת אבנים. גובה כל אבן לפי ערך האות, והסכום עולה עד המספר.", "גימטריה רגילה, אות אחר אות.", "רשימת הפסוקים של האתר (fn_verses_by_gematria), מסוננת לפי האותיות בלבד."),
    finds.length && S("books", "בספרים", p => <Books {...p} finds={finds} />, "99 עמודי ״אהבת תורה״. הזהובים הם עמודים שהמספר עומד בהם.", "ספירה וחשבון של ממצאי הספר, עם המבחן שניסה להפיל כל אחד.", "ממצאי חדר הספר (אהבת תורה, ר׳ פנחס זלמן הורוויץ, תרס״ה)."),
    data?.ciphers.length && S("ciphers", "צפנים", p => <Ciphers {...p} />, "עמודת האותיות בדילוג הרשום, עם השכנות שלהן בתורה.", "קוראים אות, מדלגים, קוראים את הבאה.", "צפנים שפורסמו באתר, עם נקודת התחלה רשומה."),
    data?.topics.length && S("world", "ממצאים בעולם", p => <World {...p} />, "המספר באמצע, וכל כוכב הוא ממצא שהוא חלק ממנו.", "קיבוץ של ממצאים. הטקסטים הם פרשנות, לא חישוב.", "topic_cards_public. ליד כל ממצא מי ניסח אותו."),
    (data?.relations.length || !profile(n).arithmetic.prime) && S("ties", "קשרים", p => <Ties {...p} />, "בטבעת הקרובה גורמי המספר, ברחוקה קשרים שנרשמו באתר.", "חשבון לגורמים; קשרים רשומים מטבלת הקשרים.", data?.relations.length ? "edges: related, scale_x10." : "חשבון בלבד."),
  ].filter(Boolean);
}
