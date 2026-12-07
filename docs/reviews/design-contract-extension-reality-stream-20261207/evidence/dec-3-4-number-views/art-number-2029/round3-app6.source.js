/* ═══ 337 · סבב ג׳: תקן פסוקים · קומפוזיציה אוטומטית · מפגשי שיטות · כרטיסי חומר · כרטיס כניסת מספר ═══ */
(function(){'use strict';
const A=window.__A,P=window.__P,Q=window.__Q,{$,$$,esc,fmt,S,FAMC,FAMN,mLabel,SITE,isPrime,divCount,factor,fstr,hd,stdVal}=A;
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
  W.core=hasEq?(W.lead?W.lead-0.5:80):0;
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
const SEC2LENS={core:'gem',ai:'over',lead:'cross',bridges:'cross',meetings:'cross',eq:'gem',verses:'verses',worlds:'worlds',media:'evid',people:'evid',tree:'tree',time:'tree',family:'tree',math:'math',facts:'math',next:'tools',sig:'over',prism:'gem'};
const LENS2SEC={over:'ai',gem:'eq',cross:'bridges',verses:'verses',worlds:'worlds',evid:'media',tree:'tree',math:'math',tools:'next'};
function accentOf(N){
  const c={};for(const e of N.eq||[])c[e[2]]=(c[e[2]]||0)+1;
  const bm=N.bm||{},std=(bm['רגיל']||[]).length,hid=(bm['מסתתר']||[]).length;
  if(hid>std&&hid>0)return'hid';
  const top=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];
  return top||'g';
}
function leadSize(N){const L=N.cross&&N.cross.lead||'';return L.length<=7?'lp-l':L.length<=14?'lp-m':'lp-s'}
/*CORE*/
/* ═══ חלונית הגימטריות המרכזית — מראה לרכיב הקנוני NumberCore2029 (mode="page") ═══
   אותו רכיב משמש שלושה מקומות: החלונית המהירה (density=drawer, מראה של NumberDrawer2029 הקנונית),
   מקטע «חלונית הגימטריות» במצב גילוי, ועדשת «גימטריות» במצב מחקר. אין כאן מצב שלישי.
   קורא משותף אחד (rd): כל קריאה לפי (סוג, מפתח) מתבצעת פעם אחת ושני הצרכנים משתמשים בתוצאה. */
const RD={calls:{},hits:{},mem:{}};
function rd(kind,key,fn){const k=kind+'|'+key;if(k in RD.mem){RD.hits[kind]=(RD.hits[kind]||0)+1;return RD.mem[k]}RD.calls[kind]=(RD.calls[kind]||0)+1;return RD.mem[k]=fn()}
function crossSync(){$$('.cp [data-cp-full],#qd [data-full]').forEach(a=>{const h=a.getAttribute('href')||'',i=h.indexOf('?'),p=i<0?h:h.slice(0,i),u=new URLSearchParams(i<0?'':h.slice(i+1));if(S.q.cross&&onNumPage(p.replace('#/number/','')))u.set('cross',S.q.cross);else u.delete('cross');const s=u.toString();a.setAttribute('href',p+(s?'?'+s:''))})}
function coreReads(){return{calls:Object.assign({},RD.calls),hits:Object.assign({},RD.hits)}}
const dr=n=>1+((n-1)%9);
/* שמות פרמטרים קנוניים: focus (ביטוי) ו־method (שיטה). from ו־m מתקבלים כשמות חלופיים בקריאה בלבד */
function normQ(){const q=S.q||(S.q={});if(q.focus!=null){if(q.from==null)q.from=q.focus;delete q.focus}if(q.method!=null){if(q.m==null)q.m=q.method;delete q.method}}
function urlSync(){const base=location.hash.split('?')[0],o={};for(const k in S.q){o[k==='from'?'focus':k==='m'?'method':k]=S.q[k]}const u=new URLSearchParams(o).toString();history.replaceState(null,'',base+(u?'?'+u:''))}
function onNumPage(v){return location.hash.split('?')[0]==='#/number/'+v}
function fullHref(v,expr,m){const q=new URLSearchParams();if(expr)q.set('focus',expr);if(m)q.set('method',m);if(S.q&&S.q.cross&&onNumPage(v))q.set('cross',S.q.cross);const s=q.toString();return`#/number/${v}${s?'?'+s:''}`}
function coreExpr(N,want){
  const ok=t=>!!t&&(N.eq||[]).some(e=>e[0]===t);
  if(ok(want))return want;
  if(ok(S.q&&S.q.from))return S.q.from;
  return (N.cross&&N.cross.lead)||((N.eq||[])[0]||[])[0]||'';
}
function coreItems(expr){return rd('items',expr,()=>P.itemsFor(expr).filter(x=>x.v>0))}
function coreMethod(N,items,want){
  if(want&&items.some(x=>x.m===want))return want;
  const same=items.filter(x=>x.v===N.v);
  return ((same.find(x=>x.m==='רגיל')||same[0]||items.find(x=>x.m==='רגיל')||items[0])||{}).m||'';
}
const KINDS=[['calc','חישוב'],['learn','למד'],['raziel','רזיאל'],['worlds','עולמות']];
function coreHead(N,drawer){
  return`<div class="cph"><span class="kick">${drawer?'חלונית המספר':'חלונית הגימטריות'}</span><span class="tag live">${drawer?'NumberDrawer2029 · החלונית הקנונית':'NumberCore2029 · הרכיב המרכזי'}</span></div>`;
}
function coreSearch(){return`<form class="cpq" role="search" data-cpq><input type="search" aria-label="חפש מילה ביטוי או מספר" placeholder="חפש מילה · ביטוי · מספר" autocomplete="off"><button class="r29-btn is-quiet" type="submit">חפש</button></form>`}
function coreRegs(N,expr,drawer){
  const regs=(((N.bm&&N.bm['רגיל'])||N.eq)||[]).map(e=>e[0]);if(!regs.length)return'';
  const list=[expr].concat(regs.filter(t=>t!==expr)).slice(0,drawer?6:14),rest=regs.length-list.filter(t=>regs.includes(t)).length;
  return`<div class="cpr" data-cap="core-regs"><small>ביטויים רגילים על ${fmt(N.v)}</small><div class="chips">${list.map(t=>`<button class="chip" type="button" data-cp="expr" data-t="${esc(t)}" aria-pressed="${t===expr}">${esc(t)}</button>`).join('')}${rest>0?`<a class="chip" href="#/number/${N.v}" data-jump="eq">ועוד ${fmt(rest)} בגימטריות השוות</a>`:''}</div></div>`;
}
function coreMethods(items,meth,more){
  const six=items.slice(0,6),rest=items.slice(6);
  const chip=x=>`<button class="chip" type="button" data-cp="meth" data-m="${esc(x.m)}" aria-pressed="${x.m===meth}" style="--c:${mcol(x.m)}">${esc(mLabel(x.m))} <b class="mono">${fmt(x.v)}</b></button>`;
  return`<div class="cpm" role="group" aria-label="שיטות הגימטריה של הביטוי" data-cap="core-methods"><small>שש שיטות ראשיות · כל השאר בעומק</small><div class="chips">${six.map(chip).join('')}${rest.length?`<button class="chip" type="button" data-cp="more" aria-expanded="${more}">עוד ${rest.length} שיטות</button>`:''}</div>${rest.length?`<div class="chips cpmore" ${more?'':'hidden'}>${rest.map(chip).join('')}</div>`:''}</div>`;
}
function coreResult(N,expr,items,meth){
  const it=items.find(x=>x.m===meth);
  if(!it)return`<div class="cpres" data-cap="core-result"><span class="kick">התוצאה הפעילה</span><p class="fine">תוצאת השיטה אינה זמינה לביטוי הזה.</p></div>`;
  const same=it.v===N.v;
  return`<div class="cpres" data-cap="core-result"><span class="kick">התוצאה הפעילה</span><div class="cprow"><a class="cpex" href="${phH(expr)}">«${esc(expr)}»</a><span class="mb" style="--c:${mcol(meth)}"><i></i>${esc(mLabel(meth))}</span><b class="mono gold cpv" data-cpv>${fmt(it.v)}</b></div><p class="fine">${same?'תוצאת השיטה זהה למספר הדף.':`תוצאת השיטה שונה ממספר הדף. <a href="#/number/${it.v}" data-quick="${it.v}">פתח דף מספר ${fmt(it.v)}</a>.`} <span class="tag ok">הביטוי נשמר</span> החלפת שיטה משנה את התוצאה, לא את הביטוי.</p></div>`;
}
function coreConn(N,expr){
  const m=meetings(N).find(r=>r.t===expr);
  return`<div class="cpg" data-cap="core-conn"><h3>התכנסויות וחיבורים</h3>${m?`<p><b>מפגש בין שיטות:</b> «${esc(expr)}» שווה ${fmt(N.v)} ב־${m.ms.length} שיטות <span class="bms">${m.ms.map(k=>`<span class="mb" style="--c:${mcol(k)}"><i></i>${esc(mLabel(k))}</span>`).join('')}</span></p>`:'<p class="fine">אין כרגע התכנסות נוספת להצגה בשיטה הזאת.</p>'}<p class="fine">מפגש בין שיטות הוא כלי נפרד, ואינו נספר כהצלבה נסתרת.</p></div>`;
}
function coreHidden(N,expr,drawer){
  const c=rd('cross',expr,()=>X.cph[expr]||null),rows=(c&&c.rows)||[];
  if(!rows.length)return`<div class="cpg" data-cap="core-hidden"><h3>הצלבה נסתרת</h3><p class="fine">לא חושבה הצלבה נסתרת לביטוי הזה, ולכן היא אינה מוצגת כאילו חושבה. זו אינה תוצאה ריקה.</p></div>`;
  const lim=drawer?3:6,vals=(D.P[expr]||{}).rows||{};
  return`<div class="cpg" data-cap="core-hidden"><h3>הצלבה נסתרת <span class="tag ok">${rows.length}</span></h3><ul class="cpl">${rows.slice(0,lim).map(r=>`<li><a href="${phH(r[0])}">${esc(r[0])}</a><span class="bms">${r[1].map(k=>`<span class="mb" style="--c:${mcol(k)}"><i></i>${esc(mLabel(k))}${vals[k]?` <b class="mono">${fmt(vals[k])}</b>`:''}</span>`).join('')}</span>${r[1].length>=3?'<span class="tag ok">הצלבה ברף</span>':'<span class="tag warn">התאמה מעניינת</span>'}</li>`).join('')}</ul>${rows.length>lim?`<a class="lnk" href="#/number/${N.v}?lens=cross" data-deep="1">כל ההצלבה במחקר המקומי (${rows.length})</a>`:''}<p class="fine">הצלבה היא רמז לבדיקה, לא הוכחה לקשר סמנטי.</p></div>`;
}
function coreSystem(N){
  const f=numFacts(N.v),dv=divisors(N.v),pr=isPrime(N.v);
  return`<div class="cpg" data-cap="core-system"><h3>שיטות המערכת <small>נגזרות סביב ${fmt(N.v)}</small></h3><div class="facts">${pr?'<span>מספר ראשוני</span>':`<span>${dv.length} מחלקים</span><span>פירוק: ${esc(fstr(N.v))}</span>`}${f.map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>`;
}
function coreZero(N){
  const peers=rd('zero',N.v,()=>Object.values(D.N).filter(n=>n.v!==N.v&&n.rows>0&&dr(n.v)===dr(N.v)&&String(n.v).length!==String(N.v).length).sort((a,b)=>b.rows-a.rows).slice(0,4));
  return`<div class="cpg" data-cap="core-zero"><h3>סולם האפס</h3><p class="fine">אותו שורש ספרתי (${dr(N.v)}) · סדר גודל אחר · נגזרת, לא שוויון.</p><div class="chips">${peers.length?peers.map(n=>`<a class="chip" href="#/number/${n.v}" data-quick="${n.v}"><b class="mono">${fmt(n.v)}</b></a>`).join(''):'<span class="tag">אין בחומר</span>'}</div></div>`;
}
function coreWorlds(N){
  const W=N.worlds&&N.worlds.w||[];
  return`<div class="cpg" data-cap="core-worlds"><h3>עולמות</h3>${W.length?`<div class="chips">${W.slice(0,4).map(w=>`<a class="chip" href="#/number/${N.v}?lens=worlds" data-deep="1">${esc(w[0])} <small>${w[1].length+w[2].length}</small></a>`).join('')}</div><a class="lnk" href="#/number/${N.v}?lens=worlds" data-deep="1">פתח עולם ↗</a>`:`<p class="fine">אין כרגע עולם מחקר זמין ל־${fmt(N.v)}.</p>`}</div>`;
}
function coreRelated(N){
  const nb=(N.nb||[]).slice(0,6);
  return`<div class="cpg" data-cap="core-related"><h3>מספרים קרובים</h3>${nb.length?`<div class="chips">${nb.map(n=>`<a class="chip" href="#/number/${n[0]}" data-quick="${n[0]}"><b class="mono">${n[0]}</b></a>`).join('')}</div>`:'<p class="fine">אין שכנים בחומר.</p>'}</div>`;
}
function coreSeal(N){
  const M=X.media[N.v]||{els:[],vid:[]};
  const L=[['ביטויים',N.distinct>0],['שיטות',methodsList(N).length>1],['פסוקים',N.vn>0],['הצלבה',!!bridgeData(N)],['עולמות',!!(N.worlds&&N.worlds.w&&N.worlds.w.length)],['מדיה',(M.els.length+M.vid.length)>0],['פוסטים',(N.posts||[]).length>0]];
  const on=L.filter(x=>x[1]).length;
  return`<div class="cpg" data-cap="core-seal"><h3>חיי המספר <span class="tag">${on} מתוך ${L.length}</span></h3><div class="seal" role="img" aria-label="${on} שכבות פעילות מתוך ${L.length}">${L.map(x=>`<i class="${x[1]?'on':''}" title="${esc(x[0])}"></i>`).join('')}</div><p class="fine">שכבות פעילות: ${L.filter(x=>x[1]).map(x=>x[0]).join(' · ')||'—'}. זהו כיסוי חומר, לא ציון אמת.</p></div>`;
}
function coreInspector(N,expr,meth,tab){
  const inf=X.meth[meth]||['',''];
  const W=((N.worlds&&N.worlds.w)||[]).filter(w=>w[1].includes(expr)||w[2].includes(expr));
  const body={
   calc:`<p><b style="color:${mcol(meth)}">${esc(mLabel(meth))}</b> · ${esc(inf[0])}${inf[1]?' · '+esc(inf[1]):''}</p>${P.lettersHTML(expr)||'<p class="fine">פירוט אות־אות זמין לביטויים עד 26 תווים.</p>'}`,
   learn:`<p>למדו את השיטה בבית המדרש. החזרה אל כאן שומרת את אותו ביטוי ואת אותה שיטה.</p><button class="r29-btn is-quiet" type="button" data-toast="בית המדרש פתוח באתר. בתצוגה אין מעבר">למדו את השיטה בבית המדרש</button>`,
   raziel:`<p>אותו רזיאל: אפשר להסביר את השיטה, להשוות אותה לשיטות אחיות או לבחור את הצעד המחקרי הבא. הוא מלווה את הדף ואינו מצב נוסף.</p><div class="r29-grp"><button class="r29-btn is-quiet" type="button" data-xp="raziel">פתח את רזיאל</button><span class="tag warn">שכבת ליווי · עתידית</span></div>`,
   worlds:W.length?`<p>עולמות המחקר המחוברים כרגע ל־«${esc(expr)}»:</p><div class="chips">${W.map(w=>`<a class="chip" href="#/number/${N.v}?lens=worlds" data-deep="1">${esc(w[0])}</a>`).join('')}</div><p class="fine">הם הקשר, לא תוצאה של השיטה עצמה.</p>`:`<p class="fine">אין כרגע עולם מחקר זמין ל־«${esc(expr)}».</p>`}[tab];
  return`<div class="cpg cpi" data-cap="core-inspector"><h3>פירוט השיטה</h3><div class="seg cpt" role="tablist" aria-label="פירוט השיטה">${KINDS.map(k=>`<button type="button" role="tab" class="chip" data-cp="tab" data-tab="${k[0]}" aria-selected="${k[0]===tab}" aria-pressed="${k[0]===tab}">${k[1]}</button>`).join('')}</div><div class="cpi-b" role="tabpanel">${body}</div></div>`;
}
function coreSide(N,expr,meth,tab,drawer){return coreSystem(N)+coreZero(N)+coreWorlds(N)+coreRelated(N)+coreSeal(N)+(drawer?coreInspector(N,expr,meth,tab):'')}
function coreActions(N,expr,meth){
  return`<div class="cpa" data-cap="core-actions"><a class="r29-btn is-quiet" href="#/number/${N.v}?lens=worlds" data-deep="1">${ic('tree')}<span>צא למסע</span></a><a class="r29-btn is-quiet" href="#/phrase/${encodeURIComponent(expr)}">${ic('gem')}<span>השווה שיטות</span></a><button class="r29-btn is-quiet" type="button" data-xp="raziel">${ic('raziel')}<span>שאל את רזיאל</span></button></div>`;
}
function coreRaziel(){
  return`<div class="cprz" data-cap="raziel-companion">${ic('raziel')}<div><b>רזיאל · שכבת ליווי</b><p>מעל שני המצבים, לא מצב שלישי. ההסבר, ההשוואה והצעד הבא ילכו עם הביטוי והשיטה שבחרתם.</p></div><span class="tag warn">עתידי · נעול</span></div>`;
}
function coreFull(N,expr,meth,drawer){
  const h=fullHref(N.v,expr,meth);
  return`<div class="cpfullrow"><a class="r29-btn is-primary cpfull" href="${h}" ${drawer?'data-full="1"':'data-cp-full="1"'}>פתח דף מלא ↗</a><small class="mono" dir="ltr">/number/${N.v}?focus=…&amp;method=…</small></div>`;
}
function coreInner(N,st,filled){
  const drawer=st.mode==='drawer';
  const expr=coreExpr(N,st.expr),items=coreItems(expr),meth=coreMethod(N,items,st.method);
  const side=filled?`<div class="cpside" data-filled="1">${coreSide(N,expr,meth,st.tab,drawer)}</div>`:`<div class="cpside" data-lazy="1" aria-busy="true"><p class="fine">טוען שכבות…</p></div>`;
  const main=coreResult(N,expr,items,meth)+coreConn(N,expr)+coreHidden(N,expr,drawer)+coreActions(N,expr,meth)+(drawer?'':coreInspector(N,expr,meth,st.tab));
  return coreHead(N,drawer)+(drawer?coreFull(N,expr,meth,true):'')+coreSearch()+coreRegs(N,expr,drawer)+coreMethods(items,meth,st.more==='1')+
   (drawer?`${main}<details class="cpd" ${st.dopen==='1'?'open':''}><summary class="r29-btn is-quiet">שכבות נוספות: שיטות המערכת, סולם האפס, עולמות, מספרים קרובים, פירוט</summary>${side}</details>`:
    `<div class="cpgrid"><div class="cpmain">${main}</div>${side}</div>`)+coreRaziel()+(drawer?'':coreFull(N,expr,meth,false));
}
function corePanel(N,o){
  o=o||{};const st={mode:o.mode==='drawer'?'drawer':'page',expr:o.expr,method:o.method||(S.q&&S.q.m),more:'0',tab:'calc',dopen:'0'};
  const expr=coreExpr(N,st.expr),meth=coreMethod(N,coreItems(expr),st.method);
  return`<div class="cp ${st.mode}" data-cpr data-cap="core-panel" data-v="${N.v}" data-mode="${st.mode}" data-expr="${esc(expr)}" data-method="${esc(meth)}" data-more="0" data-tab="calc" data-dopen="0" data-filled="0">${coreInner(N,st,false)}</div>`;
}
function stOf(root){return{mode:root.dataset.mode,expr:root.dataset.expr,method:root.dataset.method,more:root.dataset.more,tab:root.dataset.tab,dopen:root.dataset.dopen}}
function coreRender(root){const N=D.N[+root.dataset.v];if(!N)return;root.innerHTML=coreInner(N,stOf(root),root.dataset.filled==='1');coreMount(root)}
function coreFill(root){
  if(root.dataset.filled==='1')return;
  const N=D.N[+root.dataset.v];if(!N)return;
  root.dataset.filled='1';const s=stOf(root);
  const slot=$('.cpside[data-lazy]',root);if(!slot)return;
  const expr=coreExpr(N,s.expr),meth=coreMethod(N,coreItems(expr),s.method);
  slot.innerHTML=coreSide(N,expr,meth,s.tab,s.mode==='drawer');slot.removeAttribute('data-lazy');slot.removeAttribute('aria-busy');slot.setAttribute('data-filled','1');
  if(window.applyLang)try{window.applyLang()}catch(e){}
}
let coreIO=null;
function coreMount(scope){
  $$('.cp',scope||document).forEach(root=>{
    if(root.dataset.filled==='1')return;
    if(root.dataset.mode==='drawer')return;/* במצב חלונית: הטעינה בפתיחת «שכבות נוספות» */
    if(root.dataset.mnt==='1')return;root.dataset.mnt='1';
    if(!('IntersectionObserver' in window)){coreFill(root);return}
    coreIO=coreIO||new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){coreIO.unobserve(x.target);coreFill(x.target)}}),{rootMargin:'700px 0px'});
    coreIO.observe(root);
  });
}
function syncEq(m){const c=$$('.eqs .chip[data-m]').find(x=>x.dataset.m===m);if(c&&c.getAttribute('aria-pressed')!=='true')c.click()}
/* מצב החלון הקנוני נשמר גם כשמחליפים שיטה בגימטריות השוות */
function coreSync(m){$$('.cp[data-mode="page"]').forEach(root=>{const N=D.N[+root.dataset.v];if(!N)return;const it=coreItems(coreExpr(N,root.dataset.expr));if(it.some(x=>x.m===m)&&root.dataset.method!==m){root.dataset.method=m;coreRender(root)}})}
function coreHandle(t){
  const b=t.closest('[data-cp]');if(!b)return false;
  const root=b.closest('[data-cpr]');if(!root)return false;
  const N=D.N[+root.dataset.v];if(!N)return true;
  const k=b.dataset.cp,drawer=root.dataset.mode==='drawer';
  if(k==='expr'){root.dataset.expr=b.dataset.t;const it=coreItems(b.dataset.t);root.dataset.method=coreMethod(N,it,root.dataset.method)}
  else if(k==='meth')root.dataset.method=b.dataset.m;
  else if(k==='more')root.dataset.more=root.dataset.more==='1'?'0':'1';
  else if(k==='tab')root.dataset.tab=b.dataset.tab;
  else return false;
  const dp=$('.cpd',root);if(dp)root.dataset.dopen=dp.open?'1':'0';
  coreRender(root);
  const again=$$('[data-cp="'+k+'"]',root).find(x=>k==='expr'?x.dataset.t===root.dataset.expr:k==='meth'?x.dataset.m===root.dataset.method:k==='tab'?x.dataset.tab===root.dataset.tab:true);
  again&&again.focus&&again.focus({preventScroll:true});
  if(!drawer&&(k==='expr'||k==='meth')){S.q.from=root.dataset.expr;S.q.m=root.dataset.method;urlSync();syncEq(root.dataset.method)}
  return true;
}
document.addEventListener('submit',e=>{
  const f=e.target.closest&&e.target.closest('[data-cpq]');if(!f)return;
  e.preventDefault();const q=(f.querySelector('input').value||'').trim();if(!q)return;
  location.hash=/^\d+$/.test(q)?'#/number/'+q:'#/phrase/'+encodeURIComponent(q);
});
/* פתיחת «שכבות נוספות» בחלונית: טעינה לפי דרישה (אירוע toggle אינו בועה, לכן לכידה) */
document.addEventListener('toggle',e=>{
  const d=e.target;if(!(d&&d.classList&&d.classList.contains('cpd')))return;
  const root=d.closest('[data-cpr]');if(!root)return;
  root.dataset.dopen=d.open?'1':'0';if(d.open)coreFill(root);
},true);
if('MutationObserver' in window){let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;coreMount(document)})}).observe(document.body||document.documentElement,{childList:true,subtree:true})}

window.__S6={crossSync,corePanel,coreHandle,coreSync,coreMount,coreFill,coreReads,normQ,urlSync,fullHref,heNum,parseRef,vref,vrefLink,vid,numFacts,divisors,weights,composeOrder,meetings,meetingsSec,people,peopleSec,familySec,nextSec,journeyHTML,featuredNumber,gateEntryCard,specStrip,SEC2LENS,LENS2SEC,accentOf,leadSize};
})();
