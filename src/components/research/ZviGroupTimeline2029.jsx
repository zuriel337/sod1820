import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { fetchGroupSourceArrivals } from "../../lib/research/worldGroupSource.js";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { GroupMessageText, GroupSourceBadge, GroupSourceMedia } from "./GroupSourceMeta2029.jsx";
import { readWorldChannelOccurrence } from "../../lib/research/worldChannelOccurrence2029.js";
import { worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";
import "./ZviGroupTimeline2029.css";

const PAGE = 40;
const ZVI = "tzvi-opoc";
const EMPTY = { loading: false, loadingMore: false, rows: [], oldest: null, hasMore: true, error: false };
const NO_RECENT = [];
const time = (row) => Date.parse(row?.arrivalAt || row?.at || "") || 0;

// Existing public source occurrence identity is the only stable key. A source
// without a verified Finding remains visible; no research/Topic admission check.
export function mergeZviTimelineRows(previous = [], next = []) {
  const byRef = new Map();
  for (const item of [...previous, ...next]) {
    if (item?.creatorSlug !== ZVI || item?.kind !== "source" || item?.sourceKind !== "group_message" || !item.sourceRef) continue;
    if (!byRef.has(item.sourceRef)) byRef.set(item.sourceRef, item);
  }
  return [...byRef.values()].sort((a, b) => time(b) - time(a) || String(b.id).localeCompare(String(a.id)));
}

export default function ZviGroupTimeline2029({ recentItems = NO_RECENT }) {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const focusedAt = params.get("at");
  const focusedRef = focusedAt && location.hash === "#world-zvi-source-timeline" ? params.get("sourceRef") : null;
  const focusedRow = useRef(null);
  const [opened, setOpened] = useState(false);
  const [state, setState] = useState(EMPTY);
  const [search, setSearch] = useState("");

  const load = async ({ older = false } = {}) => {
    if (state.loading || state.loadingMore || (older && !state.hasMore)) return;
    if (older) setState((v) => ({ ...v, loadingMore: true, error: false }));
    else setState((v) => ({ ...v, loading: true, error: false }));
    try {
      // Server-side proof/RLS/hold filtering and redaction, not raw WhatsApp.
      const rows = await fetchGroupSourceArrivals({ limit: PAGE, before: older ? state.oldest : null });
      const last = rows.at(-1)?.arrivalAt || null;
      setState((current) => ({
        ...current, loading: false, loadingMore: false,
        rows: mergeZviTimelineRows(older ? current.rows : [], rows),
        oldest: last && (!older || time({ arrivalAt: last }) < time({ arrivalAt: current.oldest })) ? last : current.oldest,
        hasMore: rows.length === PAGE && Boolean(last) && (!older || last !== current.oldest),
        error: false,
      }));
    } catch {
      setState((v) => ({ ...v, loading: false, loadingMore: false, error: true }));
    }
  };

  useEffect(() => {
    if (location.hash !== "#world-zvi-source-timeline" || opened) return;
    setOpened(true);
    if (!focusedRef && !state.rows.length) void load();
  }, [location.hash]); // deliberate deep-link trigger, not an extra fetch watcher

  useEffect(() => {
    if (!focusedRef) return undefined;
    let active = true;
    setState({ ...EMPTY, loading: true });
    readWorldChannelOccurrence(focusedRef, { at: focusedAt }).then(item => {
      if (!active) return;
      const rows = mergeZviTimelineRows([], [item]);
      setState({ ...EMPTY, rows, oldest: rows[0]?.at || null, exactUnavailable: rows.length === 0 });
    }).catch(() => { if (active) setState({ ...EMPTY, error: true }); });
    return () => { active = false; };
  }, [focusedRef, focusedAt]);

  useEffect(() => {
    if (!focusedRow.current) return undefined;
    const frame = requestAnimationFrame(() => {
      focusedRow.current?.focus({ preventScroll: true });
      focusedRow.current?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusedRef, state.rows]);

  // This World section is lazy by user choice; the existing World watcher can
  // append newer proven occurrences without a second poller or API subscription.
  useEffect(() => {
    if (!opened) return;
    setState((v) => ({ ...v, rows: mergeZviTimelineRows(v.rows, recentItems) }));
  }, [opened, recentItems]);
  const visible = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("he");
    return !q ? state.rows : state.rows.filter((row) => (row.fullText || "").toLocaleLowerCase("he").includes(q));
  }, [state.rows, search]);
  return <section id="world-zvi-source-timeline" className="sod29-zvi-timeline" aria-label="כל הודעות המקור של צבי">
    <header className="sod29-zvi-timeline-head">
      <div>
        <div className="sod29-kicker">הודעות צבי · מקור חי</div>
        <h2>כל ההודעות בסדר הזמן</h2>
        <p>מהחדש לישן, גם לפני בדיקה. אפשר לקרוא ולהמשיך אחורה; שיוך לנושא אינו תנאי להצגה.</p>
      </div>
      <button type="button" className="sod29-action" aria-expanded={opened}
        onClick={() => { if (!opened && !state.rows.length) void load(); setOpened((v) => !v); }}>
        {opened ? "סגור את ההודעות" : "פתח את הודעות צבי"}
      </button>
    </header>
    {opened ? <div className="sod29-zvi-timeline-body">
      <label>חיפוש בהודעות שנטענו
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="חפש מילים בהודעות…" />
      </label>
      {state.loading ? <p role="status">טוען הודעות מהקבוצות המאושרות…</p> : null}
      {state.error ? <p role="status">לא ניתן להציג כעת חלק מההודעות. <button type="button" onClick={() => void load()}>נסה שוב</button></p> : null}
      {!state.loading && !state.error && !visible.length ? <p role="status">לא נמצאו הודעות בחומר שנטען.</p> : null}
      <div className="sod29-zvi-timeline-count">נטענו {state.rows.length} הודעות של צבי · מוצגות {visible.length}</div>
      <ol className="sod29-zvi-timeline-list">
        {visible.map((item) => {
          const focused = focusedRef === item.sourceRef;
          const href = worldChannelOccurrenceHref(item.sourceRef, { at: item.at, via: "zvi" });
          return <li key={item.sourceRef} ref={focused ? focusedRow : null} tabIndex={focused ? -1 : undefined} data-zvi-source={item.sourceRef}>
            <details open={focused || undefined}>
              <summary>
                <span>{bilingualDateLabel(item.arrivalAt || item.at, "זמן לא צוין")}</span>
                <strong>{item.label}</strong>
                <small>הודעת מקור</small>
                <GroupSourceBadge item={item} />
              </summary>
              <GroupSourceMedia item={item} compact />
              {item.fullText ? <p><GroupMessageText text={item.fullText} /></p> : null}
              <small>דברי צבי · הודעת מקור</small>
              {href ? <Link className="sod29-action" to={href}>פתח את הודעת המקור</Link> : null}
              {item.occurrences?.length > 1 ? <ul aria-label="הופעות המקור מהקורא הציבורי">{item.occurrences.map(occurrence =>
                <li key={occurrence.sourceRef}><Link to={worldChannelOccurrenceHref(occurrence.sourceRef, { at: occurrence.at, via: "zvi" })}>
                  הופעה מ־{bilingualDateLabel(occurrence.at)}</Link></li>)}</ul> : null}
            </details>
          </li>;
        })}
      </ol>
      {state.exactUnavailable ? <p role="status">ההודעה שבקישור אינה זמינה בספרייה הציבורית.</p> : null}
      {!state.loading && !state.loadingMore && state.hasMore ? <button type="button" className="sod29-action"
        onClick={() => void load({ older: true })}>עוד הודעות ישנות יותר</button> : null}
      {state.loadingMore ? <p role="status">טוען הודעות קודמות…</p> : null}
      {!state.loading && !state.loadingMore && !state.hasMore && state.rows.length ? <p>סוף ההודעות הזמינות דרך קורא המקור המאושר.</p> : null}
    </div> : null}
  </section>;
}
