import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import { attachCipherAudit, loadCipherCensus } from "../../lib/elsCensusReview.js";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { ElsCensusView } from "./ElsCensusView2029.jsx";
const ElsCensusHistory2029 = React.lazy(() => import("./ElsCensusHistory2029.jsx"));

export default function ElsCensus2029({ principal }) {
  const [state, setState] = useState({ loading: true });
  const [revision, setRevision] = useState(0);
  const [tab, setTab] = useState("records");
  const [historyOpened, setHistoryOpened] = useState(false);
  const [auditRows, setAuditRows] = useState(null);
  const request = useCallback(async (params, signal) => {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (!token || data.session.user.id !== principal || signal.aborted) throw new Error("נדרש אימות מנהל");
    const response = await fetch("/api/els-census?" + params, {
      cache: "no-store", credentials: "omit", redirect: "error", signal, headers: { Authorization: "Bearer " + token },
    });
    if (!response.ok) throw new Error("מקור המפקד אינו זמין");
    const payload = await response.json();
    if (!Array.isArray(payload.rows)) throw new Error("מקור המפקד החזיר תשובה לא תקינה");
    return payload;
  }, [principal]);
  useEffect(() => {
    const abort = new AbortController();
    setState({ loading: true });
    request(new URLSearchParams(), abort.signal).then(({ rows, snapshotAt }) => {
      if (!abort.signal.aborted) setState({ rows, snapshotAt });
    }).catch(async () => {
      if (abort.signal.aborted) return;
      try {
        const rows = await loadCipherCensus(supabase, principal, abort.signal);
        if (!abort.signal.aborted) setState({ rows, auditUnavailable: true });
      } catch {
        if (!abort.signal.aborted) setState({ error: true });
      }
    });
    return () => abort.abort();
  }, [principal, request, revision]);

  return <>
    <nav className="sod29-section r29" aria-label="ממשק מפקד הצפנים">
      <div className="sod29-actions">
        <button type="button" className="r29-btn" aria-pressed={tab === "records"} onClick={() => setTab("records")}>צפנים שמורים</button>
        <button type="button" className="r29-btn" aria-pressed={tab === "history"} onClick={() => { setHistoryOpened(true); setTab("history"); }}>היסטוריית חיפושים</button>
      </div>
    </nav>
    <div hidden={tab !== "records"}>
      {state.loading ? <CanonicalProgress compact title="טוען את מפקד הצפנים" phase="קריאה ואימות מול מקור האותיות" /> : null}
      {state.error ? <section className="sod29-section" role="alert">
        <p>טעינת המפקד נכשלה.</p><button type="button" className="sod29-action" onClick={() => setRevision(value => value + 1)}>טעינה מחדש</button>
      </section> : null}
      {state.rows ? <>
        {state.auditUnavailable ? <p role="status">הרשומות נטענו. אימות מהשרת אינו זמין כרגע.</p> : null}
        <ElsCensusView rows={auditRows || state.rows} snapshotAt={state.snapshotAt} onLoadAudit={bundle => {
          const joined = attachCipherAudit(state.rows, bundle);
          setAuditRows(joined);
          return `נטענו תוצאות אימות התואמות ל־${joined.filter(row => row.audit).length.toLocaleString("he-IL")} רשומות.`;
        }} />
      </> : null}
    </div>
    {historyOpened ? <div hidden={tab !== "history"}><React.Suspense fallback={<CanonicalProgress compact title="פותח את היסטוריית החיפושים" />}>
      <ElsCensusHistory2029 request={request} />
    </React.Suspense></div> : null}
  </>;
}
