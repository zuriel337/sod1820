import React, { lazy, Suspense, useLayoutEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import Sod2029Shell from '../../src/components/experience2029/Sod2029Shell.jsx';
import { CATALOG_FAMILIES } from './catalogSchema.mjs';

const Inventory = lazy(() => import('./Inventory.jsx'));
const AdminCatalog = lazy(() => import('./AdminCatalog.jsx'));

export default function AdminWorld() {
  const location = useLocation();
  const [params] = useSearchParams();
  const [inventory, setInventory] = useState(false);
  const requested = params.get('family');
  const family = Object.hasOwn(CATALOG_FAMILIES, requested) ? requested : 'sources';
  useLayoutEffect(() => {
    const y = location.state?.atlasReturnScrollY;
    if (!location.state?.atlasExactReturn || !Number.isFinite(y)) return;
    let frame, timer;
    const align = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' }));
    };
    const observer = new ResizeObserver(align);
    observer.observe(document.body);
    observer.observe(document.documentElement);
    const intents = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const stop = () => {
      observer.disconnect(); cancelAnimationFrame(frame); clearTimeout(timer);
      for (const event of intents) window.removeEventListener(event, stop, true);
    };
    for (const event of intents) window.addEventListener(event, stop, { capture: true, passive: true, once: true });
    timer = setTimeout(stop, 30000);
    align();
    return stop;
  }, [location.key]);
  return <Sod2029Shell wide surface="world" title="מלאי החומר למנהל" introVariant="none" symbol="◎">
    <main className="atlas-content" dir="rtl">
      <div className="atlas-evidence-actions">
        <Link to="/world">חזרה לאטלס החיבורים</Link>
        <Link to="/heichal">כניסה להיכל המחקר</Link>
        <button type="button" onClick={() => setInventory(open => !open)} aria-expanded={inventory}>מפת כיסוי ופערים מתוארכת</button>
      </div>
      <Suspense fallback={<p role="status">טוענים את המלאי…</p>}>
        <AdminCatalog family={family} />
        {inventory && <Inventory />}
      </Suspense>
    </main>
  </Sod2029Shell>;
}
