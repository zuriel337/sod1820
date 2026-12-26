// "Verified number news" (ZURIEL, 26.12.2026): a gematria that was written in a public message and that the engine confirmed, and that is not yet a finding. Beside it, apart, numbers that were only mentioned.
// The first takes part in the pulse of research with its own sign, and never in the pulse of reality; a mention wakes nothing. The one reader and extractor are src/lib/palacePulse337; here is only the drawing. Read on request, because every line is asked of the engine.
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { he } from "../gauges2029/gaugeModels2029.js";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import "./numberNews337.css";

const day = at => new Date(at).toLocaleDateString("he-IL", { day: "numeric", month: "numeric", timeZone: "Asia/Jerusalem" });
async function read(onStep) {
  const [{ readKnownSources, readPulseSources, verifyClaims }, { splitVerified }, { supabase }] = await Promise.all([import("../../lib/palacePulse337/pulseRead337.js"), import("../../lib/palacePulse337/pulseExtract337.js"), import("../../lib/supabase.js")]);
  onStep("קורא את ההודעות הציבוריות");
  const pulse = await readPulseSources(supabase); onStep("המנוע מאמת את הגימטריות");
  const checked = await verifyClaims(supabase, pulse.claims); onStep("מפריד ממצאים קיימים");
  const known = await readKnownSources(supabase, checked.verified);   // when it is not known what is already a finding, nothing is called new
  const news = splitVerified(checked.verified, known).novel;
  return { news, said: pulse.mentions.sort((a, b) => b.messages - a.messages || a.number - b.number).slice(0, 12), partial: pulse.failed.length > 0 || checked.unanswered > 0 };
}
export default function NumberNews337({ reader = read }) {
  const [state, setState] = useState("idle"), [step, setStep] = useState(""), [seconds, setSeconds] = useState(0), [got, setGot] = useState(null), [shown, setShown] = useState(6), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { if (state !== "reading") return undefined; const t = setInterval(() => setSeconds(s => s + 1), 1000); return () => clearInterval(t); }, [state]);
  const open = async () => { setState("reading"); setSeconds(0);
    try { const answer = await reader(s => alive.current && setStep(s)); if (alive.current) { setGot(answer); setState("ready"); } } catch { if (alive.current) setState("failed"); } };
  if (state === "idle") return <button type="button" className="aw337-more" onClick={open}>להצגת החידושים</button>;
  if (state === "reading") return <p className="nn337-wait" role="status"><i aria-hidden="true" />{step || "פותח"} · <bdi>{he(seconds)}</bdi> שנ׳</p>;
  if (state === "failed") return <p className="nn337-wait" role="alert">החידושים לא נקראו. <button type="button" className="aw337-more" onClick={open}>לנסות שוב</button></p>;
  return <div className="rg29 nn337">
    {got.partial ? <p className="aw337-note" role="status">חלק מהמקורות לא נקראו, ולכן הרשימה חלקית.</p> : null}
    {got.news.length ? <ul>{got.news.slice(0, shown).map(c => { const from = c.occurrences[0]; return <li key={c.key}><GemValue2029 value={c.value} phrase={c.phrase}><bdi>{he(c.value)}</bdi></GemValue2029>
      <span><b><GemExpression2029 phrase={c.phrase} value={c.value} /></b><small>{c.stated ? `שיטה: ${c.method}` : "המקור לא ציין שיטה. החישוב מתאים לשיטה הרגילה"}</small>
        <small>{from.href ? <Link to={from.href}>{from.label}</Link> : from.label} · {day(from.at)}{c.occurrences.length > 1 ? ` · ${he(c.occurrences.length)} הופעות` : ""}</small></span></li>; })}</ul> : <p className="aw337-note">אין כרגע חידוש שעוד אינו ממצא.</p>}
    {got.news.length > shown ? <button type="button" className="aw337-more" onClick={() => setShown(s => s + 8)}>עוד {he(Math.min(8, got.news.length - shown))}</button> : null}
    <p className="aw337-note">המנוע אימת את החישוב בלבד. זה אינו אישור מחקרי. גימטריה כזאת נספרת בדופק המחקר בסימן משלה, ואינה נספרת בדופק המציאות.</p>
    {got.said.length ? <div className="nn337-said"><h3>מספרים שהוזכרו</h3><p>{got.said.map(m => <Link key={m.number} to={`/number/${m.number}`}><bdi>{he(m.number)}</bdi><small>{m.messages === 1 ? "הודעה אחת" : `${he(m.messages)} הודעות`}</small></Link>)}</p>
      <p className="aw337-note">אזכור בלבד: לא ממצא, לא התכנסות ולא אירוע במציאות.</p></div> : null}
  </div>;
}
