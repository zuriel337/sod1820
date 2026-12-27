// What the dial of a room shows about its number, read after the page is readable. One lazy piece; the sheet behind it is the site's own.
import React, { Suspense, lazy, useState } from "react";
import { formsFor, he } from "./gaugeModels2029.js";
import { useGaugeFacts } from "./useGaugeFacts2029.js";

const Depth = lazy(() => import("./RoyalGaugeDepth2029.jsx"));
export default function NumberRing2029({ screen, value, readers }) {
  const [open, setOpen] = useState(false), { spec, facts } = useGaugeFacts(screen, { readers, value, open }), found = facts?.findings;
  if (!found?.total) return null;
  const forms = formsFor(facts, [spec.top, ...spec.deep]); if (!forms.length) return null;
  const words = found.total === 1 ? "ממצא אחד" : `${he(found.total)} ממצאים`;
  // Escape closes the depth, and only the depth: what stands under it (an opened method of the calculator) stays.
  return <><button type="button" className="hall-dial-facts" aria-haspopup="dialog" aria-label={`${words} על ${he(value)}, מהם אושרו ${he(found.approved)}. לפתיחת הנתונים`} onClick={() => setOpen(true)}>
    <svg viewBox="0 0 112 112" aria-hidden="true">{found.approved ? <circle cx="56" cy="56" r="53" pathLength="100" strokeDasharray={`${Math.max(2, 100 * found.approved / found.total)} 100`} transform="rotate(-90 56 56)" /> : null}</svg><small>{words}</small></button>
    {open ? <span onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } }}><Suspense fallback={null}><Depth screen={screen} facts={facts} forms={forms} first={forms[0].id} onClose={() => setOpen(false)} /></Suspense></span> : null}</>;
}
