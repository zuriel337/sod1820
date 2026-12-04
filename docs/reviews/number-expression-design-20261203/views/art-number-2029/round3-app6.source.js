/* ═══ 337 · סבב ג׳: תקן פסוקים · קומפוזיציה אוטומטית · מפגשי שיטות · כרטיסי חומר · כרטיס כניסת מספר ═══ */
(function(){'use strict';
const A=window.__A,P=window.__P,Q=window.__Q,{esc,fmt,S,FAMC,FAMN,mLabel,SITE,isPrime,divCount,factor,fstr,hd,stdVal}=A;
const {mcol,ic,sec,methodsList,x3of,tierOf,hasEls,bridgeData,primeIdx}=Q;
const enc=encodeURIComponent,phH=P.phHref;
/* ─ תקן פסוקים רוחבי: «ספר · פרק X · פסוק Y» ─ */
/* מימוש ייחוס להרחבת formatTanakhRef; ההמרה היא לתצוגה בלבד. המזהה הגולמי נשמר ב־data-ref ובקישור. */
function heNum(n){
  const T=[[400,'ת'],[300,'ש'],[200,'ר'],[100,'ק'],[90,'צ'],[80,'פ'],[70,'ע'],[60,'ס'],[50,'נ'],[40,'מ'],[30,'ל'],[20,'כ'],[10,'י'],[9,'ט'],[8,'ח'],[7,'ז'],[6,'ו'],[5,'ה'],[4,'ד'],[3,'ג'],[2,'ב'],[1,'א']];
  let s='';n=Math.floor(n);if(!(n>0))return'';
  if(n>=1000)return String(n);
  for(const [v,l] of T){while(n>=v){if(n===15){s+='טו';n=0;break}if(n===16){s+='טז';n=0;break}s+=l;n-=v}}
  return s.length>1?s.slice(0,-1)+'״'+s.slice(-1):s+'׳';
}
function parseRef(raw){const m=/^(.*?)\s+(\d+):(\d+)$/.exec(String(raw||'').trim());return m?{book:m[1],ch:+m[2],vs:+m[3]}:null}
function vref(raw){const p=parseRef(raw);return p?`${p.book} · פרק ${heNum(p.ch)} · פסוק ${heNum(p.vs)}`:String(raw||'')}
/* יעד: בתצוגה עוגן פנימי אל הכרטיס; ביישום — יעד הפסוק הקנוני של הבעלים (ראו מיפוי הפסוקים) */
const vid=raw=>'v-'+String(raw).replace(/[^\p{L}\p{N}]+/g,'-');
function vrefLink(raw){return`<a class="vr" href="#${vid(raw)}" data-vref="${esc(raw)}" title="${esc(raw)}">${esc(vref(raw))}</a>`}
/* ─ נגזרות מהחומר ─ */
const fibs=(()=>{const a=[1,2];while(a[a.length-1]<1e7)a.push(a[a.length-1]+a[a.length-2]);return new Set(a)})();
const isSq=v=>Number.isInteger(Math.sqrt(v));
const isTri=v=>Number.isInteger((Math.sqrt(8*v+1)-1)/2);
function numFacts(v){/* רק עובדות אמיתיות */
  const f=[];
  if(fibs.has(v))f.push('מספר פיבונאצ׳י');
  if(isTri(v)){const k=(Math.sqrt(8*v+1)-1)/2;f.push(`מספר משולש (סכום 1 עד ${fmt(k)})`)}
  if(isSq(v))f.push(`ריבוע של ${fmt(Math.sqrt(v))}`);
  if(String(v)===String(v).split('').reverse().join('')&&v>9)f.push('פלינדרום');
  return f;
}
function divisors(v){const d=[];for(let i=1;i*i<=v;i++)if(v%i===0){d.push(i);if(i*i!==v)d.push(v/i)}return d.sort((a,b)=>a-b)}
/* ─ קומפוזיציה אוטומטית: משקל לכל מקטע מהחומר הקיים, ללא מפתח ידני לפי מספר ─ */
function weights(N){
  const x3=x3of(N),B=N.cross&&N.cross.rows&&N.cross.rows.length,M=X.media[N.v]||{els:[],vid:[]},F=(X.finds[N.v]||[]).length;
  const mc=methodsList(N).length,hasEq=N.distinct>0;
  const W={
   sig:P['sig'+N.v]?1000:0,
   lead:N.cross&&N.cross.lead?70+(N.cross.rank?20:0):0,
   bridges:B?55+x3*14+Math.min(B,10)*2:0,
   ai:hasEq?72:0,
   eq:hasEq?35+Math.min(N.distinct,240)/4+mc:0,
   meetings:meetings(N).length?30+Math.min(meetings(N).length,12):0,
   verses:N.vn?28+Math.min(N.vn,20)*2:0,
   worlds:N.worlds&&N.worlds.w&&N.worlds.w.length?22+N.worlds.w.length*5:0,
   media:(M.els.length+(M.elsNote?1:0))*16+M.vid.length*9+(N.posts||[]).filter(p=>p.slug).length*3+F*3,
   people:people(N).length?14+people(N).length:0,
   family:(N.nb&&N.nb.length)||divisors(N.v).length>2?12:0,
   prism:N.eq&&N.eq.length>1?13:0,
   tree:N.nb&&N.nb.length?15+N.nb.length:0,
   time:N.tlm?10+Math.min(N.tlm.total||0,20)/2:0,
   math:hasEq?8:60,
   next:6};
  return W;
}
function composeOrder(N){
  const W=weights(N);
  const keys=Object.keys(W).filter(k=>W[k]>0&&true);
  keys.sort((a,b)=>W[b]-W[a]);
  /* סדר אוטומטי: החתימה ראשונה אם קיימת, אחריה לפי משקל; עובדות מתמטיות ומשפחות בסוף */
  return keys;
}
/* ─ מפגשי שיטות: ביטוי שערכו שווה למספר ביותר משיטה אחת. מקור נפרד מההצלבה הנסתרת ובתווית שלו ─ */
const MEET={};
function meetings(N){
  if(MEET[N.v])return MEET[N.v];
  const by={};
  for(const m of Object.keys(N.bm||{}))for(const e of N.bm[m]){(by[e[0]]=by[e[0]]||{fam:e[1],ms:[]}).ms.push(m)}
  const out=Object.keys(by).filter(t=>by[t].ms.length>=2).map(t=>({t,fam:by[t].fam,ms:by[t].ms.sort((a,b)=>Q.mord(a)-Q.mord(b))})).sort((a,b)=>b.ms.length-a.ms.length||a.t.localeCompare(b.t,'he'));
  return MEET[N.v]=out;
}
function meetingsSec(N){
  const L=meetings(N);if(!L.length)return'';
  const top=L.slice(0,10),rest=L.slice(10);
  const row=r=>`<li data-cap="meetings-row"><a class="${FAMC[r.fam]}" href="${phH(r.t)}">${esc(r.t)}</a><span class="bms">${r.ms.map(m=>`<span class="mb" style="--c:${mcol(m)}"><i></i>${esc(mLabel(m))}</span>`).join('')}</span></li>`;
  return sec('meetings','מפגשי שיטות',`${fmt(L.length)} ביטויים שווים ${fmt(N.v)} ביותר משיטה אחת`,'זה אינו «הצלבה נסתרת». הצלבה היא ביטוי אחר שנפגש עם המוביל. כאן אותו ביטוי נפגש עם עצמו בשיטות שונות. החישוב בתצוגה נגזר מרשימת הגימטריות השוות; החישוב הקנוני (cross_method_intersection) ממתין לבעל החוזה.',
   `<ul class="meet">${top.map(row).join('')}</ul>${rest.length?`<details class="vmore"><summary class="r29-btn is-quiet">עוד ${fmt(rest.length)} ביטויים</summary><ul class="meet">${rest.map(row).join('')}</ul></details>`:''}<p class="fine"><span class="tag warn">נגזר בתצוגה</span> רגיל וגדול בביטוי עם אותיות סופיות אינן שתי ראיות עצמאיות (F3).</p>`,'meetings');
}
/* ─ חוקרים וקרדיטים: מי מצא (מממצאי הגילוי והצפנים) ─ */
function people(N){
  const M=X.media[N.v]||{els:[]},F=X.finds[N.v]||[],o={};
  M.els.forEach(e=>{if(e.who)(o[e.who]=o[e.who]||[]).push(`צופן «${e.t}»`)});
  if(M.elsNote&&M.elsNote.who)(o[M.elsNote.who]=o[M.elsNote.who]||[]).push(`צופן «${M.elsNote.t}»`);
  F.forEach(d=>{if(d.who)(o[d.who]=o[d.who]||[]).push(`ממצא ${d.d}.2026`)});
  return Object.keys(o).map(k=>({who:k,what:o[k]}));
}
function peopleSec(N){
  const L=people(N);if(!L.length)return'';
  return sec('people','חוקרים וקרדיטים',`${L.length} ${L.length===1?'מי שמצא':'מי שמצאו'} משהו על ${fmt(N.v)}`,'שם המוצא מוצג כפי שנשמר בממצא או בפוסט. אין כאן דירוג ואין ציון.',
   `<ul class="cred">${L.map(p=>`<li><b>${esc(p.who)}</b><span>${p.what.map(esc).join(' · ')}</span></li>`).join('')}</ul>`,'people');
}
/* ─ משפחות מספרים: מחלקים, פירוק ושכנים בחומר ─ */
function familySec(N){
  const v=N.v,dv=divisors(v).filter(d=>d>1&&d<v),nb=(N.nb||[]).slice(0,8),fa=numFacts(v);
  if(!dv.length&&!nb.length&&!fa.length)return'';
  const kin=dv.filter(d=>D.N[d]).map(d=>`<a class="chip" href="#/number/${d}" data-quick="${d}"><b class="mono">${fmt(d)}</b> <small>מחלק</small></a>`).join('');
  const pr=isPrime(v)?'<span class="tag">ראשוני: אין לו מחלקים נוספים</span>':'';
  return sec('family','משפחת המספר',`${fmt(v)} במשפחת המספרים`,'מחלקים שיש להם דף חומר, שכנים לפי משקל בעץ, ותכונות שנכונות מהחשבון בלבד.',
   `${fa.length?`<div class="facts">${fa.map(f=>`<span data-cap="fact">${esc(f)}</span>`).join('')}</div>`:''}<div class="chips">${kin}${nb.map(n=>`<a class="chip" href="#/number/${n[0]}" data-quick="${n[0]}"><b class="mono">${n[0]}</b> <small>שכן · משקל ${n[1]}</small></a>`).join('')}${pr}</div>${dv.length&&!kin?`<p class="fine">מחלקים: ${dv.map(fmt).join(' · ')}. לאף אחד מהם עדיין אין חומר.</p>`:''}`,'family');
}
/* ─ כרטיסי «הבא»: בית מדרש, התכנסויות, רזיאל וממלכת המספרים. נעולים או ממתינים, ללא הבטחה ─ */
function nextSec(N){
  const live=S.flags==='live';
  const card=(i,t,d,tag,wt)=>`<div class="nx ${wt?'wait':''}" data-cap="next-${i}">${ic(wt?'lock':i==='beit'?'info':i==='conv'?'tree':i==='raz'?'raziel':'crown')}<div><b>${t}</b><p>${d}</p><span class="tag ${wt?'warn':'ok'}">${tag}</span></div></div>`;
  return sec('next','הצעד הבא','לאן ממשיכים מכאן','מקומות שיש להם בעלים נפרד. הם מוצגים כפי שהם היום, ללא הבטחה לפתיחה.',
   `<div class="nxs">${card('beit','בית מדרש','העמקה בלימוד סביב הערך, עם חזרה בדיוק לנקודה.','פתוח באתר (lock_books)',false)}${card('conv','התכנסות','נקודות המפגש של המספר עם ממצאים אחרים.',live?'נעול (lock_convergence)':'יעד: פתוח',live)}${card('raz','רזיאל','ניתוח והעמקה לפי מנוי ומכסה.',live?'נעול (lock_raziel_site)':'יעד: פתוח לפי הרשאה',live)}${card('king','ממלכת המספרים','מסע בין המספרים. בעלים נפרד.','לא הורחב כאן',true)}</div>`,'next');
}
/* מסע מוצע: המספר הבא בעץ שיש לו הכי הרבה חומר, שלא ביקרתם בו */
function journeyHTML(N){
  const seen=new Set(S.trail),c=(N.nb||[]).filter(n=>D.N[n[0]]&&!seen.has(n[0])).sort((a,b)=>(D.N[b[0]].rows||0)-(D.N[a[0]].rows||0))[0];
  if(!c)return'';
  return`<div class="jny" data-cap="journey">${ic('follow')}<span>מסע מוצע: <a href="#/number/${c[0]}" data-quick="${c[0]}"><b class="mono">${c[0]}</b></a> — שכן עם ${fmt(D.N[c[0]].rows||0)} שורות ערך שעוד לא ביקרתם בו.</span></div>`;
}
/* ─ כרטיס כניסת מספר בשער: הדף הוא הכניסה אל דף המספר ─ */
function featuredNumber(){
  /* נבחר אוטומטית: המספר העשיר ביותר בחומר שיש לו ביטוי מוביל והצלבה */
  const c=Object.values(D.N).filter(N=>N.cross&&N.cross.lead&&N.rows>0).sort((a,b)=>(x3of(b)-x3of(a))||(b.rows-a.rows))[0];
  return c||null;
}
function gateEntryCard(v){
  const N=v&&D.N[v]||featuredNumber();if(!N)return'';
  const T=tierOf(N),x3=x3of(N),L=N.cross&&N.cross.lead,ms=methodsList(N).length;
  return`<section class="gentry" aria-label="כניסה לדף המספר" data-cap="gate-number-entry"><div class="gcard"><div class="gh"><span class="kick">כניסה לדף מספר</span><span class="tag">${ic(T.def[0],1)} ${T.def[1]}</span></div>
   <a class="gnum mono gold" href="#/number/${N.v}" data-quick="${N.v}">${fmt(N.v)}</a>
   <div class="gm"><p class="gs">${fmt(N.distinct)} ביטויים · ${ms} שיטות${N.vn?` · ${N.vn} ${N.vn===1?'פסוק':'פסוקים'}`:''}${x3?` · ${x3} הצלבות ברף`:''}</p>${L?`<p class="gl"><small>ביטוי מוביל</small> <a href="${phH(L)}">«${esc(L)}»</a></p>`:''}
   <div class="r29-grp"><a class="r29-btn is-primary" href="#/number/${N.v}">פתחו את דף המספר</a><button class="r29-btn is-quiet" data-quick="${N.v}" type="button">הצצה מהירה</button></div></div></div></section>`;
}
/* ─ רצועת שיטות (שכבת האמנות של מצב מחקר) ─ */
function specStrip(N){
  const ms=methodsList(N),tot=ms.reduce((a,m)=>a+N.bm[m].length,0)||1;
  return`<div class="mstrip" role="img" aria-label="התפלגות הביטויים לפי שיטה">${ms.map(m=>`<i style="flex:${N.bm[m].length};background:${mcol(m)}" title="${esc(mLabel(m))} · ${N.bm[m].length}"></i>`).join('')}</div>`;
}
/* ─ הקשר בין מצבים: מקטע ↔ עדשה ─ */
const SEC2LENS={ai:'over',lead:'cross',bridges:'cross',meetings:'cross',eq:'gem',verses:'verses',worlds:'worlds',media:'evid',people:'evid',tree:'tree',time:'tree',family:'tree',math:'math',facts:'math',next:'tools',sig:'over',prism:'gem'};
const LENS2SEC={over:'ai',gem:'eq',cross:'bridges',verses:'verses',worlds:'worlds',evid:'media',tree:'tree',math:'math',tools:'next'};
function accentOf(N){
  const c={};for(const e of N.eq||[])c[e[2]]=(c[e[2]]||0)+1;
  const bm=N.bm||{},std=(bm['רגיל']||[]).length,hid=(bm['מסתתר']||[]).length;
  if(hid>std&&hid>0)return'hid';
  const top=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];
  return top||'g';
}
function leadSize(N){const L=N.cross&&N.cross.lead||'';return L.length<=7?'lp-l':L.length<=14?'lp-m':'lp-s'}
window.__S6={heNum,parseRef,vref,vrefLink,vid,numFacts,divisors,weights,composeOrder,meetings,meetingsSec,people,peopleSec,familySec,nextSec,journeyHTML,featuredNumber,gateEntryCard,specStrip,SEC2LENS,LENS2SEC,accentOf,leadSize};
})();
