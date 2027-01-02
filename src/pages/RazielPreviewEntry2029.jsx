// The one independent door to Raziel in the protected Preview build (VITE_RAZIEL_ENTRY_PREVIEW).
// It opens the existing panel and grants nothing: the frame's lock and the server decide who may ask.
import React from "react";
import { use2029Shell } from "../components/experience2029/SystemFrame2029.jsx";
import { RAZIEL_CANDIDATE_FUNCTION, razielPreviewServerName } from "../lib/research/razielPreviewServer.js";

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

export default function RazielPreviewEntry2029() {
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
    <List title="מה פועל מול האתר החי" items={LIVE} />
    <List title="מה חדש בפריוויו" items={NEW_HERE} />
    {candidate ? null : <List title="תיקוני שרת שעוד לא פועלים כאן" items={NOT_YET} />}
  </div>;
}
