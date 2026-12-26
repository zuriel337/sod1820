import React, { useRef, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import { countOnce } from "../../lib/admin2029/exp27Preflight2029.js";

const help = {
  unapproved_action: "הקובץ אינו זה שאושר. בחרו את קובץ הניסוי המקורי.",
  secure_browser_required: "פתחו את הקישור בדפדפן מעודכן באתר המאובטח.",
  login_required: "יש לחזור לאתר ולהתחבר מחדש לחשבון המנהל.",
  admin_required: "נדרשת הרשאת מנהל באתר.",
  already_attempted: "כבר בוצע ניסיון בדפדפן הזה. בדקו את הקבלה לפני ניסיון נוסף.",
  availability: "רזיאל סגור לחשבון זה.",
  admin_only: "השרת לא אישר הרשאת מנהל.",
  selection_disabled: "השרת לא אישר את נעילת הניסוי או את מצב הקריאה.",
  verification_failed: "הספק לא אישר את כל הבדיקות. יש לברר מה התקבל לפני ניסיון נוסף.",
  model_capability: "המודל לא עומד בדרישות הניסוי.",
  token_limit: "הספירה חרגה מהתקרה. הניסוי נעצר.",
};
const unknown = "אין קבלה מלאה. יש לברר את מצב הבדיקה לפני ניסיון נוסף.";

export default function AdminExp27Check2029({ principal }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [report, setReport] = useState(null);
  const working = useRef(false);
  const picker = useRef(null);
  const ticket = useRef(null);

  async function run() {
    if (!file || working.current || report) return;
    working.current = true;
    setBusy(true);
    setMessage("");
    try {
      if (file.size > 65536) throw Error("unapproved_action");
      const result = await countOnce(supabase, await file.text(), principal);
      ticket.current = result.inMemoryTicket;
      setReport(result.report);
    } catch (error) {
      setMessage(Object.hasOwn(help, error?.message) ? help[error.message] : unknown);
    } finally {
      if (picker.current) picker.current.value = "";
      setFile(null);
      setBusy(false);
      working.current = false;
    }
  }

  return <section className="adm29-panel" aria-labelledby="exp27-title">
    <div className="adm29-panel-head"><h3 id="exp27-title">בדיקת מנהל וספירת טוקנים</h3>
      <bdi className="r29-badge">EXP-27</bdi></div>
    {report ? <>
      <p role="status">המנהל והמודל אומתו. התקבלו 8 מתוך 8 ספירות.</p>
      <div className="adm29-census">{report.inputTokens.map((n, i) =>
        <span key={i}>בקשה {i+1} · <b>{n.toLocaleString("he-IL")}</b></span>)}</div>
      <p>סך הכול {report.total.toLocaleString("he-IL")} טוקני קלט. טרם נשלחה אצווה בתשלום.</p>
      <a className="r29-btn is-primary" download="337-exp27-counts.json"
        href={"data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(report))}>שמירת קבלה בטוחה</a>
      <p className="adm29-note">שמרו את הקבלה לפני היציאה. אפשר לצרף אותה לשיחה. היא אינה כוללת פרטי גישה.</p>
    </> : <>
      <p>בחרו את קובץ הניסוי שקיבלתם. הבדיקה תאמת את חשבון המנהל ותספור שמונה בקשות ב־<bdi>Haiku 5.5</bdi>.</p>
      <p className="adm29-note">הספק יקבל את בקשות הניסוי לספירה בלבד. הציונים נשארים פרטיים. אין הפעלה בתשלום.</p>
      <input hidden ref={picker} type="file" accept=".json,application/json" onChange={e=>{
        setFile(e.target.files?.[0] || null);
        setMessage("");
      }} />
      <div className="adm29-row">
        <button type="button" className="r29-btn is-quiet" disabled={busy} onClick={()=>picker.current.click()}>
          {file ? "החלפת קובץ" : "בחירת קובץ הניסוי"}
        </button>
        <button type="button" className="r29-btn is-primary" disabled={!file || busy} onClick={run}>
          {busy ? "הבדיקה בעיצומה…" : "אימות וספירה"}
        </button>
      </div>
      <p role="status">{busy ? "השאירו את המסך פתוח עד קבלת התוצאה." : message || (file ? "נבחר קובץ לבדיקה." : "")}</p>
    </>}
  </section>;
}
