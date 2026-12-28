// 337 · התובנה אחרי האישור, בפריוויו: הטיקר, הזרם, הציר והעץ, כל אחד ברכיב האמיתי שלו, זה אחרי זה. אותה רשומה בכולם.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import WaitingLine from "../WaitingLine.jsx";
import DiscoveryTicker2029 from "../experience2029/DiscoveryTicker2029.jsx";
import { SystemFeedContext2029 } from "../experience2029/systemFeedContext2029.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { loadWorldRealm2029 } from "../../lib/research/worldRealm2029.js";
import { momentCenter2029 } from "../../lib/research/realityMoments2029.js";
import { TICKER_WINDOWS_2029 } from "../../lib/research/insight2029.js";
import { numberWorldHref } from "../../lib/research/numberWorldMaterial2029.js";
import { insightCase2029, insightDemoDoc2029, insightDemoTicker2029 } from "../../lib/research/insightDemo2029.js";
import { InsightSaid2029 } from "./InsightLeaf2029.jsx";
import InsightTree2029 from "./InsightTree2029.jsx";
import RecordUnit2029 from "./RecordUnit2029.jsx";
import RevelationAxis2029 from "./RevelationAxis2029.jsx";

const HOUR = 36e5;
export const Day2029 = ({ iso }) => { const full = formatFullContentCardDate(iso); return full ? <time dateTime={iso}>{full.hebrew} <bdi>{full.gregorian}</bdi></time> : null; };
const NEEDED = ["פעולת פרסום אחת במסד, כתובה ובדוקה, מחכה לאישור: טיוטה, אישור הנוסח, פרסום. בלי כפילות ועם היסטוריה.", "השורה בטיקר עוברת במנגנון של ״העת הזאת״ שכבר פעיל. עד שיהיה לתובנה עמוד משלה, היא מפנה לדף המספר.", "עמוד ציבורי לתובנה, לשיתוף ולחיפוש בגוגל.", "ChatGPT ורזיאל שולחים טיוטה לאותה פעולה. הפרסום רק אחרי אישור הנוסח."];
const when = (doc) => Date.parse(doc.date?.iso || doc.arrived || "") || 0;
/** השכנים על הציר: התיעודים שזמנם הקרוב ביותר לתובנה. null = עוד נטען. */
export function useAxisDocs2029(options) {
  const [docs, setDocs] = useState(null);
  useEffect(() => { let alive = true; loadWorldRealm2029({ client: getPublicResearchClient(), ...options }).then((realm) => alive && setDocs(realm.axis || []), () => alive && setDocs([])); return () => { alive = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return docs;
}

export default function InsightLife2029({ draft, go, reset, leave, own }) {
  const [off, setOff] = useState(false), doc = useMemo(() => insightDemoDoc2029(draft), [draft]), axis = useAxisDocs2029();
  if (!doc) return <><p className="in29-say">התובנה עוד לא פורסמה בהדגמה. קודם מאשרים את הנוסח.</p><p><button data-action-id="insight.words" type="button" className="r29-btn is-gold" onClick={() => go("words")}>לנוסח</button></p></>;
  const center = momentCenter2029(doc)[0] ?? doc.primaries[0] ?? doc.values[0], routes = center ? { tree: numberWorldHref({ value: center, kind: "findings" }) } : null;
  const at = Date.parse(draft.publishedAt), rows = insightDemoTicker2029(draft, off ? at + (draft.hours + 1) * HOUR : at + 1), before = own && insightCase2029().before;
  const windowName = TICKER_WINDOWS_2029.find((one) => one.hours === draft.hours)?.label, near = axis && [...axis].filter((one) => one.id !== doc.id).sort((a, b) => Math.abs(when(a) - when(doc)) - Math.abs(when(b) - when(doc))).slice(0, 3);
  return <>
    <section className="in29-place in29-ticker" aria-labelledby="in29-at-ticker"><h3 id="in29-at-ticker">בטיקר</h3>
      <SystemFeedContext2029.Provider value={{ discoveryRows: rows }}><DiscoveryTicker2029 key={off ? "later" : "now"} compact /></SystemFeedContext2029.Provider>
      {draft.headline && draft.hours > 0 ? <><p className="in29-quiet">{off ? "ירדה מהטיקר, ונשארה בכל המקומות שלמטה." : `פותחת את הטיקר, ועומדת בו ${windowName}.`}</p>
        <p className="in29-doors"><button data-action-id="insight.hide" type="button" onClick={() => setOff(!off)}>{off ? "חזרה לזמן הטיקר" : "ומה אחרי שהזמן עבר?"}</button></p></> : <p className="in29-quiet">התובנה פורסמה בלי הטיקר.</p>}</section>
    <section className="in29-place" aria-labelledby="in29-at-stream"><h3 id="in29-at-stream">בזרם המציאות</h3>
      <InsightSaid2029 doc={doc} by={draft.from?.credit || "דבר המערכת"} />
      <p className="in29-doors"><button data-action-id="insight.leave" type="button" onClick={leave}>לזרם, על העץ של העולם</button></p></section>
    <section className="in29-place" aria-labelledby="in29-at-axis"><h3 id="in29-at-axis">בציר ההתגלות</h3>
      <div className="in29-near">{near ? <RevelationAxis2029 docs={[doc, ...near]} here={doc.id} /> : <WaitingLine className="in29-quiet">קורא את התיעודים שלידה…</WaitingLine>}</div>
      <p className="in29-doors"><Link to="/world?room=time&axis=1">לציר כולו</Link></p></section>
    <section className="in29-place in29-place-tree" aria-labelledby="in29-at-tree"><h3 id="in29-at-tree">בעץ האחד</h3>
      <InsightTree2029 doc={doc} more={() => go("layer")} /></section>
    <div className="in29-place"><RecordUnit2029 doc={doc} routes={routes} draft /></div>
    <section className="in29-place" aria-labelledby="in29-after"><h3 id="in29-after">ומכאן והלאה</h3>
      <p className="in29-say">תובנה חדשה יכולה להמשיך את זאת, ופוסט מורחב יכול להיכתב עליה. המילים, התאריכים והכתובת שלה נשארים במקומם.</p>
      {before && <p className="in29-quiet">לפניה: <Link to={before.href}>{before.text}</Link></p>}
      <dl className="in29-when"><div><dt>האירוע</dt><dd>{draft.event ? <Day2029 iso={draft.event} /> : "לא צוין"}</dd></div><div><dt>הגילוי</dt><dd>{draft.discovered ? <Day2029 iso={draft.discovered} /> : "לא צוין"}</dd></div><div><dt>הפרסום</dt><dd><Day2029 iso={draft.publishedAt.slice(0, 10)} /></dd></div></dl></section>
    <details className="in29-need"><summary>מה חסר כדי להפעיל את זה באמת</summary><ol>{NEEDED.map((one) => <li key={one}>{one}</li>)}</ol></details>
    <p className="in29-doors"><button data-action-id="insight.edit" type="button" onClick={() => go("words")}>חזרה לעריכה</button><button data-action-id="insight.paths" type="button" onClick={() => go("tracks")}>שני המסלולים והעץ</button><button data-action-id="insight.reset" type="button" onClick={reset}>מחיקת ההדגמה</button></p>
  </>;
}
