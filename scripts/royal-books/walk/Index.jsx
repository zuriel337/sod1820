// Everything that can be opened in the preview, by name.
import React from "react";
import { Link } from "react-router-dom";
import RoyalEmblem2029 from "../../../src/components/books2029/royal/RoyalEmblem2029.jsx";
import { LENSES } from "../../../src/components/books2029/royal/museumModel2029.js";
import { AHAVAT_FINDINGS_2029, AHAVAT_JOURNEYS_2029, FINDING_STATES } from "../../../src/data/ahavatTorahMuseum2029.js";
import { Dock, Lights, to } from "./frame.jsx";
const OUT = [
  ["from=print", "אות חסרה פותחת דרך", "הר׳ שנפלה בעמוד 40 מחזירה 287, ומשם אל העץ ואל דף המספר"],
  ["from=sotah&at=cipher", "מהשם אל הצופן", "1,820 הופך לדילוג, ושני צפנים רשומים נקראים בתוך התורה עצמה"],
  ["from=asah&at=books", "ספר פותח ספר", "רמ״ח עשיות במשכן, ואותן שורות בצילומי הבהיר והפליאה"],
  ["from=doubles&j=0", "מסע שנבנה לבד", "יוצא מ־74 מקומות בספר. בכל צעד אפשר לפנות, ובסוף חוזרים לאותו עמוד"],
  ["from=silence", "ממצא שהעולם עוד לא הכיר", "17,120: רק מה שבאמת קיים מוצג, גם כשזה מעט"],
];
const NEW = [
  ["methods", "", "שיטות המחקר של אהבת תורה", "שש עשרה דרכים של המחבר, שאפשר להפעיל על התורה, על נביאים וכתובים ועל כל טקסט"],
  ["museum", "lens=scribe", "הסופר", "49 טענות של המחבר נספרות מחדש מתוך התורה, מול העיניים"],
  ["museum", "lens=molad", "המולד", "הכלל שלו: 74,377 חודשים מזיזים את המולד בחלק אחד"],
  ["museum", "lens=voices", "עדשת הקולות", "מי מדבר בתורה, פרשה אחר פרשה, עם שש טעויות דפוס שנמצאו"],
  ["models", "model=cube&apart=1", "התורה בשלושה קולות", "79,976 תיבות, מפורקות לשלושה ולחמישה"],
  ["models", "model=book&apart=1", "הספר המפורק", "שבע חטיבות, ולכל אחת המחקר שלה"],
  ["hall", "", "היכל הספרים", "שמונה ספרים ו־12 נושאים שעוברים ביניהם"],
];
const Row = ({ go, more, title, line, mark, tail }) => <li><Link to={to(go, more)}>{mark}<span><b>{title}</b><small>{line}</small></span>{tail && <em>{tail}</em>}</Link></li>;
export default function Index({ light, setLight }) {
  return <div className="rg29 rw rx"><header className="rg-top"><h1><small>הפריוויו של היכל הספרים</small>כל המחקרים</h1><Lights light={light} setLight={setLight} /></header>
    <main className="rg-sheet"><section><h2>מן הספר אל העולם וחזרה</h2><ul>{OUT.map(([more, title, line]) => <Row key={title} {...{ go: "world", more, title, line }} />)}</ul></section>
      <section><h2>חדש</h2><ul>{NEW.map(([go, more, title, line]) => <Row key={title} {...{ go, more, title, line }} />)}</ul></section>
      <section><h2>העדשות של אהבת תורה</h2><ul>{LENSES.map(l => <Row key={l.id} go="museum" more={`lens=${l.id}`} title={l.title} line={l.line} mark={<RoyalEmblem2029 id={l.id} />} />)}</ul></section>
      <section><h2>מה התגלה, ואיך נבדק</h2><ul>{AHAVAT_FINDINGS_2029.map(f => <Row key={f.id} go="museum" more={`lens=${f.go.lens}&s=${encodeURIComponent(f.go.subject)}${f.go.detail ? `&d=${f.go.detail}` : ""}`} title={f.title} line={FINDING_STATES[f.state]} tail={f.value} />)}</ul></section>
      <section><h2>מסעות מודרכים</h2><ul>{AHAVAT_JOURNEYS_2029.map(j => { const s = j.steps[0]; return <Row key={j.id} go="museum" more={`lens=${s.lens}&s=${encodeURIComponent(s.subject)}${s.detail ? `&d=${s.detail}` : ""}&j=${j.id}&step=0${s.silent === false ? "&shin=text" : ""}`} title={j.title} line={j.line} />; })}</ul></section></main>
    <Dock now="index" /></div>;
}
