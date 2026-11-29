import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../src/lib/AuthContext.jsx';
import { useResearch } from '../../src/lib/research/ResearchProvider.jsx';
import { use2029Palette } from '../../src/lib/palette2029.js';
import { atlasCatalogContext, atlasHeichalContext } from './context.js';
import { readAdminCatalog } from './catalogClient.js';
import './livingWorld.css';

const Inventory = lazy(() => import('./PublicAtlasInventory.jsx'));
const Convergences = lazy(() => import('./PublicConvergences.jsx'));
const SeferYetzirah = lazy(() => import('../../src/components/books2029/SeferYetzirahScene2029.jsx'));
const journeys = [
  ['שבילי שפה', 'מילים וגשרים בין שפות', '/world?view=explore&kind=languages'],
  ['מבנים מרחביים', 'הצורות והמקורות בקריאה של צבי', '/world?view=explore&kind=spatial'],
  ['מספרים', 'ביטויים, ערכים ודף המספר', '/world?view=explore'],
  ['זמן', 'אירועים ושנים בעץ', '/world?view=explore&kind=time'],
  ['צפנים', 'רשומות צופן שפורסמו', '/world?view=explore&kind=ciphers'],
  ['מסעות מחקר', 'המסלולים והתחנות של העולם', '/world?view=journey'],
];

class SpatialBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <p role="status">המבנה אינו זמין במכשיר הזה. אפשר להמשיך לקריאת הספר.</p> : this.props.children;
  }
}

function JourneyStations() {
  const [spatialOpen, setSpatialOpen] = useState(false);
  return <>
    <div className="atlas-world-stations">
      {journeys.map(([title, description, href]) => <Link key={href} to={href}>
        <strong>{title} ←</strong><small>{description}</small>
      </Link>)}
      <button type="button" aria-expanded={spatialOpen} onClick={() => setSpatialOpen(value => !value)}>
        <strong>תלת־ממד</strong><small>מבנה מספר יצירה</small>
      </button>
    </div>
    {spatialOpen && <section className="atlas-world-3d" aria-label="מבנה תלת ממדי מספר יצירה">
      <div className="atlas-world-canvas"><SpatialBoundary><Suspense fallback={<p role="status">פותחים את המבנה…</p>}>
        <SeferYetzirah mode="sefirot" />
      </Suspense></SpatialBoundary></div>
      <Link className="sod29-action" to="/book/sefer-yetzirah">לספר יצירה ←</Link>
    </section>}
  </>;
}

export function AtlasWorldNavigation({ activeView, peopleTotal }) {
  const { isAdmin } = useAuth();
  const palette = use2029Palette();
  const location = useLocation();
  const demand = new URLSearchParams(location.search).get('atlas');
  const [expanded, setExpanded] = useState(demand === 'index' ? 'index' : activeView === 'journey' ? 'journeys' : null);
  useEffect(() => {
    setExpanded(demand === 'index' ? 'index' : activeView === 'journey' ? 'journeys' : null);
  }, [demand, activeView]);
  const toggle = name => setExpanded(current => current === name ? null : name);
  return <section className="atlas-world-navigation" aria-label="אטלס החיבורים" style={{
    '--aw-card': palette.card, '--aw-soft': palette.cardSoft, '--aw-ink': palette.ink,
    '--aw-muted': palette.inkSoft, '--aw-border': palette.border, '--aw-gold': palette.warmAccent,
  }}>
    <div className="atlas-world-heading"><h2>אטלס החיבורים</h2><p>מגלים מה התחדש, בוחרים חומר וממשיכים אל המקור.</p></div>
    <nav className="atlas-world-orbit" aria-label="עיגול הבחירה של אטלס החיבורים">
      <Link className="atlas-orbit-home" to="/world" aria-label="העולם, חזרה לנקודת ההתחלה"><span aria-hidden="true">◎</span><strong>העולם</strong></Link>
      <Link className="atlas-orbit-pulse" to="/world?view=live" aria-current={activeView === 'live' ? 'page' : undefined}>דופק העולם</Link>
      <button className="atlas-orbit-index" type="button" aria-expanded={expanded === 'index'} aria-controls="atlas-world-index" onClick={() => toggle('index')}>אטלס הידע</button>
      <Link className="atlas-orbit-read" to="/world?view=findings" aria-current={activeView === 'findings' ? 'page' : undefined}>עיון בחומר</Link>
      <button className="atlas-orbit-journeys" type="button" aria-expanded={expanded === 'journeys'} aria-controls="atlas-world-journeys" onClick={() => toggle('journeys')}>מסעות</button>
      <Link className="atlas-orbit-numbers" to="/world?view=explore" aria-current={activeView === 'explore' && !new URLSearchParams(location.search).get('kind') ? 'page' : undefined}>מספרים</Link>
    </nav>
    {expanded === 'index' && <div id="atlas-world-index"><Suspense fallback={<p role="status">פותחים את אטלס הידע…</p>}><Inventory peopleTotal={peopleTotal} /></Suspense></div>}
    {expanded === 'journeys' && <div id="atlas-world-journeys"><JourneyStations /></div>}
    <div className="atlas-world-access">
      {isAdmin ? <><Link to="/2029/control/material">מלאי החומר למנהל</Link><Link to="/heichal">כניסה להיכל המחקר</Link></>
        : <Link to="/heichal">היכל המחקר · למנהל</Link>}
    </div>
    {demand === 'convergences' && <Suspense fallback={<p role="status">פותחים את ההתכנסויות…</p>}><Convergences /></Suspense>}
  </section>;
}

export function AtlasFindingHeichal({ finding }) {
  return <AtlasCatalogHandoff family="findings" subtype="research" id={finding?.sourceId} fallbackFamily="candidates" />;
}

export function AtlasCatalogHandoff({ family, subtype, id, fallbackFamily }) {
  const { isAdmin } = useAuth();
  const research = useResearch();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!isAdmin || !id) return null;
  async function open() {
    const href = location.pathname + location.search + location.hash;
    const scroll = window.scrollY;
    setBusy(true); setError(false);
    try {
      // A public discovery card may be approved or still a candidate. Readers decide which body is available.
      const read = family => readAdminCatalog({ action: 'detail', family, subtype, id });
      const row = await read(family).catch(failure => {
        if (failure.status !== 404 || !fallbackFamily) throw failure;
        return read(fallbackFamily);
      });
      research.updateResearchContext(current => atlasHeichalContext(atlasCatalogContext(row, href, scroll, current), href));
      navigate('/heichal');
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  return <><button className="sod29-action" type="button" onClick={open} disabled={busy}>{busy ? 'פותחים את העדות…' : 'עיון בהיכל עם החומר הזה ←'}</button>
    {error && <small role="status">הרשומה אינה זמינה כרגע בקורא ההיכל.</small>}</>;
}

export function AtlasPublicReturn() {
  const location = useLocation();
  useEffect(() => {
    const y = location.state?.atlasReturnScrollY;
    if (!location.state?.atlasExactReturn || !Number.isFinite(y)) return;
    let frame, timer;
    const align = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' }));
    };
    const observer = new ResizeObserver(align);
    observer.observe(document.body);
    const intents = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const stop = () => {
      clearTimeout(timer); cancelAnimationFrame(frame); observer.disconnect();
      for (const event of intents) window.removeEventListener(event, stop, true);
    };
    for (const event of intents) window.addEventListener(event, stop, { capture: true, passive: true, once: true });
    timer = setTimeout(stop, 15000);
    align();
    return stop;
  }, [location.key]);
  return null;
}
