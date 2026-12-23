// 337 · אולם התיעודים: החלופה העיצובית היחידה לזרם, לקבלה בלבד. אותם תיעודים, אותו סדר ואותה תמונה פתוחה כמו בקיר.
// תמונה אחת שלמה במרכז האולם, השכנות נסוגות לעומק משני צדיה, ומתחתיה השערים שלה: דף המספר, הנהר והנושא.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { relativeTimeLabel } from "../../lib/relativeTime2029.js";
import { publicMediaTitle } from "../../lib/presentation/contentTitle.js";
import { galThumb } from "../../lib/img.js";
import { TREASURY_RIVERS_2029, TREASURY_TOPICS_2029, topicMatch2029, topicShortName2029, treasuryDay2029, treasuryFace2029, treasuryFaces2029, treasuryRiverOffered2029 } from "../../lib/research/realityTreasury2029.js";
import { treasuryRoutes2029 } from "../../lib/research/treasuryNumbers2029.js";
import "./realityHall2029.css";

const STEP = 24, AHEAD = 8, SETTLE_MS = 260;
const ordinaryClick = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
const picture = (doc, width) => galThumb({ thumb_url: doc.thumbUrl, image_url: doc.url }, width);
// מקום בתוך גלילה אופקית, בלי להזיז את הדף עצמו
function centre(box, node, behavior = "instant") {
  if (!box || !node) return;
  const a = box.getBoundingClientRect(), b = node.getBoundingClientRect();
  // יעד מוחלט ולא יחסי: בגלילה יחסית הדפדפן נצמד לתמונה הבאה בכיוון התנועה
  box.scrollTo({ left: box.scrollLeft + b.left + b.width / 2 - (a.left + a.width / 2), behavior });
}

function Door({ to, state, label, name }) {
  const text = String(label);
  return (
    <Link className="th29-door" to={to} state={state}>
      <span className="r29-medal" data-long={text.length > 3 || undefined}><span dir={/^\d/.test(text) ? "ltr" : undefined}>{text}</span></span>
      <span className="tr29-gate-name">{name}</span>
    </Link>
  );
}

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

  const faces = sets?.length > 1 ? treasuryFaces2029(doc, sets) : [];
  const face = faces[0]?.value ?? treasuryFace2029(doc, family);
  const routes = useMemo(() => treasuryRoutes2029(doc, face, state), [doc, face, state]);
  const rivers = [
    ...routes.families.map((base) => ({ key: `family:${base}`, label: base, name: `נהר ${base}`, patch: { family: base } })),
    ...TREASURY_TOPICS_2029.filter((topic) => topicMatch2029(doc, topic) === "core").map((topic) => ({ key: `topic:${topic.key}`, label: topic.title, name: `נהר ה${topic.title}`, patch: { topic: topic.key } })),
  ].filter(({ key }) => treasuryRiverOffered2029(key));
  // שורה אחת של שערים: קודם הנושא שהתמונה נבחרה אליו, אחריו נושאים שנושאים את אותו מספר
  const picked = new Set(doc.chosenFor.map((card) => card.slug));
  const topics = [...routes.topics].sort((a, b) => picked.has(b.slug) - picked.has(a.slug)).slice(0, Math.max(1, 3 - rivers.length)).map((topic) => ({ ...topic, value: state.cards.find((card) => card.slug === topic.slug)?.numbers?.[0], short: topicShortName2029(topic.title) }));
  const full = formatFullContentCardDate(doc.date.iso), added = doc.arrived ? formatFullContentCardDate(doc.arrived) : null;
  const title = publicMediaTitle(doc.name);
  const why = lens === "chosen" ? (doc.chosenFor[0] ? `נבחר לנושא ${doc.chosenFor[0].title}` : "נבחר בדירוג")
    : added ? (full ? `נוסף לזרם ${relativeTimeLabel(doc.arrived)}` : <>נוסף לזרם {added.hebrew} <bdi>{added.gregorian}</bdi></>) : "";
  let last = null;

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
                <img src={picture(item, 900)} alt="" loading={Math.abs(n - start) < 2 ? "eager" : "lazy"} fetchPriority={n === start ? "high" : undefined} decoding="async" />
              </Link>
            </figure>
          ))}
        </div>
      </div>

      <div className="th29-face">
        <button type="button" className="r29-btn is-quiet is-icon" disabled={index === 0} onClick={() => go(index - 1)} aria-label="לתיעוד החדש יותר">›</button>
        <div className="th29-words" aria-live="polite">
          <p className="th29-number">{face != null && <b dir="ltr">{face}</b>}{faces[1] && <span>{faces[1].mentioned ? "מוזכר בה גם " : "וגם "}<bdi>{faces[1].value}</bdi></span>}</p>
          {title && <h3>{title}</h3>}
          <p className="th29-when">{full && <time dateTime={doc.date.iso}>{full.hebrew} <bdi>{full.gregorian}</bdi></time>}{why && <span>{why}</span>}</p>
        </div>
        <button type="button" className="r29-btn is-quiet is-icon" disabled={index >= items.length - 1} onClick={() => go(index + 1)} aria-label="לתיעוד הבא">‹</button>
      </div>

      <nav className="th29-doors" aria-label="לאן ממשיכים מהתמונה הזאת">
        {face != null && <Door to={routes.number} label={face} name="דף המספר" />}
        {rivers.map(({ key, label, name, patch }) => { const river = TREASURY_RIVERS_2029[key] || {};
          return <Door key={key} to={river.approved || hrefFor({ ...patch, view: "river" }, true)} state={river.approved ? undefined : { treasury: "top" }} label={label} name={name} />; })}
        {topics.map((topic) => <Door key={topic.slug} to={`/topic/${topic.slug}`} label={topic.value ?? topic.short.slice(0, 2)} name={topic.short} />)}
        {!rivers.length && !topics.length && <p>{face != null ? "המספר הזה עדיין בלי נהר ובלי נושא." : "לתיעוד הזה עדיין לא נרשם מספר."}</p>}
      </nav>

      <div ref={strip} className="th29-strip" role="group" aria-label="מעבר מהיר בין התיעודים">
        {shown.map((item, n) => {
          const mark = treasuryDay2029(item).slice(0, 4) || "—", turn = mark !== last; last = mark;
          return <React.Fragment key={item.id}>{turn && <span className="th29-mark" dir="ltr">{mark}</span>}
            <button type="button" data-index={n} aria-current={n === index || undefined} aria-label={`תיעוד ${n + 1}, ${treasuryFace2029(item, family) ?? publicMediaTitle(item.name)}`} onClick={() => go(n)}><img src={picture(item, 160)} alt="" loading="lazy" decoding="async" /></button></React.Fragment>;
        })}
      </div>
      <p className="th29-count"><bdi>{index + 1}</bdi> מתוך <bdi>{items.length}</bdi></p>
    </div>
  );
}
