import React, { useState } from "react";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import { LENSES, LESSONS, FAQ } from "../../lib/guide2029/knowledge.js";
import { readGuide } from "../../lib/guide2029/progress.js";
import { useGuideCapability } from "./capability.jsx";

// The «מה זה?» daf of one room, rendered INSIDE the existing page-help disclosure. It adds what the room is for,
// how to read what you see, and a way into guided practice. It never opens by itself.
export function Lenses2029({ ids, all = false }) {
  const [open, setOpen] = useState(null);
  const list = all ? LENSES : LENSES.filter(l => ids?.includes(l.id));
  const active = list.find(l => l.id === open);
  return <div className="g29-lenses">
    <div className="g29-lens-row" role="group" aria-label="איך לקרוא את מה שמוצג כאן">
      {list.map(l => <button key={l.id} type="button" className="g29-lens" data-lens={l.id} aria-expanded={open === l.id}
        onClick={() => setOpen(open === l.id ? null : l.id)}>{l.name}</button>)}
    </div>
    {active ? <div className="g29-lens-text" data-lens={active.id}>
      <p>{active.is}</p>
      <p><b>איך בודקים:</b> {active.check}</p>
      <p><b>מה זה לא:</b> {active.not}</p>
      {active.quote ? <p className="g29-quote">״{active.quote}״</p> : null}
      {active.source ? <a href={active.source.href} data-guide-link>{active.source.title}</a> : null}
    </div> : null}
  </div>;
}

function LessonItem({ id, lesson, saved, start }) {
  const capability = useGuideCapability(lesson.flag);
  const resume = saved && saved.status !== "done" && saved.step > 0;
  return <li>
    <button type="button" className="g29-lesson" data-status={saved?.status || "new"} disabled={capability.blocked}
      onClick={() => start(id, resume ? saved.step : 0)}>
      <i className="r29-medal" aria-hidden="true"><NavigationIcon2029 name={saved?.status === "done" ? "check" : lesson.icon} /></i>
      <span className="g29-lesson-name">{lesson.name}</span>
      <span className="g29-lesson-about">{capability.blocked ? "האזור סגור כרגע, וההדרכה תחזור כשייפתח."
        : saved?.status === "done" ? "עברתם את ההדרכה. אפשר לחזור אליה." : resume ? `ממשיכים מצעד ${saved.step + 1} מתוך ${lesson.steps.length}` : lesson.about}</span>
    </button>
  </li>;
}

export function LessonList2029({ start, only }) {
  const state = readGuide();
  return <ul className="g29-lesson-list">
    {Object.entries(LESSONS).filter(([id]) => !only || only.includes(id)).map(([id, lesson]) =>
      <LessonItem key={id} id={id} lesson={lesson} saved={state.lessons[id]} start={start} />)}
  </ul>;
}

export default function Daf2029({ room, start }) {
  const capability = useGuideCapability(room?.flag);
  if (!room) return null;
  const lesson = !capability.blocked && room.lesson && LESSONS[room.lesson];
  return <div className="r29 g29-daf" dir="rtl">
    <p className="g29-daf-what"><i className="r29-medal" aria-hidden="true"><NavigationIcon2029 name={room.icon} /></i><span>{room.whatIs}</span></p>
    {capability.blocked ? <p className="g29-note">החדר הזה סגור כרגע. {capability.message}</p> : null}
    <div className="g29-daf-do">
      <h3>מה אפשר לעשות כאן</h3>
      <ul>{room.do.map(item => <li key={item}>{item}</li>)}</ul>
    </div>
    {room.lenses?.length ? <div>
      <h3>איך קוראים את מה שמוצג</h3>
      <Lenses2029 ids={room.lenses} />
    </div> : null}
    {room.note ? <p className="g29-note">{room.note}</p> : null}
    <div className="g29-daf-actions">
      {lesson ? <button type="button" className="r29-btn is-gold" onClick={() => start(room.lesson, 0)}>הדריכו אותי כאן</button> : null}
      {room.id !== "start" ? <a className="r29-btn is-quiet" href="/start" data-guide-link>כאן מתחילים</a> : null}
      {room.next.filter(([, href]) => href !== "/start" || room.id === "start").map(([label, href]) => <a key={href} className="g29-more" href={href} data-guide-link>{label}</a>)}
    </div>
  </div>;
}

export function Faq2029() {
  return <div className="g29-faq">{FAQ.map(item => <details key={item.q}>
    <summary>{item.q}</summary>
    <p>{item.a}</p>
    {item.source ? <a href={item.source.href} data-guide-link>{item.source.title}</a> : null}
  </details>)}</div>;
}
