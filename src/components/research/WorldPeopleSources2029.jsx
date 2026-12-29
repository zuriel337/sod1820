import WaitingLine from "../WaitingLine.jsx";
import WorldFilterGroup2029 from "./WorldFilterGroup2029.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import ContentCardDate2029 from "./ContentCardDate2029.jsx";
import {
  WORLD_SOURCE_FILTERS,
  WORLD_SOURCE_ITEMS_PAGE_SIZE,
  fetchWorldContributorPublicMaterial,
  filterWorldPeopleAndSources,
} from "../../lib/research/worldPeopleSourcesProjection.js";
import { WORLD_PEOPLE_PAGE_SIZE } from "../../lib/research/worldPublicPeopleIndex.js";
import { WORLD_SOURCE_CORPORA } from "../../lib/research/worldSourceCorpus.js";
import WorldSourceCorpus from "./WorldSourceCorpus.jsx";
import { worldFocusedMaterialWindow } from "../../lib/research/worldFocusedMaterial2029.js";
import { CANONICAL_PUBLIC_UI_COPY } from "../../lib/presentation/canonicalPresentation.js";
import { fetchCanonicalGraphEntityFindings } from "../../lib/research/entityGraphFinding.js";
import WorldMapShell2029 from "./WorldMapShell2029.jsx";
import { createCanonicalRelationOpener } from "../../lib/research/worldGraphRelationOpener2029.js";
import WorldZviApprovedFindings2029 from "./WorldZviApprovedFindings2029.jsx";
import WorldZviSourceFindings2029 from "./WorldZviSourceFindings2029.jsx";
import WorldHeichalHandoff2029 from "./WorldHeichalHandoff2029.jsx";
import { useEntryOpen } from "../../lib/returnPlace2029.js";
import { wasReturnedEntry, worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { channelUpdateOccurrenceId, sourceOccurrenceElementId, worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";
import { mergeZviFindingsIntoWorldProjection } from "../../lib/research/worldZviContentProjection2029.js";
import { universalFindingId } from "../../lib/research/universalFinding.js";
import { signedPassageAnchor } from "../../lib/research/contributorSourcePassages.js";

const TREE_RELATION_CACHE = new Map();
const WORLD_MAP_RELATION_OPENER = createCanonicalRelationOpener();
const INITIAL_PEOPLE_LIMIT = 8;
const SignedChannelPassage2029 = React.lazy(() => import("./SignedChannelPassage2029.jsx"));
const WorldChannelOccurrence2029 = React.lazy(() => import("./WorldChannelOccurrence2029.jsx"));
const ZviGroupTimeline2029 = React.lazy(() => import("./ZviGroupTimeline2029.jsx"));
const ZviMedia2029 = React.lazy(() => import("./ZviMedia2029.jsx"));
const ZviCorpusReview2029 = import.meta.env.VITE_HEICHAL_REVIEW === "true"
  ? React.lazy(() => import("./ZviCorpusReview2029.jsx")) : null;

function MaterialLink({ href, children, label }) {
  if (!href) return <span>{children}</span>;
  return href.startsWith("/")
    ? <Link to={href} aria-label={label ? `${children} ${label}` : undefined}>{children}</Link>
    : <a href={href} aria-label={label ? `${children} ${label} (חלון חדש)` : undefined} target="_blank" rel="noreferrer">{children}</a>;
}
function materialLabel(type) {
  return Object.fromEntries(WORLD_SOURCE_FILTERS)[type] || "חומר ציבורי";
}
const materialDateLabels = {
  updated: "עודכן", published: "פורסם", received: "נקלט",
  approved: "אושר לפרסום", tree: "נוסף לעץ", recorded: "נרשם",
};

function DocumentedTreeRelations({ target }) {
  const [state, setState] = useState({ loading: false, rows: null, error: false });
  const [expanded, setExpanded] = useState(false);
  const load = () => {
    if (state.loading) return;
    if (state.rows) {
      setExpanded(value => !value);
      return;
    }
    setExpanded(true);
    setState({ loading: true, rows: null, error: false });
    const request = TREE_RELATION_CACHE.get(target.nodeId) || fetchCanonicalGraphEntityFindings(target.nodeId);
    TREE_RELATION_CACHE.set(target.nodeId, request);
    request.then((findings) => {
      const rows = (Array.isArray(findings) ? findings : []).flatMap((finding) => (
        finding?.kind === "graph-relation" && finding?.identity?.relationRef?.startsWith("edge:")
          ? (finding?.projection?.relations || []).map((relation) => ({
            edgeRef: finding.identity.relationRef,
            relationType: relation.relationType || "קשר",
            from: relation.from?.label || relation.fromNodeId,
            to: relation.to?.label || relation.toNodeId,
          }))
          : []
      ));
      setState({ loading: false, rows, error: false });
    }).catch(() => {
      TREE_RELATION_CACHE.delete(target.nodeId);
      setExpanded(false);
      setState({ loading: false, rows: null, error: true });
    });
  };
  return <div className="sod29-world-tree-links">
    <button type="button" onClick={load} aria-expanded={expanded} aria-disabled={state.loading}>חיבורים מתועדים לעץ</button>
    {state.loading ? <WaitingLine as="small">פותח קשרים מתועדים…</WaitingLine> : null}
    {state.error ? <small role="status">קשרי העץ אינם זמינים כרגע. אפשר לנסות שוב באותו כפתור.</small> : null}
    {expanded && state.rows ? (state.rows.length ? <ul>{state.rows.map((relation) => <li key={relation.edgeRef}>
      {relation.from} · {relation.relationType} · {relation.to} <code dir="ltr">{relation.edgeRef}</code>
    </li>)}</ul> : <small>לא נמצאו קשרים בחלון הקשרים שנבדק; אין להסיק מכך שאין קשרים נוספים בעץ.</small>) : null}
  </div>;
}

const WorldHierarchyPreview2029 = React.lazy(() => import("./WorldHierarchyPreview2029.jsx"));

// The original comparison URLs remain bookmarks. No other source, filter,
// message or return anchor may be displaced by the interior reading.
export function isWorldInterior2029(params, hash) {
  const order = params.get("order");
  return params.get("view") === "sources" && (!hash || hash === "#world-order")
    && ["branches", "story", "lens"].includes(order)
    && !params.has("source") && (!params.has("record") || (order === "lens" && !params.has("item")))
    && [...params.keys()].every(key =>
      ["view", "order", "path", "item", "writer", "page", "record"].includes(key)
      && params.getAll(key).length === 1);
}

export default function WorldPeopleSources2029(props) {
  const { search, hash } = useLocation();
  const params = new URLSearchParams(search);
  if (params.get("read") === "message") {
    return <React.Suspense fallback={<WaitingLine data-world-return-pending>פותח את הודעת המקור…</WaitingLine>}>
      <WorldChannelOccurrence2029 sourceRef={props.focusedSourceRef} at={params.get("at")}
        focusedFinding={params.get("focusedFinding")} via={params.get("via")} />
    </React.Suspense>;
  }
  if (params.get("source") === "tzvi-opoc" && params.has("at") && hash === "#world-zvi-source-timeline") {
    return <React.Suspense fallback={<WaitingLine data-world-return-pending>פותח את הכרטיס בספריית צבי…</WaitingLine>}>
      <ZviGroupTimeline2029 />
      <Link className="sod29-action" to="/world?view=sources&source=tzvi-opoc#world-contributor-material">לכל ספריית צבי</Link>
    </React.Suspense>;
  }
  if (!props.focusedSourceRef && isWorldInterior2029(params, hash)) {
    return <React.Suspense fallback={<WaitingLine data-world-return-pending>פותח את ענפי העולם…</WaitingLine>}>
      <WorldHierarchyPreview2029 {...props} />
    </React.Suspense>;
  }
  return <WorldPeopleSourcesIndex {...props} />;
}

function WorldPeopleSourcesIndex({ index, loading = false, error = null, recentCounts = {}, focusedSourceRef = null, filterTarget }) {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const requestedPassage = params.get("passage");
  const passageAnchor = signedPassageAnchor(requestedPassage);
  const passageId = passageAnchor && location.hash === `#${passageAnchor}` ? requestedPassage : null;
  const source = params.get("source") || "";
  const corpus = WORLD_SOURCE_CORPORA.find((entry) => entry.key === source) || null;
  const selected = index?.bySlug?.[source] || null;
  const [query, setQuery] = useState(() => params.get("q") || "");
  const [filter, setFilter] = useState("all");
  const [showZviMedia, setShowZviMedia] = useEntryOpen("world:zvi-media", params.get("media") === "1");
  const [peopleLimit, setPeopleLimit] = useState(INITIAL_PEOPLE_LIMIT);
  const [itemLimit, setItemLimit] = useState(WORLD_SOURCE_ITEMS_PAGE_SIZE);
  const [material, setMaterial] = useState({ slug: null, loading: false, data: null, error: null });
  const [mapOpen, setMapOpen] = useState(false);
  const [zviMapFocus, setZviMapFocus] = useState(null);
  const [zviMapError, setZviMapError] = useState(false);
  const focusedCard = useRef(null);
  const appliedFocus = useRef(null);
  const mapArea = useRef(null);

  useEffect(() => { setQuery(params.get("q") || ""); }, [params]);
  const chooseSource = (slug) => {
    const next = new URLSearchParams(location.search);
    next.set("view", "sources");
    if (slug) next.set("source", slug); else next.delete("source");
    next.delete("subjectSource");
    next.delete("sourceRef");
    next.delete("passage");
    navigate(`${location.pathname}?${next.toString()}#world-source-selection`);
  };

  useEffect(() => {
    let alive = true;
    if (!selected) {
      setMaterial({ slug: null, loading: false, data: null, error: null });
      return () => { alive = false; };
    }
    setMaterial({ slug: selected.slug, sourceRef: focusedSourceRef, loading: true, data: null, error: null });
    fetchWorldContributorPublicMaterial(selected, { sourceRef: focusedSourceRef, onSourcesReady: (data) => {
      if (alive) setMaterial({ slug: selected.slug, sourceRef: focusedSourceRef, loading: false, data, error: null });
    } })
      .then((data) => {
        if (alive) setMaterial({ slug: selected.slug, sourceRef: focusedSourceRef, loading: false, data, error: null });
      })
      .catch((readError) => {
        if (alive) setMaterial((previous) => ({ slug: selected.slug, sourceRef: focusedSourceRef, loading: false,
          data: previous.slug === selected.slug && previous.data
            ? { ...previous.data, researchLoading: false, publicationsLoading: false, partial: true }
            : null, error: readError }));
      });
    return () => { alive = false; };
  }, [selected, focusedSourceRef]);

  useEffect(() => {
    setPeopleLimit(INITIAL_PEOPLE_LIMIT);
    setItemLimit(WORLD_SOURCE_ITEMS_PAGE_SIZE);
  }, [query, filter, source]);

  useEffect(() => {
    setMapOpen(false);
    setZviMapFocus(null);
    setZviMapError(false);
  }, [source, focusedSourceRef]);

  const selectedMaterial = material.slug === selected?.slug && material.sourceRef === focusedSourceRef
    ? material
    : { slug: selected?.slug || null, loading: Boolean(selected), data: null, error: null };
  const publicContent = selectedMaterial.data?.contentProjection || null;
  // A focus changes only the map's visible window. The complete base DTO and
  // the existing catalog stay intact; no relation is manufactured.
  const focusedZviMap = useMemo(() => {
    if (!zviMapFocus || !selected || !publicContent) return null;
    const sourceRow = (publicContent.sources || []).find((row) => row.sourceRef === zviMapFocus.sourceRef);
    if (!sourceRow) return { unavailable: true };
    let merged;
    try {
      merged = mergeZviFindingsIntoWorldProjection(publicContent, [zviMapFocus.page], { complete: false });
    } catch {
      return { unavailable: true };
    }
    const existing = new Map((merged.findings || []).filter((finding) => (
      finding.sourceRefs.includes(zviMapFocus.sourceRef)
    )).map((finding) => [finding.findingRef, finding]));
    const unique = new Set();
    const rows = (zviMapFocus.page.rows || []).filter((row) => {
      const id = String(row?.id || "");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return false;
      const expectedRef = universalFindingId({ kind: "research-object",
        sourceIdentity: { researchObjectId: id }, subjectKey: id });
      const expectedHref = `/world?${new URLSearchParams({ finding: id })}`;
      if (row.sourceRef !== zviMapFocus.sourceRef || row.findingRef !== expectedRef || row.href !== expectedHref
        || !["approved", "canonical"].includes(row.publicationState)
        || !existing.has(expectedRef) || unique.has(expectedRef)) return false;
      unique.add(row.findingRef);
      return true;
    });
    if (!rows.length) return { unavailable: true };
    const offset = Math.min(zviMapFocus.offset, Math.floor((rows.length - 1) / 6) * 6);
    const visible = rows.slice(offset, offset + 6);
    const visibleRefs = new Set(visible.map((row) => row.findingRef));
    const projection = {
      ...merged,
      sources: [sourceRow],
      occurrences: (merged.occurrences || []).filter((row) => row.sourceRef === zviMapFocus.sourceRef),
      findings: visible.map((row) => existing.get(row.findingRef)),
      treeRelations: (merged.treeRelations || []).filter((row) => visibleRefs.has(row.findingRef)),
      coverage: { ...merged.coverage, sources: { available: false, total: null }, findings: { available: false, total: null } },
      metrics: { ...merged.metrics, corpusSources: null, findings: null },
    };
    return { projection, offset, count: visible.length, total: rows.length,
      pageHasMore: zviMapFocus.page.hasMore,
      labels: Object.fromEntries(visible.map((row) => [row.findingRef, row.title || "ממצא מחקר"])) };
  }, [publicContent, selected?.slug, zviMapFocus]);

  const showZviSourceOnMap = ({ sourceRef, page }) => {
    if (!selected || !publicContent?.sources?.some((row) => row.sourceRef === sourceRef)) {
      setZviMapError(true);
      return;
    }
    setZviMapError(false);
    setMapOpen(true);
    setZviMapFocus({ sourceRef, page, offset: 0 });
    requestAnimationFrame(() => {
      mapArea.current?.focus({ preventScroll: true });
      mapArea.current?.scrollIntoView({ block: "start", behavior: "auto" });
    });
  };
  const sourceByRef = useMemo(() => new Map((publicContent?.sources || []).map((row) => [row.sourceRef, row])), [publicContent]);
  const occurrenceBySourceRef = useMemo(() => {
    const rows = new Map();
    for (const occurrence of publicContent?.occurrences || []) {
      const existing = rows.get(occurrence.sourceRef) || [];
      existing.push(occurrence);
      rows.set(occurrence.sourceRef, existing);
    }
    return rows;
  }, [publicContent]);
  const treeTargetsBySourceRef = useMemo(() => {
    const rows = new Map();
    for (const target of selectedMaterial.data?.treeFindingTargets || []) {
      for (const sourceRef of target.sourceRefs || []) {
        const targets = rows.get(sourceRef) || [];
        targets.push(target);
        rows.set(sourceRef, targets);
      }
    }
    return rows;
  }, [selectedMaterial.data]);
  const filtered = filterWorldPeopleAndSources({
    people: index?.people || [],
    items: selectedMaterial.data?.items || [],
  }, { query, filter });
  const shownPeople = filtered.people.slice(0, peopleLimit);
  const showTzviLibrary = Boolean(index?.bySlug?.["tzvi-opoc"]) && !shownPeople.some((person) => person.slug === "tzvi-opoc");
  const nonTopics = filtered.items.filter((row) => row.type !== "topics");
  const topics = filtered.items.filter((row) => row.type === "topics");
  const orderedItems = [...nonTopics, ...topics];
  const materialWindow = worldFocusedMaterialWindow(orderedItems, {
    limit: itemLimit, sourceRef: focusedSourceRef, availableItems: selectedMaterial.data?.items || [],
  });
  const shownItems = materialWindow.rows;
  const writerHref = selected ? `${selected.href}?${new URLSearchParams({
    returnTo: `${location.pathname}${location.search}${location.hash}`,
  })}` : null;

  useEffect(() => {
    const key = `${source}:${focusedSourceRef || ""}`;
    if (!focusedSourceRef) { appliedFocus.current = null; return; }
    if (source === "tzvi-opoc" && (selectedMaterial.loading || selectedMaterial.data?.researchLoading || selectedMaterial.data?.publicationsLoading)) return;
    if (!materialWindow.focusedItem || !focusedCard.current || appliedFocus.current === key || wasReturnedEntry()) return;
    const returnAction = location.hash.startsWith("#world-heichal-") ? document.getElementById(location.hash.slice(1)) : null;
    const target = returnAction && focusedCard.current.contains(returnAction) ? returnAction : focusedCard.current;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center", behavior: "auto" });
    appliedFocus.current = key;
  }, [source, focusedSourceRef, materialWindow.focusedItem, selectedMaterial.loading, selectedMaterial.data?.researchLoading, selectedMaterial.data?.publicationsLoading, location.hash]);

  const peopleDirectory = <>
    <section className="sod29-world-source-homes" aria-label="ספריות ומקורות בולטים">
      <header><h2>ספריות מקורות</h2></header>
      <div className="sod29-world-source-home-grid">
        {showTzviLibrary ? <article>
          <span>ספריית מקורות</span><strong>{index.bySlug["tzvi-opoc"].displayName}</strong>
          <div className="sod29-actions"><Link to="/world?source=tzvi-opoc#world-contributor-material">כל דברי המקור של צבי ←</Link></div>
        </article> : null}
        {WORLD_SOURCE_CORPORA.map((spec) => <button type="button" key={spec.key} aria-expanded={corpus?.key === spec.key}
          aria-controls={corpus?.key === spec.key ? `world-corpus-${spec.key}` : undefined} onClick={() => chooseSource(corpus?.key === spec.key ? "" : spec.key)}>
          <span>ספריית מקורות</span><strong>{spec.label}</strong><small>לקרוא את החומר הציבורי ←</small>
        </button>)}
      </div>
    </section>
    <section className="sod29-world-source-homes" id="world-public-writers" aria-label="כל האנשים הציבוריים בעולם">
      {filter === "all" || filter === "people" ? <header><h2>חוקרים וכותבים</h2></header> : null}
      <WorldFilterGroup2029 target={filterTarget} label="סוג הרשומה בספרייה">
        <label>סוג חומר <select value={filter} onChange={(event) => setFilter(event.target.value)}>
          {WORLD_SOURCE_FILTERS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
      </WorldFilterGroup2029>
      {loading ? <WaitingLine>פותח את האינדקס הציבורי…</WaitingLine> : null}
      {error ? <p role="status">האינדקס הציבורי אינו זמין כרגע.</p> : null}
      {!loading && !error && (filter === "all" || filter === "people") ? <>
        <p className="sod29-world-source-count">מוצגים {shownPeople.length} מתוך {filtered.people.length} אנשים ציבוריים</p>
        <div className="sod29-world-source-home-grid">
          {shownPeople.map((person) => <article key={person.slug} className={selected?.slug === person.slug ? "is-selected" : ""}>
            <span>{person.slug === "tzvi-opoc" ? "מקור בולט" : person.role}</span>
            <strong>{person.displayName}</strong>
            <ContentCardDate2029 label="עודכן" value={person.updatedAt} />
            <div className="sod29-actions">
              <button type="button" aria-pressed={selected?.slug === person.slug} onClick={() => chooseSource(person.slug)} aria-label={`החומר בעולם של ${person.displayName}`}>החומר בעולם</button>
              <Link to={person.href}>{CANONICAL_PUBLIC_UI_COPY.action.writer}</Link>
            </div>
            {person.code ? <details><summary>פרטי הכותב</summary>
              <small>מספר כתב · {person.code}</small>
            </details> : null}
          </article>)}
        </div>
        {shownPeople.length < filtered.people.length ? <button className="sod29-action" type="button"
          onClick={() => setPeopleLimit((value) => value + WORLD_PEOPLE_PAGE_SIZE)}>עוד דפי כותבים ({filtered.people.length - shownPeople.length})</button> : null}
        <details><summary>סדר והיקף הרשימה</summary>
          <p>הדפים הציבוריים מוצגים לפי מועד העדכון, מהחדש לישן. האינדקס פתוח לדפי כתבים ציבוריים.</p>
        </details>
      </> : null}
    </section>

  </>;

  return <div className="sod29-world-people-sources" id="world-source-selection">
    {passageId ? <React.Suspense fallback={<WaitingLine data-world-return-pending>פותח את העדכון המקורי…</WaitingLine>}>
      <SignedChannelPassage2029 id={passageId} />
    </React.Suspense> : null}
    {corpus ? <WorldSourceCorpus spec={corpus} recentCount={recentCounts?.[corpus.authorLabel] ?? null} /> : null}

    {source && focusedSourceRef && !selected && !corpus && !loading && !error
      ? <p role="status">המקור שבקישור אינו זמין בתצוגה הציבורית.</p> : null}

    {selected ? <section className="sod29-section sod29-world-selected-source" id="world-contributor-material" data-world-return-pending={selectedMaterial.loading || undefined} aria-label={`החומר הציבורי של ${selected.displayName}`}>
      <header className="sod29-section-head"><h2>{selected.displayName}</h2>
        <Link className="sod29-action" to={writerHref}>{CANONICAL_PUBLIC_UI_COPY.action.writer}</Link></header>
      {focusedSourceRef ? <button className="sod29-action" type="button" onClick={() => chooseSource(selected.slug)}>לכל מקורות החוקר</button> : null}
      {selected.slug === "tzvi-opoc" && !focusedSourceRef ? <>
        <React.Suspense fallback={<WaitingLine>פותח את רצף ההודעות…</WaitingLine>}><ZviGroupTimeline2029 /></React.Suspense>
        <WorldZviApprovedFindings2029 />
        <details className="sod29-section" id="zvi-corpus-media" open={showZviMedia} onToggle={event => { if (showZviMedia !== event.currentTarget.open) setShowZviMedia(event.currentTarget.open); }}>
          <summary>מדיה והופעות מקור</summary>
          {showZviMedia && selectedMaterial.data ? <React.Suspense fallback={<WaitingLine>פותח את המדיה…</WaitingLine>}>
            <ZviMedia2029 items={selectedMaterial.data.items} />
          </React.Suspense> : null}
        </details>
        {ZviCorpusReview2029 ? <React.Suspense fallback={<WaitingLine>פותח את סקירת המקורות…</WaitingLine>}><ZviCorpusReview2029 /></React.Suspense> : null}
      </> : null}
      {selectedMaterial.loading ? <WaitingLine>פותח כתבים, מקורות, צפנים ונושאים…</WaitingLine> : null}
      {selectedMaterial.data?.researchLoading || selectedMaterial.data?.publicationsLoading
        ? <WaitingLine>המקורות זמינים. קורא את יתר החומר ואת הקשרים לעץ…</WaitingLine> : null}
      {selectedMaterial.error ? <p role="status">חלק מהחומר אינו זמין כרגע. אפשר לרענן את העמוד כדי לקרוא שוב את המקור שבקישור.</p> : null}
      {zviMapError && !publicContent ? <p role="status">לא ניתן להציג את המקור בחלון המפה הנוכחי. החומר נשאר במקור.</p> : null}
      {selectedMaterial.data?.partial && !selectedMaterial.data?.researchLoading ? <p role="status">חלק מן הקוראים לא השלימו טעינה; נתון חסר מוצג כ״אין נתון״.</p> : null}
      {selectedMaterial.data ? <>
        {materialWindow.focusState === "filtered_out" ? <p role="status">המקור שבקישור מוסתר במסנן הנוכחי.</p> : null}
        {materialWindow.focusState === "unavailable" && !params.has("at") ? <p role="status">{selectedMaterial.data.partial
          ? "לא ניתן לאמת את המקור שבקישור מתוך המידע שנטען."
          : "המקור שבקישור אינו זמין בתצוגה הציבורית."}</p> : null}
        <p className="sod29-world-source-count">{selectedMaterial.data.researchLoading
          ? `מוצגים ${shownItems.length} פריטים · החומר עדיין נטען`
          : `מוצגים ${shownItems.length} מתוך ${orderedItems.length} פריטים במסנן · ${selectedMaterial.data.total} פריטים ציבוריים נגישים בסך הכול`}</p>
        {!selectedMaterial.loading && !selectedMaterial.data.researchLoading
          && !selectedMaterial.data.publicationsLoading && !selectedMaterial.data.partial && !orderedItems.length
          ? <p role="status">אין חומר ציבורי במסנן הזה.</p> : null}
        <div className="sod29-world-public-material-grid">
          {shownItems.map((row) => <article key={row.sourceRef} data-source-ref={row.sourceRef}
            ref={focusedSourceRef === row.sourceRef ? focusedCard : null}
            tabIndex={focusedSourceRef === row.sourceRef ? -1 : undefined}
            id={sourceOccurrenceElementId(row.sourceRef) || undefined} data-world-return-anchor={Boolean(sourceOccurrenceElementId(row.sourceRef)) || undefined}>
            <div><span>{row.label || materialLabel(row.type)}</span></div>
            <ContentCardDate2029 label={materialDateLabels[row.dateKind] || "נרשם"} value={row.date} />
            {row.mediaUrl ? row.mediaKind === "video"
              ? <video controls playsInline preload="none" src={row.mediaUrl} poster={row.posterUrl || undefined}
                  aria-label={row.title} style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "contain", display: "block" }} />
              : <img loading="lazy" src={row.mediaUrl} alt={row.title || "תמונת המקור"} style={selected.slug === "tzvi-opoc"
                  ? { width: "100%", aspectRatio: "4 / 3", objectFit: "contain", display: "block" } : undefined} /> : null}
            <h3>{row.title}</h3>
            {row.summary ? <p>{row.summary}</p> : null}
            {row.number != null ? <strong className="sod29-world-material-number">{row.number}</strong> : null}
            <MaterialLink href={sourceByRef.get(row.sourceRef)?.sourceHref || row.href} label={row.title}>{(sourceByRef.get(row.sourceRef)?.sourceHref || row.href) ? `${CANONICAL_PUBLIC_UI_COPY.action.source} ←` : "אין קישור ציבורי מאומת"}</MaterialLink>
            {focusedSourceRef === row.sourceRef ? <WorldHeichalHandoff2029 id={row.sourceRef}
              type="source" label={row.title} sourceRef={row.sourceRef} /> : null}
            <details open={import.meta.env.VITE_WORLD_DRAFTS_REVIEW === "true" || undefined}><summary>פרטי המקור</summary>
              <code dir="ltr">{row.sourceRef}</code>
              {occurrenceBySourceRef.get(row.sourceRef)?.length > 1 ? <p>{occurrenceBySourceRef.get(row.sourceRef).length} הופעות מדויקות של אותו מקור.</p> : null}
              {row.meta?.sourceRecordCount > 1 ? <p>{row.meta.sourceRecordCount} רשומות של אותו מקור.</p> : null}
            </details>
            {row.type === "sources" && selected.slug === "tzvi-opoc" && channelUpdateOccurrenceId(row.sourceRef)
              ? <Link to={worldChannelOccurrenceHref(row.sourceRef, { via: "zvi" })}
                state={worldReturnLinkState(location.pathname + location.search + location.hash)}>לקריאה בהודעה המדויקת</Link> : null}
            <WorldZviSourceFindings2029
              sourceRef={row.sourceRef} returnTo={`${location.pathname}${location.search}${location.hash}`}
              scope={selected.slug === "tzvi-opoc" && channelUpdateOccurrenceId(row.sourceRef) ? "zvi" : "all"}
              onShowMap={channelUpdateOccurrenceId(row.sourceRef) ? showZviSourceOnMap : undefined} />
            {(treeTargetsBySourceRef.get(row.sourceRef) || []).map((target) => <DocumentedTreeRelations key={target.findingRef + ":" + target.nodeId} target={target} />)}
          </article>)}
        </div>
        {materialWindow.hasMore ? <button className="sod29-action" type="button"
          onClick={() => setItemLimit((value) => value + WORLD_SOURCE_ITEMS_PAGE_SIZE)}>עוד פריטים מהמקור</button> : null}
        {!selectedMaterial.data.researchLoading ? <details><summary>כיסוי המקורות</summary>
          {publicContent?.coverage?.sources?.available ? <p className="sod29-muted">
            {publicContent.metrics.corpusSources} מקורות נפרדים · {publicContent.metrics.occurrences} הופעות מדויקות. כל מקור נספר פעם אחת.
          </p> : <p className="sod29-muted">ספירת המקורות אינה זמינה כרגע.</p>}
        </details> : null}
        {publicContent ? <details open={mapOpen} onToggle={(event) => setMapOpen(event.currentTarget.open)}>
          <summary>מפת הקשרים של החומר</summary>
          {mapOpen ? <div ref={mapArea} tabIndex={-1}>
            {zviMapError || focusedZviMap?.unavailable ? <p role="status">לא ניתן להציג את המקור בחלון המפה הנוכחי. החומר נשאר במקור.</p> : null}
            {focusedZviMap?.projection ? <section aria-label="חלון מקור במפת העולם">
              <p role="status">מוצגים {focusedZviMap.offset + 1}–{focusedZviMap.offset + focusedZviMap.count} מתוך {focusedZviMap.total} ממצאים בטעינה הנוכחית. הכיסוי חלקי.</p>
              {focusedZviMap.pageHasMore ? <p>אפשר לחזור למקור ולטעון בו ממצאים נוספים.</p> : null}
              <div className="sod29-actions">
                <button className="sod29-action" type="button" disabled={focusedZviMap.offset === 0}
                  onClick={() => setZviMapFocus((current) => ({ ...current, offset: Math.max(0, current.offset - 6) }))}>קודמים במפה</button>
                <button className="sod29-action" type="button" disabled={focusedZviMap.offset + focusedZviMap.count >= focusedZviMap.total}
                  onClick={() => setZviMapFocus((current) => ({ ...current, offset: current.offset + 6 }))}>הבאים במפה</button>
                <button className="sod29-action" type="button" onClick={() => { setZviMapFocus(null); setZviMapError(false); }}>חזרה למפה הכללית</button>
              </div>
            </section> : null}
            <WorldMapShell2029
              key={focusedZviMap?.projection ? `${zviMapFocus.sourceRef}:${focusedZviMap.offset}` : "overview"}
              projection={focusedZviMap?.projection || publicContent}
              window={focusedZviMap?.projection ? { sources: 1, occurrencesPerSource: 2, findingsPerSource: 6 } : undefined}
              humanReadable
              findingLabelsByRef={focusedZviMap?.labels || {}}
              relationTargets={selectedMaterial.data.treeFindingTargets || []}
              openRelations={WORLD_MAP_RELATION_OPENER}
            />
          </div> : null}
        </details> : null}
      </> : null}
    </section> : null}
    {peopleDirectory}
  </div>;
}
