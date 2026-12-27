import React, { useEffect, useState } from 'react';
import { readResearchPulse, readAdaptivePulse, recentNumbers2029, pulseLevels2029 } from '../../lib/researchPulse2029.js';
import './activityPulse2029.css';
import WaitingLine from '../WaitingLine.jsx';

const count = n => Number.isSafeInteger(n) && n >= 0 ? n.toLocaleString('he-IL') : '—';
const names = { compute: 'חישובים', search: 'חיפושים יזומים', cross_search: 'חיפושי צופן', save: 'שמירות', start: 'מסעות שהתחילו' };
const list = value => Array.isArray(value) ? value : [];
export default function ActivityPulse2029({ reader = readResearchPulse, adaptive = readAdaptivePulse }) {
  // selected = the visitor's choice; null = the shortest window that has real lists (ZURIEL 21.11.2026).
  const [selected, setSelected] = useState(null);
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let current = true;
    setState({ loading: true });
    const job = selected == null ? adaptive(reader).then(r => r ? { data: r.data, hours: r.hours } : null) : reader(selected).then(data => ({ data, hours: selected }));
    job.then(r => current && setState(r ? { data: r.data, hours: r.hours } : { failed: true }), () => current && setState({ failed: true }));
    return () => { current = false; };
  }, [selected, reader, adaptive]);
  const hours = selected ?? state.hours;
  const d = state.data;
  const hasCards = d && (d.numbers?.length || d.phrases?.length || d.content?.length || d.activity?.length || d.trend?.length || d.publications?.public_ciphers || d.publications?.approved_convergences);
  return <section className="activity29" dir="rtl" aria-label="פעילות המחקר באתר">
    <div className="activity29-head"><strong>במוקד המחקר</strong><div role="group" aria-label="טווח הפעילות">
      {[[24,'יממה'],[168,'שבוע'],[720,'חודש']].map(([h,label]) => <button key={h} type="button" aria-pressed={h===hours} onClick={()=>setSelected(h)}>{label}</button>)}
    </div></div>
    {state.loading ? <WaitingLine>בודק את פעילות המחקר…</WaitingLine>
      : state.failed || !d || d.version!==1 || d.state==='refreshing' ? <p role="status">נתוני הפעילות אינם זמינים כרגע.</p>
      : <>
        {hasCards ? <div className="activity29-cards">
          {(() => { const numbers = recentNumbers2029(d.numbers).slice(0,4), levels = pulseLevels2029(numbers);
            return numbers.map(x => <a className="activity29-card" href={'/number/'+x.n} key={x.n}>
              <small>נפתח לאחרונה</small><b>{count(x.n)}</b><span>פתיחות · {levels.get(x)[1]}</span>
            </a>); })()}
          {list(d.phrases).slice(0,2).map(x => <div className="activity29-card" key={x.phrase}>
            <small>ביטוי ציבורי מאושר</small><strong>{x.phrase}</strong><span>{count(x.events)} בחירות בטווח</span>
          </div>)}
          {list(d.content).slice(0,2).map(x => <a className="activity29-card" href={x.href} key={x.href}>
            <small>נקרא עכשיו</small><strong>{x.title}</strong><span>{count(x.events)} קריאות בטווח</span>
          </a>)}
          {list(d.trend).slice(0,2).map(x=><div className="activity29-card" key={'trend/'+x.event_type}>
            <small>{names[x.event_type] || 'מחקר'} · שינוי</small><b>{Math.round((x.recent-x.earlier)/x.earlier*100)}%</b><span>מחצית אחרונה מול קודמת</span>
          </div>)}
          {d.publications?.public_ciphers > 0 && <a className="activity29-card" href="/codes"><small>צפנים ציבוריים</small><b>{count(d.publications.public_ciphers)}</b><span>פורסמו למחקר</span></a>}
          {d.publications?.approved_convergences > 0 && <a className="activity29-card" href="/world"><small>התכנסויות שאושרו</small><b>{count(d.publications.approved_convergences)}</b><span>לפי אישור העורך</span></a>}
          {list(d.activity).slice(0,3).map(x => <div className="activity29-card" key={x.surface+'/'+x.event_type}>
            <small>{names[x.event_type] || 'פעולות מחקר'}</small><b>{count(x.events)}</b><span>בטווח שנבחר</span>
          </div>)}
        </div> : <p>עדיין אין מספיק פעילות מדודה להצגת מגמות בטווח הזה.</p>}
        <small className="activity29-note">{d.state==='stale' ? 'המדידה אינה עדכנית · ' : ''}
          נתונים מצרפיים בלבד · פעולות אינן מספר אנשים · <a className="activity29-more" href="/stats">כל הסטטיסטיקות</a>
          {d.computed_at && Number.isFinite(Date.parse(d.computed_at)) ? ' · עודכן '+new Date(d.computed_at).toLocaleString('he-IL',{timeZone:'Asia/Jerusalem'}) /* date-rule-exempt: operational snapshot clock */ : ''}
        </small>
      </>}
  </section>;
}
