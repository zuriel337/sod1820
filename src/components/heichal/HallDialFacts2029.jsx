// What the dial of a room shows about its number, read after the page is readable. One lazy piece; the sheet behind it is the site's own.
import React, { Suspense, lazy, useState } from "react";
import { formsFor, he } from "../gauges2029/gaugeModels2029.js";
import { useGaugeFacts } from "../gauges2029/useGaugeFacts2029.js";

const Depth = lazy(() => import("../gauges2029/RoyalGaugeDepth2029.jsx"));
export default function HallDialFacts2029({ screen, value, readers }) {
  const [open, setOpen] = useState(false), { spec, facts } = useGaugeFacts(screen, { readers, value, open }), found = facts?.findings;
  if (!found?.total) return null;
  const forms = formsFor(facts, [spec.top, ...spec.deep]); if (!forms.length) return null;
  const words = found.total === 1 ? "ממצא אחד" : `${he(found.total)} ממצאים`;
  return <><button type="button" className="hall-dial-facts" aria-haspopup="dialog" aria-label={`${words} על ${he(value)}, מהם אושרו ${he(found.approved)}. לפתיחת הנתונים`} onClick={() => setOpen(true)}>
    <svg viewBox="0 0 112 112" aria-hidden="true"><circle cx="56" cy="56" r="53" pathLength="100" strokeDasharray={`${Math.max(2, 100 * found.approved / found.total)} 100`} transform="rotate(-90 56 56)" /></svg><small>{words}</small></button>
    {open ? <Suspense fallback={null}><Depth screen={screen} facts={facts} forms={forms} first={forms[0].id} onClose={() => setOpen(false)} /></Suspense> : null}</>;
}
