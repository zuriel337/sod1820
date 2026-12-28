import React, { useEffect, useMemo, useRef, useState } from "react";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { numberExpressionFocusHref, numberReadingReturnHref } from "../../lib/research/numberExpressionFocus.js";
import { readTopicNumberOccurrences2029 } from "../../lib/research/numberPhrasePresentationOrder.js";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import { useLocation, useNavigate } from "react-router-dom";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import WaitingLine from "../WaitingLine.jsx";

// Technical consumer of the existing public number lens; no author-specific
// finding list, new reader, scoring, graph relation or publication decision.
const NumberResearch = React.lazy(() => import("../number2029/NumberZviPublicResearch2029.jsx"));
const PAGE = 6;
const sectionId = "topic-number-research";
const numberId = (value) => `${sectionId}-${value}`;

// Mount only inside an opened, admitted numeric collection. Quotes belong to the
// topic. Corpus occurrences keep their own source identities and method.
function DictionaryOccurrences({ projection }) {
  const location = useLocation();
  const navigate = useNavigate();
  const research = useResearch();
  const shell = use2029Shell();
  const [room, setRoom] = useState(null);
  // Navigation can replace the projection with a fresh object for the same
  // admitted source. The parent keys this reader by its full admission tuple.
  const admitted = useRef(projection);
  const { value, quotedPhraseCount } = projection.numberCollection;
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function read() {
      try {
        const result = await readTopicNumberOccurrences2029([admitted.current], getPublicResearchClient(), { signal });
        if (!signal.aborted) setRoom(result.get(admitted.current.sourceRef) || { state: "unavailable" });
      } catch {
        if (!signal.aborted) setRoom({ state: "unavailable" });
      }
    }
    read();
    return () => controller.abort();
  }, []);

  const returnPosition = useRef(null);
  // The shell owns modal focus and window scroll. A delayed topic header may
  // move the selected row while the modal is up. Correct only that displacement
  // on the shell's single focus return, never after the reader moves on.
  function restoreRow(event) {
    const saved = returnPosition.current;
    returnPosition.current = null;
    const control = event.target;
    if (saved?.id !== control.id) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== control || !control.isConnected) return;
      const delta = control.getBoundingClientRect().top - saved.top;
      if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: "instant" });
    });
  }
  const entryHash = useRef(location.hash);
  useEffect(() => {
    if (entryHash.current !== location.hash || room?.state !== "ready" || !location.hash.startsWith("#" + numberId(value) + "-word-")) return;
    const item = document.getElementById(location.hash.slice(1));
    if (!item) return;
    item.focus({ preventScroll: true });
    item.scrollIntoView({ block: "center", behavior: "instant" });
  }, [room, value, location.hash]);

  if (!room) return <WaitingLine>קורא את הביטויים במילון הציבורי…</WaitingLine>;
  if (room.state !== "ready") return <p role="status">
    לא התקבלה ספירה מלאה של הביטויים במילון. אפשר לסגור את ״מחקר דרך המספר {value}״ ולפתוח שוב לטעינה מחדש.
  </p>;
  const quotes = quotedPhraseCount === 1 ? "ציטוט אחד" : quotedPhraseCount ? quotedPhraseCount + " ציטוטים" : "ללא ציטוטי ביטויים";
  const total = room.count === 1 ? "הופעה אחת" : room.count ? room.count + " הופעות" : "אין הופעות";
  return <>
    <p role="status">במקור · {quotes}. במילון הציבורי · {total} בשיטה הרגילה.</p>
    {room.count > 0 && <ul aria-label="ביטויים במילון הציבורי" onFocusCapture={restoreRow}>{room.occurrences.map(finding => {
      const expression = finding.subject.label;
      const { method, sourceRef } = finding.source;
      const id = numberId(value) + "-word-" + finding.identity.sourceIdentity.id;
      const open = (operand) => {
        const locator = "#" + operand;
        const href = numberReadingReturnHref({ ...location, hash: locator });
        const target = numberExpressionFocusHref(value, { expression, method });
        if (!href || !target || !shell?.openNumber) return;
        const control = document.getElementById(operand);
        if (control) {
          control.focus({ preventScroll: true });
          returnPosition.current = { id: operand, top: control.getBoundingClientRect().top };
        }
        const journey = research.context?.journey || null;
        const dimensions = { ...research.context?.dimensions, activeSectionId: sectionId,
          topicSourceRef: projection.sourceRef, topicNumberLens: value, topicSlug: projection.slug,
          topicFindingPath: "shared-number-not-direct-topic-relation" };
        const selection = { entityType: "gematria_expression", entityId: finding.id, expression,
          method, resultValue: value, sourceRef, locator, focusKind: "expression" };
        if (location.hash !== locator) navigate(href, { replace: true, state: location.state });
        shell.openNumber({ type: "phrase", id: finding.id, label: expression, expression, method,
          number: value, resultValue: value, sourceRef, locator, href: target });
        // Activation seeds a generic selection. Preserve the exact occurrence
        // and the topic source separately, including the current journey.
        research.setResearchContext?.({
          subject: { id: String(value), type: "number", label: String(value), href: target },
          selection, lens: "gematria", locale: research.context?.locale || "he", journey,
          dimensions: { ...dimensions, expressionFocusExplicit: true, focusOrigin: "topic" },
          returnTo: { href, label: projection.title, lens: "topic", journey, dimensions,
            subject: { type: "topic", id: projection.slug, label: projection.title, href: projection.canonicalPath },
            selection: { ...selection, entityType: "topic", entityId: projection.slug, sourceRef: projection.sourceRef },
          },
        });
      };
      return <li key={sourceRef}>
        <GemExpression2029 id={id} className="sod29-topic-phrase" data-action-id="topic.word"
          phrase={expression} method={method} value={value} onOpen={() => open(id)} />
        {" = "}
        <GemValue2029 id={id + "-result"} className="sod29-topic-phrase" data-action-id="topic.wordvalue"
          phrase={expression} method={method} value={value} onOpen={() => open(id + "-result")} />
      </li>;
    })}</ul>}
  </>;
}

export default function TopicNumberResearch2029({ projection }) {
  const location = useLocation();
  const navigate = useNavigate();
  const research = useResearch();
  const numbers = useMemo(() => [...new Set([
    ...(projection?.highlightNumbers || []), ...(projection?.numbers || []),
  ].filter((value) => Number.isSafeInteger(value) && value >= 0))], [projection?.slug, projection?.highlightNumbers, projection?.numbers]);
  const requested = /^#topic-number-research-(\d+)(?:-word-[a-zA-Z0-9_-]+)?$/.exec(location.hash);
  const requestedValue = requested ? Number(requested[1]) : null;
  const initial = requestedValue != null && numbers.includes(requestedValue) ? requestedValue : null;
  const requestedIndex = numbers.indexOf(initial);
  const [expanded, setExpanded] = useState(initial);
  const [shown, setShown] = useState(Math.max(PAGE, requestedIndex + 1));
  const topicRef = useRef(projection?.slug);

  useEffect(() => {
    setExpanded(initial);
    const changedTopic = topicRef.current !== projection?.slug;
    topicRef.current = projection?.slug;
    setShown((previous) => Math.max(changedTopic ? PAGE : previous, PAGE, requestedIndex + 1));
  }, [projection?.slug, location.hash, requestedIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!projection?.canonicalPath || projection.withheld || !numbers.length) return null;

  const toggle = (event, value) => {
    if (event.currentTarget.open) {
      setExpanded(value);
      const href = `${location.pathname}${location.search}#${numberId(value)}`;
      if (requestedValue !== value) navigate(href, { replace: true });
    } else if (expanded === value) {
      setExpanded(null);
      if (requestedValue === value) navigate(`${location.pathname}${location.search}`, { replace: true });
    }
  };

  const rememberOrigin = (event, value) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const anchor = event.target.closest?.("a[href]");
    if (!anchor || !event.currentTarget.contains(anchor)) return;
    const destination = new URL(anchor.href, window.location.href);
    if (destination.origin !== window.location.origin || destination.pathname !== "/world") return;
    const locator = `#${numberId(value)}`;
    const href = `${location.pathname}${location.search}${locator}`;
    research.updateResearchContext?.({ returnTo: {
      href, label: projection.title,
      subject: { id: projection.slug, type: "topic", label: projection.title, href: projection.canonicalPath },
      selection: { entityId: projection.slug, entityType: "topic", sourceRef: projection.sourceRef, locator },
      lens: "topic",
      dimensions: { ...(research.context?.dimensions || {}), activeSectionId: sectionId,
        topicNumberLens: value, topicFindingPath: "shared-number-not-direct-topic-relation" },
      journey: research.context?.journey || null,
    } });
  };

  return <section id={sectionId} className="sod29-section sod29-topic-section" aria-label="ממצאים דרך המספר">
    <div className="sod29-section-head"><div><div className="sod29-kicker">עוד חומר למחקר</div><h2>ממצאים דרך המספר</h2></div></div>
    <p>ממצאים שבהם מופיע אחד ממספרי הנושא. זהו מסלול דרך המספר, ולא קשר ישיר מתועד לנושא. מוצגים רק ממצאים ציבוריים שעברו בדיקת תצוגה ומקור, כל אחד עם המקור והסטטוס שלו.</p>
    {numbers.slice(0, shown).map((value) => <details key={`${projection.slug}:${value}`} id={numberId(value)}
      className="sod29-topic-depth-equations" open={expanded === value} onToggle={(event) => toggle(event, value)}>
      <summary>מחקר דרך המספר {value}</summary>
      {expanded === value ? <div onClickCapture={(event) => rememberOrigin(event, value)}>
        {projection.numberCollection?.value === value && <DictionaryOccurrences
          key={[projection.sourceRef, projection.heroNumber, projection.numberCollection.basis,
            projection.numberCollection.quotedPhraseCount, projection.phrases?.length].join(":")} projection={projection} />}
        <React.Suspense fallback={<WaitingLine>פותח את מסלול המחקר…</WaitingLine>}>
          <NumberResearch key={`${projection.slug}:${value}`} value={value} />
        </React.Suspense>
      </div> : null}
    </details>)}
    {numbers.length > shown ? <button type="button" className="sod29-action" onClick={() => setShown((value) => value + PAGE)}>
      עוד מספרים בטופיק ({numbers.length - shown})
    </button> : null}
  </section>;
}
