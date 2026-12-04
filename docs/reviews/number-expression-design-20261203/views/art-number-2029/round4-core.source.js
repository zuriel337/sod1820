/* ═══ חלונית הגימטריות המרכזית — מראה לרכיב הקנוני NumberCore2029 (mode="page") ═══
   אותו רכיב משמש שלושה מקומות: החלונית המהירה (density=drawer, מראה של NumberDrawer2029 הקנונית),
   מקטע «חלונית הגימטריות» במצב גילוי, ועדשת «גימטריות» במצב מחקר. אין כאן מצב שלישי.
   קורא משותף אחד (rd): כל קריאה לפי (סוג, מפתח) מתבצעת פעם אחת ושני הצרכנים משתמשים בתוצאה. */
const RD={calls:{},hits:{},mem:{}};
function rd(kind,key,fn){const k=kind+'|'+key;if(k in RD.mem){RD.hits[kind]=(RD.hits[kind]||0)+1;return RD.mem[k]}RD.calls[kind]=(RD.calls[kind]||0)+1;return RD.mem[k]=fn()}
function coreReads(){return{calls:Object.assign({},RD.calls),hits:Object.assign({},RD.hits)}}
const dr=n=>1+((n-1)%9);
/* שמות פרמטרים קנוניים: focus (ביטוי) ו־method (שיטה). from ו־m מתקבלים כשמות חלופיים בקריאה בלבד */
function normQ(){const q=S.q||(S.q={});if(q.focus!=null){if(q.from==null)q.from=q.focus;delete q.focus}if(q.method!=null){if(q.m==null)q.m=q.method;delete q.method}}
function urlSync(){const base=location.hash.split('?')[0],o={};for(const k in S.q){o[k==='from'?'focus':k==='m'?'method':k]=S.q[k]}const u=new URLSearchParams(o).toString();history.replaceState(null,'',base+(u?'?'+u:''))}
function fullHref(v,expr,m){const q=new URLSearchParams();if(expr)q.set('focus',expr);if(m)q.set('method',m);const s=q.toString();return`#/number/${v}${s?'?'+s:''}`}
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
function coreSide(N,expr,meth,tab){return coreSystem(N)+coreZero(N)+coreWorlds(N)+coreRelated(N)+coreSeal(N)+coreInspector(N,expr,meth,tab)}
function coreActions(N,expr,meth){
  return`<div class="cpa" data-cap="core-actions"><a class="r29-btn is-quiet" href="#/number/${N.v}?lens=worlds" data-deep="1">${ic('tree')}<span>צא למסע</span></a><a class="r29-btn is-quiet" href="#/phrase/${encodeURIComponent(expr)}">${ic('prism')}<span>השווה שיטות</span></a><button class="r29-btn is-quiet" type="button" data-xp="raziel">${ic('raziel')}<span>שאל את רזיאל</span></button></div>`;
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
  const side=filled?`<div class="cpside" data-filled="1">${coreSide(N,expr,meth,st.tab)}</div>`:`<div class="cpside" data-lazy="1" aria-busy="true"><p class="fine">טוען שכבות…</p></div>`;
  const main=coreResult(N,expr,items,meth)+coreConn(N,expr)+coreHidden(N,expr,drawer)+coreActions(N,expr,meth);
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
  slot.innerHTML=coreSide(N,expr,meth,s.tab);slot.removeAttribute('data-lazy');slot.removeAttribute('aria-busy');slot.setAttribute('data-filled','1');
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
  const full=$('[data-full],[data-cp-full]',root);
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
