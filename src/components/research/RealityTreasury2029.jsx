// 337 · אוצר התיעודים: הטופיקים הם שערי המחקר, הגלריות הן האוצר, והנהר הוא המחשה של אותם תיעודים.
// הפנים של תיעוד = התמונה השלמה, ערך ותאריך בלבד. פרשנות ופרטים בתוך מקור הגלריה הקיים.
// הבחירות נשמרות ב־# ולא ב־?: כל שאילתה על /reality נחשבת בקשה לכלי סגור בשער השחרור, ואין לשנות אותו.
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import HumanDateInput from "../HumanDateInput.jsx";
import RoyalSheet2029 from "../experience2029/RoyalSheet2029.jsx";
import RealityStreamFollow2029 from "./RealityStreamFollow2029.jsx";
import { returnDecision } from "../../lib/historyEntryMemory2029.js";
import { useReturnPlace } from "../../lib/returnPlace2029.js";
import { Source, SourcePair } from "./RiverSource2029.jsx";
import { NumberLink2029, NumberOrigin2029 } from "./ResearchNumbers2029.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { treasuryResearchContext2029 } from "../../lib/research/treasuryNumbers2029.js";
import { getGalleriesOverview } from "../../lib/supabaseApi2029.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { arrowsInOrder2029 } from "../../lib/research/treasuryRecord2029.js";
import { gallerySourceHref2029 } from "../../lib/research/gallerySourceHref2029.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { galThumb } from "../../lib/img.js";
import {
  TREASURY_KINDS_2029, TREASURY_RIVERS_2029, TREASURY_SETS_2029, TREASURY_SHOWS_CANDIDATES_2029, TREASURY_TOPICS_2029, admittedView2029, filterTreasury2029, loadTreasury2029, parseCombination2029, treasuryAdvancedCount2029, treasuryDay2029, treasuryFace2029, treasuryFaces2029,
  treasuryFilters2029, treasuryGate2029, treasuryPicture2029, treasuryHasFilter2029, treasuryRiverAccepted2029, treasuryRiverOffered2029, treasuryTopicGates2029, treasuryYears2029,
} from "../../lib/research/realityTreasury2029.js";
import { RESEARCHER_HALLS_REVIEW } from "../contributor2029/hall/hallSwitch2029.js";
import InsightLeaf2029 from "./InsightLeaf2029.jsx";
import "./realityTreasury2029.css";

const Stage = lazy(() => import("./RealityTreasuryDocument2029.jsx"));
const Water = lazy(() => import("./RiverWater2029.jsx"));
const River16 = lazy(() => import("./River16Records2029.jsx"));
const Hall = lazy(() => import("./RealityHall2029.jsx"));
const Palace = lazy(() => import("./RealityPalace2029.jsx"));
const GATES = Object.freeze([
  { key: "f14", label: "14", title: "משפחת 14", field: "family", value: 14 },
  { key: "f16", label: "16", title: "משפחת 16", field: "family", value: 16 },
  ...TREASURY_SETS_2029.map((set) => ({ key: set.key, label: set.bases.join(" "), title: `${set.title} יחד`, field: "set", value: set.key })),
  { key: "lotto", label: "לוטו", title: "לוטו", field: "topic", value: "lotto" },
  { key: "aviation", label: "תעופה", title: "תעופה, הצעה", field: "topic", value: "aviation" },
].filter((gate) => treasuryRiverOffered2029(`${gate.field}:${gate.value}`)));
const YEAR_STEP = 10;
const LEAD_STEP = 17; // הקבוצה הראשונה נפתחת בתמונה גדולה אחת, ולכן יש בה מקום לשורות מלאות אחרות, בנייד ובמחשב
const RIVER_STEP = 24;
const RIVER16_PICTURE = "9013cfb2-55d0-4513-b971-f30902330f5e"; // תמונת המשפחה של נהר 16 המאושר

const ordinaryClick = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;

// לחיצה פותחת את התיעוד במקומו; הקישור עצמו מוביל אל מקור הגלריה (לשונית חדשה, שיתוף, קורא בלי סקריפט).
// latest = בפתיחת "החדש ביותר": כשמועד ההוספה שונה מתאריך התיעוד, נכתב למה הוא כאן. chosen = למה הוא בין הנבחרים.
function Document({ doc, family, sets, side, stage, latest = false, chosen = false }) {
  const faces = sets?.length > 1 ? treasuryFaces2029(doc, sets) : [];
  const face = faces.length ? faces[0].value : treasuryFace2029(doc, family);
  if (stage.openId === doc.id) return stage.render(doc, face);
  const written = Boolean(doc.date.iso || doc.date.label), added = doc.arrived ? formatFullContentCardDate(doc.arrived) : null;
  const full = written ? formatFullContentCardDate(doc.date.iso) : added;
  const when = full ? `${full.hebrew} · ${full.gregorian}` : doc.date.label;
  const why = chosen ? (doc.chosenFor[0] ? `נבחר לנושא ${doc.chosenFor[0].title}` : "נבחר בדירוג") : latest && written && added && added.gregorian !== full?.gregorian ? <>נוסף לזרם {added.hebrew} <bdi>{added.gregorian}</bdi></> : "";
  return (
    <figure className="tr29-doc" data-side={side} data-river-stop={side}>
      <Link to={doc.href} id={`treasury-open-${doc.id}`} className="tr29-doc-open" onClick={(event) => { if (ordinaryClick(event)) { event.preventDefault(); stage.open(doc.id); } }}
        aria-label={["תיעוד", face, when, "לפתיחה"].filter((part) => part != null && part !== "").join(", ")}>
        {doc.url ? <img src={galThumb({ thumb_url: doc.thumbUrl, image_url: doc.url }, 640)} alt="" loading="lazy" decoding="async" {...treasuryPicture2029} /> : <InsightLeaf2029 as="span" live={false} text={doc.description} />}
      </Link>
      <figcaption>
        <NumberOrigin2029.Provider value={stage.origin(doc)}>
          {face != null && <NumberLink2029 value={face}><b dir="ltr">{face}</b></NumberLink2029>}
          {faces[1] && <span className="tr29-with">{faces[1].mentioned ? "מוזכר בה גם " : "וגם "}<NumberLink2029 value={faces[1].value}><bdi>{faces[1].value}</bdi></NumberLink2029></span>}
        </NumberOrigin2029.Provider>
        {when && (
          <time dateTime={doc.date.iso || (written ? undefined : doc.arrived)} title={doc.date.basis || undefined}>
            {!written && "נוסף לזרם "}
            {full ? <><span>{full.hebrew}</span> <span dir="ltr">{full.gregorian}</span></> : <span dir="ltr">{when}</span>}
            {doc.date.inImage && <small>מתוך התמונה</small>}
          </time>
        )}
        {why && <small className="tr29-why">{why}</small>}
      </figcaption>
    </figure>
  );
}

function Years({ items, family, sets, stage, latest = false, chosen = false }) {
  const [open, setOpen] = useState({});
  useEffect(() => setOpen({}), [items]);
  // "החדש ביותר": קודם מה שנוסף לזרם, לפי מועד ההוספה בלבד; אחריו האוצר הוותיק לפי שנים. כל תיעוד מופיע פעם אחת.
  const fresh = latest ? items.filter((doc) => doc.arrived) : [];
  const groups = [...(fresh.length ? [{ title: "החדש ביותר", docs: fresh }] : []), ...treasuryYears2029(fresh.length ? items.filter((doc) => !doc.arrived) : items)];
  return groups.map(({ year, title, docs }, order) => {
    const key = title || year || "none", name = title || year || "בלי תאריך מאומת";
    const lead = order === 0 && docs.length > 5;
    const shown = docs.slice(0, Math.max(open[key] || (lead ? LEAD_STEP : YEAR_STEP), docs.findIndex((doc) => stage.keeps(doc)) + 1));
    return (
      <section key={key} className="tr29-year" aria-label={name}>
        <h3><span dir={year ? "ltr" : undefined}>{name}</span><small>{docs.length}</small></h3>
        <div className="tr29-wall" data-lead={lead || undefined}>{shown.map((doc) => <Document key={doc.id} doc={doc} family={family} sets={sets} stage={stage} latest={Boolean(title)} chosen={chosen} />)}</div>
        {shown.length < docs.length && (
          <button type="button" className="r29-btn tr29-more" onClick={() => setOpen((s) => ({ ...s, [key]: shown.length + YEAR_STEP * 3 }))}>
            עוד {docs.length - shown.length} {year ? `מ־${year}` : ""}
          </button>
        )}
      </section>
    );
  });
}

function River({ items, family, sets, chosen, label, records, stage }) {
  // מהיום אל המקורות: התיעוד החדש ליד המקור, והשנים הולכות אחורה עם הזרם. תיעודים בלי תאריך מאומת בסוף המסע.
  const journey = items;
  const [take, setTake] = useState(RIVER_STEP);
  useEffect(() => setTake(RIVER_STEP), [items]);
  const shown = journey.slice(0, Math.max(take, journey.findIndex((doc) => stage.keeps(doc)) + 1));
  let last = null;
  return (
    <>
      <div className="tr29-river">
        <Suspense fallback={null}><Water /></Suspense>
        {sets.length === 2 ? <SourcePair sets={sets} /> : <Source label={label} family={family} />}
        {records && <Suspense fallback={<p className="r29-status" role="status">פותח את תחנות הנהר…</p>}><River16 {...records} /></Suspense>}
        {shown.map((doc, index) => {
          const year = treasuryDay2029(doc).slice(0, 4) || "בלי תאריך מאומת";
          const mark = year !== last ? year : null;
          last = year;
          return (
            <React.Fragment key={doc.id}>
              {mark && <div className="tr29-river-year" data-river-stop="centre"><span className="r29-medal" data-long={mark.length > 4 || undefined}><span dir={mark.length > 4 ? undefined : "ltr"}>{mark}</span></span></div>}
              <Document doc={doc} family={family} sets={sets} side={index % 2 ? "b" : "a"} stage={stage} chosen={chosen} />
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
  const book = filters.look === "book", typed = filters.nums.join(", ") || String(filters.number ?? filters.q);
  const saveText = (value) => {
    const text = value.trim();
    if (text === typed) return;
    const { nums, q } = parseCombination2029(text);
    if (nums.length > 1 || (nums.length && book)) change({ nums: nums.join(), number: null, q: null, ...(nums.length < 2 ? { mode: null } : {}) });
    else change({ number: nums[0] ?? null, q: q || null, nums: null, mode: null, primary: null });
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
      <label className="r29-field"><span className="r29-field-label">מספר, כמה מספרים או מילה</span>
        <input key={typed} className="r29-input" type="search" defaultValue={typed}
          onBlur={(e) => saveText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveText(e.currentTarget.value); }} />
      </label>
      {filters.nums.length > 1 && pick("שילוב מספרים", filters.mode, (mode) => change({ mode: mode === "and" ? mode : null }), [["or", "לפחות אחד המספרים"], ["and", "כל המספרים באותה תמונה"]])}
      {filters.nums.length > 0 && check("רק כשהמספר הוא הראשי של התמונה", filters.primary, { primary: !filters.primary })}
      {book && check("רק הנבחרים", filters.important, { important: !filters.important })}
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
      {(filters.family || filters.set) && check("גם כשהמספר רק מוזכר בתיעוד", filters.wide, { wide: !filters.wide })}
      <div className="r29-btn-group">
        <button type="button" className="r29-btn is-gold tr29-apply" onClick={onClose}>{count ? `הצגת ${count} תיעודים` : "אין תיעוד מתאים"}</button>
        {advanced > 0 && <button type="button" className="r29-btn" onClick={onClear}>ניקוי</button>}
      </div>
    </RoyalSheet2029>
  );
}

const CLOSED = Object.freeze({ doc: null, focus: null, hint: null });
const CLEAR = Object.freeze({ number: null, nums: null, mode: null, primary: null, q: null, year: null, kind: null, gallery: null, from: null, to: null, wide: null });

export default function RealityTreasury2029({ page = false }) {
  const { pathname, search, hash, key: entryKey, state: arrival } = useLocation();
  const navigate = useNavigate();
  const research = useResearch();
  // כניסה נקייה לדף, וגם קישור לתיעוד אחד בלבד, נפתחים בזרם האירועים. כל כתובת עם בחירה, וגם #treasury, נפתחת כמו תמיד.
  const given = hash.replace(/^#/, ""), query = page && (!given || /^(?:(?:doc|at|focus)=[^&]*&?)+$/u.test(given)) ? `look=book${given && `&${given}`}` : given;
  const place = useMemo(() => treasuryFilters2029(query), [query]);
  // המקום (תיעוד פתוח ומוקד) נפרד מהסינון: מעבר בין מספרים אינו מחשב מחדש את הזרם ואינו סוגר את מה שכבר נפתח בו.
  const picked = JSON.stringify({ ...place, ...CLOSED, at: null });
  const asked = useMemo(() => JSON.parse(picked), [picked]);
  // נהר בלי בחירה נפתח בנהר המאושר, 16
  const filters = useMemo(() => admittedView2029(asked.look === "book" && asked.view === "river" && !treasuryHasFilter2029(asked) ? { ...asked, family: 16 } : asked), [asked]);
  // חזרה לדף שכבר נקרא: המסגרת מחזיקה את המקום המדויק, ולכן שום הגעה ראשונה לא מזיזה אותו. עד שהאוצר נטען הוא מסומן כממתין.
  const back = useRef(null);
  back.current ??= returnDecision().returning;
  const arrived = useRef(!back.current && treasuryHasFilter2029(asked));
  const landed = useRef(place.at || place.doc), opener = useRef(null), chosenBy = useRef(picked);
  // בחירה חדשה היא זרם חדש: ההגעה הראשונה כבר אינה קובעת מאיפה הוא מתחיל
  if (chosenBy.current !== picked) { chosenBy.current = picked; landed.current = null; }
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
      // תובנת ההדגמה של הפריוויו עומדת בין התיעודים רק אצל מי שפרסם אותה בדפדפן שלו; בחבילת שחרור הקוד הזה אינו קיים
      .then(async (data) => (RESEARCHER_HALLS_REVIEW ? { ...data, docs: await import("../../lib/research/insightDemo2029.js").then((m) => m.openInsightCase2029().then(() => m.withInsightDemo2029(data.docs))) } : data))
      .then((data) => { if (alive) setState({ status: "ready", ...data }); })
      .catch(() => { if (alive) setState({ status: "failed" }); });
    return () => { alive = false; };
  }, [wanted, retry]);

  const hashFor = (patch, fresh = false) => {
    const p = new URLSearchParams(fresh ? (filters.look ? `look=${filters.look}` : "") : query);
    p.delete("treasury");
    for (const [key, value] of Object.entries(patch)) {
      if (value == null || value === false || value === "") p.delete(key);
      else p.set(key, value === true ? "1" : String(value));
    }
    return p.toString() ? `#${p}` : "#treasury";
  };
  const hrefFor = (patch, fresh) => `${pathname}${search}${hashFor(patch, fresh)}`;
  // סינון חדש סוגר תיעוד פתוח; פתיחת תיעוד נרשמת בהיסטוריה, ולכן "חזרה" בטלפון סוגרת אותו.
  const change = (patch, { push = false } = {}) => navigate({ search, hash: hashFor(["doc", "focus", "hint", "at"].some((key) => key in patch) ? patch : { ...patch, ...CLOSED, at: null }) },
    { replace: !push, preventScrollReset: true });

  const ready = state.status === "ready";
  useReturnPlace({ active: page, ready, entryKey });
  // קישור ישיר לבחירה מגיע אל האוצר עצמו, פעם אחת. בספר כותרת העמוד מוסתרת, והאוצר כבר בראש המסך.
  useEffect(() => { if (ready && arrived.current) { arrived.current = false; if (!place.doc && filters.look !== "book") host.current?.scrollIntoView?.(); } }, [ready]);
  // חזרה אל תיעוד בנהר, בקיר או ברשימה: אם המקום המדויק לא שוחזר כבר, התמונה עצמה מובאת למסך.
  useEffect(() => {
    if (!ready || back.current || !landed.current || place.doc) return undefined;
    const seek = setTimeout(() => {
      const doc = state.docs.find((one) => one.ids.includes(landed.current)), node = doc && document.getElementById(`treasury-open-${doc.id}`), box = node?.getBoundingClientRect();
      if (box && (box.bottom < 0 || box.top > window.innerHeight)) node.scrollIntoView({ block: "center", behavior: "instant" });
    }, 600);
    return () => clearTimeout(seek);
  }, [ready]);
  useEffect(() => { if (arrival?.treasury === "top") host.current?.scrollIntoView?.({ behavior: "instant" }); }, [arrival, hash]);
  // סגירה מחזירה את המוקד ואת המקום אל אותה תמונה בזרם.
  const lastOpen = useRef(place.doc);
  useEffect(() => {
    const was = lastOpen.current;
    lastOpen.current = place.doc;
    if (!was || place.doc) return undefined;
    // תיעוד שנפתח מתוך אירוע אחר ואינו עומד בזרם שעל המסך: חוזרים אל האירוע שממנו יצאו
    const find = () => document.getElementById(`treasury-open-${was}`) || (opener.current && document.getElementById(`treasury-open-${opener.current}`));
    const land = (link) => { link?.focus({ preventScroll: true }); (link || host.current)?.scrollIntoView({ block: link ? "center" : "start", behavior: "instant" }); };
    if (find()) { land(find()); return undefined; }
    // תיעוד שנפתח ישירות מכתובת: הזרם עולה רק אחרי הסגירה, ולכן ממתינים לתמונה שלו
    land(null);
    let left = 60, frame = requestAnimationFrame(function seek() { const link = find(); if (link) land(link); else if (left--) frame = requestAnimationFrame(seek); });
    return () => cancelAnimationFrame(frame);
  }, [place.doc]);
  const inSet = useMemo(() => (ready && filters.set ? [["יחד", { family: null, meet: null }], ...TREASURY_SETS_2029.find((t) => t.key === filters.set).bases.map((base) => [String(base), { family: base, meet: null }]), ["נפגשים", { family: null, meet: true }]]
    .map(([name, patch]) => ({ name, patch, count: filterTreasury2029(state.docs, { ...filters, ...patch }, state).items.length, on: filters.family === patch.family && filters.meet === Boolean(patch.meet) })) : []), [ready, state, filters]);
  const read = (patch) => filterTreasury2029(state.docs, { ...filters, ...patch }, state);
  const result = useMemo(() => (ready ? read({}) : null), [ready, state, filters]);
  const gate = useMemo(() => result && treasuryGate2029(result.items, state.cards, result.family || []), [result, state.cards]);
  const topics = useMemo(() => (ready ? treasuryTopicGates2029(state.docs, state.cards) : []), [ready, state.docs, state.cards]);
  const yearOptions = useMemo(() => (ready && filtering ? treasuryYears2029(read({ year: null }).items) : []), [ready, filtering, state, filters]);
  const galleryOptions = useMemo(() => (ready && filtering ? treasuryGate2029(read({ gallery: null }).items).galleries : []), [ready, filtering, state, filters]);

  const openDoc = ready && place.doc ? state.docs.find((doc) => doc.ids.includes(place.doc)) || null : null;
  // מספר שנפתח מתוך תיעוד: המקור נכנס להקשר המחקר הקיים, והכתובת זוכרת את התיעוד. כך סגירה, חזרה וקישור מגיעים בדיוק אליו.
  const occurrenceId = openDoc ? place.doc : place.at || landed.current;
  const origin = (doc) => ({ value }) => {
    const at = doc.ids.includes(occurrenceId) ? occurrenceId : doc.id;
    const href = hrefFor({ at }), context = treasuryResearchContext2029(doc, { value }, { href, occurrenceId: at });
    research.updateResearchContext?.((current) => ({ ...context,
      returnTo: { href, label: "חזרה לתיעוד", subject: current?.subject, selection: current?.selection, lens: current?.lens, dimensions: current?.dimensions, journey: current?.journey } }));
    if (place.at !== at) change({ at });
    return { locator: context.selection.locator, source: context.selection.sourceRef, sourceLabel: context.subject.label };
  };
  const stage = {
    openId: openDoc?.id || null, occurrenceId,
    landed: landed.current,
    docs: state?.docs, // כל התיעודים, גם מה שמחוץ לבחירה: הקבוצה והגלריה של תמונה אינן משתנות עם הסינון
    origin,
    keeps: (doc) => doc.id === openDoc?.id || doc.ids.includes(landed.current), // תיעוד שהגיעו אליו בכתובת מוצג גם כשהוא מעבר לקבוצה הראשונה
    open: (id) => { if (!place.doc) opener.current = document.activeElement?.closest?.("[data-event]")?.dataset.event || null; change({ doc: id, focus: null }, { push: true }); },
    render: (doc, face) => (
      <Suspense key={doc.id} fallback={<div className="tr29-stage" aria-busy="true"><p className="r29-status" role="status">פותח את התיעוד…</p></div>}>
        <Stage doc={doc} face={face} focus={place.focus} state={state} stage={stage} hrefFor={hrefFor}
          onFocus={(focus) => change({ focus })} onClose={() => change(CLOSED)} />
      </Suspense>
    ),
  };

  const topic = TREASURY_TOPICS_2029.find((t) => t.key === filters.topic);
  const card = topics.find((t) => t.slug === filters.card);
  const set = TREASURY_SETS_2029.find((t) => t.key === filters.set);
  const familyName = filters.family ? `משפחת ${filters.family}` : set ? (filters.meet ? `${set.title} באותה תמונה` : `${set.title} יחד`) : "";
  const title = [
    topic && familyName ? `${topic.title} ב${familyName}` : topic?.title || familyName, card?.short,
    filters.number != null ? `המספר ${filters.number}` : "",
    filters.nums.length ? `${filters.nums.length > 1 ? `${filters.nums.slice(0, -1).join(", ")} ו־${filters.nums.at(-1)}` : filters.nums[0]}${filters.nums.length > 1 && filters.mode === "and" ? " באותה תמונה" : ""}` : "", filters.q ? `"${filters.q}"` : "",
    filters.year === "none" ? "בלי תאריך מאומת" : filters.year, TREASURY_KINDS_2029.find((k) => k.key === filters.kind)?.title,
    filters.gallery ? state.docs?.flatMap((d) => d.galleries).find((g) => g.wp === filters.gallery)?.name : "",
    filters.important ? "הנבחרים" : "", filters.from || filters.to ? "לפי תאריך" : "",
  ].filter(Boolean).join(", ") || (page ? "זרם המציאות" : "אוצר התיעודים");
  const chosen = [filters.family ? `family:${filters.family}` : set && `set:${set.key}`, filters.topic && `topic:${filters.topic}`, filters.card && `card:${filters.card}`, filters.nums.length && `nums:${filters.nums}`].filter(Boolean);
  const river = chosen.length === 1 ? TREASURY_RIVERS_2029[chosen[0]] || {} : null;
  // נהר מאושר הוא הבחירה שאושרה בלבד: מספר או סינון שנוסף לה הוא כבר הצעה
  const riverView = TREASURY_SHOWS_CANDIDATES_2029 || treasuryRiverAccepted2029(river);
  const inRiver = riverView && filters.view === "river";
  const advanced = treasuryAdvancedCount2029(filters);
  // החלופה לקבלה: אותם תיעודים באולם אחד במקום בקיר. מוצעת רק היכן שמוצגים מועמדים.
  const inHall = TREASURY_SHOWS_CANDIDATES_2029 && filters.look === "hall" && !inRiver;
  const leaveYear = inHall ? { year: null } : {}; // באולם השנה נבחרת בשורת השנים של "לפי שנים" בלבד, ולכן יורדת איתה
  const lens = filters.important ? "chosen" : filters.view === "years" ? "years" : "new";
  // משפחה וסט הם אותו שער: בחירה באחד מחליפה את השני. סט נפתח בממצאים הנבחרים של שני המספרים, על נהר אחד.
  const isOn = (field, value) => filters[field] === value && !(field === "family" && set);
  const toggle = (field, value) => change(field === "set" ? (set ? { set: null, family: null, meet: null, important: null, view: null } : { set: value, family: null, important: true, view: "river" })
    : { [field]: isOn(field, value) ? null : value, ...(field === "family" ? { set: null, meet: null } : {}) });
  // בספר בוחרים מקור אחד לנהר או נושא אחד לאוצר: בחירה חדשה מחליפה את הקודמת, ולחיצה חוזרת מנקה. נהר של סט נפתח בנבחרים שלו, כמו בקיר.
  const only = (field, value) => change({ family: null, set: null, meet: null, topic: null, card: null, nums: null, mode: null, primary: null, number: null, important: field === "set" && asked.view === "river" && asked.set !== value ? true : null, [field]: asked[field] === value ? null : value });
  const medal = (key, label, name, field, value) => (
    <button key={key} type="button" className="tr29-gate" aria-pressed={isOn(field, value)} onClick={() => (filters.look === "book" ? only : toggle)(field, value)}>
      <span className="r29-medal" data-long={String(label).length > 3 || undefined}><span dir={/^\d/.test(label) ? "ltr" : undefined}>{label}</span></span>
      <span className="tr29-gate-name">{name}</span>
    </button>
  );

  const records = river?.approved ? { open: place.hint, href: state.docs?.find((doc) => doc.ids.includes(RIVER16_PICTURE))?.href || "/gallery", onOpen: (hint) => change({ hint }, { push: true }), onClose: () => change({ hint: null }) } : null;
  const gates = <>
    {GATES.map((g) => medal(g.key, g.label, g.title, g.field, g.value))}
    {topics.map((t) => medal(t.slug, t.value ?? t.short.slice(0, 2), t.short, "card", t.slug))}
  </>;
  const years = () => <Years items={result.items} family={result.family} sets={result.sets} latest={filters.view === "new" && !filters.important} chosen={filters.important} stage={stage} />;
  const status = !wanted || state.status === "idle" ? <p className="r29-status tr29-status">האוצר ייפתח כשתגיעו אליו</p>
    : state.status === "loading" ? <p className="r29-status tr29-status" role="status">פותח את אוצר הגלריות…</p>
      : state.status === "failed" ? <p className="r29-status tr29-status" role="alert">האוצר לא נטען. <button type="button" className="r29-btn" onClick={() => setRetry((n) => n + 1)}>נסו שוב</button></p> : null;
  const sheet = filtering && ready && <Filters filters={filters} change={change} years={yearOptions} galleries={galleryOptions} topics={topics}
    count={result.items.length} advanced={advanced} onClose={closeFilters} onClear={() => change(CLEAR)} />;
  const paths = ready && (
    <footer className="tr29-more-paths">
      {page && <RealityStreamFollow2029 source="reality_treasury_2029" />}
      {gate.topics.length > 0 && <p><b>טופיקים</b>{gate.topics.map((t) => <Link key={t.slug} to={`/topic/${t.slug}`}>{arrowsInOrder2029(t.title)}</Link>)}</p>}
      <p><b>גלריות</b>{gate.galleries.slice(0, 8).map((g) => <Link key={g.wp} to={gallerySourceHref2029(g.wp)}>{g.name}</Link>)}<Link to="/gallery">כל הגלריות</Link></p>
    </footer>
  );

  const within = inSet.length > 0 && (
    <div className="tr29-views tr29-set" role="group" aria-label="מה רואים מתוך הסט">
      {inSet.map(({ name, patch, count, on }) => <button key={name} type="button" aria-pressed={on} onClick={() => change(patch)}>{name}<small>{count}</small></button>)}
    </div>
  );

  // החלופה השלישית לקבלה: ספר מציאות פתוח באולם, עם שלושה חדרים נפרדים
  if (filters.look === "book") return (
    <section ref={host} className="r29 tr29" id="treasury" data-world-return-pending={state.status === "loading" ? "treasury" : undefined} data-look="book" data-view={inRiver ? "river" : "years"} aria-label="ספר המציאות">
      {status || <Suspense fallback={<p className="r29-status tr29-status" role="status">פותח את האולם…</p>}>
        <Palace state={state} filters={filters} chosenFilters={asked} place={place} result={result} count={(patch) => read({ ...patch, mode: patch.mode || "or" }).items.length} topics={topics} title={title} change={change} hrefFor={hrefFor}
          stage={stage} openDoc={openDoc} openFilters={() => setFiltering(true)} advanced={advanced} medal={medal} gates={gates} river={river} records={records} within={within} wall={filters.view === "years" ? years() : null} years={() => treasuryYears2029(read({ year: null }).items)} />
      </Suspense>}
      {paths}
      {sheet}
    </section>
  );

  return (
    <section ref={host} className="r29 tr29" id="treasury" data-world-return-pending={state.status === "loading" ? "treasury" : undefined} data-view={inRiver ? "river" : "years"} data-look={inHall ? "hall" : undefined} data-plain={chosen.length || advanced ? undefined : ""} aria-labelledby="tr29-title">
      <header className="tr29-head">
        <h2 id="tr29-title">{title}</h2>
        <p className="tr29-facts">{ready && <>
          <span><b dir="ltr">{gate.documents}</b> תיעודים</span>
          {gate.from && <b dir="ltr">{gate.from === gate.to ? gate.from : `${gate.from}–${gate.to}`}</b>}
        </>}</p>
      </header>

      <nav className="tr29-gates" aria-label="שערי המחקר">
        {gates}
      </nav>

      <div className="tr29-bar">
        <button type="button" className="r29-btn" aria-haspopup="dialog" disabled={!ready} onClick={() => setFiltering(true)}>סינון{advanced > 0 && <b>{advanced}</b>}</button>
        <div className="tr29-views" role="group" aria-label="תצוגה">
          <button type="button" aria-pressed={lens === "new"} onClick={() => change({ important: null, view: inRiver ? "river" : null, ...leaveYear })}>החדש ביותר</button>
          <button type="button" aria-pressed={lens === "chosen"} onClick={() => change({ important: true, view: inRiver ? "river" : null, ...leaveYear })}>הנבחרים</button>
          <button type="button" aria-pressed={lens === "years"} onClick={() => change({ important: null, view: "years" })}>לפי שנים</button>
        </div>
        {riverView && (inRiver || chosen.length === 1) && <button type="button" className="r29-btn is-quiet tr29-flow" aria-pressed={inRiver} onClick={() => change({ view: inRiver ? null : "river" })}>נהר</button>}
      </div>

      {within}

      {ready && (card || (!inRiver && !inHall && result.family) || (inRiver && river && !treasuryRiverAccepted2029(river))) && (
        <p className="tr29-paths">
          {!inRiver && !inHall && result.family?.map((n) => <NumberLink2029 key={n} value={n} dir="ltr">{n}</NumberLink2029>)}
          {card && <Link to={`/topic/${card.slug}`}>למחקר המלא של הטופיק</Link>}
          {inRiver && river && !treasuryRiverAccepted2029(river) && <span>{river.candidate ? "נהר מועמד לאישור" : "נהר מוצע"}</span>}
        </p>
      )}

      {status || (
        <>
          {openDoc && !inHall && ![...result.items, ...result.suggested].includes(openDoc) && stage.render(openDoc, treasuryFace2029(openDoc, result.family))}
          {result.items.length === 0 ? <p className="r29-status tr29-status">אין תיעוד שמתאים לכל הבחירות יחד. אפשר להסיר אחת מהן.</p>
            : inHall ? <Suspense fallback={<p className="r29-status tr29-status" role="status">פותח את האולם…</p>}><Hall key={picked} items={result.items} family={result.family} sets={result.sets} state={state} at={place.at} lens={lens} stage={stage}
              openDoc={openDoc} years={lens === "years" ? treasuryYears2029(read({ year: null }).items) : null} year={filters.year} hrefFor={hrefFor} change={change} /></Suspense>
            : inRiver ? <River items={result.items} family={result.family} sets={result.sets} chosen={lens === "chosen"} stage={stage}
              label={String(filters.family || topic?.title || card?.value || card?.short || filters.number || result.items[0].date.year || "")}
              records={records} /> : years()}

          {result.suggested.length > 0 && (
            <details className="tr29-suggested" open={result.suggested.includes(openDoc) || undefined}>
              <summary>עוד {result.suggested.length} תיעודים שאולי שייכים, ממתינים לאישור</summary>
              <div className="tr29-wall">{result.suggested.map((doc) => <Document key={doc.id} doc={doc} family={result.family} stage={stage} />)}</div>
            </details>
          )}
          {paths}
        </>
      )}

      {sheet}
    </section>
  );
}
