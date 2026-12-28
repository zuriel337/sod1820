// 337 · שני מסלולים, עץ אחד: דבר המערכת מצד אחד, תרומות של חוקרים מצד שני, ולכל מסלול אישור משלו. שניהם מגיעים לאותם ענפים כרשומות שלהם, בלי העתקה.
// התרומות כאן הן תרומות מאושרות אמיתיות, בקורא של הזרם שעדיין סגור לציבור. תגובות אינן נקראות כאן: הן נשארות בשיחה.
import React, { useMemo, useState } from "react";
import { insightDemoDoc2029 } from "../../lib/research/insightDemo2029.js";
import { GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import TreeStage2029 from "../tree2029/TreeStage2029.jsx";
import TreeWalk2029 from "../tree2029/TreeWalk2029.jsx";
import { InsightSaid2029 } from "./InsightLeaf2029.jsx";
import { useAxisDocs2029 } from "./InsightLife2029.jsx";
import { useHung2029 } from "./InsightTree2029.jsx";

const SYSTEM = "דבר המערכת";
const KINDS = [["", SYSTEM, "תרומת חוקר", "תגובה"], ["מי מאשר", "אישור הנוסח", "אישור המערכת", "עולה מיד"], ["בשם", "המערכת", "הכותב", "הכותב"], ["טיקר", "לפי בחירה", "לא מעצמה", "לא"], ["זרם וציר", "כן", "אחרי אישור", "לא"], ["העץ", "כן", "אחרי אישור", "נשארת בשיחה"]];

export default function InsightTracks2029({ go, draft }) {
  const [at, setAt] = useState(null), [open, setOpen] = useState(null), docs = useAxisDocs2029({ contributions: true }), own = useMemo(() => insightDemoDoc2029(draft), [draft]), hung = useHung2029(open);
  const given = (docs || []).filter((doc) => doc.contribution), told = (docs || []).filter((doc) => doc.source === "channel").slice(0, 2);
  const all = [...(own ? [own] : []), ...told, ...given.slice(0, own ? 3 : 4)], by = (doc) => (doc.contribution ? doc.credit : doc.demo ? SYSTEM : doc.from?.label || SYSTEM), day = (doc) => (doc.date?.iso || doc.arrived || "").slice(0, 10).split("-").reverse().join(".");
  const hang = (label) => all.map((doc) => ({ key: doc.id, label: label(doc), name: by(doc), on: open === doc.id, pick: () => setOpen(doc.id) }));
  const wings = [["stream", "זרם המציאות", hang((doc) => String(doc.primaries[0]))], ["axis", "ציר ההתגלות", hang(day)],
    ["numbers", "המספרים", all.map((doc) => ({ key: doc.id, weight: .4, draw: <GemValue2029 value={doc.primaries[0]}><bdi>{doc.primaries[0]}</bdi><span>{by(doc)}</span></GemValue2029> }))]].map(([id, title, fruits]) => ({ id, title, count: 54, fruits, fruitsLabel: title }));
  const step = (id) => { setAt(wings.some((wing) => wing.id === id) ? id : null); setOpen(null); }, shown = all.find((doc) => doc.id === open);
  return <>
    <div className="tree-space in29-tree">
      <TreeStage2029 label="לאן שני המסלולים מגיעים" wings={wings} focus={at} onFocus={step} seed="1820" ready={docs !== null} heart={<GemValue2029 value={1820} className="r29-medal" data-long />} />
      <TreeWalk2029 label="מעבר בין הענפים" walk={[{ id: "all", title: "עץ אחד" }, ...wings]} here={at || "all"} go={step} />
      {at && <div ref={hung} className="in29-hung" aria-live="polite">{shown ? (shown.url ? <p className="in29-say">{shown.name || by(shown)}</p> : <InsightSaid2029 doc={shown} by={by(shown)} />)
        : <p className="in29-quiet">{at === "numbers" ? "נגיעה במספר פותחת אותו." : "נגיעה פותחת את התיעוד, עם השם של מי שכתב."}</p>}</div>}
    </div>
    <div className="in29-join"><svg className="in29-roots" viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true">{["is-glow", "is-line"].map((line) => <g key={line} className={line}><path d="M200 0C200 46 300 34 300 90" /><path d="M200 0C200 46 100 34 100 90" /></g>)}</svg>
      <div className="in29-tracks">
        <section aria-labelledby="in29-mine"><h3 id="in29-mine">{SYSTEM}</h3><ol><li>המילים כפי שנמסרו</li><li>אישור הנוסח</li><li>פרסום ישיר</li></ol>
          <button data-action-id="insight.own" type="button" className="r29-btn is-gold" onClick={() => go(own ? "life" : "words")}>{own ? "לתובנה באתר" : "לאישור הנוסח"}</button></section>
        <section aria-labelledby="in29-theirs"><h3 id="in29-theirs">קהילת החוקרים</h3><ol><li>תרומה מתוך ״כאן״</li><li>בדיקה ואישור</li><li>פתיחה בשם הכותב</li></ol>
          <button data-action-id="insight.stream" type="button" className="r29-btn is-quiet" disabled={!given.length} onClick={() => { setAt("stream"); setOpen(null); document.getElementById("in29-title")?.scrollIntoView({ block: "start", behavior: "instant" }); setTimeout(() => setOpen(given[0].id), 900); }}>{docs === null ? "קורא תרומות…" : given.length ? "לתרומה לדוגמה" : "לא נטען כרגע"}</button></section>
      </div>
    </div>
    <p className="in29-say">מסלול אחד אינו מחכה לאחר. שניהם מגיעים לאותם ענפים, וכל רשומה נשארת אחת, במקום שבו נכתבה.</p>
    <table className="in29-kinds"><caption>מה מבדיל ביניהם</caption><thead><tr>{KINDS[0].map((one, i) => (i ? <th key={one} scope="col">{one}</th> : <td key="corner" />))}</tr></thead>
      <tbody>{KINDS.slice(1).map(([name, ...cells]) => <tr key={name}><th scope="row">{name}</th>{cells.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody></table>
    <p className="in29-quiet">בפריוויו בלבד. באתר, תרומות של חוקרים עוד אינן נכנסות לזרם ולציר.</p>
  </>;
}
