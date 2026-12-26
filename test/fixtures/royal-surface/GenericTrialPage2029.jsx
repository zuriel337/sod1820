// WRONG ON PURPOSE: the same room as any kit would write it. test/royal-surface-gate-337.test.mjs proves that each fault is refused by name.
import { useState } from "react";
import "./genericTrialPage2029.css";

export default function GenericTrialPage2029({ loading, error }) {
  const [open, setOpen] = useState(false);
  if (loading) return <div className="gt-loading"><span className="gt-spinner" /><p>טוען…</p></div>;
  return <main className="gt-page">
    <div className="gt-card" style={{ background: "#ffffff", border: "1px solid #e5e7eb", borderRadius: 12 }}><h1>חדר ניסיון</h1><p>כרטיס לבן על רקע אפור.</p></div>
    {error && <div className="gt-error" role="alert">שגיאה</div>}
    <input className="gt-input" placeholder="לכתוב מילה" />
    <button className="gt-button" onClick={() => { if (window.confirm("למחוק?")) setOpen(true); }}>שליחה</button>
    {open && <div className="gt-modal" role="dialog" aria-modal="true"><p>חלונית פרטית</p></div>}
  </main>;
}
