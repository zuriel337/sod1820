// 337 · ספר המציאות באולם המלכותי: שלושה חדרים נפרדים לאותם תיעודים.
// זרם המציאות = החדש והנבחרים, בספר פתוח. אוצר הגלריות = חיפוש, סינון וצירופי מספרים. נהר הרמזים = סיפור מחקרי מתמשך.
// הבחירה כולה נשארת בכתובת, ולכן צירוף שנמצא באוצר נפתח כנהר או כטופיק בלי לשמור ובלי לשכפל דבר.
import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import WaitingLine from "../WaitingLine.jsx";
import { Link } from "react-router-dom";
import { TREASURY_KINDS_2029, TREASURY_SETS_2029, TREASURY_SHOWS_CANDIDATES_2029, TREASURY_TOPICS_2029, admittedView2029, parseCombination2029, topicShortName2029, treasuryCompanions2029, treasuryHasFilter2029, treasuryRiverAccepted2029, treasuryYears2029 } from "../../lib/research/realityTreasury2029.js";
import { numberWorldHref } from "../../lib/research/numberWorldMaterial2029.js";
import RecordContext2029 from "./RecordContext2029.jsx";
import { RecordPicture, RecordText, useRecords2029 } from "./RealityRecord2029.jsx";
import "./realityHall2029.css";
import "./realityPalace2029.css";

const Events = lazy(() => import("./RealityEvents2029.jsx"));
const Book = lazy(() => import("./RealityBook2029.jsx"));
const Journey = lazy(() => import("./RealityJourney2029.jsx"));
const TopicLive = lazy(() => import("../topic2029/TopicLive2029.jsx"));
const TopicGate = lazy(() => import("./RealityTopicGate2029.jsx"));
const TO_TOP = Object.freeze({ treasury: "top" });
const ROWS = 8;
const and = (nums) => (nums.length > 1 ? `${nums.slice(0, -1).join(", ")} ו־${nums.at(-1)}` : String(nums[0] ?? ""));

function Rows({ items, family, sets, stage }) {
  const [take, setTake] = useState(ROWS);
  useEffect(() => setTake(ROWS), [items]);
  const shown = useMemo(() => items.slice(0, Math.max(take, items.findIndex((doc) => stage.keeps(doc)) + 1)), [items, take, stage.openId]);
  useRecords2029(shown);
  return (
    <>
      <div className="tp29-rows">
        {shown.map((doc, index) => (stage.openId === doc.id ? stage.render(doc, null) : (
          <article key={doc.id} className="tp29-row"><RecordPicture doc={doc} family={family} stage={stage} eager={index === 0} /><RecordText doc={doc} family={family} sets={sets} origin={stage.origin} context={<RecordContext2029 doc={doc} docs={stage.docs} stage={stage} />} /></article>
        )))}
      </div>
      {shown.length < items.length && <p className="tp29-end"><button type="button" className="r29-btn" onClick={() => setTake(shown.length + ROWS * 2)}>עוד {items.length - shown.length} תיעודים</button></p>}
    </>
  );
}

export default function RealityPalace2029({ state, filters, chosenFilters, place, result, count, topics, title, change, hrefFor, stage, openDoc, openFilters, advanced, medal, gates, river, records, within, wall, years }) {
  const view = filters.view === "new" ? "stream" : filters.view === "years" ? "treasury" : filters.view;
  const [draft, setDraft] = useState("");
  const nums = filters.nums, picked = treasuryHasFilter2029(chosenFilters);
  const card = topics.find((one) => one.slug === filters.card);
  const flows = admittedView2029({ ...filters, view: "river" }).view === "river"; // לבחירה הזאת יש נהר שמוצע כאן. אחרת הכניסה לנהר היא הנהר המאושר.
  // מה שנבחר באוצר נשאר גם בנהר ובטופיק; הזרם תמיד מתחיל נקי, מהחדש ביותר
  const rooms = [
    { key: "stream", name: "זרם המציאות", what: "האירועים והתיעודים", to: hrefFor({}, true) },
    { key: "treasury", name: "אוצר הגלריות", what: "חיפוש וצירופי מספרים", to: view === "stream" ? hrefFor({ view: "years" }, true) : hrefFor({ view: "years", important: null, doc: null, at: null, hint: null }) },
    { key: "river", name: "נהר הרמזים", what: "סיפור מחקרי מתמשך", to: view === "stream" || !flows ? hrefFor({ view: "river" }, true) : hrefFor({ view: "river", doc: null, at: null }) },
  ];
  // מכל תצוגה ממשיכים גם אל הטופיקים ואל המקום של הבחירה בעץ האחד. בלי בחירה נפתח העולם עצמו.
  const roots = [...new Set([...(filters.family ? [filters.family] : filters.set ? TREASURY_SETS_2029.find((t) => t.key === filters.set).bases : []), ...nums, filters.number, card?.value].filter(Number.isSafeInteger))].slice(0, 2);
  const setNums = (list, mode) => change({ nums: list.length ? list.join() : null, mode: list.length > 1 ? mode : null, primary: list.length ? filters.primary : null, number: null });
  const search = (event) => {
    event.preventDefault();
    const { nums: more, q } = parseCombination2029(draft);
    if (more.length) setNums([...new Set([...nums, ...more])].slice(0, 12), filters.mode); else change({ q: q || null });
    setDraft("");
  };
  const near = useMemo(() => (view === "treasury" && nums.length ? treasuryCompanions2029(result.items, nums) : []), [view, result, nums]);
  const modes = useMemo(() => (nums.length > 1 ? { or: count({ mode: null }), and: count({ mode: "and" }) } : null), [filters, count]);
  const chips = [
    filters.family && [`משפחת ${filters.family}`, { family: null, wide: null }], filters.set && [`${TREASURY_SETS_2029.find((t) => t.key === filters.set).title} יחד`, { set: null, meet: null, important: null, wide: null }],
    filters.topic && [TREASURY_TOPICS_2029.find((t) => t.key === filters.topic).title, { topic: null }], card && [card.short, { card: null }],
    filters.number != null && [`המספר ${filters.number}`, { number: null }], filters.q && [`"${filters.q}"`, { q: null }],
    filters.year && [filters.year === "none" ? "בלי תאריך" : filters.year, { year: null }], filters.kind && [TREASURY_KINDS_2029.find((k) => k.key === filters.kind).title, { kind: null }],
    filters.gallery && [state.docs.flatMap((d) => d.galleries).find((g) => g.wp === filters.gallery)?.name || "גלריה", { gallery: null }],
    (filters.from || filters.to) && ["טווח תאריכים", { from: null, to: null }], filters.important && view === "treasury" && ["רק הנבחרים", { important: null }],
    filters.primary && ["רק כמספר ראשי", { primary: null }],
  ].filter(Boolean);
  const sheet = <button type="button" className="r29-btn is-quiet" aria-haspopup="dialog" onClick={openFilters}>סינון מתקדם{advanced > 0 && <b>{advanced}</b>}</button>;
  // בנהר המספרים עומדים כבר תחת הכתרים, ולכן שם נשארת רק הבחירה איך הם מצטרפים
  const chosen = (modes || chips.length > 0 || view !== "river") && (
    <div className="tp29-chosen">
      {view !== "river" && nums.map((n) => <button key={n} type="button" className="tp29-num" onClick={() => setNums(nums.filter((one) => one !== n), filters.mode)} aria-label={`הסרת ${n} מהצירוף`}><span className="r29-medal" data-long={n > 999 || undefined}><span dir="ltr">{n}</span></span><i aria-hidden="true">×</i></button>)}
      {modes && (
        <div className="tr29-views" role="group" aria-label="איך המספרים מצטרפים">
          <button type="button" aria-pressed={filters.mode === "or"} onClick={() => change({ mode: null })}>לפחות אחד<small>{modes.or}</small></button>
          <button type="button" aria-pressed={filters.mode === "and"} onClick={() => change({ mode: "and" })}>כולם באותה תמונה<small>{modes.and}</small></button>
        </div>
      )}
      {chips.map(([name, patch]) => <button key={name} type="button" className="tp29-chip" onClick={() => change(patch)} aria-label={`הסרת הסינון ${name}`}>{name}<i aria-hidden="true">×</i></button>)}
    </div>
  );
  const items = result.items, combined = nums.length > 0;
  const suits = topics.filter((one) => (state.cards.find((c) => c.slug === one.slug)?.numbers || []).some((n) => nums.includes(n)));
  const empty = <p className="r29-status tr29-status">{combined && nums.length > 1 && filters.mode === "and" ? <>אין תמונה שבה רשומים כל המספרים יחד. <button type="button" className="r29-btn" onClick={() => change({ mode: null })}>להציג תמונות עם לפחות אחד</button></> : "אין תיעוד שמתאים לכל הבחירות יחד. אפשר להסיר אחת מהן."}</p>;
  const next = picked && items.length > 0 && (
    <div className="tp29-next" role="group" aria-label="מה עושים עם הבחירה">
      {view !== "river" && flows && <Link className="r29-btn is-gold" to={hrefFor({ view: "river", doc: null, at: null })} state={TO_TOP}>{combined ? `נהר ${and(nums)}` : "לנהר של הבחירה"}</Link>}
      {(card || (TREASURY_SHOWS_CANDIDATES_2029 && (combined || filters.family || filters.set))) && <Link className="r29-btn" to={hrefFor({ view: "topic", doc: null, at: null })} state={TO_TOP}>{card ? "כשער של הטופיק" : `${and(combined ? nums : roots)} כטופיק`}</Link>}
      {view === "river" && <Link className="r29-btn is-quiet" to={hrefFor({ view: "years", important: null, doc: null })} state={TO_TOP}>חזרה לאוצר</Link>}
      {view === "treasury" && suits[0] && <Link className="r29-btn is-quiet" to={hrefFor({ card: suits[0].slug, view: "topic" }, true)} state={TO_TOP}>טופיק קיים: {topicShortName2029(suits[0].title)}</Link>}
    </div>
  );

  // בזרם הקישורים עומדים אחרי הספר, כדי שהתמונה תישאר גבוה במסך; בנהר ובאוצר, שאין להם סוף קרוב, הם למעלה
  // מזהה חזרה משלהם: אותה כתובת מופיעה גם בשערים שלמטה, והחזרה צריכה לדעת מאיזה מהם יצאו
  const onward = (
    <nav className="tp29-on" aria-label="אל הטופיקים ואל עץ האחד">
      <Link data-world-return-control="onward-topics" to={hrefFor({ view: "topic" }, true)} state={TO_TOP} aria-current={view === "topic" && !picked ? "page" : undefined}>הטופיקים</Link>
      {roots.length ? roots.map((n) => <Link key={n} data-world-return-control={`onward-${n}`} to={numberWorldHref({ value: n, kind: "findings" })}><bdi>{n}</bdi> בעץ האחד</Link>) : <Link data-world-return-control="onward-tree" to="/world">עץ האחד</Link>}
    </nav>
  );

  // דף טופיק חי: עומד לבדו, כמו שיעמוד בכתובת של הטופיק. החדרים נשארים בסופו.
  if (view === "topic" && card && filters.page) return (
    <div className="tp29" data-room="topic-page">
      {openDoc ? stage.render(openDoc, null) : <Suspense fallback={<WaitingLine className="r29-status tr29-status" data-world-return-pending="treasury">פותח את הטופיק</WaitingLine>}>
        <TopicLive key={filters.card} slug={filters.card} filters={filters} at={place.at} hrefFor={hrefFor} change={change} stage={stage} /></Suspense>}
      <nav className="tp29-rooms" aria-label="שלוש התצוגות של התיעודים">{rooms.map((room) => <Link key={room.key} to={room.to}><b>{room.name}</b><small>{room.what}</small></Link>)}</nav>
      {onward}
    </div>
  );

  return (
    <div className="tp29" data-room={view}>
      <h2 className="tp29-name">{view === "stream" ? "זרם המציאות" : title}</h2>
      <nav className="tp29-rooms" aria-label="שלוש התצוגות של התיעודים">
        {rooms.map((room) => <Link key={room.key} to={room.to} aria-current={room.key === view ? "page" : undefined}><b>{room.name}</b><small>{room.what}</small></Link>)}
      </nav>
      {view !== "stream" && onward}

      {view === "stream" && (
        <>
          <div className="tr29-bar">
            <div className="tr29-views" role="group" aria-label="מה רואים בזרם">
              <button type="button" aria-pressed={!filters.important} onClick={() => change({ important: null })}>החדש ביותר</button>
              <button type="button" aria-pressed={filters.important} onClick={() => change({ important: true })}>הנבחרים</button>
            </div>
            <button data-action-id="stream.book" type="button" className="r29-btn is-quiet" aria-pressed={filters.layout === "book"} onClick={() => change({ layout: filters.layout === "book" ? null : "book" })}>{filters.layout === "book" ? "כזרם" : "כספר"}</button>
            {sheet}
          </div>
          {picked && filters.layout !== "book" && !openDoc && <div className="tp29-facts"><h3>{title}</h3><p><b dir="ltr">{items.length}</b> תיעודים</p>{roots[0] && <Link to={`/timeline?number=${roots[0]}`}>ציר ההתגלות של <bdi>{roots[0]}</bdi></Link>}</div>}
          {(combined || chips.length > 0) && chosen}
          {openDoc ? stage.render(openDoc, null) : items.length ? filters.layout !== "book" ? <Suspense fallback={<WaitingLine className="r29-status tr29-status" data-world-return-pending="treasury">פותח את הזרם</WaitingLine>}>
            <Events items={items} family={result.family} sets={result.sets} state={state} filters={filters} picked={picked} lens={filters.important ? "chosen" : "new"} stage={stage} years={years()} asked={roots} hrefFor={hrefFor} /></Suspense> : <Suspense fallback={<WaitingLine className="r29-status tr29-status" data-world-return-pending="treasury">פותח את הספר</WaitingLine>}>
            <Book key={JSON.stringify(filters)} items={items} family={result.family} sets={result.sets} state={state} at={place.at} lens={filters.important ? "chosen" : "new"} stage={stage} hrefFor={hrefFor} change={change} /></Suspense> : empty}
          {picked && next}
          {onward}
        </>
      )}

      {view === "treasury" && (
        <>
          <form className="tp29-search" role="search" onSubmit={search}>
            <input className="r29-input" type="search" inputMode="search" enterKeyHint="search" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="מספר, כמה מספרים או מילה" aria-label="חיפוש באוצר: מספר, כמה מספרים כמו 36 360, או מילה" />
            <button type="submit" className="r29-btn is-gold">{nums.length ? "הוספה" : "חיפוש"}</button>
            {sheet}
          </form>
          {(combined || chips.length > 0) ? chosen : <nav className="tr29-gates" aria-label="להתחיל ממספר או מטופיק">{gates}</nav>}
          {near.length > 0 && <p className="tp29-near"><span>מופיעים איתם</span>{near.map(({ value, count: times }) => <button key={value} type="button" onClick={() => setNums([...nums, value], "and")} aria-label={`הוספת ${value} לצירוף, ${times} תמונות`}><bdi>{value}</bdi><small>{times}</small></button>)}</p>}
          {next}
          <div className="tp29-facts">
            <p><b dir="ltr">{items.length}</b> תיעודים</p>
            <div className="tr29-views" role="group" aria-label="צורת התצוגה">
              <button type="button" aria-pressed={filters.layout !== "compact"} onClick={() => change({ layout: null })}>תמונה ורישום מלא</button>
              <button type="button" aria-pressed={filters.layout === "compact"} onClick={() => change({ layout: "compact" })}>קיר תמונות</button>
            </div>
          </div>
          {openDoc && !items.includes(openDoc) && stage.render(openDoc, null)}
          {!items.length ? empty : filters.layout === "compact" ? wall : <Rows items={items} family={result.family} sets={result.sets} stage={stage} />}
        </>
      )}

      {view === "river" && (
        <>
          <nav className="tr29-gates" aria-label="לבחור נהר">{gates}</nav>
          <div className="tp29-facts">
            <h3>{title}</h3><p><b dir="ltr">{items.length}</b> תחנות{!treasuryRiverAccepted2029(river) && <span>{river?.candidate ? "נהר מועמד לאישור" : "נהר מוצע, לא נשמר"}</span>}</p>
            <div className="tr29-views" role="group" aria-label="מה רואים בנהר">
              <button type="button" aria-pressed={!filters.important} onClick={() => change({ important: null })}>הכול</button>
              <button type="button" aria-pressed={filters.important} onClick={() => change({ important: true })}>הנבחרים</button>
            </div>
            {sheet}
          </div>
          {within}
          {combined && chosen}
          {openDoc && !items.includes(openDoc) && stage.render(openDoc, null)}
          {!items.length ? empty : <Suspense fallback={<WaitingLine className="r29-status tr29-status" data-world-return-pending="treasury">פותח את הנהר</WaitingLine>}>
            <Journey items={items} family={result.family} sets={result.sets} chosen={filters.important} stage={stage} records={records} end={next}
              label={String(filters.family || nums[0] || TREASURY_TOPICS_2029.find((t) => t.key === filters.topic)?.title || card?.value || card?.short || filters.number || treasuryYears2029(items)[0].year || "")} /></Suspense>}
        </>
      )}

      {view === "topic" && (picked ? openDoc ? stage.render(openDoc, null) : items.length ? <Suspense fallback={<WaitingLine className="r29-status tr29-status" data-world-return-pending="treasury">פותח את השער</WaitingLine>}>
        <TopicGate items={items} nums={combined ? nums : roots} sets={result.sets} state={state} slug={filters.card} title={title} hrefFor={hrefFor} stage={stage} /></Suspense> : empty
        : <nav className="tr29-gates" aria-label="לבחור נושא">{medal && gates}</nav>)}
    </div>
  );
}
