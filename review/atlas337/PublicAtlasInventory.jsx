import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPublicResearchClient } from '../../src/lib/research/researchViewMode.js';
import { WORLD_SOURCE_CORPORA } from '../../src/lib/research/worldSourceCorpus.js';
import { publicPostOnlyFilter } from '../../src/lib/research/publicPostBoundary.js';
import { fetchWorldPublicPeopleIndex } from '../../src/lib/research/worldPublicPeopleIndex.js';
import { CONTRIBUTOR_RESEARCH_VIEW_FALLBACK } from '../../src/lib/research/contributorResearchView.js';
import { RESEARCH_VERIFIED_PUBLIC_STATUSES } from '../../src/lib/research/researchObjectPresentation.js';

const explore = kind => '/world?view=explore&kind=' + kind;
const groups = [
  ['מקורות ויוצרים', [
    ['sources', 'ספריות מקור', '/world?view=sources', 'ספריות'],
    ['people', 'חוקרים וכותבים', '/world?atlas=people', 'דפי כותבים'],
    ['posts', 'פוסטים', '/world?atlas=posts', 'פרסומים'],
    ['media', 'מדיה', '/world?view=gallery', 'תמונות בגלריה'],
  ]],
  ['ממצאים וקשרים', [
    ['findings', 'ממצאים', '/world?view=findings', 'רשומות מאושרות וקנוניות'],
    ['candidates', 'ממצאים שטרם אומתו', '/world?view=findings&tier=candidate', 'רשומות ציבוריות'],
    ['topics', 'כרטיסי נושא', '/world?view=connections', 'כרטיסים שפורסמו'],
    ['convergences', 'התכנסויות', '/world?view=connections&atlas=convergences', 'צומתי התכנסות פעילים'],
  ]],
  ['מספרים, זמן וספרים', [
    ['numbers', 'מספרים', explore('numbers'), 'צומתי מספר פעילים'],
    ['ciphers', 'צפנים', '/world?atlas=ciphers', 'צפנים שפורסמו'],
    ['books', 'ספרים', explore('books'), 'זהויות ספר פעילות'],
    ['events', 'אירועים וזמן', explore('time'), 'צומתי אירוע פעילים'],
  ]],
];

function requests(signal) {
  const client = getPublicResearchClient();
  const count = table => client.from(table).select('id', { head: true, count: 'exact' }).abortSignal(signal);
  const nodes = type => count('nodes').eq('is_active', true).eq('type', type);
  return {
    posts: count('posts').or(publicPostOnlyFilter()).not('slug', 'is', null),
    media: count('gallery_images').eq('published', 1).eq('min_tier', 0)
      .or('curator_hidden.is.null,curator_hidden.eq.false').not('image_url', 'is', null),
    findings: count(CONTRIBUTOR_RESEARCH_VIEW_FALLBACK).eq('privacy_scope', 'public').in('status', RESEARCH_VERIFIED_PUBLIC_STATUSES),
    candidates: count('research_objects').eq('privacy_scope', 'public').eq('status', 'candidate')
      .or('meta->ext->personal_scope->>scope.is.null,meta->ext->personal_scope->>scope.neq.person_only'),
    topics: count('topic_cards_public').eq('status', 'approved'),
    convergences: nodes('convergence'), numbers: nodes('number'), books: nodes('book'), events: nodes('event'),
    ciphers: count('els_records').eq('status', 'published').eq('visibility', 'public'),
  };
}

export default function PublicAtlasInventory({ peopleTotal }) {
  const [counts, setCounts] = useState({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const jobs = Object.entries(requests(controller.signal));
    Promise.allSettled(jobs.map(async ([key, request]) => {
      const result = await request;
      return [key, !result.error && Number.isSafeInteger(result.count) ? result.count : null];
    })).then(results => {
      if (!controller.signal.aborted) setCounts(Object.fromEntries(results.map((result, index) =>
        result.status === 'fulfilled' ? result.value : [jobs[index][0], null])));
    });
    return () => controller.abort();
  }, [attempt]);
  const [independentPeople, setIndependentPeople] = useState(undefined);
  useEffect(() => {
    if (Number.isSafeInteger(peopleTotal)) return;
    const controller = new AbortController();
    fetchWorldPublicPeopleIndex({ signal: controller.signal })
      .then(index => { if (!controller.signal.aborted) setIndependentPeople(index.total); })
      .catch(() => { if (!controller.signal.aborted) setIndependentPeople(null); });
    return () => controller.abort();
  }, [peopleTotal]);
  const values = { ...counts, sources: WORLD_SOURCE_CORPORA.length, people: peopleTotal ?? independentPeople };
  const failed = Object.values(counts).includes(null);
  return <>
    <p>בחרו משפחה לפתיחת הקורא והסינונים שלה. כל מונה מתאר את החתך המצוין לצדו.</p>
    {groups.map(([name, rows]) => <section className="atlas-world-index-group" key={name}>
      <h3>{name}</h3>
      <div className="atlas-world-families">{rows.map(([key, title, href, unit]) => <Link key={key} data-atlas-family={key} to={href}>
        <strong>{title} ←</strong>
        <b>{values[key] === null ? 'מונה לא זמין' : Number.isSafeInteger(values[key]) ? `${values[key].toLocaleString('he-IL')} ${unit}` : 'טוענים מונה…'}</b>
      </Link>)}</div>
    </section>)}
    {failed && <button className="sod29-action" type="button" onClick={() => { setCounts({}); setAttempt(value => value + 1); }}>טעינה מחדש של המונים</button>}
  </>;
}
