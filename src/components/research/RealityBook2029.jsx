// 337 · ספר המציאות: ספר פתוח באולם. עמוד ימין הוא התמונה השלמה, עמוד שמאל הוא כל מה שנרשם עליה, והדף מתהפך סביב השדרה.
// אותם תיעודים ואותו סדר כמו בקיר ובאולם. בטלפון זה עמוד אחד: התמונה, ומתחתיה הפרטים.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { thumb } from "../../lib/img.js";
import { Doors, Strip, centre } from "./RealityHallParts2029.jsx";
import RecordContext2029 from "./RecordContext2029.jsx";
import { RecordPicture, RecordText, circlesOf2029, useRecords2029 } from "./RealityRecord2029.jsx";

const STEP = 24, SETTLE_MS = 300, SWIPE = 46;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.querySelector(".sod29-root")?.dataset.frameReducedMotion === "true";

const Corners = () => <>{["a", "b"].map((side) => <i key={side} className="tb29-corner" data-side={side} aria-hidden="true" />)}</>;

export default function RealityBook2029({ items, family, sets, state, at, lens, stage, hrefFor, change }) {
  const start = Math.max(0, at ? items.findIndex((doc) => doc.ids.includes(at)) : 0);
  const [index, setIndex] = useState(start);
  const [turn, setTurn] = useState(null); // { from, dir, wide } בזמן שהדף מתהפך
  const [take, setTake] = useState(start + STEP);
  const strip = useRef(null), book = useRef(null), touch = useRef(null), settling = useRef(0);
  const doc = items[index], around = useMemo(() => items.slice(Math.max(0, index - 1), index + 4), [items, index]);
  const read = useRecords2029(around);

  const go = useCallback((next) => {
    if (next < 0 || next >= items.length || next === index) return;
    if (next + 8 >= take) setTake(next + STEP);
    // דילוג מהפס אינו מהפך עשרות דפים: אותו דף אחד, בכיוון הנכון
    setTurn(calm() ? null : { from: index, dir: next > index ? 1 : -1, wide: matchMedia("(min-width: 900px)").matches });
    setIndex(next);
    // מי שקרא תיאור ארוך עד סופו חוזר לראש הדף החדש
    const top = book.current?.getBoundingClientRect().top;
    if (top < 0) book.current.scrollIntoView({ block: "start", behavior: "instant" });
  }, [index, items.length, take]);

  useEffect(() => {
    centre(strip.current, strip.current?.querySelector(`[data-index="${index}"]`), "smooth");
    for (const near of [items[index + 1], items[index - 1]]) if (near?.url) new Image().src = thumb(near.url, 1000, 78);
    clearTimeout(settling.current);
    if (at ? !doc.ids.includes(at) : index > 0) settling.current = setTimeout(() => change({ at: doc.id }), SETTLE_MS);
    return () => clearTimeout(settling.current);
  }, [index]);
  // אם הדפדפן לא מדווח שההיפוך נגמר (לשונית ברקע), הספר לא נשאר תקוע באמצע דף
  useEffect(() => { if (!turn) return undefined; const done = setTimeout(() => setTurn(null), 1300); return () => clearTimeout(done); }, [turn]);

  const keys = (event) => { const step = { ArrowLeft: 1, ArrowRight: -1, PageDown: 1, PageUp: -1 }[event.key]; if (step) { event.preventDefault(); go(index + step); } };
  const page = (one, side, linked) => (side === "picture"
    ? <div className="tb29-page is-picture"><RecordPicture doc={one} family={family} stage={stage} eager linked={linked} /></div>
    : <div className="tb29-page is-text"><RecordText doc={one} family={family} sets={sets} chosen={lens === "chosen"} linked={linked} origin={linked ? stage.origin : null} context={<RecordContext2029 doc={one} docs={stage.docs} stage={stage} live={linked} />} /></div>);
  // בספר פתוח מתהפך חצי: התמונה הישנה נשארת עד שהדף מכסה אותה. בעמוד יחיד מתהפך העמוד כולו: קדימה הישן נפתח החוצה, אחורה החדש חוזר ונסגר.
  const old = turn && items[turn.from], forward = turn?.dir === 1;
  const left = turn && (turn.wide ? forward : !forward) ? old : doc, words = turn && !forward ? old : doc;
  const numbers = useMemo(() => { const { central, chosen } = circlesOf2029(doc, { family, sets }); return [...central, ...chosen].map((entry) => entry.value); }, [doc, family, sets, read]);

  return (
    <div className="tb29">
      <div ref={book} className="tb29-hall" role="group" aria-roledescription="ספר" aria-label={`ספר המציאות, תיעוד ${index + 1} מתוך ${items.length}`} tabIndex={0} onKeyDown={keys}
        onTouchStart={(event) => { const one = event.touches[0]; touch.current = event.touches.length === 1 ? [one.clientX, one.clientY] : null; }}
        onTouchEnd={(event) => {
          if (!touch.current) return;
          const one = event.changedTouches[0], dx = one.clientX - touch.current[0], dy = one.clientY - touch.current[1];
          touch.current = null;
          if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.6) go(index + (dx > 0 ? 1 : -1));
        }}>
        <button type="button" className="r29-btn is-quiet is-icon tb29-turn" data-to="back" disabled={index === 0} onClick={() => go(index - 1)} aria-label="דף אחורה, לתיעוד החדש יותר"><span dir="ltr">›</span></button>
        <div className="tb29-book" data-turning={turn ? (forward ? "next" : "back") : undefined}>
          <Corners />
          {/* בזמן ההיפוך: הצד שהדף עוד לא כיסה מראה את התיעוד הקודם */}
          <React.Fragment key={left.id}>{page(left, "picture", !turn)}</React.Fragment>
          <React.Fragment key={`text-${words.id}`}>{page(words, "text", !turn)}</React.Fragment>
          {turn && (
            <div className="tb29-leaf" data-to={forward ? "next" : "back"} aria-hidden="true" onAnimationEnd={(event) => { if (event.target === event.currentTarget) setTurn(null); }}>
              {turn.wide ? <>
                <div className="tb29-face is-front">{page(old, forward ? "text" : "picture", false)}</div>
                <div className="tb29-face is-back">{page(doc, forward ? "picture" : "text", false)}</div>
              </> : <div className="tb29-face">{page(forward ? old : doc, "picture", false)}{page(forward ? old : doc, "text", false)}</div>}
            </div>
          )}
        </div>
        <p className="th29-count" aria-live="polite"><bdi>{index + 1}</bdi> מתוך <bdi>{items.length}</bdi></p>
        <button type="button" className="r29-btn is-quiet is-icon tb29-turn" data-to="next" disabled={index >= items.length - 1} onClick={() => go(index + 1)} aria-label="דף קדימה, לתיעוד הבא"><span dir="ltr">‹</span></button>
      </div>
      <Strip box={strip} items={items.slice(0, take)} index={index} family={family} go={go} />
      <Doors doc={doc} numbers={numbers} state={state} hrefFor={hrefFor} />
    </div>
  );
}
