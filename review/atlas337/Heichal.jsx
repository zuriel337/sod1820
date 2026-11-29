import React,{useEffect,useRef,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import Sod2029Shell from '../../src/components/experience2029/Sod2029Shell.jsx';
import {useResearch} from '../../src/lib/research/ResearchProvider.jsx';
import {useAuth} from '../../src/lib/AuthContext.jsx';
import {atlasExactReturn} from './context.js';
import {numberExpressionFocusHref} from '../../src/lib/research/numberExpressionFocus.js';

export default function Heichal(){
  const {isAdmin,user}=useAuth(),research=useResearch(),navigate=useNavigate();
  const context=research.context,selection=context?.selection;
  const [state,setState]=useState({status:'idle'}),request=useRef(0);
  const principal=useRef(user?.id);principal.current=user?.id;
  useEffect(()=>{request.current++;setState({status:'idle'});return()=>{request.current++;};},[user?.id,selection?.sourceRef,selection?.resultValue]);
  const back=()=>{const target=atlasExactReturn(research.context);if(!target)return navigate('/world');research.updateResearchContext(target.patch);navigate(target.href,{state:{atlasExactReturn:true,sodEntryArrival:'exact_return'}});};
  const load=async()=>{
    if(isAdmin!==true)return;
    const ticket=++request.current,id=user?.id;setState({status:'loading'});
    try{
      const {fetchEntityHubProjection}=await import('../../src/lib/research/entityHubProjection.js');
      const value=selection?.resultValue;
      if(!Number.isSafeInteger(value))throw new Error('missing_numeric_focus');
      const projection=await fetchEntityHubProjection({type:'number',key:String(value),relationLimit:24,researchLimit:24,topicLimit:8,mediaLimit:4,includeScriptureDiscovery:false,includeScriptureTermDiscovery:false});
      if(ticket===request.current&&principal.current===id)setState({status:'ready',projection});
    }catch{if(ticket===request.current&&principal.current===id)setState({status:'error'});}
  };
  if(isAdmin!==true)return null;
  const projection=state.projection,findings=projection?.research?.findings||[],relations=projection?.graph?.relations||[];
  return <Sod2029Shell wide surface="heichal" title="היכל המחקר" introVariant="none" status="למנהל בלבד" symbol="◇"><main className="atlas-content atlas-heichal" dir="rtl" data-testid="admin-heichal">
    <header className="atlas-section-head"><div><span className="atlas-eyebrow">היכל · סביבת מחקר מעמיק · למנהל בלבד</span><h1>מהעיון — אל העדות.</h1><p>אותו עץ, אותם מקורות ואותו הקשר מחקר. כאן בוחנים את השאלה לפני כל שינוי במעמד החומר.</p></div><button onClick={back} data-testid="exact-return">חזרה מדויקת לעולם ←</button></header>
    {!context?.subject?<section className="atlas-panel"><h2>בוחרים חומר בעולם ומביאים אותו לכאן</h2><Link to="/world">פתיחת אטלס החיבורים</Link></section>:<>
      <section className="atlas-panel"><span className="atlas-eyebrow">החומר שהגיע מהעולם</span><h2>{context.subject.label}</h2><dl><dt>מקור מדויק</dt><dd className="atlas-ref">{selection?.sourceRef||'לא נמסר מקור'}</dd><dt>ביטוי</dt><dd>{selection?.expression||'לא נבחר ביטוי מחושב'}</dd><dt>ערך ממוקד</dt><dd>{selection?.resultValue??'לא נבחר מספר'}</dd><dt>שיטה</dt><dd>{selection?.method||'לא הועברה שיטה; לא מנחשים אותה מהערך'}</dd><dt>מזהה ממצא</dt><dd className="atlas-ref">{selection?.findingId||'החומר הוא מקור או פרסום'}</dd><dt>יעד החזרה</dt><dd>אותו פריט, אותה משפחת חומר ואותו מיקום גלילה בעולם</dd></dl></section>
      <div className="atlas-workbench"><section className="atlas-panel"><span className="atlas-eyebrow">01 · קריאת העדות</span><h2>מה כבר קיים סביב המספר?</h2><p>קריאה מוגבלת מהיטל הישות הקנוני: קשרי גרף וממצאים קיימים. בלי סריקה כוללת ובלי יצירת ממצאים.</p><button onClick={load} disabled={state.status==='loading'||!Number.isSafeInteger(selection?.resultValue)}>{state.status==='loading'?'קוראים את החומר…':'טעינת קשרים וממצאים קיימים'}</button><div role="status">{state.status==='error'&&'הקריאה לא הושלמה. אין להסיק מכך שהחומר אינו קיים.'}{state.status==='ready'&&<p>הוחזרו {relations.length} קשרים ו־{findings.length} ממצאים בחלון הקריאה. אלה אינם סיכומי המערכת.</p>}</div>
        {state.status==='ready'&&<><h3>קשרים קיימים</h3>{relations.length?relations.slice(0,12).map((r,i)=><div className="atlas-relation" key={r.id||i}><strong>{r.title||r.statement||r.label||'קשר מהיטל הגרף'}</strong><p>{r.summary||r.description||r.relationType||'הקשר נשמר במעמד שהוחזר מהקורא.'}</p></div>):<p>לא הוחזר קשר בחלון הזה.</p>}<h3>ממצאים קיימים</h3>{findings.length?findings.slice(0,12).map((r,i)=><div className="atlas-relation" key={r.id||i}><strong>{r.title||r.statement||r.label||'ממצא קיים'}</strong><p>{r.summary||r.description||'מעמד המקור והאימות נשארים לפי ההיטל הקנוני.'}</p></div>):<p>לא הוחזר ממצא בחלון הזה.</p>}</>}
      </section><section className="atlas-panel"><span className="atlas-eyebrow">02 · בחירת כלי להעמקה</span><h2>הכלים נשארים בביתם</h2><div className="atlas-tools"><Link to={numberExpressionFocusHref(selection?.resultValue??1820,{expression:selection?.expression,method:selection?.method})}>דף המספר · בדיקה בשיטות הקיימות ←</Link><Link to="/els">הצופן התנ״כי · פתיחת הקורא הקיים ←</Link><Link to="/books">ספרים · חזרה למקור ולמיקום ←</Link><Link to="/2029/journey">מסע החיים · המרחב האישי של החשבון ←</Link></div><p>רזיאל והאזור האישי זמינים ממסגרת 2029. הצעת רזיאל מחייבת פעולה מפורשת ושער היכולת הקיים; בפריוויו לא נשלחת הרצת מודל.</p><h3>03 · החלטת מחקר</h3><p>בתצוגה אפשר לקרוא, להשוות ולנווט. שמירה, אישור, פרסום וקידום לעץ אינם מופעלים. היכל בפיתוח למנהל; שער הציבור נשאר סגור.</p></section></div>
    </>}
  </main></Sod2029Shell>;
}
