import React, { useMemo, useState } from "react";
import ExternalVideoFacade2029 from "../experience2029/ExternalVideoFacade2029.jsx";
import CanonicalMediaImage2029 from "../experience2029/CanonicalMediaImage2029.jsx";
import { GroupMessageText, GroupSourceMedia } from "./GroupSourceMeta2029.jsx";
import { externalVideoLinksFromText } from "../../lib/community/messageLinks.js";
import { FrameState } from "../experience2029/Sod2029Shell.jsx";
import {
  CANONICAL_PUBLIC_UI_COPY,
  PUBLIC_ACTIVITY_KIND,
  canonicalPublicActivityPresentation,
} from "../../lib/presentation/canonicalPresentation.js";
import ContentCardDate2029 from "./ContentCardDate2029.jsx";

import { compareWorldProgress } from "../../lib/research/worldDiscoveryStream.js";
import { useRememberedOpen } from "../../lib/returnPlace2029.js";

function GroupSourceDetails({ item, anchor, onOpen, forcedOpen }) {
  const [open, onToggle] = useRememberedOpen(`group-source:${anchor}`, forcedOpen);
  return <details className="sod29-world-group-source" id={anchor} open={open}
    onToggle={(event) => {
      if (event.currentTarget.open === open) return;
      onToggle(event);
      if (event.currentTarget.open) onOpen?.(item, { inline: true });
    }}>
    <summary>קריאת הודעת המקור</summary>
    <GroupSourceMedia item={item} />
    {item.fullText ? <p><GroupMessageText text={item.fullText} /></p> : null}
    {item.fullText && item.fullText.length >= 1200 ? <p>ההודעה מוצגת כאן באופן חלקי.</p> : null}
    {item.occurrenceCount > 1 ? <p>{item.occurrenceCount} הופעות בנוסח המוצג.</p> : null}
    <p>הודעת מקור שטרם נבדקה.</p>
  </details>;
}

const EMPTY_ROWS = Object.freeze([]);
const LatestCipherRowSlot = import.meta.env.VITE_ELS_UNIFIED_WORKSPACE === "true"
  ? React.lazy(() => import("../experience2029/LatestCipherRowSlot2029.jsx")) : null;
const FILTERS = Object.freeze([
  ["all", "הכול"],
  ["sources", "מקורות"],
  ["updated", "מקורות שעודכנו"],
  ["writers", "דפי כתבים"],
  ["topics", "נושאים"],
  ["findings", "ממצאים"],
]);

function writerActivity(person) {
  if (!person?.slug || !person?.displayName) return null;
  return {
    id: `writer:${person.slug}`,
    kind: "writer",
    label: person.displayName,
    creator: person.role || "דף כתב ציבורי",
    updatedAt: person.updatedAt || null,
    href: person.href || null,
  };
}

function activityType(item, activity) {
  if (item.kind === "writer") return "writers";
  if (item.kind === "convergence") return "topics";
  if (item.kind === "finding") return "findings";
  if (activity.key === PUBLIC_ACTIVITY_KIND.SOURCE_UPDATED) return "updated";
  return "sources";
}

function mergeActivity({ items, arrivals, people }) {
  const rows = new Map();
  for (const item of Array.isArray(items) ? items : []) {
    if (item?.id) rows.set(item.id, item);
  }
  for (const item of Array.isArray(arrivals) ? arrivals : []) {
    if (!item?.id) continue;
    rows.set(item.id, { ...(rows.get(item.id) || {}), ...item });
  }
  for (const person of Array.isArray(people) ? people : []) {
    const item = writerActivity(person);
    if (item) rows.set(item.id, item);
  }
  return [...rows.values()].map((item) => ({
    item,
    activity: canonicalPublicActivityPresentation(item),
  })).sort((left, right) => {
    // Public "טרם אומת" findings keep their own tier after verified activity (never displacing it).
    const tier = (Number(left.item.publicTier) || 0) - (Number(right.item.publicTier) || 0);
    if (tier) return tier;
    const a = left.activity.at ? Date.parse(left.activity.at) : 0;
    const b = right.activity.at ? Date.parse(right.activity.at) : 0;
    return b - a || String(left.item.id).localeCompare(String(right.item.id), "he");
  });
}

function actionLabel(item) {
  if (item.kind === "writer") return CANONICAL_PUBLIC_UI_COPY.action.writer;
  if (item.kind === "convergence") return CANONICAL_PUBLIC_UI_COPY.action.topic;
  if (item.kind === "finding") return CANONICAL_PUBLIC_UI_COPY.action.finding;
  return CANONICAL_PUBLIC_UI_COPY.action.source;
}

function groupSourceAnchor(item) {
  // A message with only an image or video (no text) is still a message: it gets the same openable card and anchor (ZURIEL 25.11.2026: a link to such a message opened nothing).
  if (item?.sourceKind !== "group_message" || (!item.fullText && !item.media)) return null;
  const match = /^\/world#(group-source-[a-z0-9%-]+)$/i.exec(item.href || "");
  return match?.[1] || null;
}

/** One public activity projection over readers already used by World. No reader, cache or truth state is created here. */
export default function WorldPublicUpdates2029({
  items = EMPTY_ROWS, arrivals = EMPTY_ROWS, people = EMPTY_ROWS, loading = false, error = null, availability = null, onOpen, initialLimit = 12, selectedSourceHash = "",
}) {
  const [filter, setFilter] = useState("all");
  const [limit, setLimit] = useState(initialLimit);
  const activity = useMemo(() => mergeActivity({ items, arrivals, people }), [items, arrivals, people]);
  // Preserve the chronology of each lens. Only the combined window prioritizes research.
  const filtered = filter === "all"
    ? [...activity].sort((left, right) => compareWorldProgress(left.item, right.item))
    : activity.filter((row) => activityType(row.item, row.activity) === filter
      || (filter === "sources" && row.item.kind === "source"));
  const visible = filtered.slice(0, limit);
  const selected = filtered.find(({ item }) => `#${groupSourceAnchor(item)}` === selectedSourceHash && groupSourceAnchor(item));
  if (selected && !visible.includes(selected)) visible.push(selected);

  return <section className="sod29-world-public-updates" id="world-public-updates" aria-label="עדכונים ציבוריים אחרונים">
    <header>
      <h2>חדש בעולם</h2>
    </header>
    {LatestCipherRowSlot ? <React.Suspense fallback={null}><LatestCipherRowSlot layoutReady={!loading} /></React.Suspense> : null}
    <div className="sod29-world-update-filters" role="group" aria-label="סינון העדכונים הציבוריים">
      {FILTERS.map(([key, label]) => <button type="button" key={key} aria-pressed={filter === key}
        onClick={() => { setFilter(key); setLimit(initialLimit); }}>{label}</button>)}
    </div>
    {loading ? <FrameState kind="loading" title="העדכונים הציבוריים נטענים" /> : null}
    {error ? <p role="status">{activity.length ? "העדכונים החדשים לא נטענו. מוצג החומר שכבר התקבל." : "העדכונים הציבוריים אינם זמינים כרגע."}</p> : null}
    {availability?.state !== "connected" && availability?.message
      ? <p className="sod29-world-update-note" role="status">{availability.message}</p>
      : null}
    {!loading && !error && !visible.length ? <p role="status">אין עדכונים זמינים במסנן הזה.</p> : null}
    {!loading && visible.length ? <>
      <p className="sod29-world-update-count">מוצגים {visible.length} מתוך {filtered.length} עדכונים ציבוריים</p>
      <div className="sod29-world-update-grid">
        {visible.map(({ item, activity: state }) => <article key={item.id}>
          <div className="sod29-world-update-meta">
            <span className={`sod29-world-update-state is-${state.tone}`}>{state.label}</span>
            {item.kind === "finding" && item.statusLabel
              ? <span className={`sod29-research-status${item.humanGateVerified ? "" : " is-unverified"}`}
                data-public-research-status={item.status}>{item.statusLabel}</span>
              : null}
            <ContentCardDate2029 label={state.dateLabel || "מועד הפעילות"} value={state.at} />
          </div>
          {/* Design Contract V2 §8.3: the source's own image is visible in the card before entry. */}
          {item.thumbUrl ? <CanonicalMediaImage2029 src={item.thumbUrl} alt={item.label || ""} thumbnail
            className="sod29-world-update-thumb" /> : null}
          <h3>{item.label}</h3>
          {item.creator ? <p className="sod29-world-update-creator">{item.creator}</p> : null}
          {item.summary ? <p>{item.summary}</p> : null}
          {/* The shared click-to-load card, for a public group source too (ZURIEL 11.11.2026): the group reader only lets a canonical YouTube
              address through; the group item keeps its "מקור · טרם נבדק" framing. */}
          {externalVideoLinksFromText(`${item.summary || ""} ${item.fullText || ""}`, 1).map(link =>
            <ExternalVideoFacade2029 key={link.key} link={link} title={item.label} context={groupSourceAnchor(item) ? `מקור · טרם נבדק${item.creator ? ` · ${item.creator}` : ""}` : item.creator ? `מקור · ${item.creator}` : ""} />)}
          {groupSourceAnchor(item) ? <GroupSourceDetails item={item} anchor={groupSourceAnchor(item)} onOpen={onOpen}
            forcedOpen={selectedSourceHash === `#${groupSourceAnchor(item)}`} /> : <button type="button" onClick={() => onOpen?.(item)}>{actionLabel(item)} ←</button>}
        </article>)}
      </div>
      {visible.length < filtered.length ? <button type="button" className="sod29-action"
        onClick={() => setLimit((value) => value + 12)}>{CANONICAL_PUBLIC_UI_COPY.action.more} ({filtered.length - visible.length})</button> : null}
    </> : null}
    <details><summary>סדר וסימוני העדכונים</summary>
      <p className="sod29-world-update-note">הפריטים מסודרים לפי מועד הפעילות המתועד. הסימון מציין פרסום, עדכון או אישור, והוא אינו ציון אמת, איכות או חוזק מחקרי. מצב האימות מופיע בנפרד בכרטיס הממצא.</p>
    </details>
  </section>;
}
