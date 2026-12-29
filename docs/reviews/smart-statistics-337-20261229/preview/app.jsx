import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import TrendBoard337 from "../../../../src/components/gauges2029/TrendBoard337.jsx";
import { trendBoard } from "../../../../src/lib/trendBoard337.js";
import { calcGem } from "../../../../src/lib/gematriaCore.js";
import "../../../../src/pages/stats2029.css";
import "./preview.css";

const X = window.__ANSWERS__, SITE = "https://sod1820.co.il";
const readers = checked => ({ board: async () => ({ week: X.week, board: trendBoard(X.week, checked ? X.month : { ...X.month, moves: undefined }) }), trends: async () => X.trends });
function Meter({ level, count, unit, admin }) { const [key, label] = level || ["low", "פחות"]; return <small className={`stats29-meter is-${key}`}><i aria-hidden="true"><b /><b /><b /></i>{label}{admin && count ? ` · ${count} ${unit}` : ""}</small>; }
const Pick = ({ label, value, set, list }) => <div className="pv-pick" role="group" aria-label={label}>{list.map(([k, t]) => <button key={String(k)} type="button" aria-pressed={value === k} onClick={() => set(k)}>{t}</button>)}</div>;

// The same rules as supabase/proposed/public-search-wall-337-20261229/apply.sql, for a trial on this page only.
const KNOWN = new Set(["משיח", "אברהם", "בנימין נתניהו"]), VERSE = "בראשית ברא אלהים את השמים ואת הארץ";
const longNumber = t => t.replace(/\D/g, "").length >= 6 || /\d+[-./]\d+[-./]\d+/.test(t), contact = t => /@|:\/\/|www\./.test(t);
function shown(t) {
  if (/^\d{1,5}$/.test(t)) return [Number(t).toLocaleString("he-IL"), "מספר מוצג כמו שהוא."];
  if (t.split(" ").length > 2 && (" " + VERSE + " ").includes(" " + t + " ")) return [`${t} ${calcGem(t).toLocaleString("he-IL")}`, "פסוק מזוהה מוצג במלואו."];
  if (KNOWN.has(t)) return [`${t} ${calcGem(t).toLocaleString("he-IL")}`, "הביטוי כבר פורסם באתר, ולכן מוצג במלואו."];
  return [`חישוב חדש ${calcGem(t).toLocaleString("he-IL")}`, "הביטוי לא פורסם באתר. המילים אינן יוצאות מהשרת, ומוצג הערך בלבד."];
}
function Trial() {
  const [term, setTerm] = useState("דוד כהן"), [age, setAge] = useState("late"), [people, setPeople] = useState(9), [notice, setNotice] = useState(true), [hidden, setHidden] = useState(false), t = term.trim().replace(/\s+/g, " ");
  const rules = [
    ["איחור וערבוב", "חיפוש מוצג לפחות שעה אחרי שנעשה. הרשימה מתחלפת פעם בשעה, והסדר מעורבב.", age === "late"],
    ["חמישה חוקרים לפחות", "הרשימה נפתחת רק כשביממה האחרונה חקרו באתר לפחות חמישה אנשים שונים.", people >= 5],
    ["בלי מספרים ארוכים", "שש ספרות ומעלה, תאריך, טלפון, דוא״ל וקישור אינם מוצגים בשום צורה.", !longNumber(t) && !contact(t)],
    ["רק אחרי הודעה", "נכנס רק חיפוש שנעשה כשההודעה הופיעה ליד שורת החיפוש. כל החיפושים הקודמים נשארים סגורים.", notice],
  ];
  const open = !hidden && t && rules.every(r => r[2]), [what, why] = hidden ? ["לא מופיע בשום מקום", "במחקר פרטי האתר סופר שהייתה פעולה. הביטוי, המספר והצופן אינם נשמרים ואינם מוצגים."] : !t ? ["כתבו חיפוש", ""] : open ? shown(t) : ["לא מוצג", "לפחות אחד מארבעת התנאים אינו מתקיים."];
  return <section className="pv-trial" aria-labelledby="pv-trial"><h2 id="pv-trial">ארבעת תנאי הפרטיות</h2>
    <p className="pv-lead">כך יעבוד ״מה חיפשו לאחרונה״, אם יאושר. היום הוא סגור, ושום חיפוש בודד אינו מוצג. כל התנאים חייבים להתקיים יחד.</p>
    <div className="pv-two"><div>
      <label className="pv-label" htmlFor="pv-term">חיפוש לניסיון</label><input id="pv-term" value={term} maxLength={60} autoComplete="off" onChange={e => setTerm(e.target.value)} />
      <Pick label="דוגמאות" value={t} set={setTerm} list={[["משיח", "משיח"], ["ברא אלהים את", "פסוק"], ["776", "776"], ["12.05.1985", "תאריך"], ["050-1234567", "טלפון"]]} />
      <h3>מתי חיפשו</h3><Pick label="מתי חיפשו" value={age} set={setAge} list={[["now", "עכשיו"], ["late", "לפני שעתיים"]]} />
      <h3>כמה חקרו ביממה</h3><Pick label="כמה חקרו ביממה" value={people} set={setPeople} list={[[3, "3"], [9, "9"]]} />
      <h3>ההודעה ליד החיפוש</h3><Pick label="ההודעה ליד החיפוש" value={notice} set={setNotice} list={[[true, "הופיעה"], [false, "לא הופיעה"]]} />
      <h3>מצב המחקר</h3><Pick label="מצב המחקר" value={hidden} set={setHidden} list={[[false, "ציבורי"], [true, "פרטי"]]} />
      <p className="pv-small">הניסיון נעשה בדף הזה בלבד. דבר לא נשמר ולא נשלח.</p>
    </div><div>
      <div className="pv-out" role="status" data-open={Boolean(open)}><small>מה הציבור יראה</small><b>{what}</b><span>{why}</span></div>
      <ol className="pv-rules">{rules.map(([name, text, ok]) => <li key={name} data-ok={ok}><h3>{name}<em>{ok ? "✓ מתקיים" : "✕ חוסם"}</em></h3><p>{text}</p></li>)}</ol>
    </div></div>
    <p className="pv-lead">הגנה נוספת בטיוטה: פחות מחמש שורות שונות אינן מוצגות, כי ברשימה קצרה מדי קל לנחש מי חיפש.</p>
  </section>;
}

function One() {
  const [who, setWho] = useState(false), before = 40, week = who ? 74 : 34;
  return <section className="pv-one" aria-labelledby="pv-one"><h2 id="pv-one">מבקר אחד לא יוצר מגמה</h2>
    <p className="pv-lead">לפני שמוצג חץ, השרת מוציא כל מבקר בנפרד ובודק אם הכיוון נשמר. אם לא, אין חץ. דוגמה מומצאת:</p>
    <Pick label="דוגמה" value={who} set={setWho} list={[[false, "שמונה מבקרים"], [true, "ועוד מבקר אחד פעיל מאוד"]]} />
    <p className="pv-sum" role="status"><b>{week}</b> כניסות השבוע, מול <b>{before}</b> בשבוע ממוצע. {who ? <>נראה כמו עלייה, אבל בלי אותו מבקר יש 34. <strong>אין כיוון.</strong></> : <strong>▼ יורד</strong>}</p>
    {X.found ? <p className="pv-lead">{X.found}</p> : null}
  </section>;
}

function App() {
  const [look, setLook] = useState("dark"), [checked, setChecked] = useState(true), [admin, setAdmin] = useState(false), use = useMemo(() => readers(checked), [checked]);
  const leave = e => { const a = e.target.closest?.("a[href^='/']"); if (a) { e.preventDefault(); e.stopPropagation(); window.open(SITE + a.getAttribute("href"), "_blank", "noopener"); } };
  return <div className="sod29-root pv" data-frame-theme-preset={look} onClickCapture={leave}><main className="stats29" dir="rtl">
    <div className="pv-bar"><Pick label="מצב תצוגה" value={look} set={setLook} list={[["dark", "לילה"], ["light", "יום"], ["parchment", "קלף"]]} /><Pick label="מי רואה" value={admin} set={setAdmin} list={[[false, "גולש"], [true, "מנהל"]]} /><Pick label="מצב השרת" value={checked} set={setChecked} list={[[true, "אחרי הפעלת הבדיקה"], [false, "לפני"]]} /></div>
    <TrendBoard337 key={String(checked)} readers={use} Meter={Meter} admin={admin} />
    <p className="pv-small">נתונים אמיתיים ומצרפיים מ־29.12.2026. ״לפני״ מראה את הלוח כל עוד השרת אינו בודק מבקר יחיד: בלי חצים לחדרים.</p>
    <One /><Trial />
  </main></div>;
}
createRoot(document.getElementById("root")).render(<MemoryRouter><App /></MemoryRouter>);
