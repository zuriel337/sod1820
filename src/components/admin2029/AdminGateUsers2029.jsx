// Gate: משתמשים וקהילה. Reads the existing admin_users_overview / admin_user_journey / admin_retention; roles are shown, never
// changed here (permissions are a ZURIEL gate, CLAUDE.md §0.4). Community moderation stays in the community surface.
// ✓ Manual community verification (ZURIEL, 6.12.2026): an admin verifies / revokes a member in the EXISTING trust state (admin_set_community_verified_v1); not a role or permission change.
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getCommunityVerification, getRetention, getUserJourney, getUsersOverview, setCommunityVerified } from "../../lib/supabaseApi2029.js";
import { ReadState, Reading, Stat, fmt, useAdminRead, when } from "./adminShared2029.jsx";

const VERIFY_ERRORS = { unavailable: "האימות עדיין לא פעיל בשרת (ממתין לאישור).", admin_only: "רק מנהל רשאי לאמת.", not_found: "המשתמש לא נמצא.", failed: "הפעולה נכשלה. אפשר לנסות שוב." };

const SORTS = [
  { id: "recent", label: "פעילות אחרונה" },
  { id: "new", label: "הרשמה" },
  { id: "active", label: "ימי פעילות" },
  { id: "ai", label: "עלות בינה" },
];

export default function AdminGateUsers2029() {
  const users = useAdminRead(getUsersOverview, []);
  const retention = useAdminRead(() => getRetention(30), []);
  const [sort, setSort] = useState("recent");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);
  const [rev, setRev] = useState(0), [busy, setBusy] = useState(null), [verifyNote, setVerifyNote] = useState("");
  const verification = useAdminRead(getCommunityVerification, [rev]);
  const verifiedEmails = useMemo(() => new Set((verification.data?.rows || []).map(row => String(row.email || "").toLowerCase())), [verification.data]);
  const toggleVerified = async (email, verified) => {
    setBusy({ email, since: Date.now() }); setVerifyNote("");
    const result = await setCommunityVerified(email, verified);
    setBusy(null);
    setVerifyNote(result.ok ? (verified ? "המשתמש אומת: הודעותיו יפורסמו מיד." : "האימות בוטל: חוזרים לכללי האמון הרגילים.") : VERIFY_ERRORS[result.error] || VERIFY_ERRORS.failed);
    if (result.ok) setRev(value => value + 1);
  };
  const list = Array.isArray(users.data) ? users.data : [];
  const stats = useMemo(() => {
    const now = Date.now(), d7 = now - 7 * 864e5, d30 = now - 30 * 864e5;
    const at = v => Date.parse(v || "") || 0;
    return {
      total: list.length,
      online: list.filter(u => u.online).length,
      new7: list.filter(u => at(u.registered) >= d7).length,
      new30: list.filter(u => at(u.registered) >= d30).length,
      active30: list.filter(u => at(u.last_seen) >= d30 || at(u.last_sign_in) >= d30).length,
      admins: list.filter(u => u.role === "admin").length,
    };
  }, [list]);
  const shown = useMemo(() => {
    const key = { recent: u => Date.parse(u.last_seen || u.last_sign_in || "") || 0, new: u => Date.parse(u.registered || "") || 0, active: u => Number(u.active_days) || 0, ai: u => Number(u.ai_cost) || 0 }[sort];
    return list.filter(u => !query || `${u.email || ""} ${u.role || ""} ${u.tier || ""}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => key(b) - key(a)).slice(0, 80);
  }, [list, sort, query]);

  return <div className="adm29-gate-body" data-admin-users="true">
    <section className="adm29-panel" aria-label="תמונת משתמשים">
      <h3>רשומים ופעילים</h3>
      <ReadState state={users} label="משתמשים">{() => <div className="adm29-stats">
        <Stat label="רשומים" value={fmt(stats.total)} /><Stat label="מחוברים עכשיו" value={fmt(stats.online)} />
        <Stat label="חדשים בשבוע" value={fmt(stats.new7)} /><Stat label="חדשים בחודש" value={fmt(stats.new30)} />
        <Stat label="פעילים בחודש" value={fmt(stats.active30)} /><Stat label="מנהלים" value={fmt(stats.admins)} />
      </div>}</ReadState>
      <ReadState state={retention} label="התמדה לפי שבוע הרשמה">{d => <details><summary>מי חזר, לפי שבוע ההרשמה (פעילים בשבוע האחרון)</summary>
        <ul className="adm29-rows">{(d.cohorts || []).slice(0, 12).map(row => <li key={row.week}><span>שבוע {row.week}</span><span className="adm29-num">{fmt(row.active)} / {fmt(row.size)}</span></li>)}</ul>
      </details>}</ReadState>
    </section>

    <section className="adm29-panel" aria-label="רשימת המשתמשים">
      <div className="adm29-panel-head">
        <h3>משתמשים</h3>
        <div className="adm29-seg" role="group" aria-label="מיון">{SORTS.map(s => <button key={s.id} type="button" className="r29-chip" aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>{s.label}</button>)}</div>
      </div>
      <div className="adm29-form"><label>חיפוש<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="מייל, תפקיד או מסלול" /></label></div>
      <ReadState state={users} label="משתמשים">{() => <ul className="adm29-rows">{shown.map(u => <li key={u.email || u.registered}>
        <span><bdi dir="ltr">{u.email || "—"}</bdi>{u.online ? " ●" : ""}
          <small>נרשם {when(u.registered)} · נראה {when(u.last_seen || u.last_sign_in)} · {fmt(u.active_days)} ימי פעילות{u.ai_calls ? ` · ${fmt(u.ai_calls)} קריאות בינה` : ""}</small></span>
        <span className="adm29-row">{u.role === "admin" ? <span className="sod29-chip">מנהל</span> : null}{verifiedEmails.has(String(u.email || "").toLowerCase()) ? <span className="sod29-chip" data-community-verified="true" title="אומת ידנית על ידי מנהל">✓ מאומת</span> : null}{u.tier && u.tier !== "free" ? <span className="sod29-chip">{u.tier}</span> : null}
          {u.email && verification.data?.available ? <button type="button" className="r29-btn is-quiet" data-community-verify={verifiedEmails.has(String(u.email).toLowerCase()) ? "revoke" : "verify"} disabled={Boolean(busy)} onClick={() => toggleVerified(u.email, !verifiedEmails.has(String(u.email).toLowerCase()))}>{verifiedEmails.has(String(u.email).toLowerCase()) ? "בטל אימות" : "אמת"}</button> : null}
          <button type="button" className="r29-btn is-quiet" onClick={() => setOpen(open === u.email ? null : u.email)} aria-expanded={open === u.email}>מסע</button></span>
      </li>)}</ul>}</ReadState>
      {busy ? <Reading label={`מעדכן אימות · ${busy.email}`} /> : null}
      {verifyNote ? <p className="adm29-note" role="status" data-community-verify-note="true">{verifyNote}</p> : null}
      {verification.data && verification.data.available === false ? <p className="adm29-note is-centred">אימות ידני של משתמשים עוד לא פעיל בשרת.</p> : null}
      {open ? <UserJourney email={open} /> : null}
    </section>

    <section className="adm29-panel" aria-label="קהילה">
      <h3>קהילה, כותבים ותורמים</h3>
      <p className="adm29-note is-centred">תרומות, דיווחים והודעות אורחים מוכרעים במרכז ההודעות והאישורים. שינוי הרשאה או תפקיד אינו נעשה מכאן.</p>
      <div className="adm29-row"><Link className="r29-btn is-quiet" to="/admin?gate=inbox&type=contributions">תרומות שמחכות</Link><Link className="r29-btn is-quiet" to="/community">הקהילה</Link><Link className="r29-btn is-quiet" to="/stats">סטטיסטיקה ציבורית</Link></div>
    </section>
  </div>;
}

const ACTIVITY = { visit: "ביקור", gematria: "חישוב גימטריה", search: "חיפוש", save: "שמירה", share: "שיתוף", ai: "ניתוח בינה" };
function UserJourney({ email }) {
  const journey = useAdminRead(() => getUserJourney(email), [email]);
  return <div className="adm29-panel" data-admin-user-journey="true">
    <h3>מסע · <bdi dir="ltr">{email}</bdi></h3>
    <ReadState state={journey} label="מסע המשתמש">{d => {
      if (d.error) return <p className="adm29-note is-centred">המשתמש לא נמצא.</p>;
      const rows = Array.isArray(d.recent) ? d.recent : [], searches = Array.isArray(d.searches) ? d.searches : [];
      return <>
        <div className="adm29-stats"><Stat label="ימי פעילות" value={fmt(d.active_days)} /><Stat label="פעולות" value={fmt(d.total_activities)} /><Stat label="ימים מאז ההרשמה" value={fmt(d.days_since_register)} /><Stat label="קריאות בינה" value={fmt(d.ai?.calls)} /></div>
        {rows.length ? <ul className="adm29-rows">{rows.slice(0, 40).map((row, i) => <li key={i}><span>{ACTIVITY[row.kind] || row.kind || "פעולה"}<small><bdi>{row.title || row.ref || ""}</bdi></small></span><span className="adm29-note">{when(row.ts)}</span></li>)}</ul> : <p className="adm29-note is-centred">אין פעולות רשומות.</p>}
        {searches.length ? <details><summary>מה חישב הכי הרבה</summary><ul className="adm29-rows">{searches.map(row => <li key={row.term}><span><bdi>{row.term}</bdi></span><span className="adm29-num">{fmt(row.n)}</span></li>)}</ul></details> : null}
      </>;
    }}</ReadState>
  </div>;
}
