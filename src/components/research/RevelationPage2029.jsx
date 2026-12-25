// 337 · דף ציר ההתגלות, בכתובת הקיימת ‎/timeline‎. שני מוקדים לקבלה: המספר 2212, והתובנה החתומה כשהקישור שלה נפתח. הרשימה הקיימת של האירועים נשארת בתחתית, כמו שהיא.
import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { insightCase2029, openInsightCase2029 } from "../../lib/research/insightDemo2029.js";
import { readRevelationInsight2029 } from "../../lib/research/revelationRead2029.js";
import { readAnonymousSourceRows2029 } from "../../lib/readAnonymousSourceRows2029.js";
import Revelation2029 from "./Revelation2029.jsx";

let kept = null;
export default function RevelationPage2029({ children }) {
  const [params] = useSearchParams(), asked = params.get("case") === "insight";
  const [name, setName] = useState(() => insightCase2029().name || null), [opened, setOpened] = useState(Boolean(insightCase2029().original)), [axis, setAxis] = useState(kept), [stage, setStage] = useState("פותח את התובנה"), [failed, setFailed] = useState(false);
  useEffect(() => { openInsightCase2029().then(() => { setName(insightCase2029().name || null); setOpened(true); }); }, []);
  useEffect(() => {
    if (!asked || !name || axis) return undefined;
    const stop = new AbortController();
    readRevelationInsight2029((path) => readAnonymousSourceRows2029(path, stop.signal), insightCase2029(), { stage: setStage }).then((next) => { if (stop.signal.aborted) return; kept = next.missing.length ? null : next; setAxis(next); }, () => stop.signal.aborted || setFailed(true));
    return () => stop.abort();
  }, [asked, name, axis]);
  const way = params.get("as"), to = (one) => `/timeline?${new URLSearchParams({ ...(one ? { case: one } : {}), ...(way ? { as: way } : {}) })}`, own = asked && (name || !opened);
  return <>
    <header className="rv29-head"><h1>ציר ההתגלות</h1><p>איך גילוי אחד מתחבר לגילויים שקדמו לו, משנה לשנה.</p></header>
    {(name || (asked && !opened)) && <nav className="r29 rv29-cases" aria-label="במה הציר מתמקד"><Link to={to(null)} aria-current={own ? undefined : "true"}>זמן גאולתנו · 2212</Link><Link to={to("insight")} aria-current={own ? "true" : undefined}>{name || "תובנה"}</Link></nav>}
    {!own ? <Revelation2029 /> : failed ? <p role="alert">החיבורים לא נטענו כרגע. רענון ינסה שוב.</p> : axis ? <Revelation2029 given={axis} /> : <div className="rv29"><div className="rv29-hold"><CanonicalProgress compact title={stage} /></div></div>}
    <details className="rv29-list"><summary>אירועים ונושאים לפי תאריך</summary>{children}</details>
  </>;
}
