import React, { useEffect, useMemo, useState } from "react";
import { compareElsPhraseFront, preferredElsReading, elsReadingChoices, joinElsDiscovery, filterElsJointRows, sortElsJointRows, countElsJointRows, prepareElsReadingAddition } from "../../lib/research/elsJointDiscovery.js";
import { elsLexiconWindowKey, prepareElsLexiconAdditions } from "../../lib/research/elsLexiconResearch.js";
import "./elsJointDiscovery2029.css";
import { assessElsResearch, compareElsResearchRows } from "../../lib/research/elsResearchAssessment.js";
import { compatibleElsDiscoveryRuns } from "../../lib/research/elsDiscoveryStructureSources.js";

// The joint list of the matrix discovery and the Fable reading (ZURIEL 18.11.2026). Presentation only: rows come from
// joinElsDiscovery over results that already exist; adding goes through the engine's findings update, which verifies again.
const PAGE = 20;
const KINDS = [["els", "ELS בלבד"], ["rare", "ELS עם ציפייה נמוכה (E<1)"], ["source", "רצפי מקור"], ["all", "הכול"]];
const SOURCES = [["all", "כל המקורות"], ["engine", "מנוע"], ["fable", "Fable"], ["both", "שניהם"]];
const SORTS = [["language", "איכות לשונית"], ["recommended", "מומלץ לבדיקה"], ["axis", "קרבה לציר"], ["rare", "נדירות (E)"], ["length", "אורך"]];
const chance = E => E === null ? null : E < 0.001 ? E.toExponential(1) : E < 10 ? E.toPrecision(2) : Math.round(E).toString();

function describe(row) {
  const dir = row.dir < 0 ? "לאחור" : "קדימה";
  const where = row.distance === null ? "" : row.distance === 0 ? " · חוצה את הציר" : row.distance === 1 ? " · צמוד לציר" : ` · ${row.distance} תאים מהציר`;
  return `${row.kind === "source" ? "טקסט רגיל · " : ""}דילוג ${row.skip} · ${dir}${where}`;
}

/**
 * The container: state = the engine state, runs = the discovery panel's completed runs ({ words, language }: { key, mode, data }),
 * projection = the Fable reading projection, onFindingsChange = the host's findings update, onShow = focus a Fable finding on the matrix.
 */
export default function ElsJointDiscovery2029({ state, runs = {}, projection = null, busy = false, hideForwardSource, color, onFindingsChange, onShow, selectedKey, onFocusEngine, allResults = null, readingLinks, onLinkedItem }) {
  const [notice, setNotice] = useState("");
  const [selections, setSelections] = useState(null);
  const choose = (row,label) => {
    const options = row.engine.data.readingOptions;
    setSelections(prev => ({options, labels: {...(prev?.options===options ? prev.labels : {}),[row.key]:label}}));
  };
  const key = elsLexiconWindowKey(state);
  const all = Object.values(runs || {}).filter(run => run?.data);
  const fresh = compatibleElsDiscoveryRuns(state, runs).map(source => source.run);
  const axis = state?.axis && state.term ? { term: state.term, skip: state.axis.skip, dir: state.axis.direction === "back" ? -1 : 1, start: state.axis.start } : null;
  const axisKey = axis ? `${axis.term}:${axis.skip}:${axis.dir}:${axis.start}` : "";
  const corpusId = state?.verification?.corpus_id ?? null;
  const acquired = useMemo(() => joinElsDiscovery({ runs: fresh, projection, axis, width: state?.geometry?.S ?? axis?.skip ?? null, scope: state?.scope, corpusId }),
    [runs, key, projection, axisKey, state?.geometry?.S, state?.scope, corpusId, hideForwardSource]);
  const isAdded = row => {
    const finding = state?.findings?.find(f => f.t === row.term);
    // The same exact occurrence: the engine's occurrence_id when the hit carries one, else the hitId inside this matrix's corpus.
    return row.corpusId === corpusId && [...(finding?.hits || []), ...(finding?.sourceHits || [])].some(hit =>
      (typeof hit.occurrence_id === "string" ? hit.occurrence_id === row.occurrenceId : hit.hitId === row.hitId) && hit.selected && (row.kind === "source" || hit.verified));
  };
  const rows = acquired.filter(row => !(hideForwardSource && row.skip === 1 && row.dir === 1))
    .map(row => {
      const options=row.engine?.data.readingOptions;
      const selected=options && selections?.options===options && selections.labels[row.key];
      const displayLabel=selected || (options && preferredElsReading(row.engine.item,options)) || row.label;
      return {...row,displayLabel,verified:row.verified || isAdded(row)};
    });
  const assessment = assessElsResearch({ contextKey: key, runs: fresh, rows: acquired, isVerified: row => row.verified || isAdded(row) });
  const add = row => {
    if (busy) { setNotice("התוספת הקודמת עדיין באימות. המתינו לסיומה ואז הוסיפו את הבאה."); return; }
    // An occurrence of another corpus is not on this matrix (its hitId here would be a different occurrence).
    const prepared = row.corpusId !== corpusId ? { error: "stale" } : row.engine ? prepareElsLexiconAdditions(state, row.engine.data, [row.engine.item], color) : prepareElsReadingAddition(state, row.fable, color);
    if (prepared.error) {
      setNotice(prepared.error === "limit" ? "במטריצה כבר 24 מילים, וזו התקרה. הסירו מילה מרשימת הממצאים ואז הוסיפו."
        : prepared.error === "outside" ? "אפשר להוסיף רק ממצא שכולו בחלון התצוגה. הזיזו את המטריצה אליו או הגדילו את החלון."
        : "הגילוי אינו מתאר עוד את המטריצה שעל המסך. הפעילו סריקה חדשה ואז הוסיפו.");
      return;
    }
    onFindingsChange?.(prepared.findings); setNotice(`${row.displayLabel || row.label} נשלח לאימות במנוע. מה שכבר מסומן במטריצה נשאר; רק מה שיאומת יתווסף.`);
  };
  return <ElsJointDiscoveryList assessment={assessment} rows={rows} current={all.every(run => run.key === key)} busy={busy} isAdded={isAdded} onAdd={add} notice={notice}
    onFocusEngine={onFocusEngine} allResults={allResults} readingLinks={readingLinks} onLinkedItem={onLinkedItem} choose={choose}
    onShow={onShow ? row => onShow(row.fable.key) : null} selectedKey={selectedKey} hasDiscovery={fresh.length > 0} hasReading={!!projection?.findings?.length} />;
}

export function ElsJointDiscoveryList({ assessment = null, rows = [], current = true, busy = false, isAdded, onAdd, onShow, selectedKey, notice = "", hasDiscovery = false, hasReading = false, onFocusEngine, allResults, readingLinks, onLinkedItem, choose }) {
  const [kind, setKind] = useState("els"), [source, setSource] = useState("all"), [sort, setSort] = useState("rare"), [page, setPage] = useState(0);
  const [minLength, setMinLength] = useState(0), [verification, setVerification] = useState("all");
  const resetFilters = () => { setMinLength(0); setVerification("all"); setKind("all"); setSource("all"); setPage(0); };
  const ranked = rows.some(row => row.engine?.item.quality);
  const experimental = rows.some(row => row.engine?.data.readingOptions && row.engine.data.plan?.clean===false);
  useEffect(() => {
    if (allResults) resetFilters();
    setSort(ranked ? "language" : "rare");
  }, [allResults,ranked,experimental]);
  useEffect(() => { setPage(0); }, [rows[0]?.key]);
  const counts = useMemo(() => countElsJointRows(rows), [rows]);
  const shown = useMemo(() => {
    const filtered = filterElsJointRows(rows, { kind, source }).filter(row => row.term.length >= minLength
      && (verification === "all" || (verification === "verified" ? row.verified : !row.verified)));
    if (sort==="phrases" && experimental) return compareElsPhraseFront(filtered);
    return sort === "recommended" ? filtered.sort(compareElsResearchRows) : sortElsJointRows(filtered, sort);
  }, [rows, kind, source, sort, minLength, verification, experimental]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE)), at = Math.min(page, pages - 1);
  const slice = shown.slice(at * PAGE, at * PAGE + PAGE);
  const pick = setter => value => { setter(value); setPage(0); };
  const hasResults = hasDiscovery || hasReading || rows.length > 0;
  const filters = <>
      <label className="els29-joint-sort">אורך מינימלי להצגה<select aria-label="אורך מינימלי להצגה" value={minLength} onChange={event => pick(setMinLength)(Number(event.target.value))}>
        <option value={0}>כל האורכים</option>{[3,5,7,10,12,16].map(n => <option key={n} value={n}>{n} אותיות ומעלה</option>)}
      </select></label>
      <label className="els29-joint-sort">מצב אימות<select aria-label="מצב אימות הממצאים" value={verification} onChange={event => pick(setVerification)(event.target.value)}>
        <option value="all">הכול</option><option value="verified">מאומתים</option><option value="pending">ממתינים לאימות</option>
      </select></label>
      <p>מוצגים {shown.length} מתוך {rows.length}; {rows.length - shown.length} מוסתרים בסינון. האורך נספר באותיות, ללא רווחים; הוא אינו ציון איכות.</p>
      <button type="button" onClick={resetFilters}>נקה סינון</button>
      <label className="els29-joint-sort">סוג תוצאות <select aria-label="סוג התוצאות" value={kind} onChange={event => pick(setKind)(event.target.value)}>
        {KINDS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <div className="els29-joint-filters" role="group" aria-label="סינון לפי מקור">
        {SOURCES.map(([id, label]) => <button key={id} type="button" aria-pressed={source === id} data-joint-source={id} onClick={() => pick(setSource)(id)}>
          {label}{id === "all" ? "" : ` · ${counts[id]}`}</button>)}
      </div>
      <label className="els29-joint-sort">מיון <select aria-label="מיון הרשימה המשותפת" value={sort} onChange={event => pick(setSort)(event.target.value)}>
        {experimental && <option value="phrases">שלמות וקרבה · ניסיוני</option>}
        {SORTS.filter(([id])=>ranked || id!=="language").map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
    </>;
  return <section className="els29-joint-discovery" aria-label="רשימת הממצאים המשותפת">
    <h3>{allResults ? "ממצאים בסריקה" : "ממצאים · רשימה משותפת"} {hasResults ? <small>{shown.length}{shown.length !== rows.length ? ` מתוך ${rows.length}` : ""}</small> : null}</h3>
    {assessment && hasResults ? <p aria-label="סיכום ממצאים">
      {allResults ? `${assessment.counts.verified} מאומתים · ${assessment.counts.awaitingVerification} מועמדים`
        : `נאספו ${assessment.counts.collected} · מאומתים ${assessment.counts.verified} · ממתינים לאימות ${assessment.counts.awaitingVerification} · מוסתרים בסינון ${assessment.counts.collected - shown.length}`}
      {assessment.partial ? " · כיסוי חלקי של אפשרויות החיפוש" : ""}
    </p> : null}
    {sort === "language" && <p>סדר בדיקה לפי הלשון, שכיחות המילים והקרבה לציר. הצטלבות היא קשר גאומטרי. רצף מקור בדילוג 1 אינו עדות עצמאית. E מחושב בנפרד ואינו מתקן לריבוי החיפושים.</p>}
    {sort==="phrases" && experimental && <p>השוואה בקבוצה זו בלבד. עדיפות לקריאות מתועדות בין 12 הראשונים, תוך שמירה על רצפים ארוכים ועל הקרבה לציר.</p>}
    {sort === "recommended" && !allResults ? <p>מומלץ לבדיקה: מופעים מאומתים החוצים את הציר, אחריהם יתר המאומתים ואז מועמדים. בתוך כל קבוצה: קרבה ואורך. זה סדר עבודה, לא ציון משמעות או מובהקות.</p> : null}
    {rows.length ? allResults ? <details className="els29-joint-quick-filters">
      <summary>סינון ומיון</summary>{filters}</details> : filters : null}
    {hasResults && !shown.length ? <p>אין ממצאים להצגה בסינון הנוכחי.</p> : null}
    {current && !hasResults ? <p>הריצו סריקת גילוי כדי לראות כאן את הממצאים.</p> : null}
    {!current ? <p role="note">תוצאות מחלון קודם הוסתרו. אפשר לסרוק את החלון הנוכחי.</p> : null}
    {notice ? <p role="status">{notice}</p> : null}
    {slice.length ? <ul>{slice.map(row => {
      const added = isAdded?.(row) === true, fableOnly = !row.engine;
      const canAdd = !added && !busy && (row.engine || row.fable?.visibility === "full");
      const label=row.displayLabel || row.label;
      const addLabel = row.fable ? `הוסף למטריצה: ${label}` : `בדוק והוסף ${label}`;
      return <li key={row.key} data-joint-row={row.key} data-joint-source={row.source} data-lexicon-hit={row.engine?.item.hitId}
        data-selected={selectedKey && row.fable?.key === selectedKey ? "true" : undefined}>
        <div className="els29-joint-copy">
          <ReadingTitle row={row} links={readingLinks} open={onLinkedItem} busy={busy} choose={choose} />
          {row.label !== row.term ? <small>רצף האותיות: <bdi>{row.term}</bdi></small> : null}
          <small>{row.term.length} אותיות · {describe(row)} · התחלה <bdi>{row.start}</bdi></small>
          {row.engine?.item.language ? <details><summary>האותיות והחלוקה המוצעת</summary>
            <p>האותיות ברצף: <bdi>{row.term}</bdi>. האימות בודק את האותיות ואת מיקומן. הרווחים הם הצעת קריאה.</p>
            <LanguageEvidence item={row.engine.item} options={row.engine.data.readingOptions} />
          </details> : null}
          <span className="els29-joint-chips">
            {row.engine ? <span className="is-engine">מנוע</span> : null}
            {row.fable ? <span className="is-fable">Fable</span> : null}
            <span className={row.verified ? "is-verified" : "is-candidate"}>{row.verified ? "מאומת במנוע" : "מועמד · ייבדק בהוספה"}</span>
            {row.E !== null ? <span className={row.E < 1 ? "is-rare" : "is-chance"} title="מספר המופעים הצפוי במקרה באותו דילוג בכל התורה">E {chance(row.E)}</span> : null}
          </span>
        </div>
        <div className="els29-joint-actions">
          {added && row.engine && onFocusEngine ? <button type="button" disabled={busy} aria-label={`הצג במטריצה: ${label}`}
            onClick={() => onFocusEngine(row.engine.item)}>הצג במטריצה</button>
          : row.fable && onShow ? <button type="button" disabled={row.fable.visibility === "outside" || row.fable.visibility === "mismatch"} aria-pressed={selectedKey === row.fable.key}
            aria-label={`הצג במטריצה: ${label}`} onClick={() => onShow(row)}>{row.fable.visibility === "outside" ? "מחוץ לחלון" : "הצג"}</button> : null}
          {allResults && added && onFocusEngine ? null : <button type="button" className="is-primary" disabled={!canAdd} aria-label={added ? `${label} כבר במטריצה` : addLabel}
            title={fableOnly && row.fable?.visibility !== "full" ? "אפשר להוסיף רק ממצא שכולו בחלון התצוגה" : undefined} onClick={() => onAdd?.(row)}>{added ? "במטריצה" : "הוסף"}</button>}
        </div>
      </li>;
    })}</ul> : null}
    {shown.length > PAGE ? <nav aria-label="עמודי הרשימה המשותפת"><button type="button" disabled={at === 0} onClick={() => setPage(at - 1)}>הקודם</button>
      <span>עמוד {at + 1} מתוך {pages}</span><button type="button" disabled={at + 1 >= pages} onClick={() => setPage(at + 1)}>הבא</button></nav> : null}
    {rows.length ? <p className="els29-joint-legend">מאומת: האותיות נמצאות במקום שנטען והמנוע הקנוני אישר. מועמד מהגילוי נבדק במנוע כשמוסיפים אותו. E הוא מספר המופעים הצפוי במקרה באותו דילוג בכל התורה; E קטן מ־1 אינו משמעות.</p> : null}
  </section>;
}


function ReadingTitle({row,links,open,busy,choose}) {
  const item=row.engine?.item, options=row.engine?.data?.readingOptions;
  const choices=elsReadingChoices(item,options);
  const chosen=row.displayLabel || row.label;
  const connected=options && links?.get(item.term+":"+item.hitId);
  return <>
    <strong><bdi>{chosen}</bdi></strong>
    {choices.length>0 && <details>
      <summary style={{minHeight:44,display:"flex",alignItems:"center",cursor:"pointer"}}>▸ קריאות נוספות · {choices.length}</summary>
      <p>אותן אותיות באותם תאים. הבחירה משנה רק את התצוגה ברשימה.</p>
      {[[row.label,"קריאת המנוע"],...choices].map(([label,reason])=>
        <div key={label}><button type="button" aria-pressed={label===chosen}
          onClick={()=>choose(row,label)}>{label}</button> <small>{reason}</small></div>)}
    </details>}
    {connected?.map(({extended,label,item:target,ref})=><div key={target.term+":"+target.hitId}>
      <button type="button" disabled={busy} onClick={()=>open(target)}>
        {extended?"לביטוי המורחב":"לממצא הקצר"} · <bdi>{label}</bdi>
      </button>
      <small>תחילת המופע <bdi>{target.start}</bdi> · הביטוי מופיע גם ב{ref}</small>
    </div>)}
  </>;
}

function LanguageEvidence({item,options}) {
  const {quality,language,term}=item;
  if(!quality)return null;
  const alternatives=options && item.skip>1 ? [] : Array.from(term,(_,i)=>i).filter(i=>i>0 && (language.splits & (1<<i)) && i!==language.tokens[0].letters.length);
  const finalWord=word=>word.slice(0,-1)+({כ:"ך",מ:"ם",נ:"ן",פ:"ף",צ:"ץ"}[word.at(-1)]||word.at(-1));
  return <>
    <p>עדיפות {quality.score} · לשון ואורך {quality.lexical} · נדירות מילונית {quality.rarity} · קרבה {quality.proximity} · מפגשים {quality.score-quality.lexical-quality.rarity-quality.proximity}</p>
    <p>{quality.exact} מתוך {language.tokens.length} מילים בכתיב המילון. {item.lexiconSources.includes("canonical_tanakh_words")?"לשון התנ״ך. ":""}{item.lexiconSources.includes("maftech_core_snapshot")?"מילון הליבה.":""}</p>
    {language.tokens.map((t,i)=><p key={i}>{finalWord(t.letters)}{t.baseTerm && t.baseTerm!==t.letters ? " · בסיס אפשרי "+finalWord(t.baseTerm):""}{t.root?" · שורש משוער "+[...t.root].join("־"):""}{t.relation==="mater-omission"?" · כתיב מלא או חסר":""}</p>)}
    {alternatives.map(i=><p key={i}>חלוקה אפשרית נוספת · {finalWord(term.slice(0,i))} {finalWord(term.slice(i))}</p>)}
    {quality.axisAt!=null && <p>מפגש עם הציר באות {quality.axisAt}</p>}
    {quality.sourceAt!=null && <p>מפגש עם תחילת רצף מקור אפשרי באות {quality.sourceAt}</p>}
  </>;
}
