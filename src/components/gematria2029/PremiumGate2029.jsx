import React from "react";
import { ACCESS_STATE, PREMIUM_GATE_COPY, TRIAL_POLICY, eligibilityOf } from "../../lib/research/calculatorEligibility2029.js";
import "./premiumGate2029.css";

// The royal premium gate of the calculator (ZURIEL 10.12.2026, task 337). A DISPLAY of an advanced capability that is premium-eligible under platform_tiers_law v6:
// what it is, what stays open to everyone, and (for the future) that a limited trial may exist. It enforces nothing and charges nothing: there is no price, no quota and
// no purchase control. The administrator sees the capability itself with a small test badge instead of the gate. Nothing runs behind the gate (§15).
export function PremiumTestBadge2029({ access }) {
  if (access?.state !== ACCESS_STATE.ADMIN_TEST) return null;
  return <span className="sod29-premium-badge" data-premium-badge title={PREMIUM_GATE_COPY.adminNote}>{PREMIUM_GATE_COPY.adminNote}</span>;
}

export default function PremiumGate2029({ access, children = null, compact = false, onOpenBasic = null, basicLabel = "לשלבי החישוב הפתוחים" }) {
  const entry = access?.entry || eligibilityOf(access?.feature);
  if (access?.state === ACCESS_STATE.UNRESOLVED) return <p className="sod29-premium-wait" role="status">בודק זכאות…</p>;
  if (access?.state !== ACCESS_STATE.PREMIUM_REQUIRED) return children;
  return <section className={`sod29-premium-gate r29-card${compact ? " is-compact" : ""}`} data-premium-gate={access?.feature || "unknown"} data-r29-surface="front" aria-label={`${PREMIUM_GATE_COPY.title}: ${entry?.label || ""}`}>
    <span className="sod29-premium-crown" aria-hidden="true">♕</span>
    <div className="sod29-premium-copy">
      <b>{PREMIUM_GATE_COPY.title}</b>
      {entry ? <strong>{entry.label}</strong> : null}
      <p>{PREMIUM_GATE_COPY.lead}</p>
      {compact ? null : <p className="sod29-premium-open">{PREMIUM_GATE_COPY.open}</p>}
      <small>{TRIAL_POLICY.offered ? "" : PREMIUM_GATE_COPY.trial} {PREMIUM_GATE_COPY.noBilling}</small>
    </div>
    {typeof onOpenBasic === "function" ? <button type="button" className="r29-btn is-quiet" onClick={onOpenBasic}>{basicLabel}</button> : null}
  </section>;
}
