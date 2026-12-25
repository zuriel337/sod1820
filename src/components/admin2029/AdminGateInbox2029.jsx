// Gate: הודעות ואישורים. One quiet queue: unread site messages first, then what waits for ZURIEL's decision. Nothing here sends
// anything by itself; "נקרא" and a decision on a recommendation are ZURIEL's own actions through the existing admin-gated writers
// (contact_messages admin update policy, admin_suggestion_decide, admin_recommendation_review). Replying by e-mail stays in
// email-reply, which is not opened in this step.
import React, { useMemo, useState } from "react";
import supabase, { adminNotifyGet, adminSetInboundRead, adminSetMessageRead, adminSuggestionDecide, adminSuggestionsList, getAdminInbox } from "../../lib/supabaseApi2029.js";
import { getCommandCenter, reviewRecommendation } from "../../lib/visits.js";
import { pendingApprovals } from "../../lib/admin2029/adminFront2029.js";
import { approvePlaceRow, hidePlaceRow, readPlaceApprovals } from "../../lib/admin2029/placeApprovals2029.js";
import { ReadState, Stat, fmt, useAdminRead, when } from "./adminShared2029.jsx";

async function readInbound() {
  const { data, error } = await supabase.from("inbound_emails").select("id,from_email,from_name,subject,body_text,received_at,read,replied_at").order("received_at", { ascending: false }).limit(60);
  if (error) throw error;
  return data || [];
}

export default function AdminGateInbox2029() {
  const [refresh, setRefresh] = useState(0);
  const inbox = useAdminRead(getAdminInbox, [refresh]);
  const inbound = useAdminRead(readInbound, [refresh]);
  const command = useAdminRead(getCommandCenter, [refresh]);
  const suggestions = useAdminRead(() => adminSuggestionsList("pending", 200), [refresh]);
  const places = useAdminRead(() => readPlaceApprovals(supabase), [refresh]);
  const channels = useAdminRead(adminNotifyGet, []);
  const [showRead, setShowRead] = useState(false);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const act = async (key, fn) => { setBusy(key); setError(null); try { await fn(); setRefresh(v => v + 1); } catch (e) { setError(String(e?.message || e)); } finally { setBusy(null); } };
  const messages = useMemo(() => (inbox.data?.messages || []).filter(m => showRead || !m.read), [inbox.data, showRead]);
  const approvals = pendingApprovals(command.data, suggestions.data, places.data);
  const grouped = useMemo(() => {
    const map = new Map();
    for (const s of suggestions.data || []) { const k = s.category || s.detector || "אחר"; map.set(k, [...(map.get(k) || []), s]); }
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [suggestions.data]);

  return <div className="adm29-gate-body" data-admin-inbox="true">
    {error ? <p className="adm29-warn" role="alert">הפעולה נכשלה: {error}</p> : null}
    <section className="adm29-panel" aria-label="פניות מהאתר">
      <div className="adm29-panel-head">
        <h3>פניות ודיווחי תקלות</h3>
        <div className="adm29-seg"><button type="button" className="r29-chip" aria-pressed={!showRead} onClick={() => setShowRead(false)}>לא נקראו</button><button type="button" className="r29-chip" aria-pressed={showRead} onClick={() => setShowRead(true)}>הכול</button></div>
      </div>
      <ReadState state={inbox} label="פניות">{d => <>
        <div className="adm29-stats"><Stat label="לא נקראו" value={fmt(d.unread)} /><Stat label="סך הכול" value={fmt(d.messages?.length)} /></div>
        {messages.length ? <ul className="adm29-rows">{messages.slice(0, 40).map(m => <li key={m.id} data-admin-message={m.id}>
          <span><strong>{m.subject || "(ללא נושא)"}</strong><small>{m.name || "—"} · <bdi dir="ltr">{m.email || ""}</bdi> · {when(m.created_at)}</small>
            <small style={{ whiteSpace: "pre-wrap" }}>{String(m.message || "").slice(0, 600)}</small></span>
          <button type="button" className="r29-btn is-quiet" disabled={busy != null} onClick={() => act(`m${m.id}`, () => adminSetMessageRead(m.id, !m.read))}>{m.read ? "סמן כלא נקרא" : "נקרא"}</button>
        </li>)}</ul> : <p className="adm29-note">אין פניות שלא נקראו.</p>}
      </>}</ReadState>
    </section>

    <section className="adm29-panel" aria-label="מיילים נכנסים">
      <h3>מיילים נכנסים</h3>
      <ReadState state={inbound} label="מיילים נכנסים">{rows => {
        const list = rows.filter(r => showRead || !r.read);
        return <>
          <div className="adm29-stats"><Stat label="לא נקראו" value={fmt(rows.filter(r => !r.read).length)} /><Stat label="נענו" value={fmt(rows.filter(r => r.replied_at).length)} /></div>
          {list.length ? <ul className="adm29-rows">{list.slice(0, 25).map(r => <li key={r.id}>
            <span><strong>{r.subject || "(ללא נושא)"}</strong><small>{r.from_name || ""} <bdi dir="ltr">{r.from_email}</bdi> · {when(r.received_at)}{r.replied_at ? " · נענה" : ""}</small>
              <small style={{ whiteSpace: "pre-wrap" }}>{String(r.body_text || "").slice(0, 400)}</small></span>
            <button type="button" className="r29-btn is-quiet" disabled={busy != null} onClick={() => act(`i${r.id}`, () => adminSetInboundRead(r.id, !r.read))}>{r.read ? "לא נקרא" : "נקרא"}</button>
          </li>)}</ul> : <p className="adm29-note">אין מיילים שלא נקראו.</p>}
          <p className="adm29-note">מענה במייל קיים (Edge email-reply) ואינו נפתח בשלב הזה.</p>
        </>;
      }}</ReadState>
    </section>

    <section className="adm29-panel" aria-label="ממתינים מכאן" data-admin-place-approvals="true">
      <h3>נשלחו מ״כאן״ ומחכים לך</h3>
      <ReadState state={places} label="תרומות מכאן">{rows => rows.length ? <ul className="adm29-rows">{rows.map(r => <li key={r.id} data-place-approval={r.id}>
        <span><strong>{r.kind}</strong> · {r.href ? <a href={r.href} target="_blank" rel="noopener noreferrer">{r.where}</a> : r.where}
          <small>{r.author || "חבר"} · {when(r.at)}</small>
          {r.gematria ? <small>{[r.gematria.claim, r.gematria.value].filter(v => v != null).join(" = ")}{r.gematria.method ? ` · ${r.gematria.method}` : ""}</small> : null}
          <span className="adm29-place-text" dir="auto">{r.text}</span>
          {r.image ? <a href={r.image} target="_blank" rel="noopener noreferrer"><img className="adm29-place-image" src={r.image} alt={`תמונה שנשלחה אל ${r.where}`} loading="lazy" decoding="async" width="96" height="96" /></a> : null}</span>
        <span className="adm29-row">
          <button type="button" className="r29-btn is-primary" data-action-id="admin.place.approve" disabled={busy != null} onClick={() => act(`p${r.id}`, () => approvePlaceRow(r.id))}>אישור</button>
          <button type="button" className="r29-btn is-quiet" data-action-id="admin.place.hide" disabled={busy != null} onClick={() => act(`p${r.id}`, () => hidePlaceRow(r.id))}>הסתרה</button>
        </span>
      </li>)}</ul> : <p className="adm29-note">אין תרומות שמחכות.</p>}</ReadState>
      <p className="adm29-note">אישור מפרסם את אותה רשומה במקום שבו נכתבה ובקהילה, ומודיע לכותב. הסתרה אינה מוחקת.</p>
    </section>

    <section className="adm29-panel" aria-label="ממתינים לאישור">
      <h3>ממתינים לאישורך</h3>
      <div className="adm29-stats">{approvals.items.map(row => <Stat key={row.id} label={row.label} value={fmt(row.value)} />)}</div>
      <ReadState state={command} label="המלצות מטטרון">{d => (d.recommendations || []).length ? <ul className="adm29-rows">{d.recommendations.slice(0, 12).map(r => <li key={r.id}>
        <span><strong>{r.type}</strong> · <bdi>{r.target_entity || r.target_node || ""}</bdi><small>{r.reason}</small></span>
        <span className="adm29-row">
          <button type="button" className="r29-btn is-quiet" disabled={busy != null} onClick={() => act(`r${r.id}`, () => reviewRecommendation(r.id, "approved"))}>אישור</button>
          <button type="button" className="r29-btn is-quiet" disabled={busy != null} onClick={() => act(`r${r.id}`, () => reviewRecommendation(r.id, "rejected"))}>דחייה</button>
        </span>
      </li>)}</ul> : <p className="adm29-note">אין המלצות מטטרון ממתינות.</p>}</ReadState>
    </section>

    <section className="adm29-panel" aria-label="המלצות מערכת">
      <h3>המלצות מערכת לפי נושא</h3>
      <p className="adm29-note">המערכת אינה משנה את עצמה: היא מסבירה ומציעה (system_suggestions_law). "אחר כך" מוריד מהתור בלי החלטה.</p>
      <ReadState state={suggestions} label="המלצות מערכת">{() => grouped.length ? grouped.map(([group, rows]) => <details key={group}>
        <summary>{group} · {rows.length}</summary>
        <ul className="adm29-rows">{rows.slice(0, 20).map(s => <li key={s.id}>
          <span><strong>{s.title}</strong><small>{s.reason}{s.confidence != null ? ` · ביטחון ${s.confidence}` : ""}</small></span>
          <span className="adm29-row">
            <button type="button" className="r29-btn is-quiet" disabled={busy != null} onClick={() => act(`s${s.id}`, () => adminSuggestionDecide(s.id, "accepted").then(ok => { if (!ok) throw new Error("לא נשמר"); }))}>קבלה</button>
            <button type="button" className="r29-btn is-quiet" disabled={busy != null} onClick={() => act(`s${s.id}`, () => adminSuggestionDecide(s.id, "later").then(ok => { if (!ok) throw new Error("לא נשמר"); }))}>אחר כך</button>
            <button type="button" className="r29-btn is-quiet" disabled={busy != null} onClick={() => act(`s${s.id}`, () => adminSuggestionDecide(s.id, "rejected").then(ok => { if (!ok) throw new Error("לא נשמר"); }))}>דחייה</button>
          </span>
        </li>)}</ul>
      </details>) : <p className="adm29-note">אין המלצות ממתינות.</p>}</ReadState>
    </section>

    <section className="adm29-panel" aria-label="ערוצי התראה">
      <h3>ערוצי התראה למנהל</h3>
      <ReadState state={channels} label="ערוצי התראה">{rows => rows.length ? <ul className="adm29-rows">{rows.map(r => <li key={r.channel}><span>{r.channel}<small>עודכן {when(r.updated_at)}</small></span><span className="sod29-chip">{r.enabled ? "פעיל" : "כבוי"}</span></li>)}</ul> : <p className="adm29-note">לא הוגדרו ערוצים.</p>}</ReadState>
      <p className="adm29-note">כדי לא להציף: המרכז מציג מספרים וממתינים, ואינו שולח התראות חדשות.</p>
    </section>
  </div>;
}
