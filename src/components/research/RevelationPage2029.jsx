// 337 · דף ציר ההתגלות, בכתובת הקיימת ‎/timeline‎. בלי מספר בכתובת הציר נפתח על 2212, ועם ‎?number=‎ על כל מספר. הרשימה הקיימת של האירועים נשארת בתחתית, כמו שהיא.
import React from "react";
import Revelation2029 from "./Revelation2029.jsx";

export default function RevelationPage2029({ children }) {
  return <>
    <header className="rv29-head"><h1>ציר ההתגלות</h1><p>איך גילוי אחד מתחבר לגילויים שקדמו לו, משנה לשנה.</p></header>
    <Revelation2029 />
    <details className="rv29-list"><summary>אירועים ונושאים לפי תאריך</summary>{children}</details>
  </>;
}
