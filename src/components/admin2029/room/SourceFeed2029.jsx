// Everything the site takes in, as it arrives (WhatsApp, channels, research candidates, comments…): the former "intake queue" of the room. It reads only, and
// it opens on demand inside the one decision centre (AdminGateInbox2029), so nothing the old queue showed is lost and there is no second place to decide in.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ReadState, useAdminRead, when } from "../adminShared2029.jsx";
import { ageDays } from "../../../lib/admin2029/adminRoom2029.js";
import { readQueue } from "./roomData2029.js";
import "./commandRoom2029.css";

// `type`: decided in the centre itself. `to`: the page that owns the handling. Neither: shown here for reading.
export const SOURCE_LABELS = Object.freeze({
  comment: { label: "תגובות", to: "/community/comments", place: "בדף התגובות" },
  research_contribution: { label: "תרומות", type: "contributions" },
  community_hint: { label: "רמזים מהקהילה", type: "hints" },
  contact: { label: "פניות מהאתר", type: "messages" },
  whatsapp: { label: "שיחות וואטסאפ" },
  els: { label: "צפנים", type: "ciphers" },
  research_object: { label: "מועמדים מחקריים", to: "/findings", place: "בדף הממצאים" },
  channel: { label: "ערוצים", to: "/broadcasts", place: "בדף העדכונים" },
  direct_message: { label: "הודעות אישיות", to: "/community", place: "בקהילה" },
});
const sourceLabel = type => SOURCE_LABELS[type]?.label || "מקור נוסף";
const n = value => Number(value || 0).toLocaleString("he-IL");

export default function SourceFeed2029({ initial = null, onType }) {
  const queue = useAdminRead(readQueue, []);
  const [source, setSource] = useState(initial);
  return <div className="cr adm29-feed" data-admin-source-feed="true"><ReadState state={queue} label="קורא את כל המקורות">{data => {
    const rows = source ? data.rows.filter(row => row.source_type === source) : data.rows;
    const bySource = [...data.bySource].sort((a, b) => b.n - a.n), place = SOURCE_LABELS[source];
    return <>
      <div className="cr-queue-sources" role="group" aria-label="מקורות">
        <button type="button" className="cr-source-pick" aria-pressed={!source} onClick={() => setSource(null)}><b>{n(bySource.reduce((s, r) => s + r.n, 0))}</b><span>הכול</span></button>
        {bySource.map(row => <button type="button" key={row.source_type} className="cr-source-pick" aria-pressed={source === row.source_type} onClick={() => setSource(row.source_type)}>
          <b>{n(row.n)}</b><span>{sourceLabel(row.source_type)}</span>
          <small>{ageDays(row.oldest) != null ? `הוותיק: ${n(ageDays(row.oldest))} ימים` : ""}</small>
        </button>)}
      </div>
      {data.note ? <p className="cr-muted">{data.note}</p> : null}
      {place ? <p className="cr-queue-act">{place.type ? <button type="button" className="r29-btn is-quiet" onClick={() => onType(place.type)}>להכרעה ברשימה שלמעלה</button>
        : place.to ? <>הטיפול נעשה <Link to={place.to}>{place.place}</Link>.</> : "לקריאה בלבד."}</p> : null}
      <ul className="cr-list">{rows.slice(0, 80).map(row => <li key={row.attention_key}>
        <span className="cr-list-kind">{sourceLabel(row.source_type)}</span>
        <span className="cr-list-main"><bdi>{row.title || row.context_label || "ללא כותרת"}</bdi><small><bdi>{row.actor_name || "—"}</bdi> · {when(row.created_at)}</small></span>
        <span className="cr-list-age">{ageDays(row.created_at) != null ? `${n(ageDays(row.created_at))} ימים` : "—"}</span>
      </li>)}</ul>
    </>;
  }}</ReadState></div>;
}
