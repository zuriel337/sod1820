// The thread of light at the head of the Hall (ZURIEL 337, 25.12.2026: "שורה מלכותית דקה של מספרים נחקרים"): what people research, as lamps on one gold thread.
// The same facts, the same drawing and the same open sheet as every gauge of the family; only the numbers stand on the line itself. The light of a lamp follows its place, never a count.
import React, { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import RoyalGauge2029 from "./RoyalGauges2029.jsx";
import { useGaugeFacts } from "./useGaugeFacts2029.js";
import { formsFor, gaugeSentence, he } from "./gaugeModels2029.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import "./royalGauges2029.css";
const Depth = lazy(() => import("./RoyalGaugeDepth2029.jsx"));
const MAX = 13;

export default function TrendThread2029({ readers }) {
  const [open, setOpen] = useState(false), { spec, facts } = useGaugeFacts("heichal", { readers, open });
  if (!facts?.trends) return null;
  const list = [...facts.trends.numbers, ...facts.trends.phrases].sort((a, b) => a.place - b.place).slice(0, MAX), last = Math.max(2, list.at(-1).place);
  return <div className="rg29 hp337">
    <button type="button" className="hp337-name" aria-haspopup="dialog" aria-label={`${gaugeSentence("trends", facts)}. לפתיחת הנתונים`} onClick={() => setOpen(true)}>
      <RoyalGauge2029 form="trends" facts={facts} size="line" /><span>מה חוקרים<small>בשבועיים האחרונים</small></span>
    </button>
    <ol className="hp337-thread" aria-label="המספרים הנחקרים ביותר, לפי הסדר">{list.map((x, i) => <li key={x.phrase || x.n} style={{ "--k": 1 - (x.place - 1) / (last - 1), "--i": i }} data-first={x.place === 1 || undefined}>
      <Link to={x.phrase ? numberExpressionFocusHref(x.value, { expression: x.phrase }) : `/number/${x.n}`}><bdi>{x.phrase || he(x.n)}</bdi>{x.turn ? <i data-turn={x.turn} role="img" aria-label={x.turn > 0 ? "בעלייה" : "בירידה"} /> : null}</Link></li>)}</ol>
    {open ? <Suspense fallback={null}><Depth screen="heichal" facts={facts} forms={formsFor(facts, [spec.top, ...spec.deep])} first="trends" onClose={() => setOpen(false)} /></Suspense> : null}
  </div>;
}
