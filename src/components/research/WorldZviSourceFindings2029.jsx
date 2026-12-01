import React, { useEffect, useRef, useState } from "react";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { channelUpdateOccurrenceId } from "../../lib/research/worldContributorSourceLocator.js";
import { fetchZviSourceFindingsPage } from "../../lib/research/worldZviApprovedFindings2029.js";
import ZviFindingCards2029 from "./ZviFindingCards2029.jsx";
import { renderFindingCardDate } from "./ContentCardDate2029.jsx";

const initial = () => ({ opened: false, loading: false, rows: [], cursor: null, hasMore: false,
  error: false, omittedUnavailable: false, omittedForReview: false, lastPage: null });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// This is a source-scoped view of the existing public reader. It never creates
// a graph relation or infers a number from the finding, and loads only on click.
export default function WorldZviSourceFindings2029({ sourceRef, returnTo, onShowMap, scope = 'zvi', onFindingOpen,
  exactSourceReturn, autoOpen = false, batchKey = null, omitFinding = null }) {
  const allSources = scope === 'all';
  const occurrenceId = channelUpdateOccurrenceId(sourceRef);
  const publicSource = typeof sourceRef === 'string' && (/^(channel_updates|gallery_images):[0-9a-f-]{36}$/.test(sourceRef)
    && UUID.test(sourceRef.split(':')[1]) || /^posts:[1-9]\d*$/.test(sourceRef)) ? sourceRef : null;
  const exactSource = allSources ? publicSource : occurrenceId && sourceRef === `channel_updates:${occurrenceId}` ? sourceRef : null;
  const scoped = exactSource || (allSources && batchKey);
  const groupLabel = batchKey ? "האצווה" : "המקור";
  const [state, setState] = useState(initial);
  const generation = useRef(0);
  const pending = useRef(false);
  const loadRef = useRef(null);

  useEffect(() => {
    generation.current += 1;
    pending.current = false;
    setState(initial());
    if (autoOpen && scoped) void loadRef.current?.({ restart: true });
    return () => { generation.current += 1; };
  }, [scoped, allSources, autoOpen]);

  async function load(options = {}) {
    if (!scoped || pending.current) return;
    const restart = options?.restart === true;
    pending.current = true;
    const current = generation.current;
    const cursor = restart ? null : state.cursor;
    setState((previous) => ({ ...(restart ? initial() : previous), opened: true, loading: true, error: false }));
    try {
      const reader = allSources ? (await import('../../lib/research/worldPublicFindingReader.js')).fetchWorldPublicFindingsPage : fetchZviSourceFindingsPage;
      const page = await reader({ client: getPublicResearchClient(), sourceRef: exactSource, cursor,
        ...(allSources ? { pageSize: 8, batchKey } : {}) });
      if (current !== generation.current) return;
      if (!page || !Array.isArray(page.rows) || typeof page.hasMore !== "boolean"
        || (page.hasMore && !page.nextCursor)) throw new Error("invalid_source_page");
      const rows = page.rows.filter((row) => UUID.test(String(row?.id || ""))
        && (batchKey || row.sourceRef === exactSource) && row.findingHref === `/world?finding=${row.id}`);
      const pageIds = new Set();
      const pageRows = rows.filter((row) => {
        if (pageIds.has(row.id) || row.id === omitFinding) return false;
        pageIds.add(row.id);
        return true;
      });
      setState((previous) => {
        const known = new Set(previous.rows.map((row) => row.id));
        const additions = pageRows.filter((row) => {
          if (known.has(row.id)) return false;
          known.add(row.id);
          return true;
        });
        return { ...previous, loading: false, rows: [...previous.rows, ...additions],
          cursor: page.nextCursor, hasMore: page.hasMore, error: false,
          omittedUnavailable: previous.omittedUnavailable || page.omittedUnavailable,
          omittedForReview: previous.omittedForReview || page.omittedForReview || rows.length !== page.rows.length,
          lastPage: { ...page, rows: pageRows, omittedForReview: Boolean(page.omittedForReview || rows.length !== page.rows.length) } };
      });
    } catch {
      if (current === generation.current) setState((previous) => ({ ...previous, loading: false, error: true }));
    } finally {
      if (current === generation.current) pending.current = false;
    }
  }
  loadRef.current = load;

  if (!scoped) return null;
  return <section className="zvi-research" aria-label={batchKey ? "ממצאים באצווה" : "ממצאים במקור"} style={{ display: "grid", gap: 8, minWidth: 0 }}
    onClickCapture={allSources && onFindingOpen ? event => {
      const link=event.target.closest?.('a.zvi-research__excerpt');
      if(link && event.button===0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) onFindingOpen();
    } : undefined}>
    {allSources && !omitFinding ? <p>ממצאים המשויכים למקור הזה. שיוך למקור אינו כשלעצמו קשר מאומת לנושא; את מצב החישוב והקשרים רואים בפרטי הממצא.</p> : null}
    {!state.opened ? <button className="sod29-action" type="button" onClick={load}
      style={{ minHeight: 44 }}>ממצאים במקור</button> : null}
    {state.loading ? <span role="status">טוען ממצאים מתוך {groupLabel}…</span> : null}
    {state.error ? <span role="status">לא הצלחנו לטעון את הממצאים. אפשר לנסות שוב.</span> : null}
    {state.omittedUnavailable ? <span role="status">חלק מהחומר או מקורותיו אינם זמינים בתצוגה הציבורית.</span> : null}
    {state.omittedForReview ? <span role="status">חלק מהחומר ממתין לעיון.</span> : null}
    {state.opened && !state.loading && !state.error && !state.rows.length && !state.hasMore
      && !state.omittedUnavailable && !state.omittedForReview
      ? <span role="status">לא נמצאו ממצאים ציבוריים נוספים מתוך {groupLabel}.</span> : null}
    {state.rows.length ? <ZviFindingCards2029 rows={state.rows} returnTo={returnTo} exactSourceReturn={exactSourceReturn} showSource={Boolean(batchKey)} singleColumn
      renderDate={returnTo?.split(/[?#]/, 1)[0] === "/world" ? renderFindingCardDate : undefined} /> : null}
    {!state.loading && (state.lastPage?.rows.length || 0) > 0 && typeof onShowMap === "function" ? <button className="sod29-action" type="button"
      onClick={() => onShowMap({ sourceRef: exactSource, page: state.lastPage })} style={{ minHeight: 44 }}>
      הצג במפת העולם
    </button> : null}
    {state.opened && !state.loading && (state.hasMore || state.error)
      ? <button className="sod29-action" type="button" onClick={load} style={{ minHeight: 44 }}>
        {state.error ? "נסה שוב" : "עוד ממצאים מתוך " + groupLabel}
      </button> : null}
    {allSources && state.opened && !state.loading ? <button className="sod29-action" type="button" onClick={() => load({restart:true})}
      style={{ minHeight: 44 }}>בדיקה מחדש של הממצאים</button> : null}
  </section>;
}
