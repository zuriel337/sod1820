import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Timeline2029 from "../experience2029/Timeline2029.jsx";
import { numberTimelineToRows, timelineVisibleCount, TIMELINE_PAGE_SIZE } from "../../lib/research/timeline2029.js";
import {
  canonicalFindingKindPublicLabel,
  canonicalGraphRelationTitle,
  canonicalMediaPublicLabel,
  canonicalRelationPublicLabel,
  formatTanakhRef,
  formatVerseGematriaSuffix,
} from "../../lib/presentation/canonicalPresentation.js";
import { buildWorldCards } from "../../lib/presentation/numberWorldCards.js";
import { fibonacciRailModel } from "../../lib/research/fibonacciSequence.js";
import { humanContentTitle } from "../../lib/presentation/contentTitle.js";
import SurfaceMapBar2029 from "../experience2029/SurfaceMapBar2029.jsx";
import CanonicalMediaFigure2029 from "../experience2029/CanonicalMediaFigure2029.jsx";
import CanonicalVerseCards2029 from "../experience2029/CanonicalVerseCards2029.jsx";
import { publicNumberSourceCards } from "../../lib/research/numberSourceCards.js";
import { numberReadingReturnHref } from "../../lib/research/numberExpressionFocus.js";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import "./numberLivingWorld2029.css";

const NumberZviPublicResearch2029 = React.lazy(() => import("./NumberZviPublicResearch2029.jsx"));
const ZviFindingCards2029 = React.lazy(() => import("../research/ZviFindingCards2029.jsx"));
const clean = (value) => value == null ? "" : String(value).trim();
const publicDiscovery = (item) => ![
  item?.label, item?.title, item?.summary, item?.sourceLabel,
  item?.relation?.label, item?.source?.label,
].some((value) => /traffic_intelligence/i.test(clean(value)));

const MATH_FAMILY_HE = Object.freeze({
  prime: "מספר ראשוני",
  triangular: "מספר משולשי",
  square: "מספר ריבועי",
  pentagonal: "מספר מחומש",
  hexagonal: "מספר משושה",
  heptagonal: "מספר משובע",
  octagonal: "מספר מתומן",
  cube: "מספר מעוקב",
  power_of_two: "חזקה של 2",
  perfect: "מספר מושלם",
  abundant: "מספר שופע",
  deficient: "מספר חסר",
  semiprime: "חצי־ראשוני",
  palindrome_base10: "פלינדרום עשרוני",
  repdigit_base10_multi_digit: "ספרות חוזרות",
  harshad_base10: "Harshad / Niven",
  happy_base10: "מספר שמח",
  narcissistic_base10: "Armstrong",
  palindromic_prime_base10: "ראשוני פלינדרומי",
  twin_prime: "ראשוני תאום (הפרש 2)",
  cousin_prime: "ראשוני בהפרש 4",
  sexy_prime: "ראשוני בהפרש 6",
  safe_prime: "ראשוני בטוח",
  sophie_germain_prime: "ראשוני סופי ג׳רמן",
  emirp: "ראשוני הפוך",
  circular_prime: "ראשוני מעגלי",
  left_truncatable_prime: "ראשוני קטום משמאל",
  right_truncatable_prime: "ראשוני קטום מימין",
  superprime: "ראשוני־על (אינדקס ראשוני)",
});

function technicalSourceText(value) {
  const text = clean(value);
  return /^(chat:|channel_updates:|wa_bot_log:|work_log:|gallery_images:|research-cue:|book:|https?:\/\/)/i.test(text);
}

function sourceLabel(row) {
  const type = clean(row?.type || row?.kind);
  if (type === "verse") {
    const ref = formatTanakhRef(clean(row?.ref));
    const text = clean(row?.text);
    return [ref, text].filter(Boolean).join(" — ") || "מקור מקראי";
  }
  const label = clean(row?.label || row?.display_name || row?.title || row?.name || row?.source_label);
  if (label && !technicalSourceText(label)) return humanContentTitle(label, { max: 120 }) || label;
  if (type.includes("book")) return "ספר / מקור";
  return "מקור מחקר";
}

function sourceDetail(row) {
  const type = clean(row?.type || row?.kind);
  if (type === "verse" && Number.isFinite(Number(row?.value))) {
    return `פסוק שלם${formatVerseGematriaSuffix(row.value)}`;
  }
  const detail = clean(row?.locator || row?.citation || row?.reference || row?.subtitle);
  return detail && !technicalSourceText(detail) ? detail : "";
}

function numberFromRelation(row, root) {
  const values = [
    row?.target_value, row?.source_value, row?.value, row?.number,
    row?.to_value, row?.from_value, row?.target?.value, row?.source?.value,
    row?.to?.value, row?.from?.value, row?.target_number, row?.source_number,
  ].map(Number).filter(Number.isSafeInteger);
  return values.find((value) => value !== root) ?? null;
}

function relatedNumbersOf(root, projectionRelatedNumbers, relations, topics, zeroScale) {
  const rows = [];
  const seen = new Set([root]);
  const add = (value, reason, origin = "relation") => {
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 0 || seen.has(n)) return;
    seen.add(n);
    rows.push({ value: n, reason, origin });
  };

  for (const row of projectionRelatedNumbers || []) {
    add(row?.value, row?.relationType ? canonicalRelationPublicLabel(row.relationType) : clean(row?.label) || "קשר מספרי", clean(row?.sourceKind) || "relation");
  }
  for (const relation of relations || []) {
    add(numberFromRelation(relation, root), clean(relation?.label || relation?.reason || relation?.relation_type) || "קשר בגרף", "relation");
  }
  for (const topic of topics || []) {
    const nums = [
      ...(Array.isArray(topic?.highlight_numbers) ? topic.highlight_numbers : []),
      ...(Array.isArray(topic?.numbers) ? topic.numbers : []),
    ];
    for (const value of nums) add(value, clean(topic?.title) || "התכנסות", "topic");
  }
  for (const value of zeroScale || []) {
    if (Number(value) !== root) add(value, "שיטת האפס", "zero");
  }
  return rows.slice(0, 18);
}

function factorizationText(profile) {
  const factors = profile?.arithmetic?.factorization?.factors || [];
  if (!profile?.arithmetic?.factorization?.complete) return "פירוק מוגבל";
  if (!factors.length) return profile?.input?.value < 2 ? "ללא פירוק ראשוני" : "—";
  return factors.map((item) => item.exponent > 1 ? `${item.prime}^${item.exponent}` : String(item.prime)).join(" × ");
}

function findingLabel(item) {
  if (["image", "media"].includes(clean(item?.type))) {
    return canonicalMediaPublicLabel(item, { fallback: "תמונה" });
  }
  const raw = item?.label || item?.title || item?.summary || item?.subject?.label || null;
  return humanContentTitle(raw, { max: 96 }) || canonicalFindingKindPublicLabel(item?.kind, item?.type) || "ממצא";
}

function findingReason(item) {
  return clean(item?.summary || item?.why || item?.reason || item?.explainWhy?.whyNow)
    || canonicalFindingKindPublicLabel(item?.kind, item?.type);
}

function personName(row) {
  return clean(
    row?.person_name || row?.researcher_name || row?.contributor_name ||
    row?.author_name || row?.author || row?.contributor?.display_name ||
    row?.researcher?.display_name
  );
}

function buildPeople(sources, findings) {
  const seen = new Set();
  const rows = [];
  for (const row of [...(sources || []), ...(findings || [])]) {
    const name = personName(row);
    if (!name || seen.has(name)) continue;
    seen.add(name);
    rows.push({ name, reason: clean(row?.reason || row?.summary || row?.kind) || "קשור למחקר סביב המספר" });
  }
  return rows.slice(0, 6);
}

function shortText(value, max = 110) {
  const text = clean(value);
  return text.length > max ? text.slice(0, max - 1).trimEnd() + "…" : text;
}

function SectionHead({ kicker, title, text, aside = null }) {
  return <div className="sod29-lw-head">
    <div>
      <span>{kicker}</span>
      <h2>{title}</h2>
      {text ? <p>{text}</p> : null}
    </div>
    {aside}
  </div>;
}

function DepthButton({ children, onClick, primary = false }) {
  return <button type="button" className={`sod29-lw-btn${primary ? " is-primary" : ""}`} onClick={onClick}>{children}</button>;
}

function focusPayload(item, label) {
  return {
    id: item?.nodeId || item?.galleryImageId || label,
    type: "image",
    kicker: "תמונה פעילה",
    label,
    primary: label,
    sectionLabel: "מקורות",
    sourceLabel: "מדיה",
    signals: [canonicalRelationPublicLabel(item?.relationType || "related")],
    locator: "#number-content-live",
    imageUrl: item?.imageUrl || null,
  };
}

export default function NumberLivingWorld2029({
  root,
  data,
  activeExpression,
  activeMethodLabel,
  families = [],
  regularExpressions = [],
  regularExpressionCount = 0,
  regularExpressionsLoading = false,
  regularExpressionsError = null,
  onLoadMoreExpressions,
  onExpressionSelect,
  languageBridges = [],
  topics = [],
  relations = [],
  projectionRelatedNumbers = [],
  sources = [],
  verseRows = [],
  verseCount = 0,
  versesLoading = false,
  onLoadMoreVerses,
  worlds = [],
  researchFindings = [],
  timeline = [],
  zeroScale = [],
  mediaItems = [],
  math = null,
  activityCount = 0,
  researchState = {},
  onOpenWorld,
  focusSection = null,
  onOpenHeichal,
  onOpenCipher,
  onRazielAction,
  onOpenNumber,
  onOpenPublicSource,
  onFocusContext,
  onJourney,
  onPersonalJourney,
} = {}) {
  const [activeWorld, setActiveWorld] = useState(0);
  const [scrubMode, setScrubMode] = useState("numbers");
  const [scrubIndex, setScrubIndex] = useState(0);
  const [showAllExpressions, setShowAllExpressions] = useState(false);
  const [expressionLimit, setExpressionLimit] = useState(30);
  const [showAllSources, setShowAllSources] = useState(false);
  const [sourceLimit, setSourceLimit] = useState(24);
  const [openedSourceFindings, setOpenedSourceFindings] = useState(null);
  const [mediaLimit, setMediaLimit] = useState(4);
  const [timelineSteps, setTimelineSteps] = useState(0);
  const [showAllVerses, setShowAllVerses] = useState(false);
  const [currentSection, setCurrentSection] = useState("עיקר");
  const sourceSectionRef = useRef(null);
  const sourceRequest = useRef(0);
  const [publicSources, setPublicSources] = useState({ root, status: "idle", rows: [], nextCursor: null, hasMore: false });
  const sourceStatus = publicSources.root === root ? publicSources.status : "idle";
  const readPublicSources = async (append = false) => {
    const request = ++sourceRequest.current;
    setPublicSources(current => ({ ...current, root, status: "loading" }));
    try {
      // Loaded when the section is read (it is armed by IntersectionObserver below), like NumberZviPublicResearch2029.
      const { fetchWorldPublicFindingsPage } = await import("../../lib/research/worldPublicFindingReader.js");
      const page = await fetchWorldPublicFindingsPage({ value: root, pageSize: 25,
        cursor: append && publicSources.root === root ? publicSources.nextCursor : null });
      if (request !== sourceRequest.current) return;
      setPublicSources(current => ({ root, status: "ready",
        rows: append && current.root === root ? [...current.rows, ...page.rows] : page.rows,
        nextCursor: page.nextCursor, hasMore: page.hasMore, partial: page.coverage.partial }));
    } catch {
      if (request === sourceRequest.current) setPublicSources(current => ({ ...current, root, status: "error" }));
    }
  };
  useEffect(() => {
    sourceRequest.current += 1;
    setPublicSources({ root, status: "idle", rows: [], nextCursor: null, hasMore: false });
    let started = false;
    const read = () => { if (!started) { started = true; void readPublicSources(); } };
    const observer = typeof IntersectionObserver === "undefined" ? null
      : new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); read(); } }, { rootMargin: "250px" });
    if (observer && sourceSectionRef.current) observer.observe(sourceSectionRef.current);
    else read();
    return () => { sourceRequest.current += 1; observer?.disconnect(); };
  }, [root]); // The source reader is the existing anonymous public-admission owner.
  // Scripture keeps its complete existing CanonicalVerseCards section above.
  // This list is the anonymously re-admitted human/public source material.
  const sourceCards = useMemo(() => publicNumberSourceCards(publicSources.root === root ? publicSources.rows : []),
    [publicSources.root, publicSources.rows, root]);

  const worldCards = useMemo(() => buildWorldCards(worlds, topics), [worlds, topics]);
  const relatedNumbers = useMemo(
    () => relatedNumbersOf(root, projectionRelatedNumbers, relations, topics, zeroScale),
    [root, projectionRelatedNumbers, relations, topics, zeroScale],
  );
  const people = useMemo(() => buildPeople(sources, researchFindings), [sources, researchFindings]);
  const prominence = Array.isArray(researchState?.items) ? researchState.items.filter(publicDiscovery) : [];
  const publicFindings = researchFindings.filter(publicDiscovery);
  const expressionRows = useMemo(() => {
    const seen = new Set();
    const rows = [];
    const add = (phrase, method, meta = "", methodKey = null) => {
      const text = clean(phrase);
      if (!text || seen.has(text)) return;
      seen.add(text);
      rows.push({ phrase: text, method: clean(method) || "רגיל", meta, methodKey });
    };
    for (const row of regularExpressions || []) add(row?.phrase, "רגיל", row?.verified === true ? "מאומת" : "", "רגיל");
    for (const group of families || []) {
      const method = clean(group?.registry?.display_label || group?.display_label || group?.method || group?.method_key);
      for (const row of Array.isArray(group?.phrases) ? group.phrases : []) add(typeof row === "string" ? row : row?.phrase || row?.label, method, "", group?.registry?.method_key || group?.method_key || group?.method);
    }
    return rows;
  }, [regularExpressions, families]);

  const directMaterialCount = topics.length + relations.length + sources.length + publicFindings.length + Math.min(expressionRows.length, 6);
  const sparseMode = directMaterialCount < 7 && zeroScale.some((value) => Number(value) !== root);
  const primary = prominence[0] || topics[0] || publicFindings[0] || null;
  const summits = prominence.slice(primary ? 1 : 0, 5);
  const selectedWorld = worldCards[Math.min(activeWorld, Math.max(0, worldCards.length - 1))] || null;

  const scrubRows = useMemo(() => {
    if (scrubMode === "findings") {
      return (prominence.length ? prominence : publicFindings).slice(0, 12).map((item, index) => ({
        key: item?.id || `finding-${index}`,
        title: findingLabel(item),
        subtitle: findingReason(item) || "ממצא מחקר",
        kind: "ממצא",
        raw: item,
      }));
    }
    if (scrubMode === "sequences") {
      return [{ key: "pi", title: "π", subtitle: "חיפוש מיקום, לפני/אחרי ו־Derived Numeric Root", kind: "רצף" }];
    }
    return relatedNumbers.map((row) => ({
      key: String(row.value),
      title: String(row.value),
      subtitle: row.reason,
      kind: row.origin === "zero" ? "שיטת האפס" : "מספר קשור",
      value: row.value,
      raw: row,
    }));
  }, [scrubMode, prominence, researchFindings, relatedNumbers]);

  useEffect(() => {
    setScrubIndex(0);
  }, [scrubMode, root]);

  const fibRail = useMemo(() => (scrubMode === "sequences" && Number.isSafeInteger(Number(root)) && Number(root) >= 0 ? fibonacciRailModel(String(root)) : null), [scrubMode, root]);
  const [fibActive, setFibActive] = useState(null);
  useEffect(() => { setFibActive(null); }, [root, scrubMode]);
  const fibRailRef = useRef(null);
  const fibActiveIndex = fibActive ?? fibRail?.anchorIndex ?? null;
  useEffect(() => {
    const node = fibRailRef.current?.querySelector?.('[data-fib-active="true"]');
    if (node?.scrollIntoView) node.scrollIntoView({ inline: "center", block: "nearest", behavior: "auto" });
  }, [fibRail, fibActiveIndex]);
  const onFibScroll = () => {
    const rail = fibRailRef.current;
    if (!rail || !fibRail) return;
    const mid = rail.getBoundingClientRect().left + rail.clientWidth / 2;
    let best = null;
    for (const el of rail.querySelectorAll("[data-fib-index]")) {
      const r = el.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - mid);
      if (!best || d < best.d) best = { d, index: Number(el.getAttribute("data-fib-index")) };
    }
    if (best && best.index !== fibActiveIndex) setFibActive(best.index);
  };

  const selectedScrub = scrubRows[Math.min(scrubIndex, Math.max(0, scrubRows.length - 1))] || null;
  // Legacy `?focus=dna` ("open the convergence axes"): scroll to the existing convergence rendering. The worlds section is built
  // from the approved convergence cards; with none, the connections section is the nearest existing one. Nothing is created.
  // The sections above it (verses, expressions, sources) finish loading after the first paint and move it, so the scroll is
  // repeated briefly, and stops at once when the reader scrolls, touches or presses a key.
  const focusedSectionDone = useRef(null);
  useEffect(() => {
    if (focusSection !== "convergence") return undefined;
    const marker = `${root}:${focusSection}`;
    if (focusedSectionDone.current === marker) return undefined;
    let touched = false;
    const stop = () => { touched = true; };
    const events = ["wheel", "touchstart", "keydown", "mousedown"];
    events.forEach(name => window.addEventListener(name, stop, { passive: true, once: true }));
    const go = () => {
      if (touched) return;
      const target = document.getElementById("number-worlds-live") || document.getElementById("number-connections-live");
      if (target) target.scrollIntoView({ behavior: "auto", block: "start" });
    };
    const timers = [0, 400, 1200, 2600, 4500].map(delay => window.setTimeout(go, delay));
    focusedSectionDone.current = marker;
    return () => { timers.forEach(window.clearTimeout); events.forEach(name => window.removeEventListener(name, stop)); };
  }, [focusSection, root]);
  const navItems = [
    ...(verseRows.length || versesLoading ? [["פסוקים", "number-verses"]] : []),
    ["עיקר", "number-essential"],
    ...(worldCards.length ? [["עולמות", "number-worlds-live"]] : []),
    ["קשרים", "number-connections-live"],
    ["מתמטיקה", "number-math"],
    ["ביטויים", "number-expressions"],
    ["מקורות", "number-content-live"],
    ["ציר הזמן", "number-timeline-live"],
    ["מסע", "number-journey-gate"],
    ["מחקר", "number-deep-view"],
  ];

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const nodes = navItems.map(([, id]) => document.getElementById(id)).filter(Boolean);
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const item = navItems.find(([, id]) => id === visible.target.id);
      if (item) setCurrentSection(item[0]);
    }, { rootMargin: "-22% 0px -62% 0px", threshold: [0, .2, .5] });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [root]);

  const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const expressionsShown = showAllExpressions ? expressionRows.slice(0, expressionLimit) : expressionRows.slice(0, 5);
  const sourcesShown = showAllSources ? sourceCards.slice(0, sourceLimit) : sourceCards.slice(0, 5);
  const timelineRows = numberTimelineToRows(timeline.filter(publicDiscovery), (item) => {
    if (item?.relation) return canonicalGraphRelationTitle(item.relation, { anchorId: data?.identity?.nodeId });
    if (["image", "media"].includes(clean(item?.type))) return canonicalMediaPublicLabel(item?.label, { fallback: "תמונה" });
    return humanContentTitle(clean(item?.label), { max: 88 }) || canonicalFindingKindPublicLabel(item?.kind, item?.type);
  }).map((row, index, all) => {
    const source = row.source || {};
    return {
      ...row,
      focusType: source.relation ? "relation" : (source.type || source.kind || "entity"),
      relationLabel: source.relation ? canonicalRelationPublicLabel(source.relation.relationType) : null,
      note: null,
    };
  });
  const timelineShown = timelineRows.slice(0, timelineVisibleCount(timelineRows.length, timelineSteps));

  return <div className="sod29-lw" data-experience-capability="number-living-world">
    <SurfaceMapBar2029
      items={navItems.map(([label, id]) => ({ id, label, targetId: id }))}
      activeId={navItems.find(([, id]) => id === (navItems.find(([label]) => label === currentSection)?.[1]))?.[1] || "number-essential"}
      onSelect={(item) => setCurrentSection(item.label)}
      onActiveChange={(item) => setCurrentSection(item.label)}
      ariaLabel="מפת דף המספר"
    />

    {(versesLoading || verseRows.length) ? <section className="sod29-lw-section sod29-lw-verses" id="number-verses" data-experience-capability="number-verses" data-source="fn_verses_by_gematria">
      <SectionHead
        kicker="תנ״ך · גימטריה"
        title={`פסוקים בגימטריה של ${root}`}
        text="פסוק שלם שנמצא דרך מנוע פסוקי-הערך הקנוני. מראה המקום מוצג באותיות עבריות; הערך מופיע רק אחרי הפסוק."
        aside={<span className="sod29-lw-count">{verseRows.length} מתוך {Math.max(verseCount, verseRows.length)}</span>}
      />
      {versesLoading ? <div className="sod29-lw-empty">טוען פסוקי־ערך…</div> : <CanonicalVerseCards2029
        rows={showAllVerses ? verseRows : verseRows.slice(0, 3)}
        variant="gematria"
        fallbackValue={root}
      />}
      {!versesLoading && !showAllVerses && verseRows.length > 3 ? <DepthButton onClick={() => setShowAllVerses(true)}>{`פתח עוד ${verseRows.length - 3} פסוקים`}</DepthButton> : null}
      {showAllVerses && verseCount > verseRows.length ? <DepthButton onClick={onLoadMoreVerses}>{`טען עוד פסוקים · ${verseRows.length} מתוך ${verseCount}`}</DepthButton> : null}
      {showAllVerses && verseRows.length > 3 ? <DepthButton onClick={() => setShowAllVerses(false)}>צמצם פסוקים</DepthButton> : null}
    </section> : null}

    <div className="sod29-lw-context" data-experience-capability="number-research-context">
      <div className="sod29-lw-context-snapshot" data-experience-capability="number-world-snapshot">
    <section className="sod29-lw-essential" id="number-essential" data-experience-capability="number-essential">
      <div className="sod29-lw-crown">
        <div className="sod29-lw-crown-copy">
          <span className="sod29-lw-kicker">העיקר סביב {root}</span>
          <h2>המספר {root}</h2>
          {clean(data?.anchorProfile?.row?.title || data?.anchorProfile?.row?.name) ? <strong>{clean(data?.anchorProfile?.row?.title || data?.anchorProfile?.row?.name)}</strong> : null}
          <p>{shortText(
            clean(data?.anchorProfile?.row?.fact || primary?.summary || primary?.why || topics[0]?.subtitle) ||
            `זהו מרכז הכובד של ${root} כרגע. מה שמוצג כאן מגיע מהמחקר והקשרים הקיימים, בלי להמציא שכבת אמת חדשה.`,
            220
          )}</p>
          <div className="sod29-lw-crown-meta" data-experience-capability="number-research-state">
            {activeExpression ? <span>ביטוי פעיל · {activeExpression}</span> : null}
            {activeMethodLabel ? <span>שיטה · {activeMethodLabel}</span> : null}
            {sparseMode ? <span className="is-sparse">מצב מספר דל · המשפחה מרחיבה את התמונה</span> : null}
          </div>
          <div className="sod29-lw-actions">
            <DepthButton primary onClick={() => onOpenWorld?.()}>פתח את העולם סביב {root}</DepthButton>
            <DepthButton onClick={() => onRazielAction?.("number_context", { root })}>שאל את רזיאל</DepthButton>
            <DepthButton onClick={() => jump("number-journey-gate")}>קח אותי למסע</DepthButton>
          </div>
        </div>
        <div className="sod29-lw-crown-orbit" aria-hidden="true">
          <i /><i /><i />
          <strong>{root}</strong>
          <small>{sparseMode ? "מספר + משפחה" : "מספר"}</small>
        </div>
      </div>

      <div className="sod29-lw-summits-head">
        <span>קשרים בולטים</span>
        <small>נקודות המשך מתוך המחקר הקיים</small>
      </div>
      <div className="sod29-lw-summits" aria-label="קשרים בולטים סביב המספר">
        {(summits.length ? summits : [topics[0], publicFindings[0], sources[0], relatedNumbers[0]].filter(Boolean)).slice(0, 4).map((item, index) => (
          <article key={item?.id || item?.slug || item?.value || index}>
            <span>קשר {index + 1}</span>
            <strong>{item?.value != null ? item.value : findingLabel(item)}</strong>
            <small>{shortText(item?.value != null ? item.reason : findingReason(item) || sourceLabel(item), 72)}</small>
          </article>
        ))}
      </div>


    </section>

    {worldCards.length ? <section className="sod29-lw-section sod29-lw-worlds" id="number-worlds-live" data-experience-capability="number-living-worlds">
      <SectionHead
        kicker="עולמות"
        title={`העולמות החיים של ${root}`}
        text="רק עולמות עם חומר חי מצורף. בחירה בעולם משנה את הפוקוס, לא את האמת."
        aside={<span className="sod29-lw-count">{worldCards.length}</span>}
      />
        <div className="sod29-lw-world-grid">
          {worldCards.slice(0, 4).map((world, index) => <button type="button" key={world.id} className={index === activeWorld ? "is-active" : ""} onClick={() => setActiveWorld(index)}>
            <span>עולם {index + 1}</span>
            <strong>{world.label}</strong>
            {world.summary ? <p>{world.summary}</p> : null}
            {world.count ? <small>{`${world.count} פריטים`}</small> : null}
          </button>)}
        </div>
        <div className="sod29-lw-world-focus">
          <div><span>העולם שנבחר</span><strong>{selectedWorld?.label}</strong>{selectedWorld?.summary ? <p>{selectedWorld.summary}</p> : null}</div>
          <DepthButton onClick={() => onOpenWorld?.({ meetingSlug: clean(selectedWorld?.raw?.slug) || null })}>פתח את העולם המלא</DepthButton>
        </div>
        {worldCards.length > 4 ? <div className="sod29-lw-tag-rail">
          {worldCards.slice(4).map((world, index) => <button type="button" key={world.id} onClick={() => setActiveWorld(index + 4)}>{world.label}</button>)}
        </div> : null}
    </section> : null}
      </div>
    </div>

    <section className="sod29-lw-section" id="number-connections-live" data-experience-capability="number-connections">
      <SectionHead
        kicker="חיבורים"
        title="חיבורים ומספרים קשורים"
        text="כל תחנה נושאת סיבה. שיטת האפס נשארת נגזרת מפורשת — ובמספר דל היא יכולה להפוך לחלק ראשון במעלה של הסיפור."
        aside={<span className="sod29-lw-count">{relatedNumbers.length}</span>}
      />
      {sparseMode ? <div className="sod29-lw-sparse-callout">
        <span>המספר ומשפחתו</span>
        <strong>{root} נשאר העוגן; משפחת האפס מרחיבה את התוכן</strong>
        <p>ממצאים מ־{zeroScale.filter((n) => Number(n) !== root).slice(0, 3).join(" · ")} יכולים להשתלב בעולמות, במקורות ובמתמטיקה, עם מסלול הגעה גלוי בעומק.</p>
      </div> : null}
      <div className="sod29-lw-related-rail">
        {relatedNumbers.slice(0, 9).map((row) => <button key={row.value} type="button" onClick={() => onOpenNumber?.(row.value)}>
          <strong>{row.value}</strong><span>{row.reason}</span><small>{row.origin === "zero" ? `${root} → ${row.value} · שיטת האפס` : "פתח דף מספר"}</small>
        </button>)}
      </div>
    </section>

    <section className="sod29-lw-section sod29-lw-math" id="number-math" data-experience-capability="number-math-universe">
      <SectionHead
        kicker="מתמטיקה"
        title={`היקום המתמטי של ${root}`}
        text="הפרופיל המתמטי, הרצפים והמעברים חיים באותו מרחב. החישוב דטרמיניסטי; המשמעות המחקרית נשארת שכבה נפרדת."
        aside={<span className="sod29-lw-count">{math?.families?.length || 0}</span>}
      />
      <div className="sod29-lw-actions">
        <Link className="sod29-action" to="/beit-midrash?section=numbers">איך קוראים את הנתונים האלה?</Link>
      </div>
      <div className="sod29-lw-math-hero">
        <div>
          <span>מספר במתמטיקה</span>
          <strong>{factorizationText(math)}</strong>
          <p>φ(n) = {math?.arithmetic?.totient ?? "—"} · שורש ספרות {math?.digit_structure?.digital_root ?? "—"} · סכום ספרות {math?.digit_structure?.digit_sum ?? "—"}</p>
        </div>
        <div className="sod29-lw-math-discoveries">
          {(math?.families || []).filter((family) => family.category !== "prime_family").slice(0, 3).map((family) => <span key={family.key}>{MATH_FAMILY_HE[family.key] || family.label}</span>)}
          {!math?.families?.length ? <span>אין משפחה מיוחדת שזוהתה</span> : null}
        </div>
      </div>
      {math?.prime_context?.status === "exact" ? <div className="sod29-lw-prime-lens" data-experience-capability="number-prime-lens">
        <div><strong>עדשת הראשוניים · #{math.prime_context.index}</strong><p>ראשוני קודם {math.prime_context.previous ?? "—"} · הבא {math.prime_context.next} · פערים {math.prime_context.gapBefore ?? "—"} ו־{math.prime_context.gapAfter}</p><small>קשר מתמטי מחושב; ביטויים ומשמעות נבדקים בדף המספר הנגזר.</small></div>
        <DepthButton onClick={() => onOpenNumber?.(math.prime_context.index)}>פתח את מספר {math.prime_context.index}</DepthButton>
        {(math?.families || []).some((family) => family.category === "prime_family") ? <div className="sod29-lw-prime-families" aria-label="משפחות ראשוניים">
          {(math.families || []).filter((family) => family.category === "prime_family").map((family) => <span key={family.key} title={family.reference?.source_ref || undefined}>{MATH_FAMILY_HE[family.key] || family.label}</span>)}
        </div> : null}
        <Link className="sod29-action" to="/beit-midrash?section=numbers&concept=prime-lens#number-concept-prime-lens">מהי עדשת הראשוניים?</Link>
      </div> : null}

      <div className="sod29-lw-scrubber">
        <div className="sod29-lw-scrub-tabs">
          <button type="button" className={scrubMode === "numbers" ? "is-active" : ""} onClick={() => setScrubMode("numbers")}>מספרים קשורים</button>
          <button type="button" className={scrubMode === "findings" ? "is-active" : ""} onClick={() => setScrubMode("findings")}>ממצאים</button>
          <button type="button" className={scrubMode === "sequences" ? "is-active" : ""} onClick={() => setScrubMode("sequences")}>רצפים</button>
        </div>
        {fibRail ? <div className="sod29-lw-fib" id="number-fibonacci" data-experience-capability="fibonacci-glass-rail">
          <div className="sod29-lw-fib-state" data-fib-state={fibRail.state}>
            <span>Fibonacci</span>
            <strong>{fibRail.state === "exact"
              ? `${root} = F${fibRail.exactIndex}`
              : `${root} בין F${fibRail.lower?.index ?? 0} (${fibRail.lower?.value ?? 0}) ל־F${fibRail.upper?.index} (${fibRail.upper?.value})`}</strong>
            <p dir="ltr">{fibRail.zeckendorf.complete && fibRail.zeckendorf.terms.length
              ? `Zeckendorf: ${fibRail.zeckendorf.terms.map((t) => `${t.term} (F${t.index})`).join(" + ")}`
              : "Zeckendorf: —"}</p>
          </div>
          <div className="sod29-lw-fib-rail" ref={fibRailRef} onScroll={onFibScroll} role="listbox" aria-label="רצף פיבונאצ׳י" dir="ltr">
            {fibRail.cards.map((card) => {
              const active = card.index === fibActiveIndex;
              return <button type="button" role="option" aria-selected={active} key={card.index} data-fib-index={card.index} data-fib-active={active ? "true" : undefined} data-fib-role={card.role} className={`sod29-lw-fib-card${active ? " is-active" : ""}`} onClick={() => setFibActive(card.index)}>
                <small>F{card.index}</small>
                <strong>{card.value}</strong>
                {card.role === "exact" ? <em>המספר</em> : card.role === "lower" ? <em>קודם</em> : card.role === "upper" ? <em>הבא</em> : null}
              </button>;
            })}
          </div>
          <div className="sod29-lw-actions">
            <Link className="sod29-action" to="/beit-midrash?section=numbers&concept=fibonacci#number-concept-fibonacci">מהו פיבונאצ׳י ופירוק זקנדורף?</Link>
            {onOpenHeichal ? <DepthButton primary onClick={() => onOpenHeichal({ kind: "sequence_fibonacci", root })}>חקור Fibonacci בהיכל</DepthButton> : null}
          </div>
        </div> : null}
        {scrubRows.length ? <>
          {scrubRows.length > 1 ? <input type="range" min="0" max={Math.max(0, scrubRows.length - 1)} value={Math.min(scrubIndex, Math.max(0, scrubRows.length - 1))} onChange={(event) => setScrubIndex(Number(event.target.value))} aria-label="מד ניווט חי" /> : null}
          {scrubRows.length > 1 ? <div className="sod29-lw-stations">
            {scrubRows.map((row, index) => <button type="button" key={row.key} className={index === scrubIndex ? "is-active" : ""} onClick={() => setScrubIndex(index)}><i /><span>{row.title}</span></button>)}
          </div> : null}
          <article className="sod29-lw-scrub-card">
            <div><span>{selectedScrub?.kind}</span><strong>{selectedScrub?.title}</strong><p>{selectedScrub?.subtitle}</p></div>
            <div className="sod29-lw-actions">
              {selectedScrub?.value != null ? <DepthButton primary onClick={() => onOpenNumber?.(selectedScrub.value)}>פתח את דף המספר</DepthButton> : null}
              {scrubMode === "sequences" && onOpenHeichal ? <DepthButton primary onClick={() => onOpenHeichal({ kind: "sequence_pi", root })}>חקור {selectedScrub?.title} בהיכל</DepthButton> : null}
              {scrubMode === "findings" ? <DepthButton onClick={() => onRazielAction?.("explain_finding", { root, finding: selectedScrub?.raw })}>למה זה קשור?</DepthButton> : null}
            </div>
          </article>
        </> : <div className="sod29-lw-empty">אין עדיין תחנות מספיקות למד. הוא נשאר קל ולא מריץ חיפוש כבד ברקע.</div>}
      </div>
    </section>

    <section className="sod29-lw-section" id="number-expressions" data-experience-capability="number-expression-family">
      <SectionHead
        kicker="ביטויים ושפות"
        title="משפחת הביטויים"
        text="ביטויים שווים, שיטות ושפות נוספות מוצגים בהדרגה. מספר לעולם לא מנותק מהשיטה שיצרה אותו."
        aside={<span className="sod29-lw-count">{expressionRows.length} נטענו{regularExpressionCount > regularExpressions.length ? ` · לפחות ${regularExpressionCount} ברגיל` : ""}</span>}
      />
      <div className="sod29-lw-expression-grid">
        {expressionsShown.map((row, index) => <button type="button" key={row.phrase + index} onClick={() => onExpressionSelect?.(row.phrase, row.methodKey)}><strong>{row.phrase}</strong><span>{row.method}</span>{row.meta ? <small>{row.meta}</small> : null}</button>)}
      </div>
      {languageBridges.length ? <div className="sod29-lw-language-rail">{languageBridges.slice(0, 6).map((row, index) => <span key={row?.id || index}>{clean(row?.english || row?.target || row?.translation || row?.label) || "קשר שפה מאומת"}</span>)}</div> : null}
      {expressionRows.length > 5 && !showAllExpressions ? <DepthButton onClick={() => setShowAllExpressions(true)}>פתח ביטויים נוספים</DepthButton> : null}
      {showAllExpressions && expressionLimit < expressionRows.length ? <DepthButton onClick={() => setExpressionLimit((n) => n + 30)}>{`הצג עוד · ${expressionsShown.length} מתוך ${expressionRows.length} טעונים`}</DepthButton> : null}
      {showAllExpressions && regularExpressions.length < regularExpressionCount ? <DepthButton onClick={onLoadMoreExpressions}>{regularExpressionsLoading ? "טוען…" : `טען ביטויים נוספים · ${regularExpressions.length} מתוך ${regularExpressionCount} ברגיל`}</DepthButton> : null}
      {regularExpressionsError ? <p role="status">טעינת ביטויים נוספים נכשלה. אפשר לנסות שוב.</p> : null}
      {showAllExpressions ? <DepthButton onClick={() => setShowAllExpressions(false)}>צמצם ביטויים</DepthButton> : null}
    </section>

    <section ref={sourceSectionRef} className="sod29-lw-section" id="number-content-live" data-experience-capability="number-sources-content">
      <SectionHead
        kicker="מקורות ותוכן"
        title="מקורות ותוכן"
        text="המקור קודם לפרשנות. מדיה, ELS ו־3D נפתחים רק כשיש להם ערך מחקרי — לא כדי להכביד על הדף."
        aside={<span className="sod29-lw-count">{sourceCards.length + mediaItems.length || (sourceStatus === "ready" ? 0 : "…")}</span>}
      />
      {mediaItems.length ? <div className="sod29-lw-feature-media">
        {(() => {
          const item = mediaItems[0];
          const label = (item?.presentation?.label || canonicalMediaPublicLabel(item, { fallback: "תמונה" }));
          return <CanonicalMediaFigure2029
            item={item}
            primary
            alt={label}
            className="sod29-lw-media-focus is-primary"
            contextNote={canonicalRelationPublicLabel(item?.relationType || "related")}
            onOpen={() => onFocusContext?.(focusPayload(item, item?.presentation?.label || canonicalMediaPublicLabel(item, { fallback: "תמונה" })))}
          >
            <span className="sod29-lw-media-caption"><small>ייצוג מוביל</small><strong>{label}</strong></span>
          </CanonicalMediaFigure2029>;
        })()}
        <div>{mediaItems.slice(1, mediaLimit).map((item, index) => {
          const label = item?.presentation?.label || canonicalMediaPublicLabel(item, { fallback: "תמונה" });
          return <CanonicalMediaFigure2029
            key={item?.galleryImageId || item?.nodeId || index}
            item={item}
            thumbnail
            alt={label}
            className="sod29-lw-media-focus"
            contextNote={canonicalRelationPublicLabel(item?.relationType || "related")}
            onOpen={() => onFocusContext?.(focusPayload(item, label))}
          >
            <span className="sod29-lw-media-caption">{label}</span>
          </CanonicalMediaFigure2029>;
        })}</div>
        {mediaLimit < mediaItems.length ? <DepthButton onClick={() => setMediaLimit((n) => n + 8)}>{`הצג עוד מדיה · ${Math.min(mediaLimit, mediaItems.length)} מתוך ${mediaItems.length}`}</DepthButton> : null}
      </div> : null}
      <div className="sod29-lw-source-list">
        {sourcesShown.map(row => <article key={row.sourceRef} id={`number-source-${row.id}`} data-public-source-card="true" data-source-ref={row.sourceRef}>
          <div><small>מקור אחד · {row.findings.length} ממצאים ציבוריים בחלון שנקרא</small>
            <strong>{row.title}</strong>{row.detail ? <small>תקציר ממצא · {row.detail}</small> : null}
            {row.contributor || row.createdAt ? <small>{[row.contributor, row.createdAt ? bilingualDateLabel(row.createdAt) : null].filter(Boolean).join(" · ")}</small> : null}</div>
          {row.href ? <a href={row.href} onClick={event => {
            if (!onOpenPublicSource || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !row.href.startsWith("/")) return;
            event.preventDefault();onOpenPublicSource(row);
          }}>פתח מקור</a> : <span className="sod29-lw-source-unlinked">ללא קישור ציבורי למקור</span>}
          {row.findings.length > 1 ? <details className="sod29-lw-source-findings" onToggle={(event) => {
            if (event.currentTarget.open) setOpenedSourceFindings(current => ({ ...current, [row.sourceRef]: true }));
          }}>
            <summary>כל הממצאים באותו מקור ({row.findings.length})</summary>
            {openedSourceFindings?.[row.sourceRef] ? <React.Suspense fallback={<p role="status">פותח את הממצאים…</p>}>
              <ZviFindingCards2029 rows={row.findings} singleColumn
                returnTo={typeof window === "undefined" ? null : numberReadingReturnHref(window.location)} />
            </React.Suspense> : null}
          </details> : null}
        </article>)}
        {sourceStatus === "idle" || sourceStatus === "loading" ? <p role="status">טוען פרטי מקורות ציבוריים…</p> : null}
        {sourceStatus === "error" ? <p role="alert">לא הצלחנו לבדוק את המקורות הציבוריים. <button type="button" onClick={() => readPublicSources()}>ניסיון נוסף</button></p> : null}
        {sourceStatus === "ready" && !sourceCards.length ? <div className="sod29-lw-empty">אין כרגע פרטי מקור ציבוריים מספיקים להצגה.</div> : null}
      </div>
      {/* This entry is inert until its explicit button is pressed; keep it
          available even before the separate approach-admitted source read. */}
      <React.Suspense fallback={null}><NumberZviPublicResearch2029 value={root} /></React.Suspense>
      <div className="sod29-lw-depth-gates">
        {onOpenCipher ? <>
          <button type="button" onClick={() => onOpenCipher("els_saved_from_number")}><span>ELS / צפנים</span><strong>פתח צפנים הקשורים למספר</strong><small>לפי עוגנים שמורים בספרייה</small></button>
          <button type="button" onClick={() => onOpenCipher("els_new_from_number")}><span>ELS / חקירה</span><strong>פתח חיפוש חדש</strong><small>חיפוש מתחיל רק בפעולה מפורשת</small></button>
        </> : null}
        {onOpenHeichal ? <button type="button" onClick={() => onOpenHeichal({ kind: "spatial_from_number", root })}><span>3D / מרחב</span><strong>פתח רק אם המבנה מוסיף הבנה</strong><small>נטען רק כשפותחים</small></button> : <p>מחקר בהיכל מתוכנן לשלב עתידי.</p>}
      </div>
      {sourceCards.length > 5 && !showAllSources ? <DepthButton onClick={() => setShowAllSources(true)}>ראה מקורות נוספים</DepthButton> : null}
      {showAllSources && sourceLimit < sourceCards.length ? <DepthButton onClick={() => setSourceLimit((n) => n + 24)}>{`הצג עוד מקורות · ${sourcesShown.length} מתוך ${sourceCards.length}`}</DepthButton> : null}
      {publicSources.root === root && publicSources.hasMore && sourceStatus !== "loading" ? <DepthButton onClick={() => { setShowAllSources(true); setSourceLimit(n => n + 25); void readPublicSources(true); }}>טען מקורות ציבוריים נוספים</DepthButton> : null}
      {showAllSources ? <DepthButton onClick={() => setShowAllSources(false)}>צמצם מקורות</DepthButton> : null}
    </section>

    {people.length ? <section className="sod29-lw-section" id="number-people" data-experience-capability="number-people">
      <SectionHead kicker="אנשים וחוקרים" title="אנשים וחוקרים" text="מופיעים רק כשיש תרומה ממשית לחומר סביב המספר. זהות וייחוס נשארים בבעלי הבית הקיימים." />
      <div className="sod29-lw-people">{people.map((person) => <article key={person.name}><span>אדם / חוקר</span><strong>{person.name}</strong><small>{person.reason}</small></article>)}</div>
    </section> : null}

    {timelineRows.length ? <section className="sod29-lw-section" id="number-timeline-live" data-experience-capability="number-timeline">
      <Timeline2029
        rows={timelineShown}
        surface="number"
        subtitle="מה נוסף למחקר סביב המספר ומתי. זמן ההוספה נפרד מזמן האירוע בעולם."
        onInspect={onFocusContext ? (row) => onFocusContext({
          id: row.id,
          type: row.focusType,
          kicker: row.relationLabel ? "קשר פעיל" : "פריט פעיל",
          label: row.label,
          primary: row.label,
          sectionLabel: "ציר הזמן",
          sourceLabel: "ציר הזמן",
          signals: [row.relationLabel, row.dates ? `נוסף · ${row.dates.hebrew} · ${row.dates.gregorian}` : null].filter(Boolean),
          locator: "#number-timeline-live",
        }) : null}
      >
        {timelineRows.length > TIMELINE_PAGE_SIZE ? <div className="sod29-lw-actions">
          {timelineShown.length < timelineRows.length ? <DepthButton onClick={() => setTimelineSteps((value) => value + 1)}>{`הצג עוד ${Math.min(TIMELINE_PAGE_SIZE, timelineRows.length - timelineShown.length)} (${timelineShown.length}/${timelineRows.length})`}</DepthButton> : null}
          {timelineSteps > 0 ? <DepthButton onClick={() => setTimelineSteps(0)}>צמצם</DepthButton> : null}
        </div> : null}
      </Timeline2029>
    </section> : null}

    <section className="sod29-lw-section sod29-lw-about" id="number-about" data-experience-capability="number-about">
      <SectionHead kicker="ABOUT" title={`על המספר ${root}`} text="תמונה מרוכזת של הביטויים, הקשרים, המקורות והעולמות שכבר קיימים סביב המספר." />
      <p>
        {root} מחבר כרגע {expressionRows.length} ביטויים שניתנים להצגה, {relations.length} קשרים, {sources.length} מקורות
        {worldCards.length ? ` ו־${worldCards.length} עולמות מחקר` : ""}. {sparseMode ? "כיוון שהחומר הישיר דל, משפחת שיטת האפס מרחיבה את הסיפור בלי להחליף את זהות המספר." : "הסיפור מוביל קודם בחומר הישיר ורק אחר כך בהרחבות."}
      </p>
    </section>

    <section className="sod29-lw-section sod29-lw-journey" id="number-journey-gate" data-experience-capability="number-journey-gate">
      <SectionHead kicker="מסע" title={`לאן ${root} לוקח אותך?`} text="המסע מחבר את מה שכבר חקרת למסלול אחד רציף. תיק אישי שומר את המחקר; המסע מוביל אותך בתוכו." />
      <div className="sod29-lw-journey-grid">
        <button type="button" onClick={() => onJourney?.()}><span>מסע כללי</span><strong>צא למסע בעולם של {root}</strong><small>עולמות · מספרים · מקורות · תחנות</small></button>
        <button type="button" onClick={() => onPersonalJourney?.()}><span>מסע אישי</span><strong>קח אדם דרך {root}</strong><small>פרטי כברירת מחדל · בלי ליצור תיק אוטומטית</small></button>
        <button type="button" onClick={() => onRazielAction?.("resume_or_start_journey", { root })}><span>המשך</span><strong>המשך מאיפה שהפסקת</strong><small>רזיאל מציע את הצעד הבא</small></button>
      </div>
    </section>

    <section className="sod29-lw-section sod29-lw-deep-gate" data-experience-capability="number-deep-research-gate">
      <SectionHead kicker="מחקר עמוק" title="רזיאל והמחקר העמוק" text="דף המספר נשאר נקי ומהיר. חישוב מלא, הרצות חדשות, ELS, תלת־ממד והתאמות רבות נפתחים רק כשמבקשים." />
      <div className="sod29-lw-actions">
        <DepthButton primary onClick={() => onRazielAction?.("number_next_step", { root })}>מה כדאי לבדוק עכשיו?</DepthButton>
        {onOpenHeichal ? <DepthButton onClick={() => onOpenHeichal({ kind: "number_deep_research", root })}>פתח בהיכל</DepthButton> : null}
        <DepthButton onClick={() => jump("number-deep-view")}>מפת המחקר</DepthButton>
      </div>
      <div className="sod29-lw-truth-strip">
        <span>חוזק מחקרי · {researchState?.independent ?? researchState?.engineMatches ?? "—"}</span>
        <span>אוצרות אנושית · {researchState?.gold ? `Gold × ${researchState.gold}` : researchState?.silver ? `Silver × ${researchState.silver}` : "—"}</span>
        <span>פעילות · {activityCount || "—"}</span>
      </div>
    </section>
  </div>;
}
