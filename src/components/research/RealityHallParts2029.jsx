// 337 · חלקי האולם שמשותפים לאולם ולספר: השערים של תמונה, ופס המעבר המהיר.
import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { publicMediaTitle } from "../../lib/presentation/contentTitle.js";
import { galThumb } from "../../lib/img.js";
import { TREASURY_RIVERS_2029, TREASURY_TOPICS_2029, topicMatch2029, topicShortName2029, treasuryDay2029, treasuryFace2029, treasuryRiverOffered2029, topicHref2029 } from "../../lib/research/realityTreasury2029.js";
import { treasuryRoutes2029 } from "../../lib/research/treasuryNumbers2029.js";
import { InsightThumb2029 } from "./InsightLeaf2029.jsx";

export const ordinaryClick = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
export const picture = (doc, width) => galThumb({ thumb_url: doc.thumbUrl, image_url: doc.url }, width);
// מקום בתוך גלילה אופקית, בלי להזיז את הדף עצמו
export function centre(box, node, behavior = "instant") {
  if (!box || !node) return;
  const a = box.getBoundingClientRect(), b = node.getBoundingClientRect();
  // יעד מוחלט ולא יחסי: בגלילה יחסית הדפדפן נצמד לתמונה הבאה בכיוון התנועה
  box.scrollTo({ left: box.scrollLeft + b.left + b.width / 2 - (a.left + a.width / 2), behavior });
}

export function Door({ to, state, label, name }) {
  const text = String(label);
  return (
    <Link className="th29-door" to={to} state={state}>
      <span className="r29-medal" data-long={text.length > 3 || undefined}><span dir={/^\d/.test(text) ? "ltr" : undefined}>{text}</span></span>
      <span className="tr29-gate-name">{name}</span>
    </Link>
  );
}

// numbers = כל המספרים המרכזיים והנבחרים של התיעוד: הנהרות נפתחים לכל אחד מהם, ולא רק לראשון
export function Doors({ doc, numbers, state, hrefFor }) {
  const face = numbers[0] ?? null, key = numbers.join();
  const routes = useMemo(() => treasuryRoutes2029(doc, face, state), [doc, key, state]);
  const families = useMemo(() => [...new Set(numbers.flatMap((value) => treasuryRoutes2029(doc, value, state).families))], [doc, key, state]);
  const rivers = [
    ...families.map((base) => ({ key: `family:${base}`, label: base, name: `נהר ${base}`, patch: { family: base } })),
    ...TREASURY_TOPICS_2029.filter((topic) => topicMatch2029(doc, topic) === "core").map((topic) => ({ key: `topic:${topic.key}`, label: topic.title, name: `נהר ה${topic.title}`, patch: { topic: topic.key } })),
  ].filter(({ key }) => treasuryRiverOffered2029(key));
  // שורה אחת של שערים: קודם הנושא שהתמונה נבחרה אליו, אחריו נושאים שנושאים את אותו מספר
  const picked = new Set(doc.chosenFor.map((card) => card.slug));
  const topics = [...routes.topics].sort((a, b) => picked.has(b.slug) - picked.has(a.slug)).slice(0, Math.max(1, 3 - rivers.length)).map((topic) => ({ ...topic, value: state.cards.find((card) => card.slug === topic.slug)?.numbers?.[0], short: topicShortName2029(topic.title) }));
  return (
    <nav className="th29-doors" aria-label="לאן ממשיכים מהתמונה הזאת">
      {face != null && <Door to={routes.number} label={face} name="דף המספר" />}
      {rivers.map(({ key, label, name, patch }) => { const river = TREASURY_RIVERS_2029[key] || {};
        return <Door key={key} to={river.approved || hrefFor({ ...patch, view: "river" }, true)} state={river.approved ? undefined : { treasury: "top" }} label={label} name={name} />; })}
      {topics.map((topic) => <Door key={topic.slug} to={topicHref2029(topic.slug)} label={topic.value ?? topic.short.slice(0, 2)} name={topic.short} />)}
      {!rivers.length && !topics.length && <p>{face != null ? "המספר הזה עדיין בלי נהר ובלי נושא." : "לתיעוד הזה עדיין לא נרשם מספר."}</p>}
    </nav>
  );
}

export function Strip({ box, items, index, family, go }) {
  let last = null;
  return (
    <div ref={box} className="th29-strip" role="group" aria-label="מעבר מהיר בין התיעודים">
      {items.map((item, n) => {
        const mark = treasuryDay2029(item).slice(0, 4) || "—", turn = mark !== last; last = mark;
        return <React.Fragment key={item.id}>{turn && <span className="th29-mark" dir="ltr">{mark}</span>}
          <button type="button" data-index={n} aria-current={n === index || undefined} aria-label={`תיעוד ${n + 1}, ${treasuryFace2029(item, family) ?? publicMediaTitle(item.name)}`} onClick={() => go(n)}>{item.url ? <img src={picture(item, 160)} alt="" loading="lazy" decoding="async" /> : <InsightThumb2029 value={treasuryFace2029(item, family)} />}</button></React.Fragment>;
      })}
    </div>
  );
}
