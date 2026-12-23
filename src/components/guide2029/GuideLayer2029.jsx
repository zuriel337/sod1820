import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Companion2029, { Presence } from "./Companion2029.jsx";
import Daf2029, { LessonList2029 } from "./Daf2029.jsx";
import Gate2029 from "./Gate2029.jsx";
import { LESSONS, roomFor } from "../../lib/guide2029/knowledge.js";
import { goTo, onPlaceChange, placeKey, readPlace, withParam } from "../../lib/guide2029/nav.js";
import { readGuide, saveLesson } from "../../lib/guide2029/progress.js";
import { markSurfaceFamiliarity } from "../../lib/entryLearn2029.js";
import "../experience2029/royal2029.css";
import "./guide2029.css";

// The guidance layer of the whole site. It lives beside the app, adds its content INTO existing owners
// («מה זה?» disclosure, «עוד», /start) and never adds a second help button or a new shell.
export const GUIDE_PARAM = "raziel-guide";

const pageForStep = (lesson, index) => lesson.steps.slice(0, index).reduce((page, s) => s.go || page, lesson.at);
const pathOf = href => new URL(href, "https://sod1820.co.il").pathname;

function parseGuide(search) {
  const match = /^([a-z]+)\.(\d+)$/.exec(new URLSearchParams(search).get(GUIDE_PARAM) || "");
  const lesson = match && LESSONS[match[1]];
  const index = match ? Number(match[2]) : 0;
  return lesson && index < lesson.steps.length ? { id: match[1], index } : null;
}

// One host element per existing slot. React owns the slot's children; we only append our own node.
const SLOTS = {
  // the frame root carries the theme tokens, so floating guidance lives inside it
  root: () => document.querySelector(".sod29-root") || document.body,
  daf: () => document.querySelector(".r29-palace-disclosure[data-open='true'] .r29-palace-explanation") || document.querySelector(".sod29-learn-mark-disclosure .sod29-learn-mark-copy"),
  more: () => document.querySelector(".sod29-frame-panel[data-panel-kind='more'] .sod29-frame-panel-body"),
  gate: () => readPlace().pathname === "/start" ? document.querySelector(".start29-opening")?.parentElement : null,
};

function useSlots(key) {
  const [hosts, setHosts] = useState({});
  useEffect(() => {
    const made = {};
    let frame = 0;
    const sync = () => {
      const next = {};
      for (const [name, find] of Object.entries(SLOTS)) {
        const slot = find();
        if (!slot) continue;
        let host = made[name];
        if (!host) { host = made[name] = document.createElement("div"); host.dataset.guideLayer = name; host.className = "g29-host g29-host-" + name; }
        if (host.parentElement !== slot) {
          if (name === "gate") slot.insertBefore(host, slot.firstElementChild);
          else slot.appendChild(host);
        }
        if (name === "gate") slot.classList.add("g29-has-gate");
        next[name] = host;
      }
      setHosts(prev => Object.keys(SLOTS).every(n => prev[n] === next[n]) ? prev : next);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(sync); };
    const observer = new MutationObserver(records => {
      if (records.every(r => r.target instanceof Element && r.target.closest("[data-guide-layer]"))) return;
      schedule();
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-open", "data-panel-kind"] });
    sync();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); Object.values(made).forEach(n => n.remove()); };
  }, [key]);
  return hosts;
}

export default function GuideLayer2029({ extraDoors, muted = false }) {
  const [place, setPlace] = useState(readPlace);
  const [, setTick] = useState(0);
  useEffect(() => onPlaceChange(() => setPlace(prev => {
    const next = readPlace();
    return prev.pathname === next.pathname && prev.search === next.search ? prev : next;
  })), []);
  useEffect(() => {
    const bump = () => setTick(t => t + 1);
    window.addEventListener("sod:guide-progress", bump);
    return () => window.removeEventListener("sod:guide-progress", bump);
  }, []);
  // Internal links inside the layer move within the app (no reload); the href stays real for new tabs and crawlers.
  useEffect(() => {
    const follow = event => {
      const a = event.target.closest?.("a[data-guide-link]");
      if (!a || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = a.getAttribute("href") || "";
      if (!href.startsWith("/")) return;
      event.preventDefault();
      goTo(href);
      if (!a.closest(".g29-gate")) window.scrollTo(0, 0);
    };
    document.addEventListener("click", follow);
    return () => document.removeEventListener("click", follow);
  }, []);

  const hosts = useSlots(place.pathname);
  const room = roomFor(place.pathname);
  const fromUrl = parseGuide(place.search);
  const state = readGuide();
  const pending = !fromUrl ? Object.entries(state.lessons)
    .filter(([id, l]) => LESSONS[id] && (l.status === "active" || l.status === "paused"))
    .sort((a, b) => b[1].at - a[1].at)[0] : null;
  const current = fromUrl || (pending ? { id: pending[0], index: pending[1].step } : null);
  const lesson = current && LESSONS[current.id];
  // Screens rewrite their own address while you work (the calculator does on every keystroke), so the parameter may
  // vanish: an active lesson stays open on its own screen, and waits as a small pill anywhere else.
  const away = current && !fromUrl && pathOf(pageForStep(lesson, current.index)) !== place.pathname;
  const paused = current ? away || state.lessons[current.id]?.status === "paused" : false;

  useEffect(() => {
    if (!fromUrl) return;
    const saved = readGuide().lessons[fromUrl.id];
    if (saved?.step === fromUrl.index && saved.status === "paused") return;
    saveLesson(fromUrl.id, fromUrl.index, "active");
  }, [fromUrl?.id, fromUrl?.index]);

  const show = useCallback((id, index, { replace = false } = {}) => {
    const target = LESSONS[id];
    const page = pageForStep(target, index);
    saveLesson(id, index, "active");
    const here = readPlace();
    if (pathOf(page) !== here.pathname) { goTo(withParam(page, GUIDE_PARAM, `${id}.${index}`), { replace }); return; }
    // Same screen: keep what the visitor typed there, and take only what the step itself asks for (a door, a leaf).
    const wanted = new URL(page, "https://sod1820.co.il").searchParams;
    let next = withParam(placeKey(), GUIDE_PARAM, `${id}.${index}`);
    for (const [key, value] of wanted) next = withParam(next, key, value);
    goTo(next, { replace: true });
  }, []);
  const start = useCallback((id, index = 0) => {
    document.querySelector(".sod29-frame-panel-head button")?.click(); // close «עוד»/רזיאל if the lesson was picked there
    show(id, index);
  }, [show]);
  const leave = status => {
    if (!current) return;
    saveLesson(current.id, current.index, status);
    if (status === "done") markSurfaceFamiliarity("guide_" + current.id, "complete");
    if (fromUrl) goTo(withParam(placeKey(), GUIDE_PARAM, null), { replace: true });
  };

  return <>
    {hosts.gate ? createPortal(<Gate2029 search={place.search} start={start} extraDoors={extraDoors} />, hosts.gate) : null}
    {hosts.daf && room ? createPortal(<Daf2029 room={room} start={start} />, hosts.daf) : null}
    {hosts.more ? createPortal(<section className="r29 g29-more-section" dir="rtl" aria-labelledby="g29-more-title">
      <h2 id="g29-more-title"><Presence size={24} /> הדרכה</h2>
      {/* rooms without their own «מה זה?» button (the community, the life journey) still get the same daf here */}
      {room ? <details className="g29-more-room"><summary>מה זה? {room.name}</summary><Daf2029 room={room} start={start} /></details> : null}
      <p>בחרו מה תרצו ללמוד. אאיר לכם את המקום על המסך.</p>
      <LessonList2029 start={start} />
      <a className="g29-more" href="/start" data-guide-link>כאן מתחילים</a>
    </section>, hosts.more) : null}
    {lesson && hosts.root && !muted ? createPortal(<Companion2029 lesson={lesson} index={current.index} paused={paused}
      onIndex={i => show(current.id, i, { replace: true })}
      onGo={(href, i) => {
        if (i == null) { saveLesson(current.id, current.index, "done"); goTo(href); return; }
        saveLesson(current.id, i, "active");
        goTo(withParam(href, GUIDE_PARAM, `${current.id}.${i}`));
      }}
      onPause={() => leave("paused")}
      onResume={() => show(current.id, current.index)}
      onClose={() => leave("closed")}
      onDone={() => leave("done")} />, hosts.root) : null}
  </>;
}
