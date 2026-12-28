import WaitingLine from "../WaitingLine.jsx";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { fetchZviApprovedFindingsPage, fetchZviReviewedFindingsPage } from "../../lib/research/worldZviApprovedFindings2029.js";
import ZviFindingCards2029 from "./ZviFindingCards2029.jsx";
import { renderFindingCardDate } from "./ContentCardDate2029.jsx";
import "./WorldZviApprovedFindings2029.css";

// Each list has its own cursor, retry state and explicit visitor action.
function useFindingPages(fetchPage, autoOpen = false) {
  const [state, setState] = useState({ opened: false, loading: false, rows: [], cursor: null, hasMore: false, error: false, omittedUnavailable: false, omittedForReview: false });
  const pending = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  async function load() {
    if (pending.current) return;
    pending.current = true;
    const cursor = state.cursor;
    setState((previous) => ({ ...previous, opened: true, loading: true, error: false }));
    try {
      const page = await fetchPage({ client: getPublicResearchClient(), cursor });
      if (!mounted.current) return;
      setState((previous) => {
        const known = new Set(previous.rows.map((row) => row.id));
        return { ...previous, loading: false, rows: [...previous.rows, ...page.rows.filter((row) => !known.has(row.id))],
          cursor: page.nextCursor, hasMore: page.hasMore, error: false,
          omittedUnavailable: previous.omittedUnavailable || page.omittedUnavailable,
          omittedForReview: previous.omittedForReview || page.omittedForReview };
      });
    } catch {
      if (mounted.current) setState((previous) => ({ ...previous, loading: false, error: true }));
    } finally {
      pending.current = false;
    }
  }

  // The parent remounts this bounded reader when the debounced query changes.
  // A visitor's text search opens only this reader, never the other list.
  useEffect(() => { if (autoOpen) void load(); }, [autoOpen]);

  return { state, load };
}

function FindingList({ state, load, returnTo, initialLabel, moreLabel, loadingLabel, groupExactWording = false, emptyLabel = "לא נמצאו ממצאים ציבוריים מאושרים במקורות אלו." }) {
  return <>
    {!state.opened ? <button className="sod29-action zvi-research__button" type="button" onClick={load}>{initialLabel}</button> : null}
    {state.loading ? <WaitingLine className="zvi-research__status">{loadingLabel}</WaitingLine> : null}
    {state.error ? <p className="zvi-research__status" role="status">הממצאים אינם זמינים כרגע. אפשר לנסות שוב.</p> : null}
    {state.omittedUnavailable ? <p className="zvi-research__status">חלק מהחומר או מקורותיו אינם זמינים בתצוגה הציבורית.</p> : null}
    {state.omittedForReview ? <p className="zvi-research__status">חלק מהחומר ממתין לעיון.</p> : null}
    {state.opened && !state.loading && !state.error && !state.rows.length && !state.hasMore && !state.omittedUnavailable && !state.omittedForReview
      ? <p className="zvi-research__status">{emptyLabel}</p> : null}
    {state.rows.length ? <ZviFindingCards2029 rows={state.rows} returnTo={returnTo} groupExactWording={groupExactWording}
      renderDate={returnTo.split(/[?#]/, 1)[0] === "/world" ? renderFindingCardDate : undefined} /> : null}
    {state.opened && !state.loading && (state.hasMore || state.error)
      ? <button className="sod29-action zvi-research__button" type="button" onClick={load}>{state.error ? "נסה שוב" : moreLabel}</button> : null}
  </>;
}

// Opening one list does not trigger the other or create a graph relation.
export default function WorldZviApprovedFindings2029({ scope = "zvi", query = "", autoOpen = false, contributorId = null, compact = false, tier = "" }) {
  const location = useLocation();
  const allSources = scope === "all";
  const numericQuery = /^(0|[1-9]\d*)$/.test(query) && Number.isSafeInteger(Number(query)) ? Number(query) : null;
  const textQuery = numericQuery == null ? query.trim().replace(/\s+/g, " ") : "";
  const publicReader = useCallback(async (options) => {
    const { fetchWorldPublicFindingsPage } = await import("../../lib/research/worldPublicFindingReader.js");
    return fetchWorldPublicFindingsPage({ ...options,
    cursor: options.cursor || (tier === "candidate" ? { phase: "candidate", start: true,
      scope: JSON.stringify([numericQuery, textQuery, null, contributorId]) } : null),
    value: numericQuery, query: textQuery, contributorId, pageSize: compact ? 4 : 25, groupByExactText: true });
  }, [textQuery, numericQuery, contributorId, compact, tier]);
  const main = useFindingPages(allSources ? publicReader : fetchZviApprovedFindingsPage, allSources && autoOpen);
  const reviewed = useFindingPages(fetchZviReviewedFindingsPage);
  const unassigned = useFindingPages(options => fetchZviApprovedFindingsPage({ ...options, withoutTopic: true }));
  const shownClaims = new Set(main.state.rows.map(row => row.zviCluster || row.id));
  const reviewedRows = reviewed.state.rows.filter(row => !shownClaims.has(row.zviCluster || row.id));
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  return <section className="zvi-research" aria-label={allSources ? "ממצאים בכל המקורות" : "ממצאים הקשורים למקורות צבי"} dir="rtl">
    {compact ? <h3 className="zvi-research__title">ממצאים מתוך המקורות</h3> : <header className="zvi-research__header">
      <h3 className="zvi-research__title">{allSources ? (tier === "candidate" ? "ממצאים שטרם אומתו" : "ממצאים מכל המקורות") : "ממצאים הקשורים למקורות צבי"}</h3>
      {query ? <p className="zvi-research__coverage">{numericQuery == null ? "חיפוש בטקסט" : "חיפוש לפי מספר שמור"} · {query}</p> : null}
      {!allSources ? <a className="zvi-research__action" href="#zvi-reviewed-research">לחומר נוסף שנבדק ↓</a> : null}
    </header>}
    <FindingList {...main} returnTo={returnTo} initialLabel={allSources ? "פתיחת קטעים" : "הצגת הממצאים המאושרים"} moreLabel="עוד ממצאים" loadingLabel="טוען ממצאים…" groupExactWording={allSources} />
    {!allSources ? <details className="zvi-research__note">
      <summary>ממצאים ללא נושא ציבורי מקושר</summary>
      <FindingList {...unassigned} returnTo={returnTo} initialLabel="פתח את הממצאים ללא נושא" moreLabel="בדוק את העמוד הבא"
        loadingLabel="בודק את קשרי הנושאים…" emptyLabel="לא נמצאו ממצאים מתאימים בחלון שנקרא." />
    </details> : null}
    {!allSources ? <section id="zvi-reviewed-research" className="zvi-research" aria-label="חומר נוסף שנבדק">
      <header className="zvi-research__header">
        <h3 className="zvi-research__title">חומר נוסף שנבדק</h3>
        <details><summary>מה נבדק?</summary>
          <p className="zvi-research__coverage">הפריטים נבדקו לצורך סיווג כתוכן מחקרי. אימות במנוע מופיע בנפרד. סקירת חומר נוסף עדיין נמשכת.</p>
        </details>
      </header>
      <FindingList {...reviewed} state={{ ...reviewed.state, rows: reviewedRows }} returnTo={returnTo} initialLabel="חומר נוסף שנבדק" moreLabel="עוד חומר שנבדק" loadingLabel="טוען חומר נוסף…" />
    </section> : null}
    {!compact ? <details><summary>כיסוי הממצאים והייחוס</summary>
      <p className="zvi-research__coverage">מוצג חומר ציבורי שסווג להצגה ומקורו זמין. מצב הבדיקה וייחוס הממצא מופיעים בכרטיס. ייחוס מחבר המקור נשמר בנפרד. התאמה למספר בחיפוש מציינת ערך שמור.</p>
    </details> : null}
  </section>;
}
