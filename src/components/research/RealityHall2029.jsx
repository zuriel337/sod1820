// 337 · אולם התיעודים: החלופה העיצובית היחידה לזרם, לקבלה בלבד. אותם תיעודים, אותו סדר ואותה תמונה פתוחה כמו בקיר.
// תמונה אחת שלמה במרכז האולם, השכנות נסוגות לעומק משני צדיה, ומתחתיה השערים שלה: דף המספר, הנהר והנושא.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { publicMediaTitle } from "../../lib/presentation/contentTitle.js";
import { treasuryFace2029, treasuryPicture2029 } from "../../lib/research/realityTreasury2029.js";
import { NumberOrigin2029, ResearchText2029 } from "./ResearchNumbers2029.jsx";
import { RecordCircles, circlesOf2029 } from "./RealityRecord2029.jsx";
import { Doors, Strip, centre, ordinaryClick, picture } from "./RealityHallParts2029.jsx";
import InsightLeaf2029 from "./InsightLeaf2029.jsx";
import "./realityHall2029.css";

const STEP = 24, AHEAD = 8, SETTLE_MS = 260;
export default function RealityHall2029({ items, family, sets, state, at, lens, stage, openDoc, years, year, hrefFor, change }) {
  const start = Math.max(0, at ? items.findIndex((doc) => doc.ids.includes(at)) : 0);
  const [index, setIndex] = useState(start);
  const [take, setTake] = useState(start + STEP);
  const track = useRef(null), strip = useRef(null), settling = useRef(0);
  const shown = items.slice(0, take), doc = items[Math.min(index, items.length - 1)];

  useLayoutEffect(() => { centre(track.current, track.current?.children[start]); }, []);
  // התמונה שעומדת באמצע היא התמונה הנוכחית. המקום נשמר בכתובת אחרי שהגלילה נרגעת, ולכן חזרה מדף המספר מחזירה אליה.
  useEffect(() => {
    const box = track.current;
    if (!box) return undefined;
    const see = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) setIndex(Number(entry.target.dataset.index));
    }, { root: box, rootMargin: "0px -49.5% 0px -49.5%" });
    for (const slide of box.children) see.observe(slide);
    return () => see.disconnect();
  }, [take]);
  useEffect(() => {
    if (index + AHEAD >= take && take < items.length) setTake(take + STEP);
    centre(strip.current, strip.current?.querySelector(`[data-index="${index}"]`), "smooth");
    clearTimeout(settling.current);
    if (!stage.openId && doc && (at ? !doc.ids.includes(at) : index > 0)) settling.current = setTimeout(() => change({ at: doc.id }), SETTLE_MS);
    return () => clearTimeout(settling.current);
  }, [index]);
  // העומק: כל תמונה יודעת כמה היא רחוקה מהמרכז. קוראים רק את מקום הגלילה, וכותבים רק לתמונות שעל המסך.
  useLayoutEffect(() => {
    const box = track.current;
    let frame = 0;
    const pose = () => {
      frame = 0;
      const wide = box.firstElementChild?.offsetWidth || 1, now = Math.abs(box.scrollLeft) / wide;
      for (let n = Math.max(0, Math.floor(now) - 3); n <= Math.min(box.children.length - 1, Math.ceil(now) + 3); n += 1) {
        const far = Math.max(-2, Math.min(2, n - now)), p = Math.max(-1, Math.min(1, far));
        for (const [name, value] of [["--far", far], ["--p", p], ["--d", Math.abs(p)]]) box.children[n].style.setProperty(name, value.toFixed(3));
      }
    };
    const soon = () => { if (!frame) frame = requestAnimationFrame(pose); };
    pose(); box.addEventListener("scroll", soon, { passive: true });
    return () => { cancelAnimationFrame(frame); box.removeEventListener("scroll", soon); };
  }, [take, stage.openId]);
  const go = (next, behavior = "smooth") => centre(track.current, track.current?.children[next], matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : behavior);
  useLayoutEffect(() => { if (!stage.openId) go(index, "instant"); }, [stage.openId]);

  const circles = useMemo(() => circlesOf2029(doc, { family, sets }), [doc, family, sets]);
  const numbers = [...circles.central, ...circles.chosen].map((entry) => entry.value);
  const full = formatFullContentCardDate(doc.date.iso), added = doc.arrived ? formatFullContentCardDate(doc.arrived) : null;
  const title = publicMediaTitle(doc.name);
  const why = lens === "chosen" ? (doc.chosenFor[0] ? `נבחר לנושא ${doc.chosenFor[0].title}` : "נבחר בדירוג")
    : added && added.gregorian !== full?.gregorian ? <>נוסף לזרם {added.hebrew} <bdi>{added.gregorian}</bdi></> : "";

  return (
    <div className="th29" data-open={stage.openId ? "" : undefined}>
      {years && (
        <div className="th29-years" role="group" aria-label="מעבר לשנה">
          {years.map((group) => <button key={group.year || "none"} type="button" aria-pressed={year === (group.year || "none")} onClick={() => change({ year: year === (group.year || "none") ? null : group.year || "none" })}>{group.year || "בלי תאריך"}</button>)}
        </div>
      )}
      {openDoc && stage.render(openDoc, treasuryFace2029(openDoc, family))}

      <div className="th29-hall">
        <div ref={track} className="th29-track" role="group" aria-label="התיעודים, מהחדש לישן" tabIndex={0}
          onKeyDown={(event) => { const step = { ArrowLeft: 1, ArrowRight: -1 }[event.key]; if (step) { event.preventDefault(); go(index + step); } }}>
          {shown.map((item, n) => (
            <figure key={item.id} className="th29-slide" data-index={n} aria-current={n === index || undefined}>
              <Link id={`treasury-open-${item.id}`} className="tr29-doc-open" to={item.href} tabIndex={n === index ? 0 : -1} aria-label={["פתיחת התיעוד", treasuryFace2029(item, family), publicMediaTitle(item.name)].filter((part) => part != null && part !== "").join(", ")}
                onClick={(event) => { if (!ordinaryClick(event)) return; event.preventDefault(); if (n === index) stage.open(item.id); else go(n); }}>
                {item.url ? <img src={picture(item, 900)} alt="" loading={Math.abs(n - start) < 2 ? "eager" : "lazy"} fetchPriority={n === start ? "high" : undefined} decoding="async" {...treasuryPicture2029} /> : <InsightLeaf2029 as="span" live={false} text={item.description} />}
              </Link>
            </figure>
          ))}
        </div>
      </div>

      <div className="th29-face">
        <button type="button" className="r29-btn is-quiet is-icon" disabled={index === 0} onClick={() => go(index - 1)} aria-label="לתיעוד החדש יותר"><span dir="ltr">›</span></button>
        <div className="th29-words" aria-live="polite">
          <NumberOrigin2029.Provider value={stage.origin(doc)}>
            <div className="th29-circles"><RecordCircles circles={circles} /></div>
            {title && <h3><ResearchText2029 text={title} numbers={[...doc.primaries, ...doc.values]} /></h3>}
          </NumberOrigin2029.Provider>
          <p className="th29-when">{full && <time dateTime={doc.date.iso}>{full.hebrew} <bdi>{full.gregorian}</bdi></time>}{why && <span>{why}</span>}</p>
        </div>
        <button type="button" className="r29-btn is-quiet is-icon" disabled={index >= items.length - 1} onClick={() => go(index + 1)} aria-label="לתיעוד הבא"><span dir="ltr">‹</span></button>
      </div>

      <Doors doc={doc} numbers={numbers} state={state} hrefFor={hrefFor} />

      <Strip box={strip} items={shown} index={index} family={family} go={go} />
      <p className="th29-count"><bdi>{index + 1}</bdi> מתוך <bdi>{items.length}</bdi></p>
    </div>
  );
}
