import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { useFeatureState } from "../MaintenanceLock.jsx";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import { classifyCalculatorInput } from "../../lib/research/calculator2029Input.js";
import { resolveContextTools } from "../../lib/research/contextualCapabilities.js";
import { numberExpressionFocusHref, numberReadingReturnHref } from "../../lib/research/numberExpressionFocus.js";
import { publicPageShareUrl } from "../../lib/publicPostUrls.js";
import { openBarShare } from "../../lib/share/barShare2029.js";
import { makeEntity } from "../../lib/research/entity.js";
import WatchButton from "../WatchButton.jsx";
import WorldHeichalHandoff2029 from "./WorldHeichalHandoff2029.jsx";
import "../experience2029/royal2029.css";
import "./worldReaderActions2029.css";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";

const Compare = lazy(() => import("../gematria2029/CalculatorCompare2029.jsx"));
const address = (path, params) => path + "?" + new URLSearchParams(params);
const search = (view, extra) => address("/world", { view, ...extra });
const allowed = (feature) => !feature.loading && (!feature.blocked || feature.adminViewAllowed);

export default function WorldReaderActions2029({ target, trigger, onClose }) {
  const dialog = useRef(null);
  const location = useLocation();
  const shell = use2029Shell();
  const research = useResearch();
  const { user, isAdmin, loading } = useAuth();
  const calculator = useFeatureState("lock_gematria", { requireFlag: true });
  const number = useFeatureState("lock_number", { requireFlag: true });
  const els = useFeatureState("lock_els");
  const books = useFeatureState("lock_books", { requireFlag: true });
  const [compare, setCompare] = useState(false);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => {
      if (node.open) node.close();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [trigger]);

  const { label, expression, resultValue, method, locator, sourceRef, sourceHref, findingId, followTopic } = target;
  const input = classifyCalculatorInput(expression);
  const href = new URL(location.pathname + location.search + location.hash, window.location.origin);
  if (locator) href.hash = locator;
  const pinned = locator?.match(/^world-orbit-finding-([a-f\d-]{36})$/i)?.[1];
  if (pinned) href.searchParams.set("orbit", pinned);
  const origin = numberReadingReturnHref(href);
  const originAddress = new URL(origin, window.location.origin);
  const selection = { entityId: target.id, entityType: target.type, expression, method, resultValue,
    locator: href.hash, sourceRef, findingId };
  const subject = { id: target.id, type: target.type, label, href: origin };
  const tools = Object.fromEntries(resolveContextTools({ surface: "world", target }).map((tool) => [tool.id, tool]));
  const numberHref = numberExpressionFocusHref(resultValue, { expression, method });

  // ZURIEL 7.12.2026: the sheet's own expression and number are the shared controls; they close the sheet and open the Number window the same way "כלי המספר" does.
  const openInTools = numberHref && Number.isSafeInteger(Number(resultValue)) && expression ? () => { remember("number"); onClose(); shell.openNumber({ ...target, locator: href.hash }); } : null;

  function remember(lens, next = selection) {
    research.updateResearchContext?.((current) => ({
      subject, selection: next, lens, returnTo: {
        href: origin, label: "חזרה למקום הקריאה בעולם", subject: current?.subject,
        selection: current?.selection, lens: current?.lens, dimensions: current?.dimensions, journey: current?.journey,
      },
    }));
  }

  function go(next, lens, context = selection) {
    remember(lens, context);
    onClose();
    shell.go(next, { preserve: false, state: { sodResearchIntent: "continue", returnTo: origin } });
  }

  function openSource() {
    const next = new URL(sourceHref, window.location.origin);
    if (next.origin === window.location.origin && next.pathname === originAddress.pathname
      && next.search === originAddress.search) {
      onClose();
      document.getElementById(next.hash.slice(1))?.scrollIntoView({ block: "center" });
      return;
    }
    if (next.origin === window.location.origin) go(next.pathname + next.search + next.hash, "sources");
    else if (/^https?:$/.test(next.protocol)) window.open(next.href, "_blank", "noopener,noreferrer");
  }

  function save(kind) {
    const entity = makeEntity({ type: target.type, title: label, ref: target.id, link: origin,
      metadata: { expression, method, value: resultValue, sourceRef, locator } });
    const accepted = kind === "save" ? research.saveItem(entity) : research.addToResearch(entity);
    setFeedback(accepted ? "הפריט נוסף" : "הפעולה לא הושלמה");
  }

  const phraseSupported = input.hebrewApplicable || input.englishApplicable;
  const calculatorParams = { q: label, ...(method ? { m: method } : {}) };
  return <dialog ref={dialog} className="r29 sod29-world-reader-sheet" aria-labelledby="world-reader-title"
    data-panel-kind="reader-actions" onClose={onClose} onClick={(event) => { if (event.target === dialog.current) onClose(); }}>
    <div className="r29-sheet">
      <header className="sod29-world-reader-heading">
        <h2 id="world-reader-title">{openInTools ? <GemExpression2029 phrase={expression} value={resultValue} method={method || null} onOpen={openInTools}>{label}</GemExpression2029> : label}</h2>
        <button className="r29-btn is-quiet is-icon" type="button" onClick={onClose} aria-label="סגור" autoFocus>×</button>
      </header>
      {method && numberHref ? <small>{method} · <GemValue2029 value={resultValue} phrase={expression} method={method} onOpen={openInTools}>{resultValue}</GemValue2029></small> : null}
      {compare ? <Suspense fallback={<p role="status">פותח השוואה…</p>}>
        <Compare selectionA={{ expression, methodKey: method, methodLabel: method, resultValue }} onClose={() => setCompare(false)} />
      </Suspense> : <div className="r29-btn-group">
        {tools.number && phraseSupported && allowed(calculator) ? <button type="button" className="r29-btn is-primary"
          onClick={() => go(address("/gematria", calculatorParams), "gematria")}>מחשבון גימטריה</button> : null}
        {numberHref && allowed(number) ? <><button type="button" className="r29-btn is-quiet" onClick={() => go(numberHref, "number")}>דף המספר {resultValue}</button>
          <button type="button" className="r29-btn is-quiet" onClick={() => { remember("number"); onClose(); shell.openNumber({ ...target, locator: href.hash }); }}>כלי המספר</button></> : null}
        <button type="button" className="r29-btn is-quiet" onClick={() => go(search("findings", { findingQuery: label }), "world")}>חיפוש בעולם</button>
        <button type="button" className="r29-btn is-quiet" onClick={() => go(search("connections", { topicQuery: label }), "world")}>נושאים והתכנסויות</button>
        {tools.els && input.hebrewApplicable && !input.englishApplicable && allowed(els) ? <button type="button" className="r29-btn is-quiet"
          onClick={() => go(address("/code", { term: expression }), "els", { ...selection, term: expression })}>צופן תנ״כי</button> : null}
        {sourceHref ? <button type="button" className="r29-btn is-quiet" onClick={openSource}>מקור מדויק</button>
          : tools.books && allowed(books) ? <button type="button" className="r29-btn is-quiet" onClick={() => go(tools.books.href, "sources")}>ספרים ומקורות</button> : null}
        {phraseSupported ? <button type="button" className="r29-btn is-quiet"
          onClick={() => go(search("explore", { kind: "languages", languageQuery: label }), "world")}>חיפוש בגשרי שפה</button> : null}
        {phraseSupported && method && numberHref && allowed(calculator) ? <button type="button" className="r29-btn is-quiet" onClick={() => setCompare(true)}>השוואה</button> : null}
        {shell.razielLocked === false ? <button type="button" className="r29-btn is-quiet" onClick={() => {
          onClose(); shell.openRaziel({ readingFocus: { ...selection, title: label, href: origin } });
        }}>רזיאל</button> : null}
        {isAdmin && !loading && findingId ? <WorldHeichalHandoff2029 id={findingId} type="research_object" label={label}
          sourceRef={sourceRef} returnAnchor={locator} className="r29-btn is-quiet" /> : null}
        {user && !loading && research.saveItem ? <button type="button" className="r29-btn is-quiet" onClick={() => save("save")}>שמירה</button> : null}
        {user && !loading && research.addToResearch ? <button type="button" className="r29-btn is-quiet" onClick={() => save("add")}>הוספה למחקר</button> : null}
        {sourceRef || findingId || pinned ? <button type="button" className="r29-btn is-quiet" onClick={() => {
          onClose(); openBarShare({ url: publicPageShareUrl(originAddress), title: label, type: "page", label: "המקור" });
        }}>שיתוף</button> : null}
      </div>}
      {!compare && user && !loading && followTopic ? <div className="r29-check-group">
        <WatchButton topic={followTopic} source="world:linked_topic" variant="check2029" noPush label="מעקב אחרי הנושא" />
      </div> : null}
      {feedback ? <p role="status">{feedback}</p> : null}
    </div>
  </dialog>;
}
