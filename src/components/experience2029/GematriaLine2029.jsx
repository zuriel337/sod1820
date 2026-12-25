// ONE gematria line for the whole site (337, 24.12.2026): the number in the sapphire medallion with the gold ring, the phrase beside it, the method, who added it and when.
// It is the look of the Home row "גימטריות חדשות", lifted into one component so the Home, the Remez community stream and the writer pages show the same line and keep one copy.
// Props in, markup out: it reads nothing, owns no calculation and guesses no method. The number and the phrase are the shared gematria controls (GemOperand2029) that open the one
// Number window. Credit is shown only where the caller gives a public name (never the owner's).
import React from "react";
import { Link } from "react-router-dom";
import { GemExpression2029, GemValue2029 } from "./GemOperand2029.jsx";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { writerHref } from "../../lib/research/discoveryCenter2029.js";
import "./gematriaLine2029.css";

const METHOD_MISSING = "לא נרשמה שיטה";

export default function GematriaLine2029({ value, phrase, method = null, methodLabel = null, creditName = null, creditSlug = null, at = null, state = null, as: Tag = "div", className = "", ...rest }) {
  const writer = creditName ? writerHref(creditSlug) : null, label = method ? (methodLabel || method) : METHOD_MISSING;
  return <Tag className={`r29 gl29 ${className}`.trim()} data-new-gematria={value} data-state={state || undefined} {...rest}>
    <span className="r29-medal gl29-medal" dir="ltr" data-long={value > 999 || undefined} data-huge={value > 99999 || undefined}>
      <GemValue2029 className="gl29-num" value={value} phrase={phrase} method={method} /></span>
    <span className="gl29-words">
      <strong dir="auto"><GemExpression2029 phrase={phrase} value={value} method={method} /><i data-method={method ? "stated" : "missing"}> · {label}</i></strong>
      {creditName ? <small>מאת {writer ? <Link to={writer}>{creditName}</Link> : creditName}</small> : null}
      {at ? <small><time dateTime={at}>{recordTimeLabel(at, "relative")}</time></small> : null}
    </span>
  </Tag>;
}
