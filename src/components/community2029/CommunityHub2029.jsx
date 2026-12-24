import React, { useEffect, useMemo, useState } from "react";
import { applySeo } from "../../lib/seo.js";
import { publicAuthorName } from "../../lib/publicIdentity.js";
import { HUB_FILTERS, HUB_KINDS, MAIL_BASIS_LABELS, MAIL_BLOCKERS, STREAM_REASONS, mailPublicPath, hubItem, selectHub, streamCandidate, threadMails } from "../../lib/community/communityHub2029.js";
import "./communityHub2029.css";

// Fictional design fixtures. A credit that would be the owner's private name goes through the one shared resolver (publicIdentity.js): the public byline, never the name. They are never ingested, persisted or treated as canonical sources.
const FIXTURES = [
  { kind: "group_message", groupProof: true, state: "private", sourceRef: "example:g1", title: "קבוצת מחקר", text: "דוגמה: שאלה על קשר בין שני מספרים.", credit: "נועה", source: "קבוצה", arrivalAt: "2026-12-18T09:10:00Z", visibility: "members" },
  { kind: "channel_update", sourceRef: "example:c1", title: "עדכון ערוץ", text: "דוגמה: עדכון ציבורי מהערוץ.", credit: "הערוץ", source: "ערוץ", arrivalAt: "2026-12-18T08:00:00Z", visibility: "public" },
  { kind: "mail_message", mailProof: true, sourceRef: "example:m1", title: "מייל מחקרי", text: "דוגמה: פתיחת שרשור של כותב מאושר.", credit: "אורי", source: "מייל", arrivalAt: "2026-12-17T10:00:00Z", visibility: "public" },
  { kind: "mail_message", mailProof: true, sourceRef: "example:m2", parentRef: "example:m1", title: "תגובה במייל", text: "דוגמה: המשך השרשור, הורה מוכח.", credit: "מאיה", source: "מייל", arrivalAt: "2026-12-17T12:00:00Z", visibility: "public" },
  { kind: "mail_message", mailProof: true, proofBasis: "owner_attested_archive", forwardedBy: "הרב פיש (דוגמה)", sourceRef: "example:m4", title: "מייל מועבר מהארכיון", text: "דוגמה: חומר שהועבר, מיוחס לכותב המקורי.", credit: "אברהם (דוגמה)", source: "מייל", arrivalAt: "2026-12-17T11:00:00Z", visibility: "public" },
  { kind: "mail_message", mailProof: true, mailExcluded: true, sourceRef: "example:m3", title: "מייל מוחרג", text: "דוגמה: החרגת פרטיות מפורשת — מנהל בלבד.", credit: "אורי", source: "מייל", arrivalAt: "2026-12-17T13:00:00Z", visibility: "public" },
  { kind: "recording", sourceRef: "example:r1", mediaRef: "example:media1", title: "הקלטה", text: "דוגמה: הקלטה שנשמרה.", credit: publicAuthorName("צוריאל"), source: "הקלטה", arrivalAt: "2026-12-16T18:00:00Z", visibility: "public" },
  { kind: "transcript", sourceRef: "example:t1", title: "תמלול", text: "דוגמה: תמלול של ההקלטה.", credit: publicAuthorName("צוריאל"), source: "תמלול", arrivalAt: "2026-12-16T18:30:00Z", visibility: "public" },
  { kind: "owner_material", sourceRef: "example:o1", title: "חומר שהוכנס ידנית", text: "דוגמה: חומר שהוכנס ידנית.", credit: publicAuthorName("צוריאל"), source: "הוכנס ידנית", arrivalAt: "2026-12-15T07:00:00Z", visibility: "public" },
].map(hubItem).filter(Boolean);
const IN_STREAM = [{ sourceRef: "example:c1" }]; // pretend the channel update is already in the stream

export default function CommunityHub2029() {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [admin, setAdmin] = useState(false);
  const [picked, setPicked] = useState(null);
  useEffect(() => { applySeo({ title: "מרכז הקהילה — תצוגת עיצוב", description: "תצוגת עיצוב עם נתוני דוגמה בלבד.", path: "/community?view=hub", noindex: true }); }, []);
  const viewer = { admin, member: true };
  const items = useMemo(() => selectHub(FIXTURES, { filter, query, viewer }), [filter, query, admin]);
  const threads = useMemo(() => threadMails(items), [items]);
  const result = picked ? streamCandidate(FIXTURES.find(i => i.id === picked), IN_STREAM) : null;
  return <section className="hub29" dir="rtl" data-community-mode="hub-preview">
    <p role="note" className="hub29-note">תצוגת עיצוב · תוכן דוגמה בלבד · אין כתיבה, אין שליחה, אין הוספה אמיתית לזרם.</p>
    <header className="hub29-bar">
      <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="חיפוש בחומר" aria-label="חיפוש בחומר"/>
      <div role="tablist" aria-label="סינון">{HUB_FILTERS.map(([k, label]) =>
        <button key={k} role="tab" type="button" aria-selected={filter === k} onClick={() => setFilter(k)}>{label}</button>)}</div>
      <label className="hub29-admin"><input type="checkbox" checked={admin} onChange={e => setAdmin(e.target.checked)}/> תצוגת מנהל</label>
    </header>
    <ul className="hub29-list">{items.map(i => <li key={i.id} className="hub29-item" data-kind={i.kind} data-visibility={i.visibility}>
      <div className="hub29-meta"><b>{HUB_KINDS[i.kind]}</b><span>{i.credit}</span>{i.visibility !== "public" && <em>{i.visibility === "admin" ? "מנהל בלבד" : "חברים"}</em>}</div>
      <h3>{i.title}</h3><p>{i.text}</p>
      {i.kind === "mail_message" && i.proofBasis && <p className="hub29-note" data-mail-basis>{MAIL_BASIS_LABELS[i.proofBasis]}{i.forwardedBy ? " · הועבר על ידי " + i.forwardedBy : ""}</p>}
      {i.kind === "mail_message" && <p className="hub29-note" data-mail-path>מסלול פרסום לציבור (נפרד מהקבוצות): {mailPublicPath(i).map(b => MAIL_BLOCKERS[b]).join(" · ") || "פנוי"}</p>}
      <button type="button" onClick={() => setPicked(i.id)}>הוספה ידנית לזרם המציאות</button>
      {picked === i.id && result && <p role="status" className="hub29-result">{result.ok ? "אפשר להוסיף: הפריט יקושר לזרם לפי המקור, ללא העלאה מחדש." : STREAM_REASONS[result.reason]}</p>}
    </li>)}</ul>
    {!items.length && <p>אין חומר בסינון הזה.</p>}
    {threads.some(t => t.mails.length > 1) && <p className="hub29-note">שרשורי מייל מקובצים לפי הורה מוכח בלבד.</p>}
  </section>;
}
