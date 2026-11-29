// Preview composition only. The published World source stays byte-for-byte intact on disk.
export const WORLD_SOURCE_SHA = 'b7e8c5ba821014a564d208f9d744e8e13e150fa3';

function replaceOnce(source, before, after) {
  const start = source.indexOf(before);
  if (start < 0 || source.indexOf(before, start + before.length) >= 0) {
    throw new Error('World review integration point changed: ' + before.slice(0, 100));
  }
  return source.slice(0, start) + after + source.slice(start + before.length);
}

export function worldReviewOverlay({composeWorld = true, usePublicRoutes = false} = {}) {
  return {
    name: 'atlas337-world-composition',
    enforce: 'pre',
    transform(source, file) {
      if (usePublicRoutes && file.endsWith('/src/App2029.jsx')) {
        return `import { AtlasAdmin, AtlasPreviewFrame, AtlasRootEntry, isAtlasPrivateRoute } from '../review/atlas337/previewFrame.jsx';
const AtlasWorld = React.lazy(() => import('../review/atlas337/CleanAtlas.jsx'));
const AtlasHeichal = React.lazy(() => import('../review/atlas337/Heichal.jsx'));
const AtlasInventory = React.lazy(() => import('../review/atlas337/World.jsx'));
` + replaceOnce(source,
          '  const continuation = PUBLIC_READING_RELEASE ? publicReadingContinuation(location.pathname, location.search, location.hash) : null;',
          '  if (isAtlasPrivateRoute(location.pathname)) return children;\n  const continuation = PUBLIC_READING_RELEASE ? publicReadingContinuation(location.pathname, location.search, location.hash) : null;')
          .replace('<RazielSessionMount2029>', '<RazielSessionMount2029><AtlasPreviewFrame>')
          .replace('</RazielSessionMount2029>', '</AtlasPreviewFrame></RazielSessionMount2029>')
          .replace('path="/" element={<PublicHomeEntry2029 />}', 'path="/" element={<AtlasRootEntry><PublicHomeEntry2029 /></AtlasRootEntry>}')
          .replace('<WorldEntry2029 /></Locked>} />', '<AtlasWorld /></Locked>} />')
          .replace('<FramedGate2029 flag="lock_life_journey" surface="journey" title="מסע החיים"><LifeJourney2029Page /></FramedGate2029>', '<AtlasAdmin personal><LifeJourney2029Page /></AtlasAdmin>')
          .replaceAll('<Locked flag="lock_heichal" requireFlag allowAdminView homeHref="/2029"><Heichal2029Page /></Locked>', '<AtlasAdmin><AtlasHeichal /></AtlasAdmin>')
          .replace('<Route path="/2029/control"', `
              <Route path="/2029/heichal" element={<AtlasAdmin><AtlasHeichal /></AtlasAdmin>} />
              <Route path="/2029/control/material" element={<AtlasAdmin catalog><AtlasInventory /></AtlasAdmin>} />
              <Route path="/2029/control"`);
      }
      if (file.endsWith('/src/components/research/WorldKnowledgeTypes2029.jsx')) {
        return 'import AtlasNumberOrigin from "../../../review/atlas337/NumberOrigin.jsx";\n' + replaceOnce(source,
          'section.cards.map((card) => <Link',
          `section.cards.map((card) => section.key === "number" ? <article className="sod29-world-kind-card atlas-number-added-card" key={card.id}>
            <Link to={cardHref(card)}><strong>{card.label}</strong>{card.sub ? <p>{card.sub}</p> : null}<span>לפתוח בדף המספר ←</span></Link>
            <ContentCardDate2029 label="נוסף לעץ" value={card.createdAt} />
            <AtlasNumberOrigin value={card.refId} />
          </article> : <Link`)
          .replace('label: "נוספו לאחרונה",', 'label: "המספרים האחרונים שנוספו לעץ",');
      }
      if (file.endsWith('/src/lib/research/worldDiscoveryStream.js')) {
        return source.replaceAll('import("../supabase.js").then(async ({ supabase }) => {',
          'import("./researchViewMode.js").then(async ({ getPublicResearchClient }) => { const supabase = getPublicResearchClient();');
      }
      if (!composeWorld) return;
      if (file.endsWith('/src/components/research/WorldPublicUpdates2029.jsx')) {
        return replaceOnce(source, '<h2>חדש בעולם</h2>', '<h2>דופק העולם</h2>');
      }
      if (file.endsWith('/src/components/research/WorldZviApprovedFindings2029.jsx')) {
        return replaceOnce(source,
          'value: numericQuery, query: numericQuery == null ? query : "", contributorId,',
          `cursor: options?.cursor || (new URLSearchParams(location.search).get("tier") === "candidate" ? {
            phase: "candidate", start: true, scope: JSON.stringify([numericQuery, numericQuery == null ? query.trim().replace(/\\s+/g, " ") : "", null, contributorId]),
          } : null), value: numericQuery, query: numericQuery == null ? query : "", contributorId,`)
          .replace('[query, numericQuery, contributorId, compact]);', '[query, numericQuery, contributorId, compact, location.search]);');
      }
      if (!file.endsWith('/src/pages/World2029Page.jsx')) return;
      const add = 'import { AtlasWorldNavigation, AtlasFindingHeichal, AtlasPublicReturn } from "../../review/atlas337/LivingWorld.jsx";\n';
      let code = add + source;
      code = replaceOnce(code,
        '    <nav className="sod29-section sod29-world-main-nav"',
        `    <AtlasPublicReturn />
    <AtlasWorldNavigation activeView={activeView} peopleTotal={landing.contributors?.total} />
    <nav className="sod29-section sod29-world-main-nav"`);
      code = replaceOnce(code,
        '    <nav className="sod29-section sod29-world-main-nav"',
        '    <details className="atlas-world-original-nav" open={activeView !== WORLD_LANDING_VIEW.START || undefined}><summary>ניווט, חיפוש ומסננים בעולם</summary>\n    <nav className="sod29-section sod29-world-main-nav"');
      code = replaceOnce(code, '    </nav>\n    {compactCorpus', '    </nav></details>\n    {compactCorpus');
      code = replaceOnce(code,
        '{isAdmin ? <button className="sod29-action" type="button" onClick={() => openLandingView(WORLD_LANDING_VIEW.ADMIN)}>בקרת ממצאים</button> : null}',
        '{isAdmin ? <Link className="sod29-action" to="/2029/control/material">מלאי החומר למנהל</Link> : null}');
      const adminStart = code.indexOf('    {activeView === WORLD_LANDING_VIEW.ADMIN ? (isAdmin');
      const adminEnd = code.indexOf('    {topicDetail.loading', adminStart);
      if (adminStart < 0 || adminEnd < adminStart) throw new Error('World inventory slot changed');
      code = code.slice(0, adminStart) + `    {activeView === WORLD_LANDING_VIEW.ADMIN &&
        <Link className="sod29-action" to={isAdmin ? "/2029/control/material" : "/heichal"}>מלאי החומר למנהל</Link>}\n\n` + code.slice(adminEnd);
      code = replaceOnce(code,
        '          <WorldExactReturn2029 href={new URLSearchParams(location.search).get("returnTo") || location.state?.returnTo} />',
        '          <AtlasFindingHeichal finding={finding} />\n          <WorldExactReturn2029 href={new URLSearchParams(location.search).get("returnTo") || location.state?.returnTo} />');
      code = replaceOnce(code,
        '<WorldPublicFindingList key={findingQuery} scope="all" query={findingQuery} autoOpen />',
        '<WorldPublicFindingList key={findingQuery + ":" + (landingParams.get("tier") || "all")} scope="all" query={findingQuery} autoOpen />');
      code = replaceOnce(code, '        if (term) params.set("findingQuery", term);',
        '        if (term) params.set("findingQuery", term);\n        if (landingParams.get("tier") === "candidate") params.set("tier", "candidate");');
      const anchoredStart = code.indexOf('function AnchoredWorld(');
      code = code.slice(0, anchoredStart) + replaceOnce(code.slice(anchoredStart),
        '  const { isAdmin } = useAuth();', '  const isAdmin = false;');
      code = replaceOnce(code,
        '    if (item.kind === "finding") {\n      if (Number.isFinite(item.value)) {',
        `    if (item.kind === "finding") {
      if (/^research:[a-f0-9-]{36}$/i.test(item.id)) {
        const target = new URLSearchParams({ finding: item.id.slice(9), returnTo: publicUpdatesReturnHref });
        navigate('/world?' + target);
        return;
      }
      if (Number.isFinite(item.value)) {`);
      // Put the existing activity reader first, with its full cards and filters intact.
      const featuredStart = code.indexOf('      <section className="sod29-section sod29-world-featured-connections"');
      const pulseStart = code.indexOf('      <WorldPublicUpdates2029 loading=', featuredStart);
      const pulseEnd = code.indexOf('    </> : null}', pulseStart);
      if (featuredStart < 0 || pulseStart < featuredStart || pulseEnd < pulseStart) throw new Error('World pulse slot changed');
      code = code.slice(0, featuredStart) + code.slice(pulseStart, pulseEnd) + code.slice(featuredStart, pulseStart) + code.slice(pulseEnd);
      return code;
    },
  };
}
