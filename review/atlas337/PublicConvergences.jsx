import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ContentCardDate from '../../src/components/research/ContentCardDate2029.jsx';
import { getPublicResearchClient } from '../../src/lib/research/researchViewMode.js';
import { AtlasCatalogHandoff } from './LivingWorld.jsx';

const pageSize = 12;
const idPattern = /^[0-9a-f-]{36}$/i;

export default function PublicConvergences() {
  const [params, changeParams] = useSearchParams();
  const query = (params.get('atlas_q') || '').slice(0, 120).trim();
  const selected = params.get('atlas_item');
  const page = Math.max(1, Math.min(1000, parseInt(params.get('atlas_page') || '1', 10) || 1));
  const [result, setResult] = useState(null);
  const scope = `${query}:${page}`;
  useEffect(() => {
    const controller = new AbortController();
    const start = (page - 1) * pageSize;
    let request = getPublicResearchClient().from('nodes')
      .select('id,label,description,created_at', { count: 'exact' }).eq('type', 'convergence').eq('is_active', true)
      .order('created_at', { ascending: false }).order('id').range(start, start + pageSize - 1).abortSignal(controller.signal);
    if (query) request = request.ilike('label', `%${query.replace(/[\\%_*]/g, '\\$&')}%`);
    async function load() {
      try {
        const { data, count, error } = await request;
        if (!controller.signal.aborted) setResult({ scope, data, count, error });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ scope, error });
      }
    }
    void load();
    return () => controller.abort();
  }, [query, page, scope]);
  function select(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'atlas_item') next.delete('atlas_item');
    if (key === 'atlas_q') next.delete('atlas_page');
    changeParams(next, { preventScrollReset: true });
  }
  const current = result?.scope === scope ? result : null;
  return <section className="sod29-section" aria-labelledby="atlas-convergences-heading">
    <div className="sod29-section-head"><h2 id="atlas-convergences-heading">התכנסויות בעץ</h2><Link to="/world?view=connections">כרטיסי הנושא והחיבורים ←</Link></div>
    <form className="sod29-world-catalog-controls" key={query} onSubmit={event => {
      event.preventDefault(); select('atlas_q', String(new FormData(event.currentTarget).get('q')).trim());
    }}><label>חיפוש בשם ההתכנסות<input name="q" type="search" defaultValue={query} maxLength={120}/></label><button className="sod29-action">חיפוש</button></form>
    {!current ? <p role="status">פותחים את ההתכנסויות…</p> : current.error || !Number.isSafeInteger(current.count)
      ? <p role="status">הקורא לא החזיר רשימה ומונה מדויק כרגע.</p> : <>
        <p>{current.count.toLocaleString('he-IL')} התכנסויות בחיתוך הזה</p>
        <div className="sod29-world-kind-card-grid">{current.data.map(row => <article className="sod29-world-kind-card" key={row.id}>
          <h3>{row.label}</h3><ContentCardDate label="נוסף לעץ" value={row.created_at}/>
          <button className="sod29-action" type="button" aria-expanded={selected === row.id} onClick={() => select('atlas_item', selected === row.id ? null : row.id)}>עיון בהתכנסות</button>
          {selected === row.id && idPattern.test(row.id) && <><p>{row.description || 'לא נשמר תיאור להתכנסות הזאת.'}</p><AtlasCatalogHandoff family="convergences" subtype="nodes" id={row.id}/></>}
        </article>)}</div>
        <nav className="sod29-actions" aria-label="דפדוף התכנסויות">
          <button className="sod29-action" disabled={page <= 1} onClick={() => select('atlas_page', String(page - 1))}>הקודם</button>
          <button className="sod29-action" disabled={page * pageSize >= current.count} onClick={() => select('atlas_page', String(page + 1))}>הבא</button>
        </nav>
      </>}
  </section>;
}
