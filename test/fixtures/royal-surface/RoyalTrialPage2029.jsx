// A NEW PAGE, WRITTEN WITH NOTHING BUT PLAIN ELEMENTS AND THE SHARED COMPONENTS. It names no colour, font, box or button look of its own; what is royal here is inherited.
// Not a product page: test/royal-surface-gate-337.test.mjs judges it as a new file, and test/royal-trial-page-337.browser.mjs opens it inside the real frame.
import { useState } from "react";
import Sod2029Shell, { FrameState } from "../components/experience2029/Sod2029Shell.jsx";
import RoyalSheet2029 from "../components/experience2029/RoyalSheet2029.jsx";
import "./royalTrialPage2029.css";

export default function RoyalTrialPage2029() {
  const [sheet, setSheet] = useState(false), [sent, setSent] = useState(false), [word, setWord] = useState("");
  return <Sod2029Shell title="חדר ניסיון" surfaceKind="static">
    <div className="trial-sky r29-scene"><div className="r29-scenery" aria-hidden="true" />
      <header data-veil><p>דף חדש, בלי שורת עיצוב אחת לכפתור, לשדה או להודעה.</p></header>
    </div>
    <section><h2>טקסט ורשימה</h2><p>פסקה רגילה עם <a href="/world">קישור לעולם</a> בתוך המשפט.</p>
      <ul><li>שורה ראשונה</li><li>שורה שנייה</li></ul>
      <details><summary>מה עוד יש כאן</summary><p>תוכן שנפתח.</p></details>
      <table><caption>טבלה קטנה</caption><thead><tr><th>ביטוי</th><th>ערך</th></tr></thead><tbody><tr><td>משיח</td><td>358</td></tr><tr><td>אחד</td><td>13</td></tr></tbody></table>
    </section>
    <form onSubmit={event => { event.preventDefault(); setSent(true); }}><h2>טופס</h2>
      <label>ביטוי<input value={word} onChange={event => { setWord(event.target.value); setSent(false); }} placeholder="לכתוב מילה" required /></label>
      <label>סוג<select defaultValue="word"><option value="word">מילה</option><option value="verse">פסוק</option></select></label>
      <label>הערה<textarea rows={3} /></label>
      <label><input type="checkbox" /> לשמור גם באזור האישי</label>
      <div className="r29-btn-group"><button type="submit" data-action-id="trial.save" className="r29-btn is-primary">שמירה</button><button type="button" data-action-id="trial.sheet" onClick={() => setSheet(true)}>פתיחת חלונית</button></div>
      {sent && <p role="status">נשמר.</p>}
    </form>
    <section><h2>מצבים</h2>
      <FrameState kind="loading" title="טוענים את החדר" />
      <FrameState title="עוד אין כאן ממצאים">אפשר להתחיל בחיפוש של מילה.</FrameState>
      <FrameState kind="error" title="הטעינה לא הצליחה" action={<button type="button" data-action-id="trial.retry">לנסות שוב</button>}>החיבור נקטע.</FrameState>
      <p role="alert">השדה הזה חסר.</p>
    </section>
    {sheet && <RoyalSheet2029 titleId="trial-sheet" onClose={() => setSheet(false)}><h2 id="trial-sheet">חלונית</h2><p>אותה חלונית כמו בכל הארמון.</p><button type="button" data-action-id="trial.close" onClick={() => setSheet(false)}>סגירה</button></RoyalSheet2029>}
  </Sod2029Shell>;
}
