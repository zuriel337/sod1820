// Royal Community stream — a gematria entry (337, 24.12.2026): the value as the large numeral of the entry, the phrases that equal it beside it, who added them and when.
// Props in, markup out; it reads nothing. A value with several phrases of one person is one entry; a single phrase also shows its other methods.
import React from "react";
import { Link } from "react-router-dom";

const METHODS = Object.freeze([["gadol", "גדול"], ["siduri", "סידורי"], ["kadmi", "קדמי"]]);
const when = iso => { try { return new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)); } catch { return ""; } };
const num = n => n.toLocaleString("he-IL");

export default function GematriaEntry6({ msg }) {
  const g = msg.gem, single = g.phrases.length === 1 && g.more === 0;
  return <div className="t6-msg t6-gem" data-source="gematria">
    <p className="t6-gem-by"><b>{msg.writer}</b> · נוספה לספרייה <time dateTime={msg.at}>{when(msg.at)}</time></p>
    <div className="t6-gem-body">
      <p className="t6-gem-value"><b aria-label={`הערך ${g.value}`}>{num(g.value)}</b><small>גימטריה רגילה</small></p>
      <ul className="t6-gem-phrases" aria-label={`ביטויים בערך ${g.value}`}>
        {g.phrases.map(p => <li key={p.phrase}><span className="t6-gem-phrase" dir="auto">{p.phrase}</span>
          {single && METHODS.some(([k]) => p[k] && p[k] !== g.value) && <span className="t6-gem-methods">{METHODS.filter(([k]) => p[k] && p[k] !== g.value).map(([k, label]) => <span key={k}><small>{label}</small> {num(p[k])}</span>)}</span>}</li>)}
        {g.more > 0 && <li className="t6-gem-more">ועוד {g.more} ביטויים באותו ערך</li>}
      </ul>
    </div>
    <p className="t6-gem-foot"><Link to={`/number/${g.value}`}>כל מה שיש על {num(g.value)} ←</Link></p>
  </div>;
}
