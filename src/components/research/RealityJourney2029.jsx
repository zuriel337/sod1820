// 337 · נהר הרמזים כסיפור מתמשך: הכתר והמקור, מפל מתחת לכל מדליון של שנה, ותחנות שבהן התמונה בגדה אחת והרישום שלה בגדה שמולה.
import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { treasuryDay2029 } from "../../lib/research/realityTreasury2029.js";
import { Source, SourcePair } from "./RiverSource2029.jsx";
import RecordContext2029 from "./RecordContext2029.jsx";
import { RecordPicture, RecordText, useRecords2029 } from "./RealityRecord2029.jsx";

const Water = lazy(() => import("./RiverWater2029.jsx"));
const River16 = lazy(() => import("./River16Records2029.jsx"));
const STEP = 10;
const own = (doc) => new Set([...doc.primaries, ...doc.values].filter((n) => n > 9 && !(n >= 1990 && n <= 2040)));
// החוט: מספרים שרשומים בשתי תחנות סמוכות. מה שכבר נושא את הנהר כולו אינו חדש, ולכן אינו נאמר שוב.
const threadOf = (doc, before, carried) => { if (!before) return []; const was = own(before); return [...own(doc)].filter((n) => was.has(n) && !carried.has(n)).slice(0, 4); };

export default function RealityJourney2029({ items, family, sets, label, chosen, records, stage, end }) {
  const [take, setTake] = useState(STEP);
  useEffect(() => setTake(STEP), [items]);
  const shown = useMemo(() => items.slice(0, Math.max(take, items.findIndex((doc) => stage.keeps(doc)) + 1)), [items, take, stage.openId]);
  useRecords2029(shown);
  const carried = useMemo(() => new Set([...(family || []), ...sets.flat()]), [family, sets]);
  let last = null;
  return (
    <>
      <div className="tr29-river tj29">
        <Suspense fallback={null}><Water /></Suspense>
        {sets.length === 2 ? <SourcePair sets={sets} /> : <Source label={label} family={family} />}
        {sets.length !== 2 && <i className="tj29-fall" data-river-stop="fall" aria-hidden="true" />}
        {records && <Suspense fallback={<p className="r29-status" role="status">פותח את תחנות הנהר…</p>}><River16 {...records} /></Suspense>}
        {shown.map((doc, index) => {
          const year = treasuryDay2029(doc).slice(0, 4) || "בלי תאריך מאומת", mark = year !== last ? year : null;
          last = year;
          return (
            <React.Fragment key={doc.id}>
              {mark && (
                <>
                  <div className="tr29-river-year" data-river-stop="centre"><span className="r29-medal" data-long={mark.length > 4 || undefined}><span dir={mark.length > 4 ? undefined : "ltr"}>{mark}</span></span></div>
                  <i className="tj29-fall" data-river-stop="fall" aria-hidden="true" />
                </>
              )}
              {stage.openId === doc.id ? stage.render(doc, null) : (
                <article className="tj29-station" data-side={index % 2 ? "b" : "a"}>
                  <RecordPicture doc={doc} family={family} stage={stage} eager={index === 0} />
                  <i className="tj29-gap" data-river-stop="gap" aria-hidden="true" />
                  <RecordText doc={doc} family={family} sets={sets} chosen={chosen} origin={stage.origin} thread={threadOf(doc, shown[index - 1], carried)} context={<RecordContext2029 doc={doc} docs={stage.docs} stage={stage} near />} />
                </article>
              )}
            </React.Fragment>
          );
        })}
      </div>
      <div className="tp29-end">
        {shown.length < items.length && <button type="button" className="r29-btn" onClick={() => setTake(shown.length + STEP)}>המשך הנהר, עוד {items.length - shown.length} תחנות</button>}
        {end}
      </div>
    </>
  );
}
