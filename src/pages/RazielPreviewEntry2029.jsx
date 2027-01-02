// The one independent door to Raziel in the protected Preview build (VITE_RAZIEL_ENTRY_PREVIEW).
// It opens the existing panel and grants nothing: the frame's lock and the server decide who may ask.
import React, { useRef, useState } from "react";
import CanonicalProgress from "../components/CanonicalProgress.jsx";
import { use2029Shell } from "../components/experience2029/SystemFrame2029.jsx";
import { useAuth } from "../lib/AuthContext.jsx";
import { useRazielSession2029 } from "../lib/research/RazielSessionProvider2029.jsx";
import { runRazielQualityRun, QUALITY_TOTAL_QUESTIONS } from "../lib/research/razielPreviewQualityRun2029.js";
import { RAZIEL_CANDIDATE_FUNCTION, razielPreviewServerName, selectRazielPreviewServer } from "../lib/research/razielPreviewServer.js";

const LIVE = [
  "כל שאלה היא שימוש אמיתי במודל, לפי המכסה הקיימת.",
  "ההתחברות והרשאת המנהל נבדקות בשרת של האתר.",
  "שמירת שיחה נשמרת בדפדפן, ועשויה להסתנכרן לאותו חשבון שבאתר.",
];
const NEW_HERE = [
  "כניסה לרזיאל מהדף הזה.",
  "„בדוק לעומק” שמקלידים מקבל עומק, כמו הכפתור.",
  "„תעמיק בנקודה השנייה” נשלח כשאלה על הביטוי עצמו, והשרת בודק אותו מחדש. כשלא ברור לאיזה ממצא הכוונה, רזיאל שואל.",
];
const NOT_YET = [
  "עצירה כשבדיקת המכסה עצמה נכשלת.",
  "הגבלת חוקר המספרים למנהל בלבד, וטיפול ברשומה פגומה.",
  "הסרת הפניות לממצאים שנפסלו מתוך חבילת המחקר.",
];

const List = ({ title, items }) => <section className="sod29-section">
  <h2>{title}</h2>
  <ul>{items.map(item => <li key={item}>{item}</li>)}</ul>
</section>;

const STOPPED = {
  candidate_unavailable: "שרת המועמד לא ענה, ולכן ההרצה נעצרה לפני השרת החי.",
  repeated_failures: "שלוש שאלות ברצף לא נענו, וההרצה נעצרה.",
  session_busy: "שיחה אחרת עדיין פתוחה. מרעננים את הדף ומריצים שוב.",
  cancelled: "ההרצה נעצרה לבקשתך.",
};

// One press runs the fixed quality questions with the signed-in account, through the panel's own session.
function QualityRun() {
  const session = useRazielSession2029();
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const cancelled = useRef(false);
  const [step, setStep] = useState(null);
  const [outcome, setOutcome] = useState(null);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  const run = async () => {
    cancelled.current = false;
    setRunning(true); setOutcome(null); setCopied(false);
    try {
      setOutcome(await runRazielQualityRun({ sessionRef, selectServer: selectRazielPreviewServer, onStep: setStep, isCancelled: () => cancelled.current }));
    } catch (error) {
      setOutcome({ results: [], saved: [], capped: [], stopped: "failed", detail: String(error?.message || error) });
    } finally {
      setRunning(false); setStep(null);
    }
  };
  const answered = outcome?.results.filter(item => item.ok).length || 0;

  return <section className="sod29-section" data-raziel-quality-run={running ? "running" : outcome ? "done" : "ready"}>
    <h2>בדיקת איכות אוטומטית</h2>
    <p>אותן שאלות נשאלות פעמיים: בשרת המועמד ובשרת החי. כל שאלה היא שימוש אמיתי במודל, עד 3.5 ₪ לכל שרת. השיחות נשמרות בשיחות השמורות של החשבון. הדף נשאר פתוח עד הסוף.</p>
    {running
      ? <div style={{ position: "sticky", top: 8, zIndex: 20 }}>
        <CanonicalProgress title="בדיקת איכות" compact
          detail={step ? `${step.server.label} · „${step.question}”` : "מתחילים"}
          current={step?.done || 0} total={QUALITY_TOTAL_QUESTIONS}
          onCancel={() => { cancelled.current = true; }} />
      </div>
      : <button type="button" className="sod29-action" onClick={run}>הרצת הבדיקה</button>}
    {outcome ? <div role="status">
      <p><strong>{`נענו ${answered} מתוך ${outcome.results.length} שאלות. נשמרו ${outcome.saved.filter(item => item.ok).length} מתוך ${outcome.saved.length} שיחות.`}</strong></p>
      {outcome.stopped ? <p>{STOPPED[outcome.stopped] || `ההרצה נכשלה: ${outcome.detail || outcome.stopped}`}</p> : null}
      {outcome.capped?.length ? <p>תקרת העלות עצרה שאלות אחרונות.</p> : null}
      {outcome.results.length ? <button type="button" className="sod29-action" onClick={() => navigator.clipboard.writeText(JSON.stringify(outcome)).then(() => setCopied(true), () => setCopied(false))}>
        {copied ? "התוצאות הועתקו" : "העתקת התוצאות (גיבוי)"}
      </button> : null}
    </div> : null}
  </section>;
}

export default function RazielPreviewEntry2029() {
  const { user } = useAuth();
  const shell = use2029Shell();
  const candidate = razielPreviewServerName() === RAZIEL_CANDIDATE_FUNCTION;
  return <div dir="rtl" data-raziel-preview-entry="true">
    <section className="sod29-section">
      <h1>רזיאל · פריוויו פרטי</h1>
      <p data-raziel-preview-server={candidate ? "candidate" : "live"}><strong>{candidate ? "התשובות מגיעות משרת המועמד לבדיקה." : "התשובות מגיעות משרת הבינה החי."}</strong></p>
      {shell.razielLocked
        ? <p role="status">רזיאל פתוח כאן רק לחשבון מנהל מחובר.</p>
        : <button type="button" className="sod29-action" onClick={() => shell.openRaziel()}>פתיחת רזיאל</button>}
    </section>
    {!shell.razielLocked && user?.id ? <QualityRun /> : null}
    <List title="מה פועל מול האתר החי" items={LIVE} />
    <List title="מה חדש בפריוויו" items={NEW_HERE} />
    {candidate ? null : <List title="תיקוני שרת שעוד לא פועלים כאן" items={NOT_YET} />}
  </div>;
}
