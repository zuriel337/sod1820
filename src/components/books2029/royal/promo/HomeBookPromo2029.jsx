// Home: the book that counted the Torah. A closed book opens by itself once, when the row is really in front of the visitor; 1,820 lights leave it,
// become the number in this site's name, and stand as a tower that can be turned and asked. The words and the way in are there from the first moment.
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { GemValue2029 } from "../../../experience2029/GemOperand2029.jsx";
import { prefersReducedMotion } from "../../../../lib/spatial/gpuCapability.js";
import { useThemePreset } from "../../../../lib/themePreset2029.js";
import { BOOKS, LIGHTS, PER_BOOK, PORTIONS, createLights } from "./lights2029.js";
import cover from "./art/cover.webp";
import right from "./art/leaf-16.webp";
import left from "./art/leaf-17.webp";
import "./homeBookPromo2029.css";
// The address is written here so that the Home does not load the list of the book's parts; the test holds it to AHAVAT_BOOK_PATH.

const count = n => n.toLocaleString("en-US");
const STAGES = [
  { tab: "הספר", title: "ספר אחד שסופר את התורה, אות אחר אות", text: "ר׳ פנחס זלמן הורוויץ ספר ביד את אותיותיה, תיבותיה ושמותיה. קרקוב, תרס״ה." },
  { tab: "המספר", title: "1,820 פעמים כתוב השם בתורה", text: "כאן כל פעם היא אור אחד, וכולם יצאו מן הספר. ספרו אותם אם תרצו." },
  { tab: "המגדל", title: "26 בכל קומה, 70 קומות, ואף אבן לא נשארה", text: <><GemValue2029 value={26} /> כמניין השם. האבנים עומדות לפי סדר התורה. סובבו את המגדל וגעו באבן.</> },
];

export default function HomeBookPromo2029({ to = "/book/ahavat-torah" }) {
  const light = useThemePreset(), [calm] = useState(prefersReducedMotion), [stage, setStage] = useState(calm ? 2 : 0), [book, setBook] = useState(-1), [stone, setStone] = useState(-1);
  const row = useRef(null), canvas = useRef(null), scene = useRef(null), own = useRef(calm), timer = useRef(0), now = useRef(stage); now.current = stage;
  useEffect(() => {
    scene.current = createLights(canvas.current, { light, calm, stage: now.current, onPick: i => { own.current = true; setBook(-1); setStone(i); },
      // Nobody touched it yet: the number is held long enough to be read, and then it is built.
      onSettled: s => { if (s === 1 && !own.current) timer.current = setTimeout(() => { if (!own.current) setStage(2); }, 2600); } });
    if (now.current) scene.current.to(now.current, true);
    return () => { clearTimeout(timer.current); scene.current?.stop(); scene.current = null; };
  }, [light, calm]);
  useEffect(() => { scene.current?.to(stage); }, [stage]);
  useEffect(() => { scene.current?.book(book); }, [book]);
  useEffect(() => { if (stone >= 0) scene.current?.choose(stone); }, [stone]);
  useEffect(() => {
    if (calm || !window.IntersectionObserver) return undefined;
    const watch = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; watch.disconnect(); timer.current = setTimeout(() => { if (!own.current) setStage(1); }, 1100); }, { threshold: .8 });
    watch.observe(canvas.current); return () => watch.disconnect();
  }, [calm]);
  const go = n => { own.current = true; clearTimeout(timer.current); setBook(-1); setStone(-1); setStage(n); };
  const said = STAGES[stage], at = stone >= 0 ? LIGHTS[stone] : null, portion = at && PORTIONS[at.portion];
  return <section className="hbp" ref={row} data-stage={stage} data-light={light} data-calm={calm || undefined} aria-labelledby="hbp-title"><div className="hbp-room">
    <div className="hbp-scene"><div className="hbp-stage">
      <i className="hbp-sky" aria-hidden="true" /><i className="hbp-floor" aria-hidden="true" />
      <div className="hbp-table" aria-hidden="true"><div className="hbp-book">
        <i className="hbp-back" /><i className="hbp-edge" /><i className="hbp-leaf" style={{ backgroundImage: `url(${left})` }} />
        <div className="hbp-lid"><b style={{ backgroundImage: `url(${cover})` }}><span>אהבת<br />תורה</span></b><i style={{ backgroundImage: `url(${right})` }} /></div>
        <i className="hbp-gutter" />
      </div></div>
      <i className="hbp-beam" aria-hidden="true" />
      <canvas ref={canvas} role="img" aria-label={stage === 2 ? "מגדל של 1,820 אבנים, 26 בכל קומה, צבע לכל חומש" : stage === 1 ? "המספר 1,820, בנוי מ־1,820 אורות" : "ספר סגור בכריכת ספיר וזהב: אהבת תורה"} />
      {stage === 0 && <button type="button" className="hbp-open" onClick={() => go(1)}><span>לפתוח את הספר</span></button>}
      </div>
      <div className="hbp-books" role="group" aria-label="חמישה חומשי תורה" data-on={stage === 2 || undefined}>{BOOKS.map((name, b) => <button key={name} type="button" tabIndex={stage === 2 ? 0 : -1} aria-pressed={book === b} onClick={() => { own.current = true; setStone(-1); setBook(book === b ? -1 : b); }}><i data-book={b} aria-hidden="true" />{name}<bdi>{PER_BOOK[b]}</bdi></button>)}</div>
    </div>
    <div className="hbp-say">
      <h2 id="hbp-title">אהבת תורה</h2>
      <div className="hbp-words" aria-live="polite">{at ? <><strong>הפעם ה־{count(stone + 1)} שהשם כתוב בתורה</strong><p>{BOOKS[at.book]}, פרשת {portion.name}. {portion.count === 1 ? "זו הפעם היחידה בפרשה." : `בפרשה הזאת ${portion.count} פעמים.`}</p></>
        : book >= 0 ? <><strong>{BOOKS[book]}: {PER_BOOK[book]} פעמים</strong><p>{PORTIONS.filter(p => p.book === book).sort((a, b) => b.count - a.count).slice(0, 2).map((p, i) => `${i ? "אחריה" : "הכי הרבה: פרשת"} ${p.name}, ${p.count}`).join(". ")}.</p></>
          : <><strong>{said.title}</strong><p>{said.text}</p></>}</div>
      <div className="hbp-do"><Link className="hbp-enter" to={to}>להיכנס לספר</Link><Link className="hbp-more" to="/books">לכל הספרייה</Link></div>
      <div className="hbp-steps" role="group" aria-label="שלושה מבטים">{STAGES.map((s, i) => <button key={s.tab} type="button" aria-pressed={i === stage} onClick={() => go(i)}><i aria-hidden="true" />{s.tab}</button>)}</div>
    </div>
  </div></section>;
}
