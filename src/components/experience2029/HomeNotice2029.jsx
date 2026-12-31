import React from "react";
import "./homeNotice337.css";
import JoinUpdates2029 from "./JoinUpdates2029.jsx";

// ZURIEL 29.12.2026: one word from the system right after the latest updates, for the days in which rooms are still opening: the palace is being
// built, how to hear first, and what comes next. It owns no data and no form: the one button to join is the footer's own. When the days pass, this file, its style, its test and its one line in HomeLiving2029 leave together.
// Four sheets of letters, one above the other: Ecclesiastes 3 (the times) in its order, six letters to a line and four lines to a sheet. The word דלת (door)
// really stands there from sheet to sheet, one letter in each, and the golden line passes through it. Decoration only: it is not offered as a finding.
const SHEETS = [["תללדתו", "עתלמות", "עתלטעת", "ועתלעק"], ["ורנטוע", "עתלהרו", "גועתלר", "פואעתל"], ["פרוץוע", "תלבנות", "עתלבכו", "תועתלש"], ["חוקעתס", "פודועת", "רקודעת", "להשליך"]];
const at = (sheet, line, letter) => [250 - letter * 34 + line * 23, 34 + letter * 8 + line * 18 + sheet * 74];
const lit = (sheet, line, letter) => sheet < 3 && line === sheet && letter === 3 - sheet;
const path = points => `M${points.join("L")}`;
const CORNERS = [[-.8, -.8], [-.8, 5.8], [3.8, 5.8], [3.8, -.8]];

function Layers() {
  const letter = (sheet, line, x) => <text key={`${sheet}-${line}-${x}`} transform={`matrix(1 -.22 .42 .9 ${at(sheet, line, x)})`} dy=".35em" className={lit(sheet, line, x) ? "is-lit" : undefined}>{SHEETS[sheet][line][x]}</text>;
  return <svg className="hn337-layers" viewBox="0 0 370 392" aria-hidden="true" focusable="false">
    <defs><linearGradient id="hn337-glass" x1="1" y1="0" x2="0" y2="1"><stop offset="0" className="is-far" /><stop offset="1" className="is-near" /></linearGradient></defs>
    {[3, 2, 1, 0].map(sheet => <g key={sheet}>
      <path className="is-sheet" fill="url(#hn337-glass)" d={`${path(CORNERS.map(([line, x]) => at(sheet, line, x)))}Z`} />
      <path className="is-edge" d={path(CORNERS.slice(1).map(([line, x]) => at(sheet, line, x)))} />
      {SHEETS[sheet].flatMap((row, line) => [...row].map((_, x) => lit(sheet, line, x) ? null : letter(sheet, line, x)))}
      {sheet ? CORNERS.slice(1).map(([line, x]) => <path key={x + line} className="is-post" d={path([at(sheet, line, x), at(sheet - 1, line, x)])} />) : null}
    </g>)}
    <path className="is-line" d={path([at(-.5, -.5, 3.5), at(2.5, 2.5, .5)])} />
    {[0, 1, 2].map(sheet => <g key={sheet}><circle cx={at(sheet, sheet, 3 - sheet)[0]} cy={at(sheet, sheet, 3 - sheet)[1]} r="19" />{letter(sheet, sheet, 3 - sheet)}</g>)}
  </svg>;
}

export default function HomeNotice2029() {
  return <section className="hn337" aria-labelledby="hn337-title" data-home-notice="337">
    <h2 id="hn337-title">האתר בבנייה</h2>
    <p>חדר אחרי חדר נפתח כאן, וחלק מהם עדיין בעבודה. מה שכבר פתוח מחכה לכם, ומה שבדרך שווה את ההמתנה.</p>
    <div className="hn337-next">
      <Layers />
      <div>
        <small>עולה בימים הקרובים</small>
        <h3>הצופן התנ״כי המתקדם בעולם</h3>
        <p>מקלידים מילה, ורואים איפה היא מסתתרת בין אותיות הפסוקים ומה נפגש איתה. ובהמשך גם בתלת־ממד, שכבה מעל שכבה.</p>
      </div>
    </div>
    <p className="hn337-ask">רוצים לדעת ראשונים כשנפתח חדר חדש?</p>
    <div className="hn337-join"><JoinUpdates2029 tone="is-primary" /></div>
  </section>;
}
