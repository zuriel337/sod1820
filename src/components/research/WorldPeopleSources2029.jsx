import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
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
import { channelUpdateOccurrenceId, worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";
import { mergeZviFindingsIntoWorldProjection } from "../../lib/research/worldZviContentProjection2029.js";
import { universalFindingId } from "../../lib/research/universalFinding.js";
import { signedPassageAnchor } from "../../lib/research/contributorSourcePassages.js";

const TREE_RELATION_CACHE = new Map();
const WORLD_MAP_RELATION_OPENER = createCanonicalRelationOpener();
const SignedChannelPassage2029 = React.lazy(() => import("./SignedChannelPassage2029.jsx"));
const WorldChannelOccurrence2029 = React.lazy(() => import("./WorldChannelOccurrence2029.jsx"));
const ZviGroupTimeline2029 = React.lazy(() => import("./ZviGroupTimeline2029.jsx"));
const ZviMedia2029 = React.lazy(() => import("./ZviMedia2029.jsx"));
const ZviCorpusReview2029 = import.meta.env.VITE_HEICHAL_REVIEW === "true"
  ? React.lazy(() => import("./ZviCorpusReview2029.jsx")) : null;

function MaterialLink({ href, children }) {
  if (!href) return <span>{children}</span>;
  return href.startsWith("/")
    ? <Link to={href}>{children}</Link>
    : <a href={href} target="_blank" rel="noreferrer">{children}</a>;
}
function materialLabel(type) {
  return Object.fromEntries(WORLD_SOURCE_FILTERS)[type] || "חומר ציבורי";
}
function materialDatePrefix(row) {
  if (row?.dateKind === "updated") return "עודכן · ";
  if (row?.dateKind === "published") return "פורסם · ";
  return "";
}

function DocumentedTreeRelations({ target }) {
  const [state, setState] = useState({ loading: false, rows: null, error: false });
  const load = () => {
    if (state.loading || state.rows) return;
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
      setState({ loading: false, rows: null, error: true });
    });
  };
  return <div className="sod29-world-tree-links">
    <button type="button" onClick={load}>חיבורים מתועדים לעץ</button>
    {state.loading ? <small role="status">פותח קשרים מתועדים…</small> : null}
    {state.error ? <small role="status">קשרי העץ אינם זמינים כרגע.</small> : null}
    {state.rows ? (state.rows.length ? <ul>{state.rows.map((relation) => <li key={relation.edgeRef}>
      {relation.from} · {relation.relationType} · {relation.to} <code dir="ltr">{relation.edgeRef}</code>
    </li>)}</ul> : <small>לא נמצאו קשרים בחלון הקשרים שנבדק; אין להסיק מכך שאין קשרים נוספים בעץ.</small>) : null}
  </div>;
}

export default function WorldPeopleSources2029(props) {
  const { search, hash } = useLocation();
  const params = new URLSearchParams(search);
  if (params.get("read") === "message") {
    return <React.Suspense fallback={<p role="status">פותח את הודעת המקור…</p>}>
      <WorldChannelOccurrence2029 sourceRef={props.focusedSourceRef} at={params.get("at")}
        focusedFinding={params.get("focusedFinding")} via={params.get("via")} />
    </React.Suspense>;
  }
  if (params.get("source") === "tzvi-opoc" && params.has("at") && hash === "#world-zvi-source-timeline") {
    return <React.Suspense fallback={<p role="status">פותח את הכרטיס בספריית צבי…</p>}>
      <ZviGroupTimeline2029 />
      <Link className="sod29-action" to="/world?view=sources&source=tzvi-opoc#world-contributor-material">לכל ספריית צבי</Link>
    </React.Suspense>;
  }
  return <WorldPeopleSourcesIndex {...props} />;
}

function WorldPeopleSourcesIndex({ index, loading = false, error = null, recentCounts = {}, focusedSourceRef = null }) {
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
  const [showZviMedia, setShowZviMedia] = useState(() => params.get("media") === "1");
  const [peopleLimit, setPeopleLimit] = useState(WORLD_PEOPLE_PAGE_SIZE);
  const [itemLimit, setItemLimit] = useState(WORLD_SOURCE_ITEMS_PAGE_SIZE);
  const [material, setMaterial] = useState({ slug: null, loading: false, data: null, error: null });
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
    setMaterial({ slug: selected.slug, loading: true, data: null, error: null });
    fetchWorldContributorPublicMaterial(selected, { onSourcesReady: (data) => {
      if (alive) setMaterial({ slug: selected.slug, loading: false, data, error: null });
    } })
      .then((data) => {
        if (alive) setMaterial({ slug: selected.slug, loading: false, data, error: null });
      })
      .catch((readError) => {
        if (alive) setMaterial((previous) => ({ slug: selected.slug, loading: false,
          data: previous.slug === selected.slug && previous.data
            ? { ...previous.data, researchLoading: false, publicationsLoading: false, partial: true }
            : null, error: readError }));
      });
    return () => { alive = false; };
  }, [selected]);

  useEffect(() => {
    setPeopleLimit(WORLD_PEOPLE_PAGE_SIZE);
    setItemLimit(WORLD_SOURCE_ITEMS_PAGE_SIZE);
  }, [query, filter, source]);

  useEffect(() => {
    setZviMapFocus(null);
    setZviMapError(false);
  }, [source]);

  const selectedMaterial = material.slug === selected?.slug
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
    if (!materialWindow.focusedItem || !focusedCard.current || appliedFocus.current === key) return;
    focusedCard.current.focus({ preventScroll: true });
    focusedCard.current.scrollIntoView({ block: "center", behavior: "auto" });
    appliedFocus.current = key;
  }, [source, focusedSourceRef, materialWindow.focusedItem, selectedMaterial.loading, selectedMaterial.data?.researchLoading, selectedMaterial.data?.publicationsLoading]);

  return <div className="sod29-world-people-sources" id="world-source-selection">
    {passageId ? <SignedChannelPassage2029 id={passageId} /> : null}
    <section className="sod29-world-source-homes" aria-label="כל האנשים הציבוריים בעולם">
      <header><div className="sod29-kicker">דפי כותבים שהתעדכנו לאחרונה</div><h2>העדכניים ביותר תחילה</h2>
        <p>מוצגים תחילה עד 20 דפים ציבוריים לפי מועד העדכון. רשומות פרטיות, נעולות או בבנייה אינן נכנסות לאינדקס.</p></header>
      <div className="sod29-world-source-controls">
        <div role="group" aria-label="סינון אנשים ומקורות">
          {WORLD_SOURCE_FILTERS.map(([key, label]) => <button type="button" key={key} aria-pressed={filter === key}
            onClick={() => setFilter(key)}>{label}</button>)}
        </div>
      </div>
      {loading ? <p role="status">פותח את האינדקס הציבורי…</p> : null}
      {error ? <p role="status">האינדקס הציבורי אינו זמין כרגע.</p> : null}
      {!loading && !error && (filter === "all" || filter === "people") ? <>
        <p className="sod29-world-source-count">מוצגים {shownPeople.length} מתוך {filtered.people.length} אנשים ציבוריים</p>
        <div className="sod29-world-source-home-grid">
          {shownPeople.map((person) => <article key={person.slug} className={selected?.slug === person.slug ? "is-selected" : ""}>
            <span>{person.slug === "tzvi-opoc" ? "מקור בולט" : person.role}</span>
            <strong>{person.displayName}</strong>
            {person.code ? <small>מספר כתב · {person.code}</small> : null}
            <small>{person.updatedAt ? <>עודכן · <time dateTime={person.updatedAt}>{bilingualDateLabel(person.updatedAt)}</time></> : "תאריך עדכון לא צוין"}</small>
            <div className="sod29-actions">
              <button type="button" aria-pressed={selected?.slug === person.slug} onClick={() => chooseSource(person.slug)}>החומר בעולם</button>
              <Link to={person.href}>{CANONICAL_PUBLIC_UI_COPY.action.writer}</Link>
            </div>
          </article>)}
        </div>
        {shownPeople.length < filtered.people.length ? <button className="sod29-action" type="button"
          onClick={() => setPeopleLimit((value) => value + WORLD_PEOPLE_PAGE_SIZE)}>לכל דפי הכותבים ({filtered.people.length - shownPeople.length} נוספים)</button> : null}
      </> : null}
    </section>

    <section className="sod29-world-source-homes" aria-label="ספריות ומקורות בולטים">
      <header><div className="sod29-kicker">ספריות בולטות</div><h2>מקורות שאפשר לקרוא כסדרה</h2>
        <p>סוד החשמל וצבי נשארים כניסות בולטות, אך אינם מוצגים כאילו הם כל העולם.</p></header>
      <div className="sod29-world-source-home-grid">
        {WORLD_SOURCE_CORPORA.map((spec) => <button type="button" key={spec.key} aria-expanded={corpus?.key === spec.key}
          aria-controls={`world-corpus-${spec.key}`} onClick={() => chooseSource(corpus?.key === spec.key ? "" : spec.key)}>
          <span>ספריית מקורות</span><strong>{spec.label}</strong><small>לקרוא את החומר הציבורי ←</small>
        </button>)}
      </div>
    </section>

    {corpus ? <WorldSourceCorpus spec={corpus} recentCount={recentCounts?.[corpus.authorLabel] ?? null} /> : null}

    {source && focusedSourceRef && !selected && !corpus && !loading && !error
      ? <p role="status">המקור שבקישור אינו זמין בתצוגה הציבורית.</p> : null}

    {selected ? <section className="sod29-section sod29-world-selected-source" aria-label={`החומר הציבורי של ${selected.displayName}`}>
      <header className="sod29-section-head"><div><div className="sod29-kicker">החומר הציבורי שנבחר</div>
        <h2>{selected.displayName}</h2><p>הקטלוג נטען רק לאחר הבחירה. ממצא מחקר נשאר מחובר ל־source_ref שלו ואינו נספר כמקור נוסף.</p></div>
        <Link className="sod29-action" to={writerHref}>{CANONICAL_PUBLIC_UI_COPY.action.writer}</Link></header>
      {selected.slug === "tzvi-opoc" ? <>
        <React.Suspense fallback={null}><ZviGroupTimeline2029 /></React.Suspense>
        <WorldZviApprovedFindings2029 />
        <details className="sod29-section" id="zvi-corpus-media" open={showZviMedia} onToggle={event => setShowZviMedia(event.currentTarget.open)}>
          <summary>מדיה והופעות מקור</summary>
          {showZviMedia && selectedMaterial.data ? <React.Suspense fallback={<p role="status">פותח את המדיה…</p>}>
            <ZviMedia2029 items={selectedMaterial.data.items} />
          </React.Suspense> : null}
        </details>
        {ZviCorpusReview2029 ? <React.Suspense fallback={null}><ZviCorpusReview2029 /></React.Suspense> : null}
      </> : null}
      {selectedMaterial.loading ? <p role="status">פותח כתבים, מקורות, צפנים ונושאים…</p> : null}
      {selectedMaterial.data?.researchLoading ? <p role="status">המקורות מוכנים; שאר החומר והקשרים לעץ עדיין נטענים…</p> : null}
      {selectedMaterial.error ? <div role="status"><strong>חלק מהחומר אינו זמין כרגע.</strong><p>לא מוצג 0 במקום נתון שלא התקבל.</p></div> : null}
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
        {!selectedMaterial.data.researchLoading && publicContent?.coverage?.sources?.available ? <p className="sod29-muted">
          {publicContent.metrics.corpusSources} זהויות מקור נפרדות · {publicContent.metrics.occurrences} הופעות מדויקות.
          ממצא, נושא או אשכול אינם נספרים כמקור נוסף.
        </p> : !selectedMaterial.data.researchLoading ? <p className="sod29-muted">זהויות המקור אינן זמינות כרגע; לא מוצג מספר חלופי.</p> : null}
        {!selectedMaterial.loading && !selectedMaterial.data.researchLoading
          && !selectedMaterial.data.publicationsLoading && !selectedMaterial.data.partial && !orderedItems.length
          ? <p role="status">אין חומר ציבורי במסנן הזה.</p> : null}
        <div className="sod29-world-public-material-grid">
          {shownItems.map((row) => <article key={row.sourceRef} data-source-ref={row.sourceRef}
            ref={focusedSourceRef === row.sourceRef ? focusedCard : null}
            tabIndex={focusedSourceRef === row.sourceRef ? -1 : undefined}
            id={focusedSourceRef === row.sourceRef ? `source-occurrence-${row.sourceRef.split(":").pop()}` : undefined}>
            <div><span>{row.label || materialLabel(row.type)}</span>{row.date ? <time dateTime={row.date}>{materialDatePrefix(row)}{bilingualDateLabel(row.date)}</time> : <time>אין נתון</time>}</div>
            {row.mediaUrl ? row.mediaKind === "video"
              ? <video controls playsInline preload="none" src={row.mediaUrl} poster={row.posterUrl || undefined}
                  aria-label={row.title} style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "contain", display: "block" }} />
              : <img loading="lazy" src={row.mediaUrl} alt="" style={selected.slug === "tzvi-opoc"
                  ? { width: "100%", aspectRatio: "4 / 3", objectFit: "contain", display: "block" } : undefined} /> : null}
            <h3>{row.title}</h3>
            {row.summary ? <p>{row.summary}</p> : null}
            {row.number != null ? <strong className="sod29-world-material-number">{row.number}</strong> : null}
            {selected.slug === "tzvi-opoc"
              ? <details><summary>פרטי המקור</summary><code dir="ltr">{row.sourceRef}</code></details>
              : <code dir="ltr">{row.sourceRef}</code>}
            {occurrenceBySourceRef.get(row.sourceRef)?.length > 1 ? <small>{occurrenceBySourceRef.get(row.sourceRef).length} הופעות מדויקות של אותה זהות מקור.</small> : null}
            {row.meta?.sourceRecordCount > 1 ? <small>{row.meta.sourceRecordCount} רשומות מקור נשמרו ללא כפילות מקור.</small> : null}
            <MaterialLink href={sourceByRef.get(row.sourceRef)?.sourceHref || row.href}>{(sourceByRef.get(row.sourceRef)?.sourceHref || row.href) ? `${CANONICAL_PUBLIC_UI_COPY.action.source} ←` : "אין קישור ציבורי מאומת"}</MaterialLink>
            {row.type === "sources" && selected.slug === "tzvi-opoc" && channelUpdateOccurrenceId(row.sourceRef)
              ? <Link to={worldChannelOccurrenceHref(row.sourceRef, { via: "zvi" })}>לקריאה בהודעה המדויקת</Link> : null}
            <WorldZviSourceFindings2029
              sourceRef={row.sourceRef} returnTo={`${location.pathname}${location.search}${location.hash}`}
              scope={selected.slug === "tzvi-opoc" && channelUpdateOccurrenceId(row.sourceRef) ? "zvi" : "all"}
              onShowMap={channelUpdateOccurrenceId(row.sourceRef) ? showZviSourceOnMap : undefined} />
            {(treeTargetsBySourceRef.get(row.sourceRef) || []).map((target) => <DocumentedTreeRelations key={target.findingRef} target={target} />)}
          </article>)}
        </div>
        {materialWindow.hasMore ? <button className="sod29-action" type="button"
          onClick={() => setItemLimit((value) => value + WORLD_SOURCE_ITEMS_PAGE_SIZE)}>עוד</button> : null}
        {publicContent ? <div ref={mapArea} tabIndex={-1}>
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
      </> : null}
    </section> : null}
  </div>;
}
