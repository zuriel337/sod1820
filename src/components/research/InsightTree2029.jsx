// 337 · התובנה על העץ האחד: אותה במה, אותו גזע ואותה הליכה של העולם. על הענפים תלוי רק מה שנכתב במילים ומה שסומן ואושר מהשכבה של רזיאל.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { insightBranches2029 } from "../../lib/research/insight2029.js";
import { GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import TreeStage2029 from "../tree2029/TreeStage2029.jsx";
import TreeWalk2029 from "../tree2029/TreeWalk2029.jsx";
import { LayerLine2029, soundLayer2029 } from "./InsightLayer2029.jsx";

/** מה שנפתח מהעץ נכנס למבט כשהוא נשאר מתחת לקצה המסך. מה שכבר נראה אינו זז. */
export function useHung2029(open) {
  const hung = useRef(null);
  useEffect(() => { const node = open && hung.current; if (node && node.getBoundingClientRect().top > window.innerHeight * .68) node.scrollIntoView({ block: node.offsetHeight > window.innerHeight * .5 ? "start" : "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [open]);
  return hung;
}
export default function InsightTree2029({ doc, more }) {
  const [at, setAt] = useState(null), [open, setOpen] = useState(null), layer = doc.layer.filter(soundLayer2029), hung = useHung2029(open);
  const branches = useMemo(() => insightBranches2029({ text: doc.description, layer }), [doc]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (id) => { setAt(branches.some((one) => one.id === id) ? id : null); setOpen(null); };
  const wings = branches.map((branch) => ({ id: branch.id, title: branch.title, count: 54, fruitsLabel: branch.title, fruits: branch.items.map((item) => (branch.id === "numbers"
    ? { key: item.phrase, weight: .4, draw: <GemValue2029 value={item.value} phrase={item.phrase} method={item.method}><bdi>{item.value}</bdi><span>{item.phrase}</span></GemValue2029> }
    : { key: item.id, name: item.short || item.ref || item.text, on: open === item.id, pick: () => setOpen(item.id) })) }));
  const item = layer.find((one) => one.id === open), said = at === "numbers" ? layer.filter((one) => one.kind === "sum") : item ? [item] : [];
  return <div className="tree-space in29-tree">
    <TreeStage2029 label="ענפי התובנה" wings={wings} focus={at} onFocus={go} seed="1820" heart={<GemValue2029 value={doc.primaries[0]} className="r29-medal" />} />
    <TreeWalk2029 label="מעבר בין ענפי התובנה" walk={[{ id: "all", title: "התובנה כולה" }, ...wings]} here={at || "all"} go={go} />
    <div ref={hung} className="in29-hung in29-layer" aria-live="polite">{said.length ? <ul>{said.map((one) => <li key={one.id}><LayerLine2029 one={one} /></li>)}</ul>
      : <p className="in29-quiet">{at === "numbers" ? "נגיעה במספר פותחת אותו." : at ? "נגיעה בשם פותחת את החיבור." : layer.length ? "כל ענף הוא חיבור שסומן ואושר." : "תלויים כאן המספרים שבמילים עצמן. פסוקים ותיעודים מצטרפים רק אחרי סימון."}</p>}
      {!layer.length && <p className="in29-doors"><button data-action-id="insight.mark" type="button" onClick={more}>לסימון חיבורים</button></p>}</div>
  </div>;
}
