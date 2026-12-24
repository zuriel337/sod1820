import React, { useEffect, useRef, useState } from "react";
import { AHAVAT_MOLAD_2029 as RULE } from "../../../data/ahavatTorahMegillotSecond2029.js";
import { number } from "./torahRoom2029.js";
import { DAYS, PARTS, moladOf, momentOf, monthName, monthsTo, splitMoment, tishrei } from "./moladModel2029.js";

const TRAIL = 40;
const said = moment => { const { day, hour, part } = splitMoment(moment); return `יום ${DAYS[day]}, ${hour} שעות ו־${number(part)} חלקים`; };

// The week as one ring, read from its top toward the left, the way the page is read. Every month the molad jumps a day, 12 hours and 793 parts.
export default function RoyalMolad2029({ detail, go, calm, onSource }) {
  const asked = Number(detail), months = detail != null && Number.isInteger(asked) && asked >= 0 && asked < RULE.week ? asked : 0, moment = moladOf(months), at = splitMoment(moment);
  const board = useRef(null), [width, setWidth] = useState(0), [tint, setTint] = useState(0), [year, setYear] = useState("5787"), { year: inYear, name } = monthName(months), away = (moment - RULE.beharad + RULE.week) % RULE.week;
  const choose = value => go({ detail: String(value) }), set = patch => choose(monthsTo(momentOf({ ...at, ...patch })));
  useEffect(() => { const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width))); watch.observe(board.current.parentElement); const theme = new MutationObserver(() => setTint(n => n + 1)); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme-2029"] }); return () => { watch.disconnect(); theme.disconnect(); }; }, []);
  const size = Math.min(width, 520), radius = size / 2 - 46, spot = value => { const turn = -Math.PI / 2 - value / RULE.week * Math.PI * 2; return [size / 2 + Math.cos(turn) * radius, size / 2 + Math.sin(turn) * radius]; };
  useEffect(() => {
    if (!width) return undefined;
    const canvas = board.current, g = canvas.getContext("2d"), ratio = Math.min(devicePixelRatio || 1, 2), style = getComputedStyle(canvas), get = key => style.getPropertyValue(key).trim();
    canvas.style.width = canvas.style.height = `${size}px`; canvas.width = canvas.height = size * ratio;
    const trail = Array.from({ length: Math.min(TRAIL, months) + 1 }, (_, i) => moladOf(months - Math.min(TRAIL, months) + i)), began = performance.now(); let frame;
    const paint = now => {
      const t = calm ? 1 : Math.min(1, (now - began) / 1500), shown = (trail.length - 1) * (1 - (1 - t) ** 2);
      g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, size, size); g.lineCap = "round";
      g.strokeStyle = get("--arb-line"); g.lineWidth = 2; g.beginPath(); g.arc(size / 2, size / 2, radius, 0, 7); g.stroke();
      g.direction = "rtl"; g.textAlign = "center"; g.textBaseline = "middle";
      for (let hour = 0; hour < 168; hour += 6) { const [x, y] = spot(hour * PARTS), k = hour % 24 ? .97 : .9; g.lineWidth = hour % 24 ? 1 : 2; g.beginPath(); g.moveTo(x, y); g.lineTo(size / 2 + (x - size / 2) * k, size / 2 + (y - size / 2) * k); g.stroke(); }
      DAYS.forEach((day, i) => { const [x, y] = spot((i * 24 + 12) * PARTS), k = (radius + 25) / radius; g.fillStyle = i === at.day ? get("--arb-ink") : get("--arb-soft"); g.font = `${i === at.day ? 700 : 500} 15px Rubik,Arial`; g.fillText(day, size / 2 + (x - size / 2) * k, size / 2 + (y - size / 2) * k); });
      for (let i = 1; i <= Math.floor(shown); i++) { const [x0, y0] = spot(trail[i - 1]), [x1, y1] = spot(trail[i]); g.strokeStyle = get("--arb-fleck"); g.globalAlpha = .12 + .6 * (i / trail.length) ** 2; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
      g.globalAlpha = 1;
      const [bx, by] = spot(RULE.beharad); g.strokeStyle = get("--arb-ink"); g.lineWidth = 2; g.beginPath(); g.arc(bx, by, 7, 0, 7); g.stroke();
      const [mx, my] = spot(trail[Math.round(shown)]); g.fillStyle = get("--arb-glow-solid"); g.beginPath(); g.arc(mx, my, 15, Math.PI * .28, Math.PI * 1.72); g.arc(mx + 6, my, 12, Math.PI * 1.62, Math.PI * .38, true); g.fill();
      if (t < 1) frame = requestAnimationFrame(paint);
    };
    frame = requestAnimationFrame(paint); return () => cancelAnimationFrame(frame);
  }, [width, months, tint, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = event => { const box = board.current.getBoundingClientRect(), turn = Math.atan2(event.clientY - box.top - size / 2, event.clientX - box.left - size / 2), share = (((-Math.PI / 2 - turn) / (Math.PI * 2)) % 1 + 1) % 1, hours = Math.floor(share * 168); set({ day: Math.floor(hours / 24), hour: hours % 24, part: 0 }); };
  const field = (key, title, most) => <label><span>{title}</span><input type="number" inputMode="numeric" min={0} max={most} value={at[key]} onChange={event => { const value = Number(event.target.value); if (Number.isInteger(value) && value >= 0 && value <= most) set({ [key]: value }); }} /></label>;
  const wanted = Number(year), known = Number.isInteger(wanted) && wanted >= 1 && wanted <= 14000;
  return <div className="arb29-molad">
    <p className="arb29-lead">בשולי הלוחות של המגילות המחבר כותב כלל: אחרי {number(RULE.months)} חודשי לבנה המולד זז חלק אחד בלבד. לכן אפשר לבחור כל רגע בשבוע ולמצוא באיזה חודש המולד יחול בו. הסימן שנתן: ״{RULE.sign}״, ע״ד ו־שע״ז.</p>
    <div className="arb29-molad-room"><canvas ref={board} role="img" aria-label={`המולד ב${said(moment)}`} onClick={pick} />
      <div className="arb29-molad-now">
        <div aria-live="polite"><h3 className="arb29-display">{name} {number(inYear).replace(/[^\d]/g, "")} לבריאה</h3><p>{said(moment)}. {months ? `${number(months)} חודשים אחרי המולד הראשון.` : "זה המולד הראשון, בהר״ד."}</p></div>
        <div className="arb29-quick" role="group" aria-label="יום בשבוע">{DAYS.map((day, i) => <button type="button" className="r29-btn" key={day} aria-pressed={i === at.day} onClick={() => set({ day: i })}>{day}</button>)}</div>
        <div className="arb29-molad-fields">{field("hour", "שעות מן הערב", 23)}{field("part", "חלקים", PARTS - 1)}</div>
        <p className="arb29-sum"><span><b>{number(away)}</b><small>חלקים מבהר״ד</small></span><i aria-hidden="true">×</i><span><b>{number(RULE.months)}</b><small>חודשים לחלק</small></span><i aria-hidden="true">פחות מחזורים של {number(RULE.week)}</i><i aria-hidden="true">=</i><strong>{number(months)}</strong></p>
        <div className="arb29-actions"><button type="button" className="r29-btn is-primary" onClick={() => choose((months + 1) % RULE.week)}>עוד חודש</button><button type="button" className="r29-btn" onClick={() => choose((months + RULE.cycle) % RULE.week)}>עוד 19 שנה</button><button type="button" className="r29-btn" onClick={() => choose(0)}>בהר״ד</button><button type="button" className="r29-btn" onClick={() => choose(RULE.months)}>החזרה שלו</button></div>
        <form className="arb29-molad-year" onSubmit={event => { event.preventDefault(); if (known) choose(tishrei(wanted)); }}><label><span>מולד תשרי של שנת</span><input type="number" inputMode="numeric" min={1} max={14000} value={year} onChange={event => setYear(event.target.value)} /></label><button type="submit" className="r29-btn" disabled={!known}>להראות</button></form>
      </div></div>
    <p className="arb29-verdict" data-verdict="exact"><b>יוצא בדיוק.</b> {number(RULE.months)} פעמים 29 ימים, 12 שעות ו־793 חלקים משאירים חלק אחד על שבועות שלמים, ואין מספר חודשים קטן יותר שעושה זאת. גם הכלל השני שלו נסגר: {number(RULE.cycles)} מחזורים של 19 שנה משאירים חמישה חלקים, והעיגול נשלם אחרי {number(RULE.round)}.</p>
    <p className="arb29-note">החזרה הראשונה לבהר״ד, בהפרש של חלק אחד, תהיה ב{monthName(RULE.months).name} {monthName(RULE.months).year}. זה חישוב לפי המולד האמצעי של הלוח העברי, ולא ראיית הירח בשמים.</p>
    <div className="arb29-actions"><button type="button" className="r29-btn" onClick={() => onSource(RULE.page)}>הכלל בספר, עמ׳ {RULE.page}</button></div>
  </div>;
}
