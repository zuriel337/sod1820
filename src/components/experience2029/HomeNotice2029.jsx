import React from "react";
import "./homeNotice337.css";
import JoinUpdates2029 from "./JoinUpdates2029.jsx";

// ZURIEL 29.12.2026: one word from the system right after the latest updates, for the days in which rooms are still opening: the palace is being
// built, how to hear first, and what comes next. It owns no data and no form: the one button to join is the footer's own. When the days pass, this file, its style, its test and its one line in HomeLiving2029 leave together.
// Four sheets of letters, one above the other: Ecclesiastes 3 (the times) in its order, six letters to a line and four lines to a sheet. The word דלת (door)
// really stands there from sheet to sheet, one letter in each, and the golden line passes through it. Decoration only: it is not offered as a finding.
const SHEETS = [["תללדתו", "עתלמות", "עתלטעת", "ועתלעק"], ["ורנטוע", "עתלהרו", "גועתלר", "פואעתל"], ["פרוץוע", "תלבנות", "עתלבכו", "תועתלש"], ["חוקעתס", "פודועת", "רקודעת", "להשליך"]];
const at = (sheet, line, letter) => [256 - letter * 33 + line * 19, 30 + letter * 9 + line * 19 + sheet * 62];
const lit = (sheet, line, letter) => sheet < 3 && line === sheet && letter === 3 - sheet;

function Layers() {
  const [from, to] = [at(-.45, -.45, 3.45), at(2.45, 2.45, .55)];
  return <svg className="hn337-layers" viewBox="0 0 370 366" aria-hidden="true" focusable="false">
    {[3, 2, 1, 0].map(sheet => <g key={sheet} data-sheet={sheet}>
      <path className="is-sheet" d={`M${[at(sheet, -.8, -.8), at(sheet, -.8, 5.8), at(sheet, 3.8, 5.8), at(sheet, 3.8, -.8)].join("L")}Z`} />
      {SHEETS[sheet].map((row, line) => [...row].map((letter, x) => <text key={`${line}-${x}`} transform={`matrix(1 -.27 .5 .86 ${at(sheet, line, x)})`} dy=".35em" className={lit(sheet, line, x) ? "is-lit" : undefined}>{letter}</text>))}
    </g>)}
    <path className="is-line" d={`M${from}L${to}`} />
    {[0, 1, 2].map(sheet => <circle key={sheet} cx={at(sheet, sheet, 3 - sheet)[0]} cy={at(sheet, sheet, 3 - sheet)[1]} r="15" />)}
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
