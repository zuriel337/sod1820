// Only mounted after the existing panel access checks. Use the frame's
// selection, route callback and locks even when this chunk loads on demand.
import React from "react";
import { publicContextLabel, contextDisplayTitle, entityTypeNounHe } from "./razielSessionSeam2029.js";
import {
  CONTEXT_ACTION_KIND,
  resolveContextActions,
  resolveContextTools,
} from "../../lib/research/contextualCapabilities.js";

function ContextualActionButtons({ elsState, actions, target, onInspect, onCapability, onRaziel, razielLocked, go }) {
  return <div className="sod29-panel-actions-grid">{actions.map((action) => {
    const className = `sod29-action${action.primary ? " primary" : ""}`;
    if (action.kind === CONTEXT_ACTION_KIND.INSPECT) {
      return <button key={action.id} className={className} type="button" onClick={() => onInspect?.(target)}>{action.label}</button>;
    }
    if (action.kind === CONTEXT_ACTION_KIND.CAPABILITY) {
      return <button key={action.id} className={className} type="button" onClick={() => onCapability?.(action.capability, target)}>{action.label}</button>;
    }
    if (action.kind === CONTEXT_ACTION_KIND.RAZIEL) {
      return <button key={action.id} className={className} type="button" onClick={() => onRaziel?.()} disabled={razielLocked} data-capability-state={razielLocked ? "locked" : undefined}>{razielLocked ? `${action.label} · נעול` : action.label}</button>;
    }
    if (action.kind === CONTEXT_ACTION_KIND.ROUTE) {
      const locked = ["/els", "/code"].includes(action.href) && (elsState.loading || elsState.blocked);
      return <button key={action.id} className={className} type="button" disabled={locked} data-capability-state={locked ? "locked" : undefined} onClick={() => go?.(target && action.href === "/world" ? "/world?focus=context" : action.href, { state: { sodResearchIntent: target ? "continue" : null } })}>{action.label}{locked ? " · למנהל בלבד" : ""}</button>;
    }
    return null;
  })}</div>;
}

export function ActionProjection({
  FrameState,
  elsState,
  surface,
  target,
  context,
  onInspect,
  onCapability,
  onRaziel,
  razielLocked,
  go,
}) {
  const actions = resolveContextActions({ surface, target });
  if (!target && !actions.length) {
    return <FrameState kind="empty" title="אין כרגע משהו לפעול עליו">סמן שורה, ביטוי, מספר או פריט. הפעולות יתאימו את עצמן למה שבחרת או למה שאתה רואה עכשיו.</FrameState>;
  }
  return (
    <>
      <div className="sod29-panel-lead">
        <div className="sod29-kicker">מה אפשר לעשות כאן</div>
        <h3>{target ? "מה אפשר לעשות עם הבחירה הזאת?" : "מה אפשר לעשות במשטח הזה?"}</h3>
        <p>הפעולות משתנות לפי המקום והדבר שבחרת, בלי לאבד את ההקשר.</p>
      </div>
      {target ? <div className="sod29-selection-summary">
        <span>{target.source === "selection" ? "בחירה" : "פוקוס"}</span>
        <strong>{publicContextLabel(target.label) || entityTypeNounHe(target.type)}</strong>
        <small>{entityTypeNounHe(target.type)}</small>
      </div> : null}
      <ContextualActionButtons elsState={elsState} actions={actions} target={target} onInspect={onInspect} onCapability={onCapability} onRaziel={onRaziel} razielLocked={razielLocked} go={go} />
      <div className="sod29-panel-context-card">
        <b>אותו הקשר</b>
        <span>{context?.subject ? contextDisplayTitle(context) || "ההקשר הנוכחי" : "אין מוקד פעיל"}</span>
        <small>מה שבחרת נשאר איתך כשנפתח כלי או עולם.</small>
      </div>
    </>
  );
}

export function ToolsProjection({ elsState, surface, target, go, onCapability }) {
  const tools = resolveContextTools({ surface, target });
  return (
    <>
      <div className="sod29-panel-lead">
        <div className="sod29-kicker">כלים שמתאימים לכאן</div>
        <h3>הכלים מגיעים למה שאתה רואה.</h3>
        <p>הכלים משתנים לפי המקום והדבר שבחרת. אין צורך לחפש אותם במסך אחר.</p>
      </div>
      {target ? <div className="sod29-selection-summary"><span>פוקוס</span><strong>{publicContextLabel(target.label) || entityTypeNounHe(target.type)}</strong><small>{entityTypeNounHe(target.type)}</small></div> : null}
      <ContextualActionButtons elsState={elsState} actions={tools} target={target} onCapability={onCapability} go={go} />
    </>
  );
}

export function CommandProjection({ query, setQuery, onSubmit, onClose }) {
  return (
    <>
      <div className="sod29-panel-lead">
        <div className="sod29-kicker">חיפוש מכל מקום</div>
        <h3>פתח מספר, ביטוי או חיבור בלי לאבד את המקום.</h3>
        <p>כתוב מה מסקרן אותך. המערכת תפתח את הכלי המתאים ותשמור מאיפה הגעת.</p>
      </div>
      <form className="sod29-frame-command" onSubmit={onSubmit}>
        <input
          autoFocus
          data-autofocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="358 · משיח · ביטוי לבדיקה"
          aria-label="חיפוש"
        />
        <button className="sod29-action primary" type="submit">בדוק</button>
      </form>
      <div className="sod29-frame-hint"><span>מספרים, ביטויים ושיטות חישוב</span><kbd>Esc</kbd><span>חזרה בדיוק למקום</span></div>
      <button className="sod29-action" type="button" onClick={onClose}>סגור</button>
    </>
  );
}
