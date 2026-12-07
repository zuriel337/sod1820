import React from "react";
import BellGlyph from "../BellGlyph.jsx";
import IconTile2029 from "../experience2029/IconTile2029.jsx";
import "../experience2029/royal2029.css";
import "./watchControl2029.css";

// Design V2 presentation of the canonical WatchButton (variant="2029"). It owns no state, IO or consent: the WatchButton
// keeps the follow engine, scope guards and strict states and hands this view what it needs.
// #337 / #1470 (ZURIEL 2.12.2026): the action is the ONE Royal button family (royal2029.css) with the ONE bell glyph (BellGlyph) that the Post's
// follow action and the Home series bell also use: not following = royal-blue primary, following = quiet with a filled bell and the word "עוקב"
// (the state is never colour alone). Status is always visible text. No local colour, size or shadow lives here.
export default function WatchControl2029({
  following, busy, known, loadFailed, toggleError, confirmed, identityRequired, signedIn, showReg, pushOn, pushOffered, pushMsg,
  label, followLabel, explainer, onToggle, onRetry, onTurnOnPush, onVerifyIdentity, identitySlot,
}) {
  const unknown = !known && !loadFailed;
  const state = busy || unknown ? "loading" : loadFailed || toggleError ? "unknown" : "active";
  const message = toggleError || (loadFailed ? "לא ניתן לאמת את מצב המעקב כרגע." : "");
  return <div className="sod29-watch r29" data-following={following} data-state={state}>
    <button type="button" className={`sod29-watch-btn r29-btn ${following ? "is-quiet" : "is-primary"}`} onClick={onToggle} disabled={busy || !known} aria-pressed={following} aria-busy={busy || unknown || undefined}>
      <BellGlyph size={18} filled={following} />
      <span>{busy ? (following ? "מעדכן…" : "מבטל…") : following ? (followLabel || "עוקב") : (label || "מעקב")}</span>
    </button>
    {/* S-59 (25.11.2026): with an explainer, the live check and the explainer share one slot. The explainer keeps the slot's height while the
        check runs (hidden, with the visible status over it), so the box does not grow 24 px when the state arrives. */}
    {explainer && !following ? <p className="sod29-watch-note sod29-watch-slot">
      <span data-hidden={unknown || undefined} aria-hidden={unknown || undefined}>{explainer}</span>
      {unknown ? <span role="status">בודק את מצב המעקב…</span> : null}
    </p> : unknown ? <p className="sod29-watch-note" role="status">בודק את מצב המעקב…</p> : null}
    {message ? <p className="sod29-watch-alert" role="alert">{message}{!busy ? <button type="button" className="sod29-watch-retry r29-btn is-quiet" onClick={onRetry}>ניסיון נוסף</button> : null}</p> : null}
    {confirmed ? <p className="sod29-watch-note" role="status">המעקב אושר. ערוץ עדכון נבחר בנפרד, בהסכמה מפורשת.</p> : null}
    {identityRequired && !signedIn ? <div className="sod29-watch-card">
      <div className="sod29-watch-card-head"><IconTile2029 name="personal" purpose="discovery" /><strong>שמרו את המעקב בזהות שלכם</strong></div>
      <p>הצעד הבא הוא אימות זהות בלבד. אימות לא מפעיל מייל או התראות.</p>
      {showReg ? identitySlot : <button type="button" className="sod29-watch-btn r29-btn is-quiet" onClick={onVerifyIdentity}>אימות חשבון</button>}
    </div> : null}
    {confirmed && signedIn && pushOffered && !pushOn ? <div className="sod29-watch-card">
      <div className="sod29-watch-card-head"><IconTile2029 name="signal" purpose="ordinary" /><strong>התראה בדפדפן, אם תרצו</strong></div>
      <p>בחירה נפרדת מהמעקב. הרישום חל על המכשיר הזה; השליחה בהסכמה, באזור האישי.</p>
      <button type="button" className="sod29-watch-btn r29-btn is-quiet" onClick={onTurnOnPush}>רישום המכשיר הזה</button>
    </div> : null}
    {pushMsg ? <p className="sod29-watch-note" role="status">{pushMsg}</p> : null}
  </div>;
}
