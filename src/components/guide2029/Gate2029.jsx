import React, { useEffect, useRef, useState } from "react";
import ExternalVideoFacade2029 from "../experience2029/ExternalVideoFacade2029.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { describeMessageLink } from "../../lib/community/messageLinks.js";
import Stones2029 from "./Stones2029.jsx";
import { Faq2029, Lenses2029, LessonList2029 } from "./Daf2029.jsx";
import { Presence } from "./Companion2029.jsx";
import { DISCOVERIES, FLAGSHIP_VIDEO, GATES, GLOSSARY, LAYERS_QUOTE, POSTS } from "../../lib/guide2029/knowledge.js";
import { calcGem, cleanHebrew, isHebrewExpression } from "../../lib/guide2029/letters.js";
import { dropFinding, keepFinding, markSeen, readGuide, saveLesson } from "../../lib/guide2029/progress.js";
import { goTo, withParam } from "../../lib/guide2029/nav.js";

// «כאן מתחילים»: one content source, three ways in. The same letters, quotes and doors; only the way of walking differs.
export const DOORS = Object.freeze([
  { id: "book", icon: "books", name: "הספר החי", about: "דף אחר דף, מהשאלה הראשונה לגילוי שלכם" },
  { id: "raziel", icon: "raziel", name: "עם רזיאל", about: "שאלה אחת, ומשם מלווים אתכם על המסך" },
  { id: "map", icon: "map", name: "מפת השערים", about: "רואים את כל הארמון ובוחרים" },
]);

const flagship = () => ({ ...describeMessageLink(`https://www.youtube.com/watch?v=${FLAGSHIP_VIDEO.id}`), thumbnail: FLAGSHIP_VIDEO.poster });

function useGuide() {
  const [state, setState] = useState(readGuide);
  useEffect(() => {
    const refresh = () => setState(readGuide());
    window.addEventListener("sod:guide-progress", refresh);
    return () => window.removeEventListener("sod:guide-progress", refresh);
  }, []);
  return state;
}

export function Keep2029({ word, value }) {
  const guide = useGuide();
  const kept = guide.found.some(f => f.key === word);
  return <div className="g29-keep" data-guide-collection>
    <button type="button" className="r29-btn is-gold" data-action-id="own.save" aria-pressed={kept}
      onClick={() => (kept ? dropFinding(word) : keepFinding({ key: word, word, value }))}>
      {kept ? "באוסף שלי" : "לאוסף שלי"}
    </button>
    <span role="status">{kept ? "נשמר במכשיר הזה בלבד. לא פורסם." : "רק אם תבחרו."}</span>
  </div>;
}

export function OwnWord2029({ placeholder = "שם, מילה או ביטוי" }) {
  const [text, setText] = useState("");
  const word = cleanHebrew(text);
  const letters = word.replace(/[^א-ת]/g, "");
  const valid = isHebrewExpression(word) && letters.length >= 2 && letters.length <= 40;
  const value = valid ? calcGem(word) : 0;
  const friends = valid ? [...new Set(DISCOVERIES.filter(d => d.value === value).flatMap(d => [...d.words, ...(d.more || [])]))].filter(w => w !== word) : [];
  return <div className="g29-own">
    <label className="g29-own-label">
      <span>כתבו את השם שלכם</span>
      <input className="r29-input" dir="rtl" value={text} maxLength={60} placeholder={placeholder} autoComplete="off" onChange={e => setText(e.target.value)} />
    </label>
    {text && !valid ? <p className="g29-hint" role="status">כתבו לפחות שתי אותיות בעברית.</p> : null}
    {valid ? <>
      <Stones2029 words={[word]} />
      {friends.length ? <p className="g29-friend">גם <b>{friends.join(", ")}</b> {friends.length > 1 ? "שווים" : "שווה"} {value}.</p> : null}
      <div className="g29-own-actions">
        <a className="r29-btn is-gold" href={`/number/${value}`} data-guide-link>מי עוד שווה {value}?</a>
        <a className="r29-btn is-quiet" href={`/community/calculator?q=${encodeURIComponent(word)}`} data-guide-link>למחשבון</a>
      </div>
      <Keep2029 word={word} value={value} />
    </> : null}
  </div>;
}

function Collection() {
  const guide = useGuide();
  if (!guide.found.length) return null;
  return <section className="g29-collection" aria-labelledby="g29-collection" data-guide-collection>
    <h2 id="g29-collection">האוסף שלי</h2>
    <p className="g29-hint">במכשיר הזה בלבד. לא נשלח ולא פורסם.</p>
    <ul>{guide.found.map(f => <li key={f.key}>
      <a href={`/number/${f.value}`} data-guide-link><b>{f.word}</b> = {f.value}</a>
      <button type="button" className="g29-x" onClick={() => dropFinding(f.key)} aria-label={`הסרת ${f.word} מהאוסף`}>✕</button>
    </li>)}</ul>
  </section>;
}

// ── Door one: the living book ────────────────────────────────────────────────────────────────
function LeafStory() {
  return <>
    <p className="g29-equation" aria-label="שבעים, סוד, כפול עשרים ושש, שם ההוויה, שווה 1820">
      <span><b>70</b><small>סוד</small></span><i>×</i><span><b>26</b><small>הוי״ה</small></span><i>=</i><strong>1820</strong>
    </p>
    <p>לפי הסרטון והפוסט שבהם הכול התחיל, שם ה׳ המפורש מופיע בחמשת חומשי התורה <b>1820</b> פעמים. ו־1820 הוא גם שבעים כפול עשרים ושש.</p>
    <blockquote>״{POSTS.story.quote}״<cite><a href={POSTS.story.href} data-guide-link>{POSTS.story.title}</a></cite></blockquote>
    <ExternalVideoFacade2029 link={flagship()} title={FLAGSHIP_VIDEO.title} className="g29-video" />
  </>;
}
function LeafLetters() {
  const [third, setThird] = useState(false);
  return <>
    <p>לכל אות עברית יש ערך. מחברים את האותיות, ומקבלים את ערך המילה.</p>
    <Stones2029 words={["אלף", third ? "הפוך" : "פלא"]} />
    <p className="g29-center">{third ? "גם ״הפוך״ מגיעה ל־111." : "אותן שלוש אותיות, סדר אחר, אותו מספר."}</p>
    <div className="g29-row">
      <button type="button" className="r29-btn is-quiet" aria-pressed={third} onClick={() => setThird(!third)}>
        {third ? "חזרה ל״פלא״" : "ועוד מילה באותו ערך"}
      </button>
    </div>
    <p>זו <b>גימטריה</b>: שיטה לקביעת ערך מספרי למילים ולשמות לפי ערכי האותיות העבריות. זה משחק מספרים, לא ניבוי.</p>
  </>;
}
function LeafRemez() {
  return <>
    <blockquote>״ידוע שיש 70 פנים לתורה, ויש 4 רבדים עיקריים המכונים פרד״ס״<cite><a href={POSTS.remez.href} data-guide-link>{POSTS.remez.title}, {POSTS.remez.by}</a></cite></blockquote>
    <ol className="g29-layers" aria-label="ארבעת הרבדים">
      {[["פשט", "מה כתוב"], ["רמז", "מה מתחבר"], ["דרש", "מה לומדים"], ["סוד", "מה נסתר"]].map(([name, gloss]) =>
        <li key={name} data-lit={name === "רמז"}><b>{name}</b><span>{gloss}</span></li>)}
    </ol>
    <p>רמז הוא חיבור שמזמין להתבונן: מילה, מספר, פסוק או אירוע שנפגשים. הגימטריה היא דרך אחת להבחין בו, אך לא היחידה.</p>
    <p><a href={POSTS.layers.href} data-guide-link>{POSTS.layers.title}</a></p>
  </>;
}
function LeafLenses() {
  return <>
    <p>לפני שמתלהבים, כדאי לדעת מה מחזיקים ביד. בחרו מילה ותראו מה היא אומרת ומה לא.</p>
    <Lenses2029 all />
    <blockquote>״{LAYERS_QUOTE.text}״<cite><a href={LAYERS_QUOTE.source.href} data-guide-link>{LAYERS_QUOTE.source.title}</a></cite></blockquote>
  </>;
}
const FAMILIES = [
  [26, "שם ההוויה"], [70, "סוד; שבעים פנים לתורה"], [111, "פלא, אלף"], [358, "משיח, נחש"], [611, "תורה"], [1820, "70 × 26"],
];
function LeafNumbers() {
  return <>
    <p>אין כאן תשובה אחת. האתר אוסף מקומות שבהם אותו מספר חוזר, ומזמין לבדוק כל אחד לגופו.</p>
    <ul className="g29-families">
      {FAMILIES.map(([n, label]) => <li key={n}><a href={`/number/${n}`} data-guide-link><b>{n}</b><span>{label}</span></a></li>)}
    </ul>
    <blockquote>״מספר שחוזר אינו בהכרח אותו מאגר; צריך לקרוא את הכותרת, היחידה וההקשר של כל טבלה.״<cite>ממדריך הקריאה בספר ״אהבת תורה״</cite></blockquote>
  </>;
}
function LeafReality() {
  return <>
    <p>סוד 1820 מתבונן גם באירועים: תאריך, תמונה ומקור, ולידם מספר. את התאריך ואת המקור אפשר לבדוק. הקשר בין האירוע למספר הוא פרשנות.</p>
    <ul className="g29-doors-inline">
      <li><a href="/reality" data-guide-link><b>זרם המציאות</b><span>רגעים, מספרים וסיפורים. פותחים את המקור כדי להעמיק.</span></a></li>
      <li><a href="/2029/posts?series=reality-map" data-guide-link><b>מפת המציאות</b><span>הסדרה שמניחה אירוע לצד פסוק ומספר.</span></a></li>
    </ul>
  </>;
}
function LeafMine() {
  return <>
    <p>עכשיו תורכם. כתבו שם או מילה, וראו איזה מספר הם.</p>
    <OwnWord2029 />
  </>;
}
function LeafOnward({ start }) {
  return <>
    <blockquote>״אל תחפש תשובות. חפש קשרים.״<cite><a href={POSTS.languages.href} data-guide-link>{POSTS.languages.title}</a></cite></blockquote>
    <ul className="g29-doors-inline">
      <li><a href={POSTS.languages.href} data-guide-link><b>שער השפה</b><span>עברית ושפות אחרות, ומה נפגש ביניהן.</span></a></li>
      <li><a href="/reality" data-guide-link><b>שער המציאות</b><span>מה קורה סביבנו, עם המקור.</span></a></li>
      <li><a href="/book/ahavat-torah" data-guide-link><b>שער המקורות</b><span>״אהבת תורה״ וספרים נוספים.</span></a></li>
    </ul>
    <div className="g29-row">
      <button type="button" className="r29-btn is-gold" onClick={() => start("gematria", 0)}>תרגלו איתי במחשבון</button>
      <button type="button" className="r29-btn is-quiet" onClick={() => goTo(withParam("/start", "door", "map"))}>כל השערים</button>
    </div>
  </>;
}

export const LEAVES = Object.freeze([
  { title: "מה זה 1820?", short: "הסיפור", Body: LeafStory },
  { title: "איך מילה הופכת למספר?", short: "הגילוי הראשון", Body: LeafLetters },
  { title: "ומה זה רמז?", short: "רמז", Body: LeafRemez },
  { title: "מה בדוק, ומה פרשנות?", short: "להבחין", Body: LeafLenses },
  { title: "למה אותם מספרים חוזרים?", short: "מספרים", Body: LeafNumbers },
  { title: "והמציאות?", short: "מציאות", Body: LeafReality },
  { title: "עכשיו אתם", short: "המילה שלי", Body: LeafMine },
  { title: "לאן ממשיכים?", short: "להמשיך", Body: LeafOnward },
]);

function Book({ leaf, start }) {
  const index = Math.min(Math.max(0, leaf), LEAVES.length - 1);
  const { title, Body } = LEAVES[index];
  const heading = useRef(null);
  const first = useRef(true);
  useEffect(() => {
    saveLesson("book", index, index === LEAVES.length - 1 ? "done" : "active");
    if (first.current) { first.current = false; return; }
    heading.current?.focus({ preventScroll: true });
    heading.current?.closest(".g29-book")?.scrollIntoView({ block: "start" });
  }, [index]);
  const turn = next => goTo(withParam(withParam("/start", "door", "book"), "leaf", String(next + 1)));
  return <div className="g29-book">
    <ol className="g29-ribbon" aria-label="דפי הספר">
      {LEAVES.map((l, i) => <li key={l.title} data-done={i < index}>
        <button type="button" aria-current={i === index ? "page" : undefined} onClick={() => turn(i)} aria-label={`דף ${i + 1}: ${l.title}`}>
          <i aria-hidden="true" /><span aria-hidden="true">{l.short}</span>
        </button>
      </li>)}
    </ol>
    <article className="g29-leaf" key={index}>
      <h2 ref={heading} tabIndex={-1}>{title}</h2>
      <Body start={start} />
    </article>
    <nav className="g29-turn" aria-label="מעבר בין דפים">
      {index > 0 ? <button type="button" className="r29-btn is-quiet" onClick={() => turn(index - 1)}>הדף הקודם</button> : <span />}
      {index < LEAVES.length - 1 ? <button type="button" className="r29-btn is-gold" onClick={() => turn(index + 1)}>הלאה: {LEAVES[index + 1].short}</button> : null}
    </nav>
  </div>;
}

// ── Door two: Raziel asks one question. Scripted and local; not a chat. ──────────────────────────
const ANSWERS = [
  { id: "new", say: "אני חדש כאן. מה זה בכלל?" },
  { id: "word", say: "יש לי שם או מילה לבדוק" },
  { id: "remez", say: "אני רוצה להבין מה זה רמז" },
  { id: "deep", say: "אני רוצה להעמיק" },
];

function Reply({ id, start }) {
  if (id === "new") return <>
    <p>סוד 1820 מתבונן בחיבורים בשפת המספרים. נתחיל ממילה אחת, כי ככה הכי קל להבין.</p>
    <Stones2029 words={["אלף", "פלא"]} />
    <div className="g29-row">
      <button type="button" className="r29-btn is-gold" onClick={() => start("gematria", 0)}>נסו יחד איתי במחשבון</button>
      <button type="button" className="r29-btn is-quiet" onClick={() => goTo(withParam("/start", "door", "book"))}>לקרוא את הספר</button>
    </div>
  </>;
  if (id === "word") return <>
    <p>מעולה. כתבו אותה כאן, ואפתח לכם את דף המספר אם תרצו.</p>
    <OwnWord2029 />
    <div className="g29-row"><button type="button" className="r29-btn is-quiet" onClick={() => start("number", 0)}>איך קוראים דף מספר</button></div>
  </>;
  if (id === "remez") return <>
    <p>לפי מסורת הפרד״ס, הרמז הוא אחד מארבעה רבדים של קריאה. חמש מילים יעזרו לכם לא להתבלבל:</p>
    <Lenses2029 all />
    <p><a href={POSTS.remez.href} data-guide-link>{POSTS.remez.title}</a></p>
  </>;
  return <>
    <p>בחרו אגף. אלך אתכם צעד אחר צעד, ואפשר לעצור בכל רגע.</p>
    <LessonList2029 start={start} only={["gematria", "number", "cipher", "keep", "books", "halls", "community", "world", "journeys"]} />
  </>;
}

function RazielDoor({ answer, start }) {
  const reply = useRef(null);
  useEffect(() => { if (answer) reply.current?.scrollIntoView({ block: "nearest" }); }, [answer]);
  const pick = id => goTo(withParam(withParam("/start", "door", "raziel"), "answer", id));
  return <div className="g29-raziel">
    <div className="g29-raziel-halo"><Presence size={132} /></div>
    <p className="g29-raziel-say">שלום. אני רזיאל.<br />מה הביא אתכם לכאן?</p>
    <div className="g29-raziel-choices" role="group" aria-label="בחרו תשובה">
      {ANSWERS.map(a => <button key={a.id} type="button" className={`r29-btn is-block ${answer === a.id ? "is-gold" : "is-quiet"}`} aria-pressed={answer === a.id} onClick={() => pick(a.id)}>{a.say}</button>)}
    </div>
    {answer ? <div className="g29-raziel-reply" ref={reply} key={answer}><Reply id={answer} start={start} /></div> : null}
    <p className="g29-hint">ההדרכה של רזיאל כתובה מראש ואינה שיחה חופשית. שיחה עם רזיאל עדיין בהכנה.</p>
  </div>;
}

// ── Door three: the map of gates. ─────────────────────────────────────────────────────────────────
const SPOTS = [[50, 5], [83, 19], [94, 50], [83, 81], [50, 95], [17, 81], [6, 50], [17, 19]];

function GateMap({ gate, start }) {
  const guide = useGuide();
  const open = GATES.find(g => g.id === gate);
  const panel = useRef(null);
  useEffect(() => {
    if (!gate) return;
    markSeen("gate:" + gate);
    panel.current?.scrollIntoView({ block: "nearest" });
  }, [gate]);
  const pick = id => goTo(withParam(withParam("/start", "door", "map"), "gate", id === gate ? null : id));
  return <div className="g29-map" data-open={Boolean(open)}>
    <div className="g29-sky">
      <svg className="g29-threads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <ellipse cx="50" cy="50" rx="44" ry="45" />
        {SPOTS.map(([x, y], i) => <line key={i} x1="50" y1="50" x2={x} y2={y} data-lit={GATES[i].id === gate} />)}
      </svg>
      <div className="g29-heart"><b>1820</b><span>סוד 1820</span></div>
      <ul>{GATES.map((g, i) => <li key={g.id} style={{ left: `${SPOTS[i][0]}%`, top: `${SPOTS[i][1]}%` }}>
        <button type="button" data-hue={g.hue} data-seen={Boolean(guide.seen["gate:" + g.id])} aria-expanded={gate === g.id} aria-controls="g29-gate" onClick={() => pick(g.id)}>
          <i className="r29-medal" aria-hidden="true"><NavigationIcon2029 name={g.icon} /></i>
          <span>{g.name}</span>
          <small>{g.ask}</small>
        </button>
      </li>)}</ul>
    </div>
    <section id="g29-gate" className="g29-gate-panel" ref={panel} aria-live="polite" data-hue={open?.hue}>
      {open ? <>
        <h2>{open.name}</h2>
        <p className="g29-gate-line">{open.line}</p>
        {open.faq ? <Faq2029 /> : <ul className="g29-gate-items">{open.items.map(([label, href]) => <li key={href}><a href={href} data-guide-link>{label}</a></li>)}</ul>}
        {open.id === "first" ? <OwnWord2029 /> : null}
        {open.id === "journeys" ? <><p className="g29-hint">מסעות מודרכים בבנייה. בינתיים אפשר להתחיל מאלה, או ללכת איתי בהדרכה.</p><LessonList2029 start={start} only={["journeys", "books", "halls"]} /></> : null}
      </> : <p className="g29-gate-empty">בחרו שער. שער שנפתח נשאר מואר, כדי שתדעו איפה כבר הייתם.</p>}
    </section>
  </div>;
}

function Glossary() {
  return <details className="g29-glossary">
    <summary>מילון המושגים</summary>
    <dl>{GLOSSARY.map(g => <div key={g.term}><dt>{g.href ? <a href={g.href} data-guide-link>{g.term}</a> : g.term}</dt><dd>{g.text}</dd></div>)}</dl>
  </details>;
}

export default function Gate2029({ search, start, extraDoors = [] }) {
  const params = new URLSearchParams(search);
  const doors = [...DOORS, ...extraDoors];
  const door = doors.some(d => d.id === params.get("door")) ? params.get("door") : "book";
  const guide = useGuide();
  const saved = guide.lessons.book;
  const leafParam = Number(params.get("leaf"));
  const leaf = leafParam >= 1 ? leafParam - 1 : saved?.status === "active" ? saved.step : 0;
  const Extra = extraDoors.find(d => d.id === door)?.Body;
  return <div className="r29 g29-gate" dir="rtl" data-door={door}>
    <header className="g29-gate-head">
      <p>רמזי הגאולה בשפת המספרים. בחרו איך להיכנס.</p>
      <nav className="g29-doors" aria-label="שלוש דרכים להיכנס">
        {doors.map(d => <a key={d.id} href={withParam("/start", "door", d.id)} data-guide-link aria-current={door === d.id ? "page" : undefined}>
          <i className="r29-medal" aria-hidden="true"><NavigationIcon2029 name={d.icon || "portal"} /></i>
          <b>{d.name}</b><span>{d.about}</span>
        </a>)}
      </nav>
    </header>
    {door === "book" ? <Book leaf={leaf} start={start} /> : null}
    {door === "raziel" ? <RazielDoor answer={params.get("answer")} start={start} /> : null}
    {door === "map" ? <GateMap gate={params.get("gate")} start={start} /> : null}
    {Extra ? <Extra /> : null}
    <Collection />
    {!Extra ? <Glossary /> : null}
  </div>;
}
