import React from "react";
import { Link } from "react-router-dom";
import { HOME_GEMATRIA_LINE_2029 as LINE } from "../../lib/research/homeGematriaLine2029.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";

// One royal gematria line above the Home search (ZURIEL 2.12.2026): the gold coin of the Royal layer holds the number, the phrase and its contributor stand beside it,
// and the whole line opens the number's own page focused on this phrase. Data and its provenance: lib/research/homeGematriaLine2029.js.
export default function HomeGematriaLine2029() {
  const href = numberExpressionFocusHref(LINE.value, { expression: LINE.phrase, method: LINE.method });
  return <Link className="h29-gem-line r29" to={href} data-home-gematria-line={LINE.recordId} aria-label={`${LINE.label}: ${LINE.phrase} = ${LINE.value}`}>
    <span className="r29-coin"><b>{LINE.value}</b></span>
    <span className="h29-gem-line-text"><small>{LINE.label}</small><strong>{LINE.phrase}</strong></span>
  </Link>;
}
