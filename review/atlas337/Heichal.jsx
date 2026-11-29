import React,{lazy,Suspense} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import Sod2029Shell from '../../src/components/experience2029/Sod2029Shell.jsx';
import {useResearch} from '../../src/lib/research/ResearchProvider.jsx';
import {useAuth} from '../../src/lib/AuthContext.jsx';
import {atlasExactReturn,atlasCatalogContext} from './context.js';
const Record=lazy(()=>import('./CatalogRecord.jsx'));

export default function Heichal(){
 const {isAdmin}=useAuth(),research=useResearch(),navigate=useNavigate(),context=research.context;
 const dims=context?.dimensions||{},selection=context?.selection;
 const back=()=>{const target=atlasExactReturn(research.context);if(!target)return navigate('/world');research.updateResearchContext(target.patch);navigate(target.href,{state:{atlasExactReturn:true,sodEntryArrival:'exact_return',atlasReturnScrollY:target.patch.dimensions?.atlasScrollY}});};
 const open=(family,subtype,id)=>research.updateResearchContext({dimensions:{...dims,atlasFamily:family,atlasSubtype:subtype,atlasRecordId:String(id)}});
 const ready=data=>research.updateResearchContext(current=>{if(!current||current.dimensions?.atlasRecordId!==String(data.id))return current;const next=atlasCatalogContext(data,current.subject?.href||'/world',current.dimensions?.atlasScrollY||0,current);return {...next,lens:'research',returnTo:current.returnTo};});
 if(!isAdmin)return null;
 return <Sod2029Shell wide surface="heichal" title="היכל המחקר" introVariant="none" status="למנהל בלבד · קריאה" symbol="◇"><main className="atlas-content atlas-heichal" dir="rtl" data-testid="admin-heichal"><header className="atlas-section-head"><div><span className="atlas-eyebrow">היכל · סביבת מחקר מעמיק · קריאת החומר הקיים</span><h1>מהעיון — אל העדות.</h1><p>המקורות, הרשומות והחיבורים הקיימים נשארים באותו עץ. בשלב זה אין עיבוד, חישוב, AI או כתיבה.</p></div><button onClick={back} data-testid="exact-return">חזרה מדויקת לעולם ←</button></header>
  {!dims.atlasCatalog?<section className="atlas-panel"><h2>בחר חומר ממאגר הרשומות בעולם</h2><p>ההיכל מקבל מקור, מזהה רשומה והקשר מדויק. אין כאן דוגמה שמחליפה חומר שלא נבחר.</p><Link to="/2029/control/material?family=sources">פתיחת העיון המנהלי בכל החומר ←</Link></section>:<>
   <section className="atlas-panel"><span className="atlas-eyebrow">ההקשר שהגיע מהעולם</span><h2>{context?.subject?.label}</h2><dl><dt>מקור מדויק</dt><dd className="atlas-ref">{selection?.sourceRef||'לא נמסר מקור נפרד'}</dd><dt>מזהה ממצא</dt><dd className="atlas-ref">{selection?.findingId||'נבחרה רשומה ממשפחה אחרת'}</dd><dt>שיטה רשומה</dt><dd>{selection?.method||'לא הועברה שיטה; לא מנחשים אותה מהערך'}</dd><dt>ערך שמור</dt><dd>{selection?.resultValue??'לא נבחר ערך'}</dd><dt>חזרה לעולם</dt><dd>אותה רשומה, משפחה, תת־סוג, סינונים, עמוד ומיקום גלילה</dd></dl>{dims.atlasFrozen&&<p className="catalog-warning">נבחרה תוצאת מטטרון היסטורית מוקפאת. אין כאן סריקה, אימות חדש או קידום.</p>}</section>
   <Suspense fallback={<p role="status">פותחים את הרשומה בקורא הקנוני…</p>}><Record key={dims.atlasFamily+':'+dims.atlasSubtype+':'+dims.atlasRecordId} family={dims.atlasFamily} subtype={dims.atlasSubtype} id={dims.atlasRecordId} onOpen={open} onReady={ready}/></Suspense>
  </>}
  <section className="atlas-panel"><h2>המשך העבודה לאחר העיון</h2><p>מנגנון עיבוד בלחיצה אחת ייבחן יחד אחרי שניתן לעיין בחומר. שמירה, שינוי טקסט או פיסוק, אישור, פרסום, הפעלת רזיאל וקידום לעץ אינם זמינים בפריוויו הזה.</p><button onClick={back}>חזרה לעולם עם המיקום השמור</button></section>
 </main></Sod2029Shell>;
}
