// Royal Community stream — a gematria line (337, 24.12.2026), the same line as the Home row "גימטריות חדשות": the number in the sapphire medallion, the phrase beside it,
// who added it and when. The number and the phrase are the shared gematria controls that open the one Number window. Props in, markup out; it reads nothing.
import React from "react";
import { Link } from "react-router-dom";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { writerHref } from "../../lib/research/discoveryCenter2029.js";

export default function GematriaEntry6({ msg }) {
  const g = msg.gem, writer = writerHref(msg.slug), method = g.method === "רגיל" ? null : g.method;
  return <div className="t6-msg t6-gem" data-source="gematria" data-new-gematria={g.value}>
    <span className="r29-medal t6-gem-medal" dir="ltr" data-long={g.value > 999 || undefined} data-huge={g.value > 99999 || undefined}>
      <GemValue2029 className="t6-gem-num" value={g.value} phrase={g.phrase} method={g.method} /></span>
    <div className="t6-gem-words">
      <strong dir="auto"><GemExpression2029 phrase={g.phrase} value={g.value} method={g.method} />{method ? <i> · {g.methodLabel}</i> : null}</strong>
      <small>מאת {writer ? <Link to={writer}>{msg.writer}</Link> : msg.writer} · נוספה לספרייה</small>
      <small><time dateTime={msg.at}>{recordTimeLabel(msg.at, "relative")}</time></small>
    </div>
  </div>;
}
