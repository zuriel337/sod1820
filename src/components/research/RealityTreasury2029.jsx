// 337 · אוצר התיעודים: הטופיקים הם שערי המחקר, הגלריות הן האוצר, והנהר הוא המחשה של אותם תיעודים.
// הפנים של תיעוד = התמונה השלמה, ערך ותאריך בלבד. פרשנות ופרטים בתוך מקור הגלריה הקיים.
// הבחירות נשמרות ב־# ולא ב־?: כל שאילתה על /reality נחשבת בקשה לכלי סגור בשער השחרור, ואין לשנות אותו.
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import HumanDateInput from "../HumanDateInput.jsx";
import RoyalSheet2029 from "../experience2029/RoyalSheet2029.jsx";
import RealityStreamFollow2029 from "./RealityStreamFollow2029.jsx";
import { getGalleriesOverview } from "../../lib/supabaseApi2029.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { gallerySourceHref2029 } from "../../lib/research/gallerySourceHref2029.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { galThumb } from "../../lib/img.js";
import {
  TREASURY_KINDS_2029, TREASURY_RIVERS_2029, TREASURY_SHOWS_CANDIDATES_2029, TREASURY_TOPICS_2029, filterTreasury2029, loadTreasury2029, treasuryAdvancedCount2029, treasuryFace2029,
  treasuryFilters2029, treasuryGate2029, treasuryHasFilter2029, treasuryRiverOffered2029, treasuryTopicGates2029, treasuryYears2029,
} from "../../lib/research/realityTreasury2029.js";
import "./realityTreasury2029.css";

const Stage = lazy(() => import("./RealityTreasuryDocument2029.jsx"));
const Water = lazy(() => import("./RiverWater2029.jsx"));
const River16 = lazy(() => import("./River16Records2029.jsx"));
const GATES = Object.freeze([
  { key: "f14", label: "14", title: "משפחת 14", field: "family", value: 14 },
  { key: "f16", label: "16", title: "משפחת 16", field: "family", value: 16 },
  { key: "lotto", label: "לוטו", title: "לוטו", field: "topic", value: "lotto" },
  { key: "aviation", label: "תעופה", title: "תעופה, הצעה", field: "topic", value: "aviation" },
].filter((gate) => treasuryRiverOffered2029(`${gate.field}:${gate.value}`)));
const YEAR_STEP = 10;
const LEAD_STEP = 13; // השנה הראשונה נפתחת בתמונה גדולה אחת, ולכן יש בה מקום לשורות מלאות אחרות
const RIVER_STEP = 24;
const RIVER16_PICTURE = "9013cfb2-55d0-4513-b971-f30902330f5e"; // תמונת המשפחה של נהר 16 המאושר

const ordinaryClick = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;

// לחיצה פותחת את התיעוד במקומו; הקישור עצמו מוביל אל מקור הגלריה (לשונית חדשה, שיתוף, קורא בלי סקריפט).
function Document({ doc, family, side, stage }) {
  const face = treasuryFace2029(doc, family);
  if (stage.openId === doc.id) return stage.render(doc, face);
  const full = formatFullContentCardDate(doc.date.iso);
  const when = full ? `${full.hebrew} · ${full.gregorian}` : doc.date.label;
  return (
    <figure className="tr29-doc" data-side={side} data-river-stop={side}>
      <Link to={doc.href} id={`treasury-open-${doc.id}`} className="tr29-doc-open" onClick={(event) => { if (ordinaryClick(event)) { event.preventDefault(); stage.open(doc.id); } }}
        aria-label={["תיעוד", face, when, "לפתיחה"].filter((part) => part != null && part !== "").join(", ")}>
        <img src={galThumb({ thumb_url: doc.thumbUrl, image_url: doc.url }, 640)} alt="" loading="lazy" decoding="async" />
      </Link>
      <figcaption>
        {face != null && <b dir="ltr">{face}</b>}
        {when && (
          <time dateTime={doc.date.iso || undefined} title={doc.date.basis || undefined}>
            {full ? <><span>{full.hebrew}</span> <span dir="ltr">{full.gregorian}</span></> : <span dir="ltr">{when}</span>}
            {doc.date.inImage && <small>מתוך התמונה</small>}
          </time>
        )}
      </figcaption>
    </figure>
  );
}

function Years({ items, family, stage }) {
  const [open, setOpen] = useState({});
  useEffect(() => setOpen({}), [items]);
  return treasuryYears2029(items).map(({ year, docs }, order) => {
    const key = year || "none";
    const lead = order === 0 && docs.length > 5;
    const shown = docs.slice(0, Math.max(open[key] || (lead ? LEAD_STEP : YEAR_STEP), docs.findIndex((doc) => doc.id === stage.openId) + 1));
    return (
      <section key={key} className="tr29-year" aria-label={year || "בלי תאריך מאומת"}>
        <h3><span dir={year ? "ltr" : undefined}>{year || "בלי תאריך מאומת"}</span><small>{docs.length}</small></h3>
        <div className="tr29-wall" data-lead={lead || undefined}>{shown.map((doc) => <Document key={doc.id} doc={doc} family={family} stage={stage} />)}</div>
        {shown.length < docs.length && (
          <button type="button" className="r29-btn tr29-more" onClick={() => setOpen((s) => ({ ...s, [key]: shown.length + YEAR_STEP * 3 }))}>
            עוד {docs.length - shown.length} {year ? `מ־${year}` : ""}
          </button>
        )}
      </section>
    );
  });
}

// המקור: מדליון המשפחה תחת הכתר, ולצידו שאר המשפחה (פי עשר). ממנו יוצאים המים.
function Source({ label, family }) {
  const rest = (family || []).filter((n) => String(n) !== String(label)), half = Math.ceil(rest.length / 2);
  const flank = (list) => <span className="tr29-flank">{list.map((n) => <Link key={n} to={`/number/${n}`} className="r29-medal" data-long={n > 999 || undefined} aria-label={`לדף המספר ${n}`}><span dir="ltr">{n}</span></Link>)}</span>;
  const seat = <span className="tr29-source-seat"><i className="tr29-crown" aria-hidden="true" /><span className="r29-medal" data-word={/\D/.test(label) || undefined}><span dir={/\D/.test(label) ? undefined : "ltr"}>{label}</span></span></span>;
  return (
    <div className="tr29-spring" data-river-stop="centre">
      {flank(rest.slice(0, half))}
      {/\D/.test(label) ? seat : <Link className="tr29-source-link" to={`/number/${label}`} aria-label={`לדף המספר ${label}`}>{seat}</Link>}
      {flank(rest.slice(half))}
    </div>
  );
}

function River({ items, family, label, records, stage }) {
  // מהיום אל המקורות: התיעוד החדש ליד המקור, והשנים הולכות אחורה עם הזרם. תיעודים בלי תאריך מאומת בסוף המסע.
  const journey = useMemo(() => [...items.filter((d) => d.date.iso), ...items.filter((d) => !d.date.iso)], [items]);
  const [take, setTake] = useState(RIVER_STEP);
  useEffect(() => setTake(RIVER_STEP), [items]);
  const shown = journey.slice(0, Math.max(take, journey.findIndex((doc) => doc.id === stage.openId) + 1));
  let last = null;
  return (
    <>
      <div className="tr29-river">
        <Suspense fallback={null}><Water /></Suspense>
        <Source label={label} family={family} />
        {records && <Suspense fallback={<p className="r29-status" role="status">פותח את תחנות הנהר…</p>}><River16 {...records} /></Suspense>}
        {shown.map((doc, index) => {
          const year = doc.date.year || "בלי תאריך מאומת";
          const mark = year !== last ? year : null;
          last = year;
          return (
            <React.Fragment key={doc.id}>
              {mark && <div className="tr29-river-year" data-river-stop="centre"><span className="r29-medal" data-long={mark.length > 4 || undefined}><span dir={mark.length > 4 ? undefined : "ltr"}>{mark}</span></span></div>}
              <Document doc={doc} family={family} side={index % 2 ? "b" : "a"} stage={stage} />
            </React.Fragment>
          );
        })}
      </div>
      {shown.length < journey.length && (
        <button type="button" className="r29-btn tr29-more" onClick={() => setTake(shown.length + RIVER_STEP)}>המשך הנהר, עוד {journey.length - shown.length}</button>
      )}
    </>
  );
}

// כל אפשרויות הסינון, בחלונית אחת. כל בחירה חלה מיד על התיעודים שמאחור.
function Filters({ filters, change, years, galleries, topics, count, advanced, onClose, onClear }) {
  const saveText = (value) => {
    const text = value.trim();
    if (text === String(filters.number ?? filters.q)) return;
    change(/^\d{1,9}$/.test(text) ? { number: Number(text), q: null } : { q: text, number: null });
  };
  const pick = (label, value, onPick, options) => (
    <label className="r29-field"><span className="r29-field-label">{label}</span>
      <select className="r29-input" value={value || ""} onChange={(e) => onPick(e.target.value)}>
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </label>
  );
  const check = (label, on, patch) => (
    <button type="button" className="r29-check" role="checkbox" aria-checked={!!on} onClick={() => change(patch)}>
      <span className="r29-check-box" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" strokeWidth="2.4" /></svg></span>{label}
    </button>
  );
  return (
    <RoyalSheet2029 titleId="tr29-filter-title" onClose={onClose} data-sheet="treasury-filter">
      <h2 id="tr29-filter-title">סינון האוצר</h2>
      {check("רק התיעודים החשובים", filters.important, { important: !filters.important })}
      <label className="r29-field"><span className="r29-field-label">מספר או מילה</span>
        <input key={`${filters.number ?? ""}${filters.q}`} className="r29-input" type="search" defaultValue={filters.q || filters.number || ""}
          onBlur={(e) => saveText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveText(e.currentTarget.value); }} />
      </label>
      {pick("טופיק", filters.card, (card) => change({ card }), [["", "כל הטופיקים"], ...topics.map((t) => [t.slug, `${t.title} (${t.count})`])])}
      <div className="tr29-pair">
        {pick("שנה", filters.year, (year) => change({ year }), [["", "כל השנים"], ...years.map((y) => [y.year || "none", `${y.year || "בלי תאריך מאומת"} (${y.docs.length})`])])}
        {pick("סוג", filters.kind, (kind) => change({ kind }), [["", "הכול"], ...TREASURY_KINDS_2029.map((k) => [k.key, k.title])])}
      </div>
      {pick("גלריה", filters.gallery, (gallery) => change({ gallery }), [["", "כל הגלריות"], ...galleries.map((g) => [g.wp, `${g.name} (${g.count})`])])}
      {[["from", "מתאריך"], ["to", "עד תאריך"]].map(([key, label]) => (
        <div key={key} className="r29-field tr29-date" role="group" aria-label={label}><span className="r29-field-label">{label}</span>
          <HumanDateInput value={filters[key]} onChange={(iso) => change({ [key]: iso })} minYear={2010} />
        </div>
      ))}
      {filters.family && check("גם כשהמספר רק מוזכר בתיעוד", filters.wide, { wide: !filters.wide })}
      <div className="r29-btn-group">
        <button type="button" className="r29-btn is-gold tr29-apply" onClick={onClose}>{count ? `הצגת ${count} תיעודים` : "אין תיעוד מתאים"}</button>
        {advanced > 0 && <button type="button" className="r29-btn" onClick={onClear}>ניקוי</button>}
      </div>
    </RoyalSheet2029>
  );
}

const CLOSED = Object.freeze({ doc: null, focus: null, hint: null });
const CLEAR = Object.freeze({ number: null, q: null, important: null, year: null, kind: null, gallery: null, from: null, to: null, wide: null });

export default function RealityTreasury2029({ page = false }) {
  const { pathname, search, hash, state: arrival } = useLocation();
  const navigate = useNavigate();
  const query = hash.replace(/^#/, "");
  const place = useMemo(() => treasuryFilters2029(query), [query]);
  // המקום (תיעוד פתוח ומוקד) נפרד מהסינון: מעבר בין מספרים אינו מחשב מחדש את הזרם ואינו סוגר את מה שכבר נפתח בו.
  const picked = JSON.stringify({ ...place, ...CLOSED });
  const filters = useMemo(() => JSON.parse(picked), [picked]);
  const arrived = useRef(treasuryHasFilter2029(filters));
  const [state, setState] = useState({ status: "idle" });
  const [near, setNear] = useState(page);
  const [retry, setRetry] = useState(0);
  const [filtering, setFiltering] = useState(false);
  const closeFilters = useCallback(() => setFiltering(false), []);
  const host = useRef(null);
  const wanted = near || treasuryHasFilter2029(filters) || !!place.doc;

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
    setState((s) => (s.status === "ready" ? s : { status: "loading" }));
    loadTreasury2029({ client: getPublicResearchClient(), readOverview: getGalleriesOverview })
      .then((data) => { if (alive) setState({ status: "ready", ...data }); })
      .catch(() => { if (alive) setState({ status: "failed" }); });
    return () => { alive = false; };
  }, [wanted, retry]);

  const hashFor = (patch, fresh = false) => {
    const p = new URLSearchParams(fresh ? "" : query);
    p.delete("treasury");
    for (const [key, value] of Object.entries(patch)) {
      if (value == null || value === false || value === "") p.delete(key);
      else p.set(key, value === true ? "1" : String(value));
    }
    return p.toString() ? `#${p}` : "#treasury";
  };
  const hrefFor = (patch, fresh) => `${pathname}${search}${hashFor(patch, fresh)}`;
  // סינון חדש סוגר תיעוד פתוח; פתיחת תיעוד נרשמת בהיסטוריה, ולכן "חזרה" בטלפון סוגרת אותו.
  const change = (patch, { push = false } = {}) => navigate({ search, hash: hashFor(["doc", "focus", "hint"].some((key) => key in patch) ? patch : { ...patch, ...CLOSED }) },
    { replace: !push, preventScrollReset: true });

  const ready = state.status === "ready";
  // קישור ישיר לבחירה מגיע אל האוצר עצמו, פעם אחת.
  useEffect(() => { if (ready && arrived.current) { arrived.current = false; if (!place.doc) host.current?.scrollIntoView?.(); } }, [ready]);
  useEffect(() => { if (arrival?.treasury === "top") host.current?.scrollIntoView?.({ behavior: "instant" }); }, [arrival, hash]);
  // סגירה מחזירה את המוקד ואת המקום אל אותה תמונה בזרם.
  const lastOpen = useRef(place.doc);
  useEffect(() => {
    const was = lastOpen.current;
    lastOpen.current = place.doc;
    if (!was || place.doc) return;
    const link = document.getElementById(`treasury-open-${was}`);
    link?.focus({ preventScroll: true });
    (link || host.current)?.scrollIntoView({ block: link ? "center" : "start", behavior: "instant" });
  }, [place.doc]);
  const read = (patch) => filterTreasury2029(state.docs, { ...filters, ...patch }, state);
  const result = useMemo(() => (ready ? read({}) : null), [ready, state, filters]);
  const gate = useMemo(() => result && treasuryGate2029(result.items, state.cards, result.family || []), [result, state.cards]);
  const topics = useMemo(() => (ready ? treasuryTopicGates2029(state.docs, state.cards) : []), [ready, state.docs, state.cards]);
  const yearOptions = useMemo(() => (ready && filtering ? treasuryYears2029(read({ year: null }).items) : []), [ready, filtering, state, filters]);
  const galleryOptions = useMemo(() => (ready && filtering ? treasuryGate2029(read({ gallery: null }).items).galleries : []), [ready, filtering, state, filters]);

  const openDoc = ready && place.doc ? state.docs.find((doc) => doc.ids.includes(place.doc)) || null : null;
  const stage = {
    openId: openDoc?.id || null,
    open: (id) => change({ doc: id, focus: null }, { push: true }),
    render: (doc, face) => (
      <Suspense key={doc.id} fallback={<div className="tr29-stage" aria-busy="true"><p className="r29-status" role="status">פותח את התיעוד…</p></div>}>
        <Stage doc={doc} face={face} focus={place.focus} state={state} hrefFor={hrefFor}
          onFocus={(focus) => change({ focus })} onClose={() => change(CLOSED)} />
      </Suspense>
    ),
  };

  const topic = TREASURY_TOPICS_2029.find((t) => t.key === filters.topic);
  const card = topics.find((t) => t.slug === filters.card);
  const familyName = filters.family ? `משפחת ${filters.family}` : "";
  const title = [
    topic && familyName ? `${topic.title} ב${familyName}` : topic?.title || familyName, card?.short,
    filters.number != null ? `המספר ${filters.number}` : "", filters.q ? `"${filters.q}"` : "",
    filters.year === "none" ? "בלי תאריך מאומת" : filters.year, TREASURY_KINDS_2029.find((k) => k.key === filters.kind)?.title,
    filters.gallery ? state.docs?.flatMap((d) => d.galleries).find((g) => g.wp === filters.gallery)?.name : "",
    filters.important ? "החשובים" : "", filters.from || filters.to ? "לפי תאריך" : "",
  ].filter(Boolean).join(", ") || (page ? "זרם המציאות" : "אוצר התיעודים");
  const chosen = [filters.family && `family:${filters.family}`, filters.topic && `topic:${filters.topic}`, filters.card && `card:${filters.card}`].filter(Boolean);
  const river = chosen.length === 1 ? TREASURY_RIVERS_2029[chosen[0]] || {} : null;
  const riverView = TREASURY_SHOWS_CANDIDATES_2029 || Boolean(river?.approved);
  const inRiver = riverView && filters.view === "river";
  const advanced = treasuryAdvancedCount2029(filters);
  const toggle = (field, value) => change({ [field]: filters[field] === value ? null : value });
  const medal = (key, label, name, field, value) => (
    <button key={key} type="button" className="tr29-gate" aria-pressed={filters[field] === value} onClick={() => toggle(field, value)}>
      <span className="r29-medal" data-long={String(label).length > 3 || undefined}><span dir={/^\d/.test(label) ? "ltr" : undefined}>{label}</span></span>
      <span className="tr29-gate-name">{name}</span>
    </button>
  );

  return (
    <section ref={host} className="r29 tr29" id="treasury" data-view={inRiver ? "river" : "years"} aria-labelledby="tr29-title">
      <header className="tr29-head">
        <h2 id="tr29-title">{title}</h2>
        <p className="tr29-facts">{ready && <>
          <span><b dir="ltr">{gate.documents}</b> תיעודים</span>
          {gate.from && <b dir="ltr">{gate.from === gate.to ? gate.from : `${gate.from}–${gate.to}`}</b>}
        </>}</p>
      </header>

      <nav className="tr29-gates" aria-label="שערי המחקר">
        {GATES.map((g) => medal(g.key, g.label, g.title, g.field, g.value))}
        {topics.map((t) => medal(t.slug, t.value ?? t.short.slice(0, 2), t.short, "card", t.slug))}
      </nav>

      <div className="tr29-bar">
        <button type="button" className="r29-btn" aria-haspopup="dialog" disabled={!ready} onClick={() => setFiltering(true)}>סינון{advanced > 0 && <b>{advanced}</b>}</button>
        <div className="tr29-views" role="group" aria-label="תצוגה">
          <button type="button" aria-pressed={!inRiver} onClick={() => change({ view: null })}>לפי שנים</button>
          {riverView && <button type="button" aria-pressed={inRiver} onClick={() => change({ view: "river" })}>נהר הרמזים</button>}
        </div>
      </div>

      {ready && (card || (!inRiver && result.family) || (inRiver && river && !river.approved)) && (
        <p className="tr29-paths">
          {!inRiver && result.family?.map((n) => <Link key={n} to={`/number/${n}`} dir="ltr">{n}</Link>)}
          {card && <Link to={`/topic/${card.slug}`}>למחקר המלא של הטופיק</Link>}
          {inRiver && river && !river.approved && <span>{river.candidate ? "נהר מועמד לאישור" : "נהר מוצע"}</span>}
        </p>
      )}

      {!wanted || state.status === "idle" ? <p className="r29-status tr29-status">האוצר ייפתח כשתגיעו אליו</p>
        : state.status === "loading" ? <p className="r29-status tr29-status" role="status">פותח את אוצר הגלריות…</p>
          : state.status === "failed" ? <p className="r29-status tr29-status" role="alert">האוצר לא נטען. <button type="button" className="r29-btn" onClick={() => setRetry((n) => n + 1)}>נסו שוב</button></p>
            : (
              <>
                {openDoc && ![...result.items, ...result.suggested].includes(openDoc) && stage.render(openDoc, treasuryFace2029(openDoc, result.family))}
                {result.items.length === 0 ? <p className="r29-status tr29-status">אין תיעוד שמתאים לכל הבחירות יחד. אפשר להסיר אחת מהן.</p>
                  : inRiver ? <River items={result.items} family={result.family} stage={stage}
                    label={String(filters.family || topic?.title || card?.value || card?.short || filters.number || result.items[0].date.year || "")}
                    records={river?.approved ? { open: place.hint, href: state.docs.find((doc) => doc.ids.includes(RIVER16_PICTURE))?.href || "/gallery", onOpen: (hint) => change({ hint }, { push: true }), onClose: () => change({ hint: null }) } : null} /> : <Years items={result.items} family={result.family} stage={stage} />}

                {result.suggested.length > 0 && (
                  <details className="tr29-suggested" open={result.suggested.includes(openDoc) || undefined}>
                    <summary>עוד {result.suggested.length} תיעודים שאולי שייכים, ממתינים לאישור</summary>
                    <div className="tr29-wall">{result.suggested.map((doc) => <Document key={doc.id} doc={doc} family={result.family} stage={stage} />)}</div>
                  </details>
                )}
                <footer className="tr29-more-paths">
                  {page && <RealityStreamFollow2029 source="reality_treasury_2029" />}
                  {gate.topics.length > 0 && <p><b>טופיקים</b>{gate.topics.map((t) => <Link key={t.slug} to={`/topic/${t.slug}`}>{t.title}</Link>)}</p>}
                  <p><b>גלריות</b>{gate.galleries.slice(0, 8).map((g) => <Link key={g.wp} to={gallerySourceHref2029(g.wp)}>{g.name}</Link>)}<Link to="/gallery">כל הגלריות</Link></p>
                </footer>
              </>
            )}

      {filtering && ready && <Filters filters={filters} change={change} years={yearOptions} galleries={galleryOptions} topics={topics}
        count={result.items.length} advanced={advanced} onClose={closeFilters} onClear={() => change(CLEAR)} />}
    </section>
  );
}
