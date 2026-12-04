// DESIGN_COMPARE_PREVIEW_337_20261204 — ONE entry page to compare the latest design works inside the real shell (ZURIEL 4.12.2026).
// It exists only in the protected Preview of its exact branch (App2029.jsx registers it behind VITE_DESIGN_COMPARE_PREVIEW; the build defines that
// flag from the branch). Nothing here reads, writes or redesigns anything: the three static works are the reviewed files, byte for byte, shown in a
// frame under the real shell's navigation; the Post work is real code and real data, opened on real Post addresses. noindex, unlinked, lazy.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "./designComparePreview2029.css";

const WORKS = Object.freeze([
  {
    key: "number-c", n: 1, kind: "static", folder: "number-unified-c",
    title: "דף המספר והביטוי — מאתמול (unified-c-clean)",
    short: "מספר וביטוי · אתמול",
    source: "claude/number-expression-design-z87uu9 · docs/reviews/number-expression-design-20261203/views/unified-c-clean.html",
    blurb: "התצוגה המאוחדת של המספר והביטוי כפי שהוצגה אתמול: חלונית, דף ומצבי גילוי ומחקר באותו קובץ.",
    real: ["העיצוב, הפריסה והמעברים בין המצבים (קוד התצוגה עצמו)", "קישורי /number/… שבתוכה נפתחים בדף המספר האמיתי של האתר, בתוך המעטפת"],
    simulated: ["כל הנתונים הם צילום מצב מוטמע בקובץ (קריאה בלבד שנעשתה בעת העיצוב), לא קריאה חיה", "שמירה, מעקב, שאלה לרזיאל, חיפוש צפנים ומכסת AI — הודעת הדגמה בלבד; דבר לא נכתב למסד"],
  },
  {
    key: "number-art", n: 2, kind: "static", folder: "number-art",
    title: "דף המספר והביטוי האמנותי החדש — שני מצבי התצוגה",
    short: "מספר וביטוי · אמנותי",
    source: "claude/number-expression-design-z87uu9 · head b32e1d35f6 · …/views/art-number-2029/",
    blurb: "המספר כיצירה חיה: מצב גילוי ומצב מחקר, חלונית גימטריות משותפת, ביטוי, הצלבה והקשר נשמרים במעבר ביניהם.",
    real: ["העיצוב ושני מצבי התצוגה (גילוי ומחקר)", "מנוע החישוב (calc.bundle.js — הקוד הקיים, ארוז ללא שכתוב)", "העתקת קישור ושיתוף במכשיר — פעולות דפדפן אמיתיות"],
    simulated: ["נתוני חמשת המספרים והביטויים הם צילום מצב מוטמע", "״נוסף למחקר שלי״ וכניסה — הדגמה בלבד, לא נשמר", "חלק מהקישורים הפנימיים נשארים בתוך התצוגה; קישורי /number/… נפתחים בדף האמיתי"],
  },
  {
    key: "home-art", n: 3, kind: "static", folder: "home-art",
    title: "דף הבית האמנותי האחרון — עד סבב 4.1",
    short: "בית אמנותי · סבב 4.1",
    source: "claude/home-artistic-design-337-20261203 · head 28beaad3c3 · …/home-artistic-design-337-20261203/preview/",
    blurb: "הבית האמנותי עם כל מה שאושר עד סבב 4.1: ללא שורת הקנדרו, שלושה סרטונים אחרי מפת המציאות, שלושה אוצרות (1820).",
    real: ["העיצוב והרכב הסעיפים", "מחשבון הבית — מנוע קיים (calc.bundle.js, תשע שיטות), רץ בדפדפן בלבד"],
    simulated: ["תוכן הבית (עדכונים, פוסטים, צפנים, סרטונים) הוא צילום מצב מוטמע", "הסרטונים אינם מתנגנים — תמונות ממוזערות בלבד", "הרשמה והזמנה — פריוויו בלבד; דבר לא נשלח"],
  },
  {
    key: "posts", n: 4, kind: "real",
    title: "עיצוב הפוסטים האחרון — תקן המטוסים והיחידות החיות",
    short: "פוסטים · יחידות חיות",
    source: "claude/design-live-units-proposal-337-20261203 · head 0ee825cc18 (PR #1657)",
    blurb: "קוד האתר עצמו: Hero לפי הסיפור, מירכוז החזית, גימטריות לחיצות עם הקשר, יחידות חיות. נפתח על כתובות הפוסטים האמיתיות, במעטפת המלאה.",
    real: ["הכול: קוד אמיתי, נתוני הפוסטים האמיתיים מהמסד (קריאה בלבד), הניווט, החלוניות והמעברים של האתר", "הפוסטים נשארים כפי ששמורים — התוכן לא שונה, והצעות התוכן 5107/5157 לא נכתבו"],
    simulated: ["אין פעולה מדומה. פעולות שדורשות חשבון (תגובה, שמירה, מעקב) כפי שהן באתר; הכניסה לחשבון בכתובת Preview עשויה שלא לעבוד"],
  },
]);

const POSTS = Object.freeze([
  { slug: "flydubai-fz1073-363-14000-remzei-geula", id: 5112, label: "טיסה 1073 — 14,000 רגל, 363 (תקן המטוסים)" },
  { slug: "sharshar-elections-redemption-hints-draft", id: 5107, label: "הבחירות לכנסת ה־26 — תחילת הרמזים" },
  { slug: "bennett-balance-14-1400-14000-20261203", id: 5157, label: "בנט — לשון המאזניים? 14, 1,400 ו־14,000 (פתיחה מתחלפת)" },
  { slug: "shimon-sleep-pills-please", id: 5151, label: "שינה, שפה וסימטריה" },
]);

const VIEWPORTS = Object.freeze([
  { key: "mobile", label: "נייד · 390", width: 390 },
  { key: "tablet", label: "טאבלט · 768", width: 768 },
  { key: "desktop", label: "מחשב · רוחב מלא", width: null },
]);

const staticSrc = (work) => `/design-compare/${work.folder}/index.html`;

function Nav({ current }) {
  return (
    <nav className="dc29-nav" aria-label="ארבע עבודות העיצוב">
      <Link className={`r29-btn ${current ? "is-quiet" : "is-primary"}`} to="/2029/design-compare" aria-current={current ? undefined : "page"}>שער</Link>
      {WORKS.map(work => (
        <Link key={work.key} className={`r29-btn ${current === work.key ? "is-primary" : "is-quiet"}`} to={`/2029/design-compare/${work.key}`}
          aria-current={current === work.key ? "page" : undefined}>{work.n}. {work.short}</Link>
      ))}
    </nav>
  );
}

function Truth({ work }) {
  return (
    <section className="dc29-truth" aria-label="מה אמיתי ומה מדומה">
      <div><h3>אמיתי</h3><ul>{work.real.map(item => <li key={item}>{item}</li>)}</ul></div>
      <div><h3>מדומה בפריוויו</h3><ul>{work.simulated.map(item => <li key={item}>{item}</li>)}</ul></div>
    </section>
  );
}

function Gate() {
  return (
    <div className="dc29-gate">
      <p className="dc29-lead">פריוויו מוגן אחד לארבע עבודות העיצוב האחרונות. כל עבודה נשמרת בנפרד ובמלואה, בלי איחוד חזותי ובלי עיצוב מחדש. הניווט, החלוניות והמעברים שמסביב הם של המעטפת האמיתית של האתר.</p>
      <ol className="dc29-cards">
        {WORKS.map(work => (
          <li key={work.key} className="dc29-card">
            <h2><Link to={`/2029/design-compare/${work.key}`}>{work.n}. {work.title}</Link></h2>
            <p>{work.blurb}</p>
            <p className="dc29-src" dir="ltr">{work.source}</p>
            <Truth work={work} />
            <div className="r29-btn-group">
              <Link className="r29-btn is-primary" to={`/2029/design-compare/${work.key}`}>{work.kind === "static" ? "פתיחה במעטפת" : "לפוסטים"}</Link>
              {work.kind === "static" && <a className="r29-btn is-quiet" href={staticSrc(work)} target="_blank" rel="noopener">קובץ התצוגה לבדו</a>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function StaticView({ work }) {
  // The first view follows the device that opens the page: a phone starts at the phone width, a computer at full width.
  const [viewport, setViewport] = useState(() => (typeof window !== "undefined" && window.innerWidth >= 900 ? "desktop" : "mobile"));
  const frame = useRef(null);
  const navigate = useNavigate();
  const width = VIEWPORTS.find(v => v.key === viewport)?.width;

  // A link inside the work that leaves it for a live address of the site is opened as that real page in the real shell. The work itself is never edited:
  // the click is read from its document (same origin) and handed to the router. In-work links, hashes and the design's own folder are left alone.
  const bind = () => {
    let doc = null;
    try { doc = frame.current?.contentDocument || null; } catch { doc = null; }
    if (!doc || doc.__dc29Bound) return;
    doc.__dc29Bound = true;
    doc.addEventListener("click", (event) => {
      const anchor = event.target?.closest?.("a[href]");
      const href = anchor?.getAttribute("href") || "";
      if (!anchor || !href.startsWith("/") || href.startsWith("//") || href.startsWith("/design-compare/") || anchor.target === "_blank") return;
      event.preventDefault();
      navigate(href);
    }, true);
  };

  return (
    <div className="dc29-view">
      <div className="dc29-bar">
        <strong>{work.n}. {work.title}</strong>
        <span className="dc29-bar-group" role="group" aria-label="רוחב התצוגה">
          {VIEWPORTS.map(v => (
            <button key={v.key} type="button" className={`r29-btn ${viewport === v.key ? "is-primary" : "is-quiet"}`} aria-pressed={viewport === v.key} onClick={() => setViewport(v.key)}>{v.label}</button>
          ))}
        </span>
        <a className="r29-btn is-quiet" href={staticSrc(work)} target="_blank" rel="noopener">קובץ התצוגה לבדו</a>
      </div>
      <p className="dc29-note">התצוגה כאן נשארת כפי שעוצבה. קישורים אל דפים חיים של האתר (למשל /number/…) נפתחים בדף האמיתי במעטפת.</p>
      <div className="dc29-stage" data-viewport={viewport}>
        <iframe ref={frame} title={work.title} src={staticSrc(work)} onLoad={bind} className="dc29-frame" style={width ? { width } : undefined}
          allow="clipboard-write; web-share" />
      </div>
      <Truth work={work} />
      <p className="dc29-src" dir="ltr">{work.source}</p>
    </div>
  );
}

function PostsView({ work }) {
  return (
    <div className="dc29-view">
      <div className="dc29-bar"><strong>{work.n}. {work.title}</strong></div>
      <p className="dc29-note">{work.blurb}</p>
      <ul className="dc29-posts">
        {POSTS.map(post => (
          <li key={post.id}>
            <Link className="r29-btn is-primary" to={`/${post.slug}`}>{post.label}</Link>
            <span className="dc29-src" dir="ltr">#{post.id}</span>
          </li>
        ))}
      </ul>
      <Truth work={work} />
      <p className="dc29-src" dir="ltr">{work.source}</p>
    </div>
  );
}

export default function DesignComparePreview2029Page() {
  const { view } = useParams();
  const work = useMemo(() => WORKS.find(item => item.key === view) || null, [view]);
  // noindex: the document is already answered with X-Robots-Tag noindex by the server (the "closed" classification); this keeps the client in step
  // without importing the shared SEO module, which would turn that module into an extra eager chunk of the shell (Speed Law).
  useEffect(() => {
    const previous = document.title;
    document.title = "השוואת עיצובים · פריוויו מוגן";
    let meta = document.querySelector('meta[name="robots"]');
    const before = meta?.getAttribute("content");
    if (!meta) { meta = document.createElement("meta"); meta.setAttribute("name", "robots"); document.head.appendChild(meta); }
    meta.setAttribute("content", "noindex, nofollow, noarchive");
    return () => { document.title = previous; if (before != null) meta.setAttribute("content", before); };
  }, []);
  return (
    <main className="dc29" dir="rtl" data-design-compare={work?.key || "gate"}>
      <header className="dc29-head">
        <h1>השוואת עיצובים · פריוויו מוגן</h1>
        <p className="dc29-flag">פריוויו לבדיקה בלבד — לא מוצר חי, noindex. אין שינוי בייצור, במסד, בחוקים או בהרשאות.</p>
      </header>
      <Nav current={work?.key || null} />
      {!work && (view ? <p className="dc29-note">התצוגה המבוקשת אינה קיימת. <Link to="/2029/design-compare">חזרה לשער</Link></p> : <Gate />)}
      {work?.kind === "static" && <StaticView key={work.key} work={work} />}
      {work?.kind === "real" && <PostsView work={work} />}
    </main>
  );
}
