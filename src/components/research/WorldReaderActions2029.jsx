import PersonalSaveButton2029 from "../userCenter/PersonalSaveButton2029.jsx";
import { useResearchAdd2029 } from "../../lib/research/personalSaveIndicator.js";
import { PUBLIC_READING_RELEASE } from "../../lib/publicReadingRelease2029.js";
import { worldReadingLinks, worldSeriesDoors, publicCatalogDoors, selectionSource } from "../../lib/research/worldCapabilityNavigation2029.js";
import WorldResearchActions2029 from "./WorldResearchActions2029.jsx";
import { worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { personalActionsLocked } from "../../lib/publicLaunch2029.js";
import useRoyalDialog2029 from "../../lib/useRoyalDialog2029.js";
import WaitingLine from "../WaitingLine.jsx";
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

// Use the catalogue's admitted families, never the separate management list.
// Import the reader only if the visitor asks for its doors.
function CatalogDoors({ go }) {
  const [rows, setRows] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    import("../../lib/research/worldAccessReader2029.js")
      .then(({ families }) => { if (active) setRows(publicCatalogDoors(families)); })
      .catch(() => { if (active) setRows([]); });
    return () => { active = false; };
  }, [attempt]);
  if (!rows) return <WaitingLine>טוען את מדורי העולם…</WaitingLine>;
  if (!rows.length) return <button data-action-id="world.readerretry" type="button" className="r29-btn is-quiet"
    onClick={() => { setRows(null); setAttempt(n => n + 1); }}>טעינה חוזרת של המדורים</button>;
  return <div className="r29-btn-group">{rows.map(({ href, label }) =>
    <button data-action-id="world.openfamily" key={href} type="button" className="r29-btn is-quiet" onClick={() => go(href, "world")}>{label}</button>)}</div>;
}

export default function WorldReaderActions2029({ target, trigger, onClose }) {
  const dialog = useRef(null);
  const location = useLocation();
  const shell = use2029Shell();
  const research = useResearch();
  const auth = useAuth();
  const { user, isAdmin, loading } = auth;
  const personal = user?.id && !loading && !personalActionsLocked(auth) && research.researchActionsAvailable;
  const calculator = useFeatureState("lock_gematria", { requireFlag: true });
  const number = useFeatureState("lock_number", { requireFlag: true });
  const els = useFeatureState("lock_els");
  const books = useFeatureState("lock_books", { requireFlag: true });
  const [catalog, setCatalog] = useState(false);
  const [compare, setCompare] = useState(false);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    const node = dialog.current;
    // Keep native top-layer placement. A close event queued by the
    // mount/cleanup cycle must not dismiss a newly opened reader.
    if (!node.open) node.showModal();
    return () => { if (node.open) node.close(); };
  }, []);
  const closeButton = useRef(null);
  useRoyalDialog2029(dialog, { onClose, first: closeButton, opener: { current: trigger } });

  const { label, expression, resultValue, method, locator, sourceRef, findingId, followTopic } = target;
  const source = selectionSource(target, window.location.origin);
  const links = worldReadingLinks(target, { publicReading: PUBLIC_READING_RELEASE });
  const series = worldSeriesDoors({ publicReading: PUBLIC_READING_RELEASE });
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
    shell.go(next, { preserve: false, state: { sodResearchIntent: "continue", ...worldReturnLinkState(origin) } });
  }

  function openSource() {
    if (!source) return;
    const next = new URL(source.href, window.location.origin);
    if (next.origin === window.location.origin && next.pathname === originAddress.pathname
      && next.search === originAddress.search) {
      const anchor = next.hash && document.getElementById(next.hash.slice(1));
      if (!anchor) {
        setFeedback("המיקום המדויק במקור אינו זמין כעת");
        return;
      }
      onClose();
      anchor.scrollIntoView({ block: "center" });
      return;
    }
    if (next.origin === window.location.origin) go(next.pathname + next.search + next.hash, "sources");
    else if (/^https?:$/.test(next.protocol)) window.open(next.href, "_blank", "noopener,noreferrer");
  }

  const entity = personal ? makeEntity({ type: target.type, title: label, ref: target.id, link: origin,
    metadata: { expression, method, value: resultValue, sourceRef, locator } }) : null;
  const adding = useResearchAdd2029({ research, entity, owner: user?.id });
  const attached = adding.inResearch && !adding.failed;
  const receiptLabel = adding.failed ? "ניסיון נוסף להוספה למחקר" : attached ? "במחקר" : null;

  const phraseSupported = input.hebrewApplicable || input.englishApplicable;
  const calculatorParams = { q: label, ...(method ? { m: method } : {}) };
  return <dialog ref={dialog} className="r29 sod29-world-reader-sheet" aria-labelledby="world-reader-title"
    data-panel-kind="reader-actions" aria-modal="true" onCancel={event => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === dialog.current) onClose(); }}>
    <div className="r29-sheet">
      <header className="sod29-world-reader-heading">
        <h2 id="world-reader-title">{openInTools ? <GemExpression2029 phrase={expression} value={resultValue} method={method || null} onOpen={openInTools}>{label}</GemExpression2029> : label}</h2>
        <button data-action-id="world.readerclose" ref={closeButton} className="r29-btn is-quiet is-icon" type="button" onClick={onClose} aria-label="סגירת פעולות הקריאה">×</button>
      </header>
      {method && numberHref ? <small>{method} · <GemValue2029 value={resultValue} phrase={expression} method={method} onOpen={openInTools}>{resultValue}</GemValue2029></small> : null}
      {compare ? <Suspense fallback={<WaitingLine>פותח השוואה…</WaitingLine>}>
        <Compare selectionA={{ expression, methodKey: method, methodLabel: method, resultValue }} onClose={() => setCompare(false)} />
      </Suspense> : <div className="r29-btn-group">
        {tools.number && phraseSupported && allowed(calculator) ? <button data-action-id="world.readercalc" type="button" className="r29-btn is-primary"
          onClick={() => go(address("/gematria", calculatorParams), "gematria")}>מחשבון גימטריה</button> : null}
        {numberHref && allowed(number) ? <><button data-action-id="world.readernumber" type="button" className="r29-btn is-quiet" onClick={() => go(numberHref, "number")}>דף המספר {resultValue}</button>
          <button data-action-id="world.readertools" type="button" className="r29-btn is-quiet" onClick={() => { remember("number"); onClose(); shell.openNumber({ ...target, locator: href.hash }); }}>כלי המספר</button></> : null}
        <button data-action-id="world.readerfind" type="button" className="r29-btn is-quiet" onClick={() => go(search("findings", { findingQuery: label }), "world")}>חיפוש בעולם</button>
        <button data-action-id="world.readertopics" type="button" className="r29-btn is-quiet" onClick={() => go(search("connections", { topicQuery: label }), "world")}>נושאים והתכנסויות</button>
        {tools.els && input.hebrewApplicable && !input.englishApplicable && allowed(els) ? <button data-action-id="world.readercipher" type="button" className="r29-btn is-quiet"
          onClick={() => go(address("/code", { term: expression }), "els", { ...selection, term: expression })}>צופן תנ״כי</button> : null}
        {source?.external ? <button type="button" data-action-id="world.externalsource" className="r29-btn is-quiet" onClick={openSource}>פתיחת המקור באתר חיצוני</button>
          : source ? <button type="button" data-action-id="world.exactsource" className="r29-btn is-quiet" onClick={openSource}>מקור מדויק</button>
          : tools.books && allowed(books) ? <button data-action-id="world.readerbooks" type="button" className="r29-btn is-quiet" onClick={() => go(tools.books.href, "sources")}>ספרים ומקורות</button> : null}
        {links.filter(link => link.href !== origin && link.href.split("#")[0] !== location.pathname + location.search).map(link => link.languageSearch
          ? <button data-action-id="world.languagesearch" key={link.href} type="button" className="r29-btn is-quiet"
            onClick={() => go(link.href, "world")}>חיפוש בגשרי שפה</button>
          : <button data-action-id="world.openreader" key={link.href} type="button"
            className="r29-btn is-quiet" onClick={() => go(link.href, "world")}>{link.label}</button>)}
        {phraseSupported && method && numberHref && allowed(calculator) ? <button data-action-id="world.readercompare" type="button" className="r29-btn is-quiet" onClick={() => setCompare(true)}>השוואה</button> : null}
        {shell.razielLocked === false ? <button data-action-id="world.readerraziel" type="button" className="r29-btn is-quiet" onClick={() => {
          onClose(); shell.openRaziel({ readingFocus: { ...selection, title: label, href: origin } });
        }}>רזיאל</button> : null}
        {isAdmin && !loading && findingId ? <WorldHeichalHandoff2029 id={findingId} type="research_object" label={label}
          sourceRef={sourceRef} returnAnchor={locator} className="r29-btn is-quiet" /> : null}
        {entity && research.saveItem ? <PersonalSaveButton2029 entity={entity} royal /> : null}
        <WorldResearchActions2029 stationOnly className="r29-btn is-quiet" target={{ ...target, href: origin }} />
        {entity && research.addToResearch ? <button data-action-id="world.readeradd" type="button" className="r29-btn is-quiet" disabled={attached}
          aria-pressed={adding.inResearch} onClick={adding.add}>{receiptLabel || "הוספה למחקר"}</button> : null}
        {sourceRef || findingId || pinned ? <button data-action-id="world.readershare" type="button" className="r29-btn is-quiet" onClick={() => {
          onClose(); openBarShare({ url: publicPageShareUrl(originAddress), title: label, type: "page", label: "המקור" });
        }}>שיתוף</button> : null}
      </div>}
      {!compare && series.length > 0 ? <details>
        <summary>סדרות ומשפחות</summary>
        <div className="r29-btn-group">{series.map(link => <button data-action-id="world.openseries" key={link.href} type="button"
          className="r29-btn is-quiet" onClick={() => go(link.href, "world")}>{link.label}</button>)}</div>
      </details> : null}
      {!compare ? <details onToggle={event => setCatalog(event.currentTarget.open)}>
        <summary>כל מדורי הידע</summary>
        {catalog ? <CatalogDoors go={go} /> : null}
      </details> : null}
      {!compare && user && !loading && followTopic ? <div className="r29-check-group">
        <WatchButton topic={followTopic} source="world:linked_topic" variant="check2029" noPush label="מעקב אחרי הנושא" />
      </div> : null}
      {entity && adding.notice ? <p role="status" data-research-add={adding.phase}>{adding.notice}</p> : null}
      {feedback ? <p role="status">{feedback}</p> : null}
    </div>
  </dialog>;
}
