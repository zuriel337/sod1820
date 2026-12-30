// העולם הוא מגילה אחת: יריעת ספיר בין שני גלילים, עיטורי זהב בשני הצדדים, ומרחב נקי באמצע לעץ ולתוכן.
// קישוט בלבד: אין בו מילה, קישור או נתון, והתוכן מוצג מיד. המגילה נפתחת מאחוריו פעם אחת בכניסה הראשונה.
import React, { useState } from "react";
import "./worldScroll2029.css";

let opened = false;
const Edge = ({ end }) => <svg className="ws29-edge" data-end={end || undefined} viewBox="0 0 100 14" preserveAspectRatio="none"><path d="M0 1Q50 13 100 13V15H0Z" /><path d="M0 1Q50 13 100 13" /></svg>;
const Half = ({ end }) => <div className="ws29-half" data-end={end || undefined}><div className="ws29-move">
  <div className="ws29-clip"><div className="ws29-in"><i className="ws29-sheet" /><i className="ws29-side" /><i className="ws29-orn" /><Edge /><Edge end /></div></div>
  <i className="ws29-roll" />
</div></div>;

export default function WorldScroll2029() {
  const [opening] = useState(() => !opened && (opened = true));
  return <div className="ws29" aria-hidden="true" data-opening={opening || undefined}><Half /><Half end /></div>;
}
