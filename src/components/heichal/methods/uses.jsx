// The same run, as each of the five surfaces would use it. They take a finished result; none of them counts again.
// The journey step and the world envelope are made by the product's own functions, so what is shown is what those surfaces would really receive.
import React, { useMemo, useState } from "react";
import * as M from "../../../lib/research/textMethods2029/model.js";
import { findingOf, stationsOf, uniq } from "../../../lib/research/textMethods2029/handoff.js";
import { Verse } from "./runs.jsx";

const hide = t => String(t).replace(/יהוה/g, "ידו״ד");
const SITE = "https://sod1820.co.il", fmt = M.fmt, Out = ({ to, children }) => <a href={`${SITE}${to}`} target="_blank" rel="noreferrer">{children}</a>;
const QUESTION = { sieve: (q, t) => `כמה פעמים כתוב ״${q.w ?? "מים"}״ ב${t}?`, column: (q, t) => `איפה ב${t} מדברים הכי הרבה על ״${q.w ?? "עבדי"}״?`, vocabulary: () => "כמה מילים שונות יש בקטע הזה?", nth: q => `מה עומד במקום ה־${fmt(Number(q.n || 440))}?`, centre: (q, t) => `מה עומד באמצע ${t}?`, absence: () => "איזו אות חסרה בקטע הזה?", silence: (q, t) => `איפה ב${t} לא נזכר ״${q.w ?? "לב"}״ הכי הרבה זמן?`, formula: () => "מי ברשימה הזאת נאמר אחרת?", compare: () => "במה נבדלים שני הקטעים?", census: () => "האם המספרים בקטע מסתכמים?", voices: () => "מי מדבר כאן הכי הרבה?", steps: (q, t) => `האם ״${q.w ?? "חסדו"}״ חוזרת ב${t} בצעדים שווים?`, edges: (q, t) => `אילו פסוקים ב${t} נפתחים ונסגרים באותה מילה?`, span: () => "כמה מילים יש בקטע?", layers: q => `האם המניין מתחלק ב־${q.n || 26}?`, building: q => `האם אפשר להגיע ל־${fmt(Number(q.n || 1820))}?` };

function Raziel({ method, run, text, q }) {
  const places = uniq(run.places).slice(0, 4), name = text.id === "torah" ? "תורה" : text.title;
  return <div className="mu-talk"><p className="mu-ask">{QUESTION[method.id](q, name).replace("בהטקסט", "בטקסט").replace(/יהוה/g, "ידו״ד")}</p>
    <div className="mu-answer"><p>{run.say}</p><p><b>איך נבדק. </b>{run.check}</p><p><b>מה זה לא אומר. </b>{run.not}</p>{places.length > 0 && <p><b>מקורות. </b>{places.map(v => text.at(v)).join(" · ")}</p>}</div>
    <p className="mu-note">רזיאל בוחר שיטה לפי השאלה, מפעיל אותה ומצטט. הוא לא סופר בעצמו.</p></div>;
}
const KIND = { source: "הספר", verse: "פסוק", number: "מספר" };
function Journey(props) {
  const steps = useMemo(() => stationsOf(props), [props.run, props.text, props.method]);
  return <><ol className="mu-path">{steps.map(s => <li key={s.step_index}><small>{KIND[s.entity_type]}</small><b>{s.entity_type === "number" ? <Out to={s.href}>{s.label_key}</Out> : s.label_key}</b><p>{s.reason.replace(/יהוה/g, "ידו״ד")}</p></li>)}</ol>
    <p className="mu-note">תחנות פסוק ומספר מתקבלות במסע כבר היום. תחנה שהיא השיטה עצמה עדיין לא: שער המסעות מכיר רק שיטות גימטריה. זו הרחבה של בעל המסעות, אחרי אישורך.</p></>;
}
function Cipher({ method, run, text, q }) {
  const word = "w" in q || ["sieve", "column", "silence", "steps", "layers"].includes(method.id) ? q.w || { sieve: "מים", column: "עבדי", silence: "לב", steps: "חסדו", layers: "יהוה" }[method.id] : null, from = run.places.length ? Math.min(...run.places) : null, to = run.places.length ? Math.max(...run.places) : null;
  return <><dl className="mu-rows">
    <div><dt>מה לחפש</dt><dd>{word && word.length > 1 ? <Out to={`/els?q=${encodeURIComponent(word)}`}>פתחו את ״{word.replace(/יהוה/g, "ידו״ד")}״ בצופן</Out> : "השיטה הזאת לא נותנת מילה לחיפוש."}</dd></div>
    <div><dt>איפה לחפש</dt><dd>{from !== null && to > from ? `אותיות ${fmt(text.starts[from] + 1)} עד ${fmt(text.starts[to + 1])}: ${text.at(from)} עד ${text.at(to)}` : from !== null ? `סביב ${text.at(from)}` : "כל הטקסט."}</dd></div>
    <div><dt>מה כבר ידוע</dt><dd>{run.check}</dd></div></dl>
    <p className="mu-note">{method.id === "steps" ? "זה אח של הצופן: אותו רעיון של צעד שווה, במילים ולא באותיות. החיפוש באותיות נשאר במנוע הצופן." : "הצופן נשאר מנוע אחד. השיטה נותנת לו מילה, תחום, וכמה דבר כזה שכיח לפני שמתחילים."}</p></>;
}
function NumberPage({ run, line, torah }) {
  const n = run.number, verse = n && torah ? M.nth(torah, "verses", n) : null, name = n && torah ? M.nth(torah, "names", n) : null, words = useMemo(() => (n && torah ? M.wordsOfCount(torah, n) : []), [n, torah]);
  if (!n) return <p>התוצאה כאן אינה מספר, ולכן אין לה מה לתת לדף מספר.</p>;
  return <><p className="mu-number"><b>{fmt(n)}</b><Out to={`/2029/number/${n}`}>דף המספר באתר</Out></p><dl className="mu-rows">
    <div><dt>מכאן</dt><dd>{hide(line)}</dd></div>
    <div><dt>כתובת בתורה</dt><dd>{verse?.verse !== undefined ? <Verse text={torah} v={verse.verse} /> : `בתורה יש 5,846 פסוקים, ולכן אין פסוק במספר הזה.`}</dd></div>
    {name?.verse !== undefined && <div><dt>שם ה׳ במספר הזה</dt><dd>{torah.at(name.verse)}</dd></div>}
    <div><dt>כתובות בתורה בדיוק {fmt(n)} פעמים</dt><dd>{words.length ? words.slice(0, 14).join(" · ") + (words.length > 14 ? ` ועוד ${fmt(words.length - 14)}` : "") : "אף מילה."}</dd></div></dl>
    <p className="mu-note">אלה כתובות ומניינים. הם נכנסים לדף המספר כשורה עם מקור, ולא כמשמעות של המספר.</p></>;
}
function World(props) {
  const { run } = props, f = useMemo(() => findingOf(props), [run, props.text]), fit = run.strength === "beyond";
  return <><div className="mu-world" data-fit={fit || undefined}><i aria-hidden="true" /><p>{f.subject.label.replace(/יהוה/g, "ידו״ד")}</p><small>{fit ? "מועמד. יופיע בעולם רק אחרי אישורך." : run.strength === "usual" ? "לא נשלח לעולם: כך יוצא גם במקרה." : "ספירה מדויקת. משמשת מקור לממצא אחר, ולא אור משלה."}</small></div>
    <dl className="mu-rows"><div><dt>מקור</dt><dd>אהבת תורה, עמ׳ {props.method.sheet}</dd></div><div><dt>מצב</dt><dd>{f.stage === "candidate" ? "מועמד" : f.stage}, לא אושר ולא פורסם</dd></div>{f.evidence.refs.length > 0 && <div><dt>ראיות</dt><dd>{f.evidence.refs.join(" · ")}</dd></div>}</dl>
    <p className="mu-note">זו אותה מעטפת שכל ממצא באתר עובר בה. שום דבר לא נשמר מכאן.</p></>;
}
const USES = [["raziel", "רזיאל", Raziel], ["journey", "המסע", Journey], ["cipher", "הצופן", Cipher], ["number", "דף המספר", NumberPage], ["world", "העולם", World]];
export default function Uses(props) {
  const [on, set] = useState("raziel"), Now = USES.find(u => u[0] === on)[2];
  return <section className="mu" aria-labelledby="mu-name"><h2 id="mu-name">מי משתמש בתוצאה</h2><div className="mu-tabs" role="group" aria-label="היכן באתר">{USES.map(([id, name]) => <button key={id} type="button" aria-pressed={on === id} onClick={() => set(id)}>{name}</button>)}</div><div className="mu-now"><Now {...props} /></div></section>;
}
