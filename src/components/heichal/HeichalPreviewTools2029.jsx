import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { isSavedCipherAnchorContext } from "../../lib/research/savedCipherContinuation.js";

const SpatialGlyphScene2029 = React.lazy(() => import("../experience2029/SpatialGlyphScene2029.jsx"));

export default function HeichalPreviewTools2029({ onReturnExact }) {
  const { context } = useResearch();
  const [shownExpression, setShownExpression] = useState(null);
  const expression = context?.selection?.expression || (context?.subject?.type === "phrase" ? context.subject.label : null);
  const canShowGlyphs = typeof expression === "string" && expression.length <= 120 && /[א-ת]/.test(expression);
  const showGlyphs = canShowGlyphs && shownExpression === expression;
  const hasCipher = isSavedCipherAnchorContext(context);
  return <section className="sod29-section" aria-label="מעברים מההיכל">
    <div className="sod29-actions">
      <Link className="sod29-action" to={context?.subject ? "/world?focus=context" : "/world"}>לעולם</Link>
      {hasCipher
        ? <button className="sod29-action" type="button" onClick={onReturnExact}>פתיחת מטריצת המקור</button>
        : <Link className="sod29-action" to="/code?mode=research">לחקר מטריצות</Link>}
      <Link className="sod29-action" to="/world?view=explore&kind=spatial">המחשות מרחביות בעולם</Link>
      {canShowGlyphs ? <button className="sod29-action" type="button" aria-expanded={showGlyphs}
        onClick={() => setShownExpression(showGlyphs ? null : expression)}>מרחב האותיות של הביטוי</button> : null}
    </div>
    {showGlyphs ? <React.Suspense fallback={<p role="status">טוען את המחשת האותיות…</p>}>
      <SpatialGlyphScene2029 key={expression} expression={expression} surface="heichal" />
    </React.Suspense> : null}
  </section>;
}
