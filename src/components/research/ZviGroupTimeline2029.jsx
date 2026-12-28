import WaitingLine from "../WaitingLine.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { fetchGroupSourceArrivals } from "../../lib/research/worldGroupSource.js";
import ContentCardDate2029 from "./ContentCardDate2029.jsx";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { GroupMessageText, GroupSourceBadge, GroupSourceMedia } from "./GroupSourceMeta2029.jsx";
import { readWorldChannelOccurrence } from "../../lib/research/worldChannelOccurrence2029.js";
import { worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";
import "./ZviGroupTimeline2029.css";

// The full date is shared with all research sources. A local clock and
// a position in this list disambiguate repeated arrivals on the same day.
const arrivalClock = new Intl.DateTimeFormat("he-IL", {
  hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jerusalem",
});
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
  // A direct occurrence has its own proof and date. A late page from the
  // general timeline must never replace it, even during retries or Back.
  return <Timeline key={JSON.stringify([focusedRef, focusedAt])}
    focusedRef={focusedRef} focusedAt={focusedAt} recentItems={recentItems} />;
}

function Timeline({ focusedRef, focusedAt, recentItems }) {
  const location = useLocation();
  const [attempt, setAttempt] = useState(0);
  const focusedRow = useRef(null);
  const appliedFocus = useRef(null);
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
      setState((v) => ({ ...v, loading: false, loadingMore: false, error: older ? "older" : "initial" }));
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
      setState({ ...EMPTY, rows, oldest: rows[0]?.at || null, hasMore: Boolean(rows[0]?.at),
        exactUnavailable: rows.length === 0 });
    }).catch(() => { if (active) setState({ ...EMPTY, error: "exact", hasMore: false }); });
    return () => { active = false; };
  }, [focusedRef, focusedAt, attempt]);

  useEffect(() => {
    if (!focusedRow.current || appliedFocus.current === focusedRef) return undefined;
    const frame = requestAnimationFrame(() => {
      if (!focusedRow.current) return;
      appliedFocus.current = focusedRef;
      focusedRow.current.focus({ preventScroll: true });
      focusedRow.current?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusedRef, state.rows]);

  // This World section is lazy by user choice; the existing World watcher can
  // append newer proven occurrences without a second poller or API subscription.
  useEffect(() => {
    if (!opened || focusedRef) return;
    setState((v) => ({ ...v, rows: mergeZviTimelineRows(v.rows, recentItems) }));
  }, [opened, recentItems, focusedRef]);
  const visible = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("he");
    return !q ? state.rows : state.rows.filter((row) => (row.fullText || "").toLocaleLowerCase("he").includes(q));
  }, [state.rows, search]);
  const retry = () => {
    if (state.error === "exact") setAttempt(value => value + 1);
    else void load({ older: state.error === "older" });
  };
  return <section data-world-return-pending={(opened && (state.loading || state.loadingMore)) || undefined}
    id="world-zvi-source-timeline" className="sod29-zvi-timeline" aria-label="כל הודעות המקור של צבי">
    <header className="sod29-zvi-timeline-head">
      <div>
        <div className="sod29-kicker">הודעות צבי · מקור חי</div>
        <h2>כל ההודעות בסדר הזמן</h2>
        <p>מהחדש לישן, גם לפני בדיקה. אפשר לקרוא ולהמשיך אחורה; שיוך לנושא אינו תנאי להצגה.</p>
      </div>
      <button type="button" className="sod29-action" aria-expanded={opened}
        onClick={() => { if (!opened && !focusedRef && !state.rows.length && !state.error) void load(); setOpened((v) => !v); }}>
        {opened ? "סגור את ההודעות" : "פתח את הודעות צבי"}
      </button>
    </header>
    {opened ? <div className="sod29-zvi-timeline-body">
      <label>חיפוש בהודעות שנטענו
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="חפש מילים בהודעות…" />
      </label>
      {state.loading ? <WaitingLine>{focusedRef ? "טוען את ההודעה המדויקת…" : "טוען הודעות מהקבוצות המאושרות…"}</WaitingLine> : null}
      {state.error ? <p role="status">לא ניתן להציג כעת חלק מההודעות. <button type="button" className="r29-btn" onClick={retry}>נסה שוב</button></p> : null}
      {!state.loading && !state.loadingMore && !state.error && !state.exactUnavailable && !visible.length ? <p role="status">לא נמצאו הודעות בחומר שנטען.</p> : null}
      <div className="sod29-zvi-timeline-count">נטענו {state.rows.length} הודעות של צבי · מוצגות {visible.length}</div>
      <ol className="sod29-zvi-timeline-list">
        {visible.map((item) => {
          // The public reader can return one row with several admitted occurrences.
          // Keep the row identity, but point its primary action at the occurrence requested.
          const occurrence = focusedRef && item.occurrences?.find(event =>
            event.sourceRef === focusedRef && Date.parse(event.at) === Date.parse(focusedAt));
          const focused = Boolean(occurrence);
          const href = worldChannelOccurrenceHref(occurrence?.sourceRef || item.sourceRef,
            { at: occurrence?.at || item.arrivalAt || item.at, via: "zvi" });
          return <li key={item.sourceRef} ref={focused ? focusedRow : null} tabIndex={focused ? -1 : undefined} data-zvi-source={occurrence?.sourceRef || item.sourceRef}>
            <details open={focused || undefined}>
              <summary>
                <ContentCardDate2029 label="נקלט" value={occurrence?.at || item.arrivalAt || item.at} />
                <strong>{item.label}</strong>
                <small>הודעת מקור</small>
                <GroupSourceBadge item={item} />
              </summary>
              <GroupSourceMedia item={item} compact />
              {item.fullText ? <p><GroupMessageText text={item.fullText} /></p> : null}
              <small>דברי צבי · הודעת מקור</small>
              {href ? <Link className="sod29-action" to={href}>פתח את הודעת המקור</Link> : null}
              {item.occurrences?.length > 1 ? <ul aria-label="הופעות המקור מהקורא הציבורי">{item.occurrences.map((event, index) =>
                <li key={event.sourceRef}>
                  <Link className="sod29-action" aria-current={event === occurrence ? "true" : undefined}
                    to={worldChannelOccurrenceHref(event.sourceRef, { at: event.at, via: "zvi" })}>
                    <span>הופעה {index + 1}{event === occurrence ? " · נבחרה" : ""} · <time dateTime={event.at}>
                      <bdi dir="ltr">{arrivalClock.format(new Date(event.at))}</bdi> · {bilingualDateLabel(event.at)}
                    </time></span>
                  </Link>
                </li>)}</ul> : null}
            </details>
          </li>;
        })}
      </ol>
      {state.exactUnavailable ? <p role="status">ההודעה שבקישור אינה זמינה בספרייה הציבורית.</p> : null}
      {!state.loading && !state.loadingMore && !state.error && state.hasMore ? <button type="button" className="sod29-action"
        onClick={() => void load({ older: true })}>עוד הודעות ישנות יותר</button> : null}
      {state.loadingMore ? <WaitingLine>טוען הודעות קודמות…</WaitingLine> : null}
      {!state.loading && !state.loadingMore && !state.error && !state.hasMore && state.rows.length ? <p>סוף ההודעות הזמינות דרך קורא המקור המאושר.</p> : null}
    </div> : null}
  </section>;
}
