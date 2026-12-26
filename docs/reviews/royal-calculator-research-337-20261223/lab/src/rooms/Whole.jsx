import { Suspense, lazy, useMemo, useRef, useState } from "react";
import { foldedProfile, labelOf, meetingPartners, metaOf, onlyHeb, profileOf, relationsOf } from "../engine.js";
import { NumberLink } from "../ui.jsx";
import { Discovery, Line } from "./Line.jsx";
import { Loom } from "./Loom.jsx";
import { Leaf } from "./Leaf.jsx";
const Body = lazy(() => import("./Body.jsx"));

/** Recommended combination: the line stays, one depth opens below it. */
export function Whole(props) {
  const { expression, method, onMethod, onExpression, onOther, other } = props;
  const [depth, setDepth] = useState(null);
  const below = useRef(null);
  const partner = useMemo(() => (onlyHeb(expression).length ? meetingPartners(expression, 1)[0] : null), [expression]);
  const n = profileOf(expression).find((r) => r.key === method)?.value;
  const rel = n ? relationsOf(n) : null;
  const open = (id, before) => { before?.(); setDepth(depth === id ? null : id); };
  const meet = (w) => { onOther(w); setDepth("knot"); requestAnimationFrame(() => below.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })); };
  const gates = [
    { id: "knot", ask: "עם מי היא נפגשת?", hint: partner ? `למשל עם ${partner.expression}` : "להשוות לביטוי נוסף" },
    { id: "body", ask: "איך היא בנויה?", hint: "לסובב ולחתוך את המילה" },
    { id: "leaf", ask: "מה כתוב עליה?", hint: rel ? `${rel.posts.length + rel.topics.length} מקורות במאגר` : "אותיות, מספר ומקורות" },
    { id: "ledger", ask: "כל החישובים", hint: "הטבלה לחוקר" },
  ];
  return (
    <>
      <Line {...props} autoFocus={false} />
      <Discovery expression={expression} method={method} onExpression={onExpression} onMeet={meet} />
      {onlyHeb(expression).length ? <div className="gates" role="group" aria-label="להעמיק">
        {gates.map((g) => <button key={g.id} type="button" aria-expanded={depth === g.id} aria-controls="depth" onClick={() => open(g.id, g.id === "knot" && partner && !other.trim() ? () => onOther(partner.expression) : undefined)}><b>{g.ask}</b><span>{g.hint}</span></button>)}
      </div> : null}
      <div id="depth" ref={below} className="depth">
        {depth === "knot" ? <Loom {...props} embedded /> : null}
        {depth === "body" ? <Suspense fallback={<div className="hold" role="status"><p className="wait">הגוף נטען</p></div>}><Body {...props} /></Suspense> : null}
        {depth === "leaf" ? <Leaf {...props} /> : null}
        {depth === "ledger" ? <Ledger expression={expression} method={method} onMethod={onMethod} /> : null}
      </div>
    </>
  );
}

/** Everything at once for a researcher: each calculation, what it depends on, and which ones land on the same number. */
export function Ledger({ expression, method, onMethod }) {
  const rows = foldedProfile(expression);
  const count = rows.reduce((m, r) => m.set(r.value, (m.get(r.value) || 0) + 1), new Map());
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText([expression, ...rows.map((r) => `${r.label}\t${r.value ?? ""}`)].join("\n")); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { setCopied(false); } };
  const verified = rows.filter((r) => r.status === "verified").length;
  return (
    <section className="ledger" aria-label="כל החישובים">
      <p className="tally">{verified === rows.length ? `${rows.length} חישובים שונים, כולם מאומתים במנוע.` : `${rows.length} חישובים שונים. ${verified ? `${verified} מאומתים, השאר` : "כולם"} בחישוב מיידי שממתין לאימות המנוע.`} שיטות שחייבות לתת אותו מספר בביטוי הזה מוצגות יחד.</p>
      <table>
        <thead><tr><th scope="col">שיטה</th><th scope="col">מספר</th><th scope="col">יחד עם</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.key} className={r.key === method ? "now" : ""}>
          <th scope="row"><button type="button" className="ref" onClick={() => onMethod(r.key)}>{r.label}</button></th>
          <td>{r.value > 0 ? <NumberLink n={r.value} expression={expression.trim()} method={r.key} /> : "במנוע בלבד"}{count.get(r.value) > 1 && r.value > 0 ? <small>מופיע {count.get(r.value) === 2 ? "פעמיים" : `${count.get(r.value)} פעמים`}</small> : null}</td>
          <td>{r.also.map((a) => a.label).join(", ") || (r.derived ? `נגזר: ${metaOf(r.key).derivedFrom.map(labelOf).join(", ")}` : "")}</td></tr>)}</tbody>
      </table>
      <button type="button" className="quiet" onClick={copy}>{copied ? "הועתק" : "להעתיק את הטבלה"}</button>
    </section>
  );
}
