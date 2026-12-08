// Post-release acceptance of the runtime-incident monitoring (8.12.2026): did the SERVER receive an app_health/runtime_error event from the released
// build? The rows come from the read-only query supabase/proposed/runtime-incident-receipt-20261208/receipt.readonly.sql (saved as JSON). The verdict is
// RECEIVED only for real rows after the release; having no rows is NONE_YET (UNVERIFIED, never a success and never a failure); malformed rows are FAIL.
import { INCIDENT_REASONS, INCIDENT_STAGES } from "../../src/lib/appHealthIncident2029.js";

const OWN_PROPS = ["reason", "stage"];
export function evaluateReceipt(rows, { releaseAt, until = null, path = null } = {}) {
  if (!releaseAt || !Number.isFinite(Date.parse(releaseAt))) return { verdict: "FAIL", why: "releaseAt (the time the build became live on the apex) is required" };
  const from = Date.parse(releaseAt), to = until ? Date.parse(until) : Infinity;
  const list = Array.isArray(rows) ? rows : [];
  const inWindow = list.filter(r => { const t = Date.parse(r?.ts); return Number.isFinite(t) && t >= from && t <= to; });
  // Rows written by tests or tools carry no route (the public route label is always present on a real page). They are counted, never accepted.
  const withoutRoute = inWindow.filter(r => !r.path);
  const real = inWindow.filter(r => r.path && (!path || r.path === path) && r.is_bot === false);
  const bad = [];
  for (const r of real) {
    const keys = Object.keys(r.props || {}).filter(k => !OWN_PROPS.includes(k));
    if (keys.length) bad.push(`${r.ts}: unexpected props ${keys.join(",")}`);
    if (!INCIDENT_REASONS.includes(r.props?.reason) || !INCIDENT_STAGES.includes(r.props?.stage)) bad.push(`${r.ts}: tokens outside the closed sets`);
    if (r.event_type && r.event_type !== "runtime_error") bad.push(`${r.ts}: event_type ${r.event_type}`);
  }
  const counts = { inWindow: inWindow.length, real: real.length, withoutRoute: withoutRoute.length };
  if (bad.length) return { verdict: "FAIL", why: bad.slice(0, 3).join("; "), counts };
  if (!real.length) return { verdict: "NONE_YET", why: "no real event after the release: neither proof the monitoring works nor that nothing fails; run the controlled check (needs ZURIEL's approval) or wait for a real incident", counts };
  return { verdict: "RECEIVED", counts, first: real[0].ts, last: real[real.length - 1].ts };
}
