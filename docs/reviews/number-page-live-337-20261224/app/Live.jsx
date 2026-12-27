// The living strip. Every figure is a read of the site's own public counters at the time written in live.json,
// except "now on this page", which the site does not publish today and is shown as a marked illustration.
import React from 'react';
import live from './live.json';
import { pulseLevels2029 } from '../../../../src/lib/researchPulse2029.js';

const fmt = v => v.toLocaleString('en-US');
const levels = pulseLevels2029(live.recent);
const when = iso => new Date(iso).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function Live({ n }) {
  const mine = live.recent.find(r => r.n === n);
  return <section className="lv-live" aria-label={'חיי המחקר סביב ' + n}>
    <p className="lv-people"><i aria-hidden="true" /><b>{fmt(live.researchers[n])}</b><span>חוקרים ל־{n}<small>שמרו, תרמו או פרסמו צופן, גם על ביטוי שווה</small></span></p>
    <div className="lv-facts">
      {mine && <span><b>{levels.get(mine)[1]}</b> פעילות בחודש האחרון</span>}
      {mine && <span>פעילות אחרונה <b>{when(mine.last_at)}</b></span>}
      <span className="lv-demo"><b>3</b> עכשיו בדף · המחשה</span>
    </div>
    <div className="lv-recent"><span>נפתחו לאחרונה</span>{live.recent.map(r => <span key={r.n} className={'lv-chip is-' + levels.get(r)[0]}>{r.n}</span>)}</div>
    <p className="lv-site"><span><b>{fmt(live.gematria_total)}</b> חישובי גימטריה מאז {live.gematria_since}</span><span><b>{fmt(live.number_views_total)}</b> פתיחות של דפי מספר</span><span>החודש: <b>{live.added.posts}</b> פוסטים, <b>{live.added.codes}</b> צפנים</span></p>
  </section>;
}
