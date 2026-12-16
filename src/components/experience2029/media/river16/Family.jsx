import React, { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

// The original editorial notes and links belong to the admitted 16 gallery item.
// Keep the two kinds of evidence separate and fetch neither image until opened.
const notes = [
  [["16.05%", "27.10", "מפלגת ישר"], "תוצאות חלקיות לפי אתר בחירות 2026. מפלגת ישר קיבלה 913,629 קולות, שהם 16.05% מהקולות הכשרים.", "https://elections.handled.team/results/", "למקור · בחירות 2026 ←", null, "תמונת דף התוצאות · בחירות 2026"],
  [["16:00", "10.11", "השבעת הכנסת"], "ישיבת הפתיחה של הכנסת ה־26 נקבעה לשעה 16:00. במהלכה הצהירו חברי הכנסת אמונים.", "https://www.calcalist.co.il/local_news/article/rjetl9xage", "למקור · כלכליסט ←", null, "תמונת הכתבה · משכן הכנסת · כלכליסט"],
  [["16 מיליארד", "12.11", "הגירעון בסחר הסחורות"], "באוקטובר נרשם פער של 16 מיליארד שקלים בין יבוא הסחורות ליצוא. הלמ״ס פרסמה את הנתון ב־12 בנובמבר.", "https://www.cbs.gov.il/he/mediarelease/DocLib/2026/356/16_26_356b.pdf", "למקור · הלשכה המרכזית לסטטיסטיקה ←", null, "מתוך הדוח על סחר הסחורות באוקטובר · הלשכה המרכזית לסטטיסטיקה"],
  [["16:00", "17.11", "בחירת יו״ר הכנסת"], "ישיבת המליאה לבחירת יו״ר הכנסת נקבעה ליום שלישי, 17 בנובמבר, בשעה 16:00.", "https://www.ynet.co.il/news/article/r1hqcplrfg", "למקור · ynet ←", null, "תמונת הכתבה על מועד הישיבה · ynet"],
  [["16%", "19.11", "היצוא הישראלי"], "באוקטובר הופנו 16% מיצוא הסחורות, ללא יהלומים, למדינות שמחוץ לאירופה, אסיה ואמריקה.", "https://www.cbs.gov.il/he/mediarelease/DocLib/2026/367/16_26_367b.pdf", "למקור · הלשכה המרכזית לסטטיסטיקה ←", null, "מתוך הדוח על סחר לפי ארצות · הלשכה המרכזית לסטטיסטיקה"],
  [["160%", "7.12", "המשקעים בישראל"], "אחרי מערכת הגשם הגיעה כמות המשקעים ל־160% מהממוצע לתקופה.", "https://www.walla.co.il/news/israel/383964988", "למקור · וואלה ←", null, "תמונת התחזית · וואלה"],
  [["1,600", "9.12", "חישוב הגיוס"], "עמית סגל השווה יעד גיוס של 10,000 בשנתיים לקצב של 4,200 בשנה. ההפרש שחישב הוא 1,600.", "https://t.me/amitsegal/68350", "למקור · עמית סגל · טלגרם ←", "https://israelielections.com/social/2026-12-09/", "קטע מהפוסט · ציטוט · עמית סגל · טלגרם"],
  [["16 נפגעים", "12.12", "המחאה בקפלן"], "בכתבה המעודכנת של N12 דווח על 16 מפגינים ושוטרים שנפצעו ועל 30 עצורים. הדיווח המוקדם על 16 עצורים לא אומת.", "https://www.mako.co.il/news-politics/2026_q4/Article-f71104a1bda62a1032.htm", "למקור · N12 ←", null, "תמונת הכתבה על מחאת השבת · N12"],
  [["16 מיליון", "12.12", "הזכייה בלוטו"], "טופס דאבל לוטו פגע בששת המספרים ובמספר החזק. הזוכה גרף 16 מיליון שקלים.", "https://www.ice.co.il/consumerism/news/article/1141277", "למקור · ice ←", null, "תמונת הכתבה על הזכייה · ice"],
  [["כ־1,600", "12.12", "הדיווח הראשוני מסרביה"], "ערוץ 7 דיווח בתחילה על כ־1,600 פצועים בפיצוצים ליד בלגרד. היקף הפגיעה עדיין היה שנוי במחלוקת בין הדיווחים.", "https://www.inn.co.il/news/712952", "למקור · ערוץ 7 ←", "https://www.israel.com/he/news/lapid-phones-serbias-foreign-minister-after-belgrade-defense-plant-blast", "התמונה שפורסמה לצד הדיווח הראשוני · ערוץ 7"],
  [["16 עצורים", "13.12", "הערב השני בקפלן"], "ביום ראשון עצרה המשטרה 16 מפגינים במחאה נוספת באזור צומת קפלן.", "https://www.ynet.co.il/news/article/syi8sunexg", "למקור · ynet ←", null, "תמונת הדיווח מערב יום ראשון · ynet"],
];
const translation = [
  ["16.05%", "Yashar", "Partial election results reported 913,629 votes for Yashar, or 16.05% of valid votes.", "Election results"],
  ["16:00", "Knesset opening", "The opening session of the 26th Knesset was scheduled for 16:00. Members took their oath during the session.", "Calcalist"],
  ["16 billion", "Trade deficit", "The statistics bureau reported a 16 billion shekel gap between goods imports and exports in October.", "Central Bureau of Statistics"],
  ["16:00", "Election of the Speaker", "The session to elect the Knesset Speaker was scheduled for Tuesday, 17 November at 16:00.", "ynet"],
  ["16%", "Israeli exports", "In October, 16% of goods exports excluding diamonds went outside Europe, Asia and the Americas.", "Central Bureau of Statistics"],
  ["160%", "Rainfall", "Rainfall in Israel reached 160% of the average for the period.", "Walla"],
  ["1,600", "Recruitment calculation", "Amit Segal compared a two-year target of 10,000 with 4,200 per year. The difference was 1,600.", "Amit Segal · Telegram"],
  ["16 injured", "Kaplan protest", "N12 reported 16 injured protesters and police and 30 arrests. An earlier claim of 16 arrests was unverified.", "N12"],
  ["16 million", "Lottery win", "A Double Lotto ticket matched all six numbers and the extra number, winning 16 million shekels.", "ice"],
  ["About 1,600", "Initial report from Serbia", "Arutz Sheva initially reported about 1,600 injured near Belgrade. Early reports differed on the toll.", "Arutz Sheva"],
  ["16 arrests", "Second night at Kaplan", "Police arrested 16 protesters near Kaplan Junction on Sunday.", "ynet"]
];
// Intrinsic WebP sizes reserve space before the lazy source and illustration decode.
const evidenceSizes = [
  [[800,420],[414,310]],
  [[490,276],[414,310]],
  [[637,900],[414,310]],
  [[704,396],[414,310]],
  [[637,900],[414,309]],
  [[800,449],[414,309]],
  [[760,245],[414,309]],
  [[800,450],[414,309]],
  [[800,451],[414,310]],
  [[781,439],[414,310]],
  [[506,285],[414,310]],
];
const assets = import.meta.glob("./*.webp", { eager:true, import:"default", query:"?url" });
const external = {target:"_blank", rel:"noopener noreferrer"};

function Note({ index, en, initial }) {
  const [[badge,date,title], text, url, credit, archive, caption] = notes[index];
  const [value,heading,body,publisher] = translation[index];
  const [expanded, toggle] = useState(initial);
  const [illustrated, illustrate] = useState(false);
  const label = en ? heading : title;
  return <details id={"hint"+index} open={expanded} onToggle={e=>toggle(e.currentTarget.open)}>
    <summary><bdi className="badge">{en?value:badge}</bdi><span><small>{date}</small>{label}</span></summary>
    {expanded && <div className="proof">
      <p>{en?body:text}</p>
      <a href={url} {...external}><img width={evidenceSizes[index][0][0]} height={evidenceSizes[index][0][1]} alt={en?heading:caption} src={assets["./"+index+"-0.webp"]}/></a>
      <small>{en?publisher:caption}</small>
      <a className="source" href={url} {...external}>{en?"Source · "+publisher+" →":credit}</a>
      {archive && <a className="also" href={archive} {...external}>{index===6?(en?"Archived post":"ארכיון הפוסט"):(en?"Additional report":"דיווח נוסף")}</a>}
      <details className="illustration" onToggle={e=>illustrate(e.currentTarget.open)}>
        <summary>{en?"Illustration · SOD1820":"איור להמחשה · סוד 1820"}</summary>
        {illustrated && <img src={assets["./"+index+"-1.webp"]} width={evidenceSizes[index][1][0]} height={evidenceSizes[index][1][1]} alt={(en?"Illustration · ":"איור · ")+label}/>}
      </details>
    </div>}
  </details>;
}

export function FamilyRecords({ en, index = -1 }) {
  return <div className="r16-list">{notes.map((_,i)=><Note key={i} index={i} en={en} initial={i===index}/>)}</div>;
}

export default function Family({ index, en, back, href }) {
  const ref = useRef(null);
  useLayoutEffect(()=>{
    const dialog=ref.current;
    dialog.showModal();
    dialog.querySelector("#hint"+index)?.scrollIntoView({block:"start",behavior:"instant"});
    return ()=>dialog.close();
  },[index]);
  return <dialog className="river16-family" ref={ref} aria-labelledby="r16-heading" onCancel={e=>{e.preventDefault();back();}}>
    <div className="familyTop">
      <button onClick={back}>{en?"← Back":"→ חזרה"}</button>
      <b>{en?"Reality Stream":"זרם המציאות"}</b>
      <button onClick={()=>ref.current.querySelector("footer").scrollIntoView()}>{en?"Gallery ↓":"לגלריה ↓"}</button>
    </div>
    <h2 id="r16-heading">{en?"Number family":"משפחת המספרים"}</h2>
    <div className="nums" dir="ltr">16 · 160 · 1,600</div>
    <p>{en?"Choose a clue to see the evidence and its source.":"בחרו תחנה כדי לראות את התיעוד ואת המקור שלה."}</p>
    <FamilyRecords en={en} index={index} />
    <footer><Link className="source" to={href}>{en?"Family in the gallery":"למשפחה בגלריה"}</Link>
      <a className="also" href="https://sod1820.co.il/gallery" {...external}>{en?"Main gallery":"לגלריה הראשית"}</a>
      <button onClick={back}>{en?"Back to the stream":"חזרה לזרם"}</button>
    </footer>
  </dialog>;
}
