// PREVIEW ONLY · «עמידות לשינויים»: plays a future change on the real screen and shows what the guidance does.
// Nothing is written: moves and redesigns are screen-only, a closed room and a new behaviour are simulated in memory.
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Companion2029 from "./Companion2029.jsx";
import { LESSONS } from "../../lib/guide2029/knowledge.js";
import { TARGETS, staleRefs } from "../../lib/guide2029/identities.js";
import { goTo } from "../../lib/guide2029/nav.js";
import "./previewResilience2029.css";

const GEMATRIA = { name: "הדמיה", steps: [{ title: "המחשבון", text: "הכפתור {gematria.open} פותח את המחשבון מכל מקום בארמון.", target: "gematria.open@1" }] };

const SAVE_BEHAVIOUR = "שומרת את המספר, אחרי שבוחרים לאיזה אוסף";
const CHANGED = Object.freeze({ ...TARGETS, "research.save": { ...TARGETS["research.save"], rev: 2, summary: SAVE_BEHAVIOUR } });
const saveStep = LESSONS.number.steps[3];
const SAVE_OLD = { name: LESSONS.number.name, steps: [saveStep] };
const SAVE_NEW = { name: LESSONS.number.name, steps: [{ ...saveStep, target: "research.save@2", text: "{research.save} פותחת בחירת אוסף, ורק אחרי הבחירה שומרת את המספר. ההדרכה לא תלחץ במקומכם." }] };
const UPDATED = {
  ...LESSONS,
  number: { ...LESSONS.number, steps: [...LESSONS.number.steps.slice(0, 3), SAVE_NEW.steps[0]] },
  keep: { ...LESSONS.keep, steps: LESSONS.keep.steps.map(s => (s.target === "research.save@1" ? { ...s, target: "research.save@2" } : s)) },
};

const list = lessons => staleRefs(lessons, CHANGED).map(s => [s.at, s.ref, s.current]);

export const SCENARIOS = [
  {
    id: "move", name: "הזזת כפתור", at: "/2029", lesson: () => GEMATRIA,
    views: [["before", "לפני"], ["after", "אחרי ההזזה"]],
    note: {
      before: "כפתור הגימטריה בסרגל התחתון. רזיאל מאיר אותו לפי תפקידו, gematria.open.",
      after: "הכפתור עבר מהסרגל לאמצע המסך. האור עבר איתו, כי ההדרכה מחפשת תפקיד ולא מקום. אין מה לעדכן.",
    },
  },
  {
    id: "redesign", name: "עיצוב חדר מחדש", at: "/2029/calculator", lesson: () => LESSONS.gematria,
    views: [["before", "החדר היום"], ["after", "אחרי עיצוב מחדש"]],
    note: {
      before: "חדר המחשבון כמו שהוא. עברו על הצעדים בכפתור ״הבא״.",
      after: "החדר קיבל אור אחר, לוח השיטות עלה מעל שדה הכתיבה, השורות נפרסו אחרת, ולשדה ולשיטה יש מבנה חדש. ההדרכה נשארה על אותם שני תפקידים, ולבשה את אור החדר. אין צעד שצריך לכתוב מחדש.",
    },
  },
  {
    id: "close", name: "סגירת חדר", at: "/heichal", lesson: () => LESSONS.halls,
    views: [["before", "ההיכל פתוח"], ["after", "ההיכל סגור"]],
    sim: view => (view === "after" ? { closed: new Set(["lock_heichal"]) } : null),
    note: {
      before: "ההדרכה מאירה את אגפי ההיכל.",
      after: "ההדרכה אומרת שהאזור סגור, לא מאירה דבר ומציעה לדלג. גם ברשימת ההדרכות ב״עוד״ המסלול מסומן כסגור ואי אפשר להתחיל אותו. הדמיה בלבד: הדגל האמיתי לא השתנה.",
    },
  },
  {
    id: "behaviour", name: "שינוי יכולת", at: "/number/1820", lesson: view => (view === "fixed" ? SAVE_NEW : SAVE_OLD),
    views: [["before", "היום"], ["after", "שינוי בלי עדכון"], ["fixed", "עדכון באותה מסירה"]],
    sim: view => (view === "before" ? null : { targets: CHANGED }),
    note: {
      before: "״שמירה״ שומרת את המספר באוסף. הצעד נכתב לגרסה הזו, research.save@1.",
      after: "נניח ש״שמירה״ מבקשת עכשיו לבחור אוסף. מפתח העלה את הגרסה ל־@2 ולא עדכן את ההדרכה. ההדרכה לא מציגה הוראה ישנה, והבדיקה נכשלת לפני שהשינוי יוצא:",
      fixed: "הצעדים עודכנו ל־@2 באותה מסירה. הבדיקה עוברת, וההדרכה מסבירה את ההתנהגות החדשה.",
    },
    report: view => (view === "after" ? list(LESSONS) : []),
    done: view => (view === "fixed" && !list(UPDATED).length ? "בדיקה: אין צעדים שלא עודכנו." : ""),
  },
];

const textNode = (node, text) => [...node.childNodes].find(n => n.nodeType === 3 && n.nodeValue.trim() === text)
  || [...node.children].map(child => textNode(child, text)).find(Boolean);

// A screen-only redesign of one room: another palace light, another layout, and two controls rebuilt (new id, the old
// styling hooks gone) that keep only their role mark. Everything is restored when the scenario closes.
const REBUILT = [
  ["calculator.input", "#calculator-pro-input", "id"],
  ["calculator.method.regular", "button.chip[data-calc-cp='meth'][data-m='רגיל']", "data-calc-cp"],
];
function redesign() {
  const undo = new Map();
  const apply = () => {
    for (const [role, selector, hook] of REBUILT) {
      const node = document.querySelector(selector);
      if (!node) continue;
      const value = node.getAttribute(hook);
      node.setAttribute("data-action-id", role);
      node.removeAttribute(hook);
      undo.set(node, () => { node.setAttribute(hook, value); node.removeAttribute("data-action-id"); });
    }
    const frame = document.querySelector(".sod29-root");
    if (frame && frame.dataset.room !== "study") {
      const was = frame.dataset.room;
      frame.dataset.room = "study"; // a room light that already exists in the palace
      undo.set(frame, () => { if (was) frame.dataset.room = was; else delete frame.dataset.room; });
    }
  };
  apply();
  const timer = window.setInterval(apply, 300);
  return () => { window.clearInterval(timer); undo.forEach(restore => restore()); };
}

export function useResilienceLab(initial) {
  const [lab, setLab] = useState(() => (SCENARIOS.some(s => s.id === initial) ? { id: initial, view: "after" } : null));
  useEffect(() => {
    const open = event => setLab({ id: event.detail, view: "after" });
    window.addEventListener("sod:lab", open);
    return () => window.removeEventListener("sod:lab", open);
  }, []);
  const scenario = SCENARIOS.find(s => s.id === lab?.id) || null;
  const view = lab?.view;
  useEffect(() => {
    if (!scenario) return undefined;
    goTo(scenario.at);
    window.scrollTo(0, 0);
    return undefined;
  }, [scenario?.id]);
  useEffect(() => {
    if (scenario?.id !== "move" || view !== "after") return undefined;
    document.documentElement.classList.add("g29-sim-move");
    return () => document.documentElement.classList.remove("g29-sim-move");
  }, [scenario?.id, view]);
  useEffect(() => {
    if (scenario?.id !== "redesign" || view !== "after") return undefined;
    document.documentElement.classList.add("g29-sim-redesign");
    const restore = redesign();
    return () => { restore(); document.documentElement.classList.remove("g29-sim-redesign"); };
  }, [scenario?.id, view]);
  return {
    scenario, view, sim: scenario?.sim?.(view) || null,
    setView: next => setLab(l => ({ ...l, view: next })),
    close: () => setLab(null),
  };
}

export function ResilienceLab({ lab }) {
  const { scenario, view } = lab;
  const [open, setOpen] = useState(true);
  const [step, setStep] = useState(0);
  useEffect(() => setStep(0), [scenario?.id, view]);
  const [host, setHost] = useState(null);
  // every screen has its own frame root (it carries the theme), so follow it across navigation
  useEffect(() => {
    if (!scenario) return undefined;
    const sync = () => setHost(document.querySelector(".sod29-root") || document.body);
    sync();
    const timer = window.setInterval(sync, 400);
    return () => window.clearInterval(timer);
  }, [scenario?.id]);
  if (!scenario || !host || !host.isConnected) return null;
  const report = scenario.report?.(view) || [];
  return createPortal(<>
    <section className="r29 g29-lab" data-guide-layer data-collapsed={!open} dir="rtl" aria-label="הדמיית שינוי">
      <header>
        <strong>הדמיה: {scenario.name}</strong>
        <button type="button" className="r29-btn is-quiet" aria-expanded={open} onClick={() => setOpen(o => !o)}>הסבר</button>
        <button type="button" className="r29-btn is-icon is-quiet" aria-label="סיום ההדמיה" onClick={lab.close}>✕</button>
      </header>
      <div className="r29-btn-group" role="group" aria-label="מצב ההדמיה">
        {scenario.views.map(([id, label]) => <button key={id} type="button" className={`r29-btn ${id === view ? "is-gold" : "is-quiet"}`}
          aria-pressed={id === view} onClick={() => lab.setView(id)}>{label}</button>)}
      </div>
      {open ? <div role="status">
        <p>{scenario.note[view]}</p>
        {report.length ? <ul>{report.map(([at, ref, current]) => <li key={at}>צעד <bdi>{at}</bdi> נכתב ל־<bdi>{ref}</bdi>, היום <bdi>{current}</bdi></li>)}</ul> : null}
        {scenario.done?.(view) ? <p>{scenario.done(view)}</p> : null}
      </div> : null}
    </section>
    <Companion2029 key={`${scenario.id}-${view}`} lesson={scenario.lesson(view)} index={Math.min(step, scenario.lesson(view).steps.length - 1)} paused={false}
      onIndex={setStep} onGo={() => {}} onPause={lab.close} onResume={() => {}} onClose={lab.close} onDone={lab.close} />
  </>, host);
}

export default function PreviewResilienceDoor() {
  return <div className="g29-lab-door">
    <p>מה קורה להדרכה כשמפתח משנה את האתר? בחרו שינוי, וראו אותו על המסך האמיתי.</p>
    <ul>
      {SCENARIOS.map(s => <li key={s.id}><button type="button" className="r29-btn is-gold is-block"
        onClick={() => window.dispatchEvent(new CustomEvent("sod:lab", { detail: s.id }))}>{s.name}</button></li>)}
    </ul>
  </div>;
}
