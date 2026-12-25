// The one seat of a gauge at the top of a screen (ZURIEL 337, 24.12.2026): a drawing, a figure and a few words on one thin line, with no frame, and a press opens
// the depth. Loaded on demand by RoyalGaugeSlot2029.jsx; the open sheet is a second lazy piece, and the 3D hall a third one, only when it is asked for.
import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import RoyalGauge2029 from "./RoyalGauges2029.jsx";
import { GAUGE_SCREENS, formsFor, gaugeFacts, gaugeSentence, he, trendName } from "./gaugeModels2029.js";
import "./royalGauges2029.css";

const Depth = lazy(() => import("./RoyalGaugeDepth2029.jsx"));
export const israelHour = (now = new Date()) => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Jerusalem" }).format(now));

/** The few words beside the drawing: [figure, words, and a word before or after them that a narrow phone leaves out]. Two at most, so the line keeps its height on a phone. */
export function gaugeWords(form, f) {
  const x = f.findings, a = f.activity;
  if (form === "trends") {   // on the page of a number its own name already stands above
    const list = f.trends.numbers.length ? f.trends.numbers : f.trends.phrases, first = list.filter(x => x.place === list[0].place);
    return f.own ? [["", "נחקר עכשיו"]] : [[trendName(list[0]), first.length > 1 ? "נחקר עכשיו" : "הנחקר ביותר"]];
  }
  if (form === "searches") return [[he(f.searches.calc.value), "במחשבונים", "חיפושים "], [he(f.searches.els.value), "בצופן", "", " השבוע"]];
  if (form === "word") return [[he(f.word.value), f.word.phrase]];
  if (form === "people") return [[he(f.people.value), "חקרו השבוע"]];
  if (form === "total") return [[he(f.total.value), "חישובי גימטריה"]];
  if (form === "ring" || form === "stages") return [[he(x.total), "ממצאים"], [he(x.approved), "אושרו"]];
  if (form === "states") return [[he(x.approved), "אושרו"], [he(x.states[2].count), "ממתינים"]].filter(([n]) => n !== "0");
  if (form === "figure") return [["", "חיפושים השבוע"]];   // at the head of its own section; the sheet and the spoken sentence say where
  // The figure is always the one the drawing shows: the pulse and the lights are the community's messages, so the figure beside them is too.
  if (form === "pulse" || form === "week") return [[he(f.week.reduce((s, d) => s + d.n, 0)), "הודעות בקהילה השבוע"]];
  if (form === "clock") return [["", `השעה הפעילה ביותר`], [`${f.clock.peak}:00`, ""]];
  if (f.months) return [[he(f.months.reduce((s, m) => s + m.n, 0)), "ממצאים לאורך זמן"]];
  return a.halves.pct === null ? [[he(a.halves.recent), "בחצי השבוע האחרון"]] : [[`${a.halves.dir === "down" ? "−" : a.halves.dir === "up" ? "+" : ""}${he(Math.abs(a.halves.pct))}%`, "בחצי השבוע האחרון"]];
}

export const readAll = async (readers, keys, scope, value) => Object.fromEntries(await Promise.all(keys.map(async key => [key, await Promise.resolve().then(() => readers[key]?.({ scope, value })).catch(() => null) ?? null])));

/** `readers` is the canonical set (gaugeReaders2029.js). A read that fails or is not applied leaves its gauge out; when nothing is left, the seat stays quiet. */
export default function RoyalGaugeTop2029({ screen, value = null, readers, form = null, only = false, onOpen = null }) {
  const spec = GAUGE_SCREENS[screen], [parts, setParts] = useState(null), [open, setOpen] = useState(false), close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    if (!spec || !readers) return undefined;
    let live = true; setParts(null);
    readAll(readers, spec.reads, spec.scope, value).then(got => { if (live) setParts({ screen, value, now: new Date().toISOString().slice(0, 7), ...got }); });
    return () => { live = false; };
  }, [spec, readers, screen, value]);
  // What only the open panel shows is read when it is opened, so the top of a screen costs one read.
  const ready = Boolean(parts);
  useEffect(() => {
    if (!open || !ready || !spec?.more) return undefined;
    let live = true;
    readAll(readers, spec.more, spec.scope, value).then(got => { if (live) setParts(now => now && { ...now, ...got }); });
    return () => { live = false; };
  }, [open, ready, spec, readers, value]);
  const facts = useMemo(() => (parts ? gaugeFacts(parts) : null), [parts]);
  if (!facts) return null;
  const forms = formsFor(facts, [spec.top, ...spec.deep, ...(form ? [form] : [])]), top = forms.find(g => g.id === (form || spec.top)) || forms[0];
  if (!top || (only && top.id !== form)) return null;   // a second seat of a screen: its own form or nothing
  const words = gaugeWords(top.id, facts);
  return <>
    <button type="button" className="rg29 rg29-top" data-gauge={top.id} data-gauge-screen={screen} aria-haspopup="dialog" aria-label={`${gaugeSentence(top.id, facts)}. לפתיחת הנתונים`} onClick={() => { setOpen(true); onOpen?.(top.id); }}>
      <RoyalGauge2029 form={top.id} facts={facts} size="line" hour={top.id === "clock" ? israelHour() : null} />
      <span className="rg29-words">{words.map(([n, w, before, after], i) => <span key={i}>{n ? <bdi>{n}</bdi> : null}{w ? <small>{before ? <i className="rg29-roomy">{before}</i> : null}{w}{after ? <i className="rg29-wide">{after}</i> : null}</small> : null}</span>)}</span>
    </button>
    {open ? <Suspense fallback={null}><Depth screen={screen} facts={facts} forms={forms} first={top.id} onClose={close} /></Suspense> : null}
  </>;
}
