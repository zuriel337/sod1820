import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import { attachCipherAudit, loadCipherCensus } from "../../lib/elsCensusReview.js";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { ElsCensusView } from "./ElsCensusView2029.jsx";

export default function ElsCensus2029({ principal }) {
  const [state, setState] = useState({ loading: true });
  const [revision, setRevision] = useState(0);
  const [auditRows, setAuditRows] = useState(null);
  useEffect(() => {
    const abort = new AbortController();
    setState({ loading: true });
    loadCipherCensus(supabase, principal, abort.signal).then(
      rows => !abort.signal.aborted && setState({ rows }),
      () => !abort.signal.aborted && setState({ error: true }),
    );
    return () => abort.abort();
  }, [principal, revision]);
  if (state.loading) return <CanonicalProgress compact title="טוען את מפקד הצפנים" phase="קריאת המטריצות השמורות" />;
  if (state.error) return <section className="sod29-section" role="alert">
    <p>טעינת המפקד נכשלה.</p><button type="button" className="sod29-action" onClick={() => setRevision(value => value + 1)}>טעינה מחדש</button>
  </section>;
  return <ElsCensusView rows={auditRows || state.rows} onLoadAudit={bundle => {
    const joined = attachCipherAudit(state.rows, bundle);
    setAuditRows(joined);
    return `נטענו תוצאות אימות התואמות ל־${joined.filter(row => row.audit).length.toLocaleString("he-IL")} רשומות.`;
  }} />;
}
