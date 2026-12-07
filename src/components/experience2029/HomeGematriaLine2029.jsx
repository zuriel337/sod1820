import React from "react";
import { Link } from "react-router-dom";
import { HOME_GEMATRIA_LINE_2029 as LINE } from "../../lib/research/homeGematriaLine2029.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import { GemExpression2029, GemValue2029, CoverText2029 } from "./GemOperand2029.jsx";

// One royal gematria line above the Home search (ZURIEL 2.12.2026): the gold coin of the Royal layer holds the number, the phrase and its contributor stand beside it,
// and the whole line opens the number's own page focused on this phrase. Data and its provenance: lib/research/homeGematriaLine2029.js.
export default function HomeGematriaLine2029() {
  const href = numberExpressionFocusHref(LINE.value, { expression: LINE.phrase, method: LINE.method });
  // ZURIEL 7.12.2026: the line is a group: the line itself opens the number's page through the stretched cover, and the number and the phrase are the shared controls above it.
  return <div className="h29-gem-line r29" data-home-gematria-line={LINE.recordId}>
    <Link className="h29-gem-line-cover" to={href}><CoverText2029>{`${LINE.label}: ${LINE.phrase} = ${LINE.value}`}</CoverText2029></Link>
    <span className="r29-coin"><b><GemValue2029 value={LINE.value} phrase={LINE.phrase} method={LINE.method ?? null} /></b></span>
    <span className="h29-gem-line-text"><small>{LINE.label}</small><strong><GemExpression2029 phrase={LINE.phrase} value={LINE.value} method={LINE.method ?? null} /></strong></span>
  </div>;
}
