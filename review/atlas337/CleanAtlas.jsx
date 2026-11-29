import React, { lazy, Suspense } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import Sod2029Shell from '../../src/components/experience2029/Sod2029Shell.jsx';
import { useAuth } from '../../src/lib/AuthContext.jsx';
import { resolveWorldFindingId, resolveWorldLandingView } from '../../src/lib/research/worldLandingNavigation.js';
import { useResearch } from '../../src/lib/research/ResearchProvider.jsx';
import { AtlasPublicReturn } from './LivingWorld.jsx';
import ResearchOrbit2029 from './ResearchOrbit2029.jsx';
import './cleanAtlas.css';

const Panel = lazy(() => import('./AtlasPublicPanel.jsx'));
const shelfNames = new Set(['index','live','sources','people','contributor','findings','candidates','reviewed','topics','convergences','themes','concepts','numbers','words','phrases','posts','media','ciphers','books','events','years','languages','language-links','spatial','journeys','scene','flight','entity','map','categories','corpus','curated','corpus-review']);
const legacyKinds = { numbers:'numbers',languages:'languages',ciphers:'ciphers',media:'media',time:'events',books:'books',spatial:'spatial' };
function resolveShelf(params, hash, context) {
  if (resolveWorldFindingId({search:params.toString(),hash})) return 'finding';
  if (params.get('message') || params.get('sourceRef')?.startsWith('channel_updates:') || /^#(?:group-source|source-occurrence)-/.test(hash)) return 'group-source';
  if (params.get('view') === 'findings' && params.get('tier') === 'candidate') return 'candidates';
  const requested = params.get('atlas');
  if (shelfNames.has(requested)) return requested;
  if (params.get('focus') === 'context' && context?.subject) return 'context';
  if (params.get('source') === 'sod-hashmal') return 'corpus';
  if (params.get('source')) return params.has('browse')||params.get('source')==='tzvi-opoc'?'corpus-review':'contributor';
  if (/^#world-(?:plane|direction|source)-/.test(hash) || hash === '#world-plane-story') return 'flight';
  const inferred = hash === '#world-public-updates' ? 'live' : resolveWorldLandingView({search:params.toString(),hash});
  return {live:'live', gallery:'media', connections:'topics', sources:'sources', findings:'findings', journey:'journeys', 'reality-map':'map', admin:'manager', explore:legacyKinds[params.get('kind')] || 'numbers'}[params.get('view')||inferred] || null;
}
const routes = [
  ['live','דופק העולם'], ['index','אטלס הידע'], ['findings','ממצאים'],
  ['journeys','מסעות'], ['numbers','מספרים'],
].map(([id,label]) => ({id,label,to:`/world?atlas=${id}`}));
function Start() {
  return <div className="clean-atlas-start" data-testid="clean-atlas-start">
    <header><span className="atlas-eyebrow">עולם</span><h1>אטלס החיבורים</h1><p>בחרו בעיגול כדי לעיין בחומר ובחיבורים שלו.</p>
      <Link className="clean-atlas-entry" to="/world?atlas=flight">סיפור המטוס ←</Link></header>
    <ResearchOrbit2029 label="עיגול הבחירה של אטלס החיבורים" identity={{ label:'עולם' }} items={routes}/>
  </div>;
}
export default function CleanAtlas() {
  const {isAdmin}=useAuth();
  const {context}=useResearch();
  const location=useLocation();
  const [params]=useSearchParams();
  const shelf=resolveShelf(params,location.hash,context);
  const panelKey=shelf==='numbers' && params.has('number') ? 'number:'+params.get('number') : location.search+location.hash;
  return <Sod2029Shell wide surface="world" title="אטלס החיבורים" introVariant="none" symbol="◎">
    <main className="atlas-content clean-atlas" dir="rtl" data-testid="clean-atlas">
      <AtlasPublicReturn/>
      {shelf ? <><nav className="clean-atlas-crumb" aria-label="ניווט באטלס"><Link to="/world">↩ אטלס החיבורים</Link>{shelf!=='index'&&<Link to="/world?atlas=index">אטלס הידע</Link>}</nav>
        <Suspense fallback={<p role="status">פותחים את הבחירה…</p>}><Panel key={panelKey} shelf={shelf} params={params} hash={location.hash} context={context}/></Suspense></> : <Start/>}
      <div className="clean-atlas-access">{isAdmin ? <><Link to="/2029/control/material">מלאי החומר למנהל</Link><Link to="/heichal">היכל המחקר</Link></> : <Link to="/heichal">היכל המחקר · למנהל</Link>}</div>
    </main>
  </Sod2029Shell>;
}
