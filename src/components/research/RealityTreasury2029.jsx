// 337 · האוצר לפי זמן: שערי משפחה ונושא, סינון משולב, ושתי תצוגות (שנים / נהר) על אותם תיעודים.
// הפנים של תיעוד = התמונה השלמה, ערך ותאריך בלבד. פרשנות ופרטים בתוך מקור הגלריה הקיים.
// הבחירות נשמרות ב־# ולא ב־?: כל שאילתה על /reality נחשבת בקשה לכלי סגור בשער השחרור, ואין לשנות אותו.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getGalleriesOverview } from "../../lib/supabaseApi2029.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { gallerySourceHref2029 } from "../../lib/research/gallerySourceHref2029.js";
import { galThumb } from "../../lib/img.js";
import {
  TREASURY_KINDS_2029, TREASURY_TOPICS_2029, filterTreasury2029, loadTreasury2029, treasuryFace2029, treasuryFilters2029,
  treasuryGate2029, treasuryHasFilter2029, treasuryYears2029,
} from "../../lib/research/realityTreasury2029.js";
import "./realityTreasury2029.css";

// נהרות מאושרים בלבד. כל נהר אחר שהמסנן מציע מסומן כהצעה עד אישור צוריאל.
const APPROVED_RIVERS = Object.freeze({ "family:16": "/#river16" });
const GATES = Object.freeze([
  { key: "f14", label: "14", title: "משפחת 14", field: "family", value: 14 },
  { key: "f16", label: "16", title: "משפחת 16", field: "family", value: 16 },
  { key: "lotto", label: "לוטו", title: "לוטו", field: "topic", value: "lotto" },
  { key: "aviation", label: "תעופה", title: "תעופה", field: "topic", value: "aviation", proposed: true },
]);
const YEAR_STEP = 8;
const RIVER_STEP = 24;

function Document({ doc, family, side }) {
  const face = treasuryFace2029(doc, family);
  return (
    <figure className="tr29-doc" data-side={side}>
      <Link to={doc.href} className="tr29-doc-open"
        aria-label={`תיעוד${face != null ? ` ${face}` : ""}${doc.date.label ? `, ${doc.date.label}` : ""}, לפרטים`}>
        <img src={galThumb({ thumb_url: doc.thumbUrl, image_url: doc.url }, 640)} alt="" loading="lazy" decoding="async" />
      </Link>
      <figcaption>
        {face != null && <b dir="ltr">{face}</b>}
        {doc.date.label && <time dir="ltr" title={doc.date.basis || undefined}>{doc.date.label}</time>}
      </figcaption>
    </figure>
  );
}

function Years({ items, family }) {
  const [open, setOpen] = useState({});
  useEffect(() => setOpen({}), [items]);
  return treasuryYears2029(items).map(({ year, docs }) => {
    const key = year || "none";
    const shown = docs.slice(0, open[key] || YEAR_STEP);
    return (
      <section key={key} className="tr29-year" aria-label={year || "בלי תאריך מאומת"}>
        <h3><span className="tr29-year-seal">{year || "בלי תאריך מאומת"}</span><small>{docs.length} תיעודים</small></h3>
        <div className="tr29-wall">{shown.map((doc) => <Document key={doc.id} doc={doc} family={family} />)}</div>
        {shown.length < docs.length && (
          <button type="button" className="tr29-more" onClick={() => setOpen((s) => ({ ...s, [key]: shown.length + YEAR_STEP * 3 }))}>
            עוד {docs.length - shown.length} {year ? `מ־${year}` : ""}
          </button>
        )}
      </section>
    );
  });
}

function River({ items, family }) {
  // מהמוקדם למאוחר; תיעודים בלי תאריך מאומת בסוף המסע ולא בתחילתו.
  const journey = useMemo(() => [...items.filter((d) => d.date.iso).reverse(), ...items.filter((d) => !d.date.iso)], [items]);
  const [take, setTake] = useState(RIVER_STEP);
  useEffect(() => setTake(RIVER_STEP), [items]);
  const shown = journey.slice(0, take);
  let last = null;
  return (
    <>
      <div className="tr29-river">
        {shown.map((doc, index) => {
          const year = doc.date.year || "בלי תאריך מאומת";
          const mark = year !== last ? year : null;
          last = year;
          return (
            <React.Fragment key={doc.id}>
              {mark && <div className="tr29-river-year"><span>{mark}</span></div>}
              <Document doc={doc} family={family} side={index % 2 ? "b" : "a"} />
            </React.Fragment>
          );
        })}
      </div>
      {take < journey.length && (
        <button type="button" className="tr29-more" onClick={() => setTake((n) => n + RIVER_STEP)}>המשך הנהר, עוד {journey.length - take}</button>
      )}
    </>
  );
}

export default function RealityTreasury2029() {
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const query = hash.replace(/^#/, "");
  const filters = useMemo(() => treasuryFilters2029(query), [query]);
  const gateStyle = new URLSearchParams(query).get("gate") === "seal" ? "seal" : "arch";
  const arrived = useRef(treasuryHasFilter2029(filters));
  const [state, setState] = useState({ status: "idle" });
  const [near, setNear] = useState(false);
  const [retry, setRetry] = useState(0);
  const host = useRef(null);
  const wanted = near || treasuryHasFilter2029(filters);

  useEffect(() => {
    const node = host.current;
    if (!node || typeof IntersectionObserver !== "function") { setNear(true); return undefined; }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setNear(true); }, { rootMargin: "400px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!wanted) return undefined;
    let alive = true;
    setState((s) => (s.status === "ready" ? s : { status: "loading", since: Date.now() }));
    loadTreasury2029({ client: getPublicResearchClient(), readOverview: getGalleriesOverview })
      .then((data) => { if (alive) setState({ status: "ready", ...data }); })
      .catch(() => { if (alive) setState({ status: "failed" }); });
    return () => { alive = false; };
  }, [wanted, retry]);

  const change = (patch) => {
    const p = new URLSearchParams(query);
    p.delete("treasury");
    for (const [key, value] of Object.entries(patch)) {
      if (value == null || value === false || value === "") p.delete(key);
      else p.set(key, value === true ? "1" : String(value));
    }
    navigate({ search, hash: p.toString() ? `#${p}` : "#treasury" }, { replace: true, preventScrollReset: true });
  };

  const ready = state.status === "ready";
  // קישור ישיר לבחירה מגיע אל האוצר עצמו, פעם אחת.
  useEffect(() => { if (ready && arrived.current) { arrived.current = false; host.current?.scrollIntoView?.(); } }, [ready]);
  const result = useMemo(() => (ready ? filterTreasury2029(state.docs, filters, { families: state.families }) : null), [ready, state.docs, state.families, filters]);
  const gate = result && treasuryGate2029(result.items, state.cards, result.family || []);
  const yearOptions = useMemo(() => (ready ? treasuryYears2029(filterTreasury2029(state.docs, { ...filters, year: null }, { families: state.families }).items) : []),
    [ready, state.docs, state.families, filters]);
  const galleryOptions = useMemo(() => (ready ? treasuryGate2029(filterTreasury2029(state.docs, { ...filters, gallery: null }, { families: state.families }).items).galleries : []),
    [ready, state.docs, state.families, filters]);
  const topic = TREASURY_TOPICS_2029.find((t) => t.key === filters.topic);
  const familyName = filters.family ? `משפחת ${filters.family}` : "";
  const title = [topic && familyName ? `${topic.title} ב${familyName}` : topic?.title || familyName, filters.number != null ? `המספר ${filters.number}` : ""]
    .filter(Boolean).join(", ") || "כל התיעודים";
  const riverKey = filters.family && !filters.topic ? `family:${filters.family}` : filters.topic && !filters.family ? `topic:${filters.topic}` : null;
  const approved = riverKey ? APPROVED_RIVERS[riverKey] : null;

  return (
    <section ref={host} className="tr29" id="treasury" aria-labelledby="tr29-title">
      <header className="tr29-head">
        <h2 id="tr29-title">אוצר התיעודים לפי זמן</h2>
        <p><Link to="/gallery">הגלריות המקוריות</Link></p>
      </header>

      <nav className={`tr29-gates tr29-gates-${gateStyle}`} aria-label="שערי משפחה ונושא">
        {GATES.map((g) => (
          <button key={g.key} type="button" className="tr29-gate" aria-pressed={filters[g.field] === g.value}
            onClick={() => change({ [g.field]: filters[g.field] === g.value ? null : g.value })}>
            <span className="tr29-medal" data-long={g.label.length > 2 || undefined} dir={/\d/.test(g.label) ? "ltr" : undefined}>{g.label}</span>
            <span className="tr29-gate-title">{g.title}</span>
            {g.proposed && <span className="tr29-proposed">הצעה לאישור</span>}
          </button>
        ))}
      </nav>

      <div className="tr29-filters" role="group" aria-label="סינון משולב">
        <button type="button" aria-pressed={filters.important} onClick={() => change({ important: !filters.important })}>החשובים</button>
        <label>שנה
          <select value={filters.year || ""} onChange={(e) => change({ year: e.target.value })}>
            <option value="">כל השנים</option>
            {yearOptions.map((y) => <option key={y.year || "none"} value={y.year || "none"}>{`${y.year || "בלי תאריך מאומת"} (${y.docs.length})`}</option>)}
          </select>
        </label>
        <label>סוג
          <select value={filters.kind || ""} onChange={(e) => change({ kind: e.target.value })}>
            <option value="">הכול</option>
            {TREASURY_KINDS_2029.map((k) => <option key={k.key} value={k.key}>{k.title}</option>)}
          </select>
        </label>
        <label>גלריה
          <select value={filters.gallery || ""} onChange={(e) => change({ gallery: e.target.value })}>
            <option value="">כל הגלריות</option>
            {galleryOptions.map((g) => <option key={g.wp} value={g.wp}>{`${g.name} (${g.count})`}</option>)}
          </select>
        </label>
        <form onSubmit={(e) => { e.preventDefault(); const text = new FormData(e.currentTarget).get("q")?.toString().trim() || "";
          change(/^\d{1,9}$/.test(text) ? { number: Number(text), q: null } : { q: text, number: null }); }}>
          <input key={filters.q || filters.number || ""} name="q" type="search" defaultValue={filters.q || filters.number || ""} placeholder="מספר או מילה" aria-label="חיפוש מספר או מילה באוצר" />
        </form>
        <details className="tr29-range" open={filters.from || filters.to ? true : undefined}>
          <summary>לפי תאריך</summary>
          <label>מ־<input type="date" value={filters.from || ""} onChange={(e) => change({ from: e.target.value })} /></label>
          <label>עד<input type="date" value={filters.to || ""} onChange={(e) => change({ to: e.target.value })} /></label>
        </details>
      </div>

      {!wanted || state.status === "idle" ? <p className="tr29-status">האוצר ייפתח כשתגיעו אליו</p>
        : state.status === "loading" ? <p className="tr29-status" role="status">פותח את אוצר הגלריות…</p>
          : state.status === "failed" ? <p className="tr29-status" role="alert">האוצר לא נטען. <button type="button" onClick={() => setRetry((n) => n + 1)}>נסו שוב</button></p>
            : (
              <>
                <div className="tr29-crest">
                  <h3>{title}</h3>
                  <ul className="tr29-facts">
                    <li><b dir="ltr">{gate.documents}</b> תיעודים</li>
                    <li><b dir="ltr">{gate.galleries.length}</b> גלריות</li>
                    {gate.from && <li><b dir="ltr">{gate.from === gate.to ? gate.from : `${gate.from}–${gate.to}`}</b></li>}
                  </ul>
                  {result.family && <p className="tr29-family" aria-label="מספרי המשפחה לפי העץ">{result.family.map((n) => <Link key={n} to={`/number/${n}`} dir="ltr">{n}</Link>)}</p>}
                  {result.family && (
                    <label className="tr29-wide"><input type="checkbox" checked={filters.wide} onChange={(e) => change({ wide: e.target.checked })} />
                      גם כשהמספר רק מופיע בתיעוד (כולל מתאריכים)</label>
                  )}
                  {(gate.topics.length > 0 || gate.galleries.length > 0) && (
                    <details className="tr29-links">
                      <summary>מה עוד בשער הזה</summary>
                      {gate.topics.length > 0 && <div><h4>טופיקים</h4>{gate.topics.map((t) => <Link key={t.slug} to={`/topic/${t.slug}`}>{t.title}</Link>)}</div>}
                      <div><h4>גלריות</h4>{gate.galleries.slice(0, 8).map((g) => <Link key={g.wp} to={gallerySourceHref2029(g.wp)}>{g.name}</Link>)}</div>
                    </details>
                  )}
                  <div className="tr29-views" role="group" aria-label="תצוגה">
                    <button type="button" aria-pressed={filters.view === "years"} onClick={() => change({ view: null })}>לפי שנים</button>
                    <button type="button" aria-pressed={filters.view === "river"} onClick={() => change({ view: "river" })}>נהר הרמזים</button>
                  </div>
                  {filters.view === "river" && riverKey && (approved
                    ? <p className="tr29-river-state"><a href={approved}>נהר {filters.family} המאושר, עם ההמחשות</a></p>
                    : <p className="tr29-river-state tr29-proposed">נהר מוצע, ממתין לאישור</p>)}
                </div>

                {result.items.length === 0 ? <p className="tr29-status">אין תיעוד שמתאים לכל הבחירות יחד. אפשר להסיר אחת מהן.</p>
                  : filters.view === "river" ? <River items={result.items} family={result.family} /> : <Years items={result.items} family={result.family} />}

                {result.suggested.length > 0 && (
                  <details className="tr29-suggested">
                    <summary>עוד {result.suggested.length} תיעודים שאולי שייכים, ממתינים לאישור</summary>
                    <div className="tr29-wall">{result.suggested.map((doc) => <Document key={doc.id} doc={doc} family={result.family} />)}</div>
                  </details>
                )}
              </>
            )}
    </section>
  );
}
