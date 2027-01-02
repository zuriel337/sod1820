import React, { useEffect, useRef, useState } from "react";
import { FrameState } from "./SystemFrame2029.jsx";
import LearnMark2029 from "./LearnMark2029.jsx";
import { publicContextLabel, contextDisplayTitle, entityTypeNounHe } from "./razielSessionSeam2029.js";
import { buildLearnHelpSeed, getLearnFragment } from "../../lib/entryLearnFragments2029.js";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { itemKey, knownItem, useResearchAdd2029 } from "../../lib/research/personalSaveIndicator.js";
import { emitEntryLearn, getConceptFamiliarity, isEntryLearnSurfaceActive, LEARN_LAYER, LEARN_SCOPE, markConceptFamiliarity } from "../../lib/entryLearn2029.js";
const ShareActions = React.lazy(() => import("../ShareActions.jsx"));
const SharePending2029 = () => <div className="sod-share-actions" dir="rtl" aria-hidden="true" data-share-pending="true" style={{ marginTop: 10, display: "flex", visibility: "hidden" }}><button type="button" tabIndex={-1} disabled>·</button></div>;

export default function InspectProjection({ target, context, surface = "system", onSetFocus, onSave, onAddResearch, onOpenNumber, onNeedHelp, shareHref = null }) {
  const research = useResearch(), userId = useAuth()?.user?.id || null;
  // Two buttons, two presses: each follows its own item in its own list, and what became of it is the server's word (foundation 14).
  // The window may be opened from a row of the personal area, whose address is "<type>:<ref>". It is the same item: one key finds it, and the row itself is saved.
  const key = itemKey(target), same = row => itemKey(row) === key;
  const known = key ? knownItem(target, research) : null;
  const press = (bucket, send) => ({ research, entity: known || (key ? target : null), owner: userId, same, bucket, send: known ? null : one => Boolean(send?.(one)) });
  const keep = useResearchAdd2029(press("library", onSave)), add = useResearchAdd2029(press("cart", onAddResearch));
  const said = [["save", keep, "שמירה"], ["research", add, "הוספה למחקר"]].filter(([, one]) => one.notice)
    .map(([kind, one, name]) => [kind, one, name, one.failed && !userId ? "כניסה לחשבון נדרשת לפעולות אישיות" : one.notice]);
  // On a phone the answer to a press may land under the bottom bar. After a press, a refusal is brought into view; opening the window moves nothing.
  const pressed = useRef(false), answer = useRef(null), refused = said.filter(([, one]) => one.failed).map(([kind]) => kind).join();
  useEffect(() => { if (pressed.current && refused) answer.current?.scrollIntoView?.({ block: "center" }); }, [refused]);
  const numericFamily = target?.type === "number" || target?.type === "phrase";
  const hasMethodContext = Boolean(target?.expression && target?.method && Number.isSafeInteger(Number(target?.resultValue)));
  const conceptKey = hasMethodContext ? "method" : numericFamily ? "anchor" : null;
  const fragment = conceptKey && isEntryLearnSurfaceActive(surface) ? getLearnFragment(conceptKey) : null;
  const [conceptFamiliarity, setConceptFamiliarity] = useState(() => conceptKey ? getConceptFamiliarity(conceptKey) : null);

  useEffect(() => {
    setConceptFamiliarity(conceptKey ? getConceptFamiliarity(conceptKey) : null);
  }, [conceptKey]);

  if (!target) {
    return <FrameState kind="empty" title="אין כרגע משהו לבדוק">סמן ביטוי או מספר בטקסט, חפש משהו או בחר פריט. המערכת לא ממציאה חיבור שלא קיים.</FrameState>;
  }

  const openLearn = () => {
    if (!conceptKey || !fragment) return;
    const familiarity = markConceptFamiliarity(conceptKey, "seen", fragment.version);
    setConceptFamiliarity(familiarity);
    emitEntryLearn("learn_opened", {
      entrySurface: surface,
      conceptKey,
      layer: LEARN_LAYER.SEE,
      manifestVersion: fragment.version,
    });
    emitEntryLearn("learn_layer", {
      entrySurface: surface,
      conceptKey,
      layer: LEARN_LAYER.EXPLAIN,
      manifestVersion: fragment.version,
    });
  };

  const askForLearnHelp = () => {
    if (!conceptKey || !fragment) return;
    const tried = conceptFamiliarity?.stage === "tried";
    const learnStage = tried ? LEARN_LAYER.TRY : LEARN_LAYER.EXPLAIN;
    const actionTried = tried && numericFamily ? "open_number" : null;
    emitEntryLearn("learn_help_requested", {
      entrySurface: surface,
      conceptKey,
      layer: learnStage,
      actionId: actionTried,
      manifestVersion: fragment.version,
    });
    onNeedHelp?.({
      initialText: buildLearnHelpSeed(conceptKey),
      capability: numericFamily ? "number" : null,
      concept: conceptKey,
      learnStage,
      actionTried,
    });
  };

  const tryLearn = () => {
    if (!conceptKey || !fragment || !numericFamily) return;
    const familiarity = markConceptFamiliarity(conceptKey, hasMethodContext ? "tried" : "seen", fragment.version);
    setConceptFamiliarity(familiarity);
    emitEntryLearn(hasMethodContext ? "method_tried" : "example_tried", {
      entrySurface: surface,
      conceptKey,
      layer: LEARN_LAYER.TRY,
      actionId: "open_number",
      targetSurface: "number",
      manifestVersion: fragment.version,
    });
    emitEntryLearn("continued_to_research", {
      entrySurface: surface,
      conceptKey,
      layer: LEARN_LAYER.EXPLORE,
      actionId: "open_number",
      targetSurface: "number",
      manifestVersion: fragment.version,
    });
    onOpenNumber?.(target);
  };

  return (
    <>
      <section className="sod29-inspect-identity">
        <div className="sod29-kicker">{target.source === "selection" ? "בחירה זמנית" : "מוקד נוכחי"}</div>
        <strong>{publicContextLabel(target.label) || entityTypeNounHe(target.type)}</strong>
        <span>{entityTypeNounHe(target.type)}</span>
      </section>

      {target.excerpt ? <section className="sod29-inspect-excerpt" data-inspect-excerpt style={{ display: "grid", gap: 2 }}>
        {target.stateLabel ? <small>{target.stateLabel}</small> : null}
        {target.attribution ? <small>{target.attribution}</small> : null}
        <p style={{ whiteSpace: "pre-wrap", margin: "8px 0 0" }}>{target.excerpt}</p>
      </section> : null}

      {hasMethodContext ? <div className="sod29-surface-context-expression"><span>{target.expression}</span><small>{target.methodLabel || target.method}</small><b>{Number(target.resultValue)}</b></div> : null}

      {numericFamily ? (
        <FrameState title="מספר / ביטוי · בדיקה מהירה">
          הבדיקה שומרת את המקום וההקשר. אפשר לפתוח את החישוב בלי לצאת למסך אחר ובלי לאבד את הדרך חזרה.
        </FrameState>
      ) : (
        <FrameState title="בדיקה מהירה">אותה בדיקה יכולה להיפתח גם על ספר, מקור, אדם, אירוע או גילוי כשהחיבור קיים במערכת.</FrameState>
      )}

      {fragment ? <LearnMark2029
        scope={LEARN_SCOPE.CONCEPT}
        label={fragment.label}
        compact={Number(conceptFamiliarity?.v) === Number(fragment.version)}
        onOpen={openLearn}
        onStillUnclear={askForLearnHelp}
        actions={numericFamily ? <button type="button" onClick={tryLearn}>{hasMethodContext ? "ראה את החישוב" : "פתח בדף המספר"}</button> : null}
      >
        <p>{fragment.explain}</p>
        {hasMethodContext ? <p><strong>{target.expression}</strong> מוצג במוקד הפעיל בשיטה <strong>{target.method}</strong> עם תוצאה <strong>{target.resultValue}</strong>. ההסבר אינו מקור חישוב נוסף.</p> : null}
      </LearnMark2029> : null}

      <div className="sod29-panel-actions-grid" onClick={() => { pressed.current = true; }}>
        <button className="sod29-action primary" type="button" onClick={() => onSetFocus(target)}>⌖ התמקד בזה</button>
        <button className="sod29-action" type="button" data-inspect-action="save" aria-pressed={keep.confirmed} onClick={keep.add}>{keep.confirmed ? "✓ שמור" : "＋ שמור"}</button>
        <button className="sod29-action" type="button" data-inspect-action="research" aria-pressed={add.inResearch} onClick={add.add}>{add.inResearch ? "✓ במחקר" : "◎ למחקר"}</button>
        {numericFamily && onOpenNumber ? <button className="sod29-action" type="button" data-inspect-action="follow" onClick={() => onOpenNumber(target)}>♢ למעקב בדף המספר</button> : null}
      </div>

      {said.map(([kind, one, name, words]) => one.failed
        ? <FrameState key={kind} kind="error" title="הפעולה לא נשמרה"><span ref={answer} data-inspect-failed={kind}>{name}: {words}</span></FrameState>
        : <small key={kind} role="status" data-inspect-said={kind} data-inspect-commit={one.phase} style={{ display: "block", textAlign: "center" }}>{said.length > 1 ? `${name}: ` : ""}{words}</small>)}

      {/* The same public page link as "עוד → שיתוף" (framePublicShareHref: account paths, claim/dm and return addresses never travel), with the
          page's own title (ShareActions); on a page with no public link there is nothing to share here. */}
      {shareHref ? <div className="sod29-canonical-share" data-share-owner="ShareActions">
        <React.Suspense fallback={<SharePending2029 />}>
          <ShareActions
            type={target.type || "page"}
            url={shareHref}
            channels={["native", "copy"]}
            compact
            force
            style={{ marginTop: 10 }}
          />
        </React.Suspense>
      </div> : null}

      <div className="sod29-panel-context-card">
        <b>ההקשר שלך</b>
        <span>{context?.subject ? contextDisplayTitle(context) || "ההקשר הנוכחי" : "אין מוקד פעיל"}</span>
        <small>בחירה זמנית אינה הופכת חיבור לעובדה.</small>
      </div>
    </>
  );
}
