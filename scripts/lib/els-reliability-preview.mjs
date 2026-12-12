import { resolve } from 'node:path';

// Used only by the pinned protected review build. The same /code route, React
// matrix and iframe run against local browser fixtures instead of live I/O.
export function isolatedElsReview(root) {
  const folder = resolve(root, 'src/components/experience2029');
  const fixture = resolve(folder, 'elsReliabilityFixture.js');
  const boundaries = new Set(['AuthContext.jsx', 'tracking.js', 'elsMatrices.js', 'contributions.js',
    'supabase.js', 'useUniversalWorkspace.js', 'elsTelemetryRuntime2029.js', 'ResearchProvider.jsx']);
  return {
    name: 'els-reliability-fixtures', enforce: 'pre',
    resolveId(id, importer) {
      if (id.endsWith('/Els2029Page.jsx')) return resolve(folder, 'ElsReliabilityPreview2029.jsx');
      if (!importer || !/\/(TzofenEmbed|ElsNativeClassic2029|ElsLexiconResearch2029|ElsSavePanel2029|ElsSavedLibrary2029)\.jsx$/.test(importer)) return;
      if (boundaries.has(id.split('/').pop())) return fixture;
    },
    generateBundle(_, bundle) {
      if (!Object.values(bundle).some(asset => asset.modules?.[fixture])) this.error('isolated_els_transport_missing');
      for (const id of this.getModuleIds()) {
        if (!id.endsWith('/TzofenEmbed.jsx')) continue;
        const imports = this.getModuleInfo(id).importedIds;
        if (!imports.includes(fixture) || imports.some(path => boundaries.has(path.split('/').pop()))) this.error('els_live_io_in_review');
      }
    },
  };
}
