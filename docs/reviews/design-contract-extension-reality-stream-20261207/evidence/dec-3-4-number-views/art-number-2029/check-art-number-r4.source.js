const {chromium}=require('playwright');
const url='file://'+process.cwd()+'/site/index.html';
const res=[];const ok=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' '+x:''));
(async()=>{
const b=await chromium.launch();
for(const vp of [{width:390,height:844},{width:1440,height:900}]){
 const c=await b.newContext({viewport:vp,locale:'he-IL'});const p=await c.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 const T=vp.width+' ';
 const go=async h=>{await p.goto(url+h);await p.waitForTimeout(700);await p.evaluate(()=>document.querySelectorAll('.rv').forEach(x=>x.classList.add('in')))};
 /* ─ גילוי: החלונית המרכזית כמקטע, אחרי המוביל ─ */
 await go('#/number/1820');
 ok(T+'discovery has central panel section',await p.locator('#s-core .cp[data-mode="page"]').count()===1);
 const ord=await p.evaluate(()=>window.__S6.composeOrder(D.N[1820]).join(','));
 ok(T+'core section after lead',ord.indexOf('core')>ord.indexOf('lead')&&ord.indexOf('core')>-1,ord);
 await p.locator('#s-core').scrollIntoViewIfNeeded();await p.waitForTimeout(500);
 ok(T+'lazy side filled on approach',await p.locator('#s-core .cpside[data-filled]').count()===1);
 for(const k of ['core-result','core-methods','core-regs','core-conn','core-hidden','core-actions','core-system','core-zero','core-worlds','core-related','core-seal','core-inspector','raziel-companion'])
  ok(T+'capability '+k,await p.locator('#s-core [data-cap="'+k+'"]').count()>=1);
 ok(T+'result shows value',/\d/.test(await p.textContent('#s-core [data-cpv]')));
 ok(T+'canonical full-page link has focus+method',await p.evaluate(()=>/\?focus=.+&method=.+/.test(decodeURIComponent(document.querySelector('#s-core [data-cp-full]').getAttribute('href')))));
 /* החלפת ביטוי ושיטה: נשמרים בכתובת הקנונית */
 const chipsN=await p.locator('#s-core [data-cp="expr"]').count();
 ok(T+'regular-expression chips',chipsN>=2,String(chipsN));
 const before=await p.textContent('#s-core .cpex');
 await p.locator('#s-core [data-cp="expr"]:not([aria-pressed="true"])').first().click();await p.waitForTimeout(250);
 const after=await p.textContent('#s-core .cpex');
 ok(T+'expression switch updates result',after!==before,before+' → '+after);
 ok(T+'url keeps focus (canonical name)',/focus=/.test(await p.evaluate(()=>location.hash))&&!/[?&]from=/.test(await p.evaluate(()=>location.hash)));
 ok(T+'focus returns to pressed chip',await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.cp==='expr'));
 const m2=await p.locator('#s-core [data-cp="meth"]:not([aria-pressed="true"])').first();
 const m2k=await m2.getAttribute('data-m');await m2.click();await p.waitForTimeout(250);
 ok(T+'method switch keeps expression',(await p.textContent('#s-core .cpex'))===after);
 ok(T+'url keeps method (canonical name)',(await p.evaluate(()=>decodeURIComponent(location.hash))).includes('method='+m2k));
 ok(T+'method switch syncs equal-gematria cloud',await p.evaluate(k=>{const c=document.querySelector('.eqs .chip[aria-pressed="true"]');return !c||c.dataset.m===k||!document.querySelector('.eqs .chip[data-m="'+k+'"]')},m2k));
 /* ─ מעבר למחקר: אותה חלונית בעדשת גימטריות, אותו ביטוי ושיטה ─ */
 const hashBefore=await p.evaluate(()=>location.hash);
 const exprBefore=await p.textContent('#s-core .cpex');
 await p.evaluate(()=>{document.querySelector('[data-md="research"]')&&document.querySelector('[data-md="research"]').click()});
 await p.waitForTimeout(500);
 await p.evaluate(()=>{const b=document.querySelector('[data-lens="gem"]');b&&b.click()});await p.waitForTimeout(500);
 ok(T+'research gem lens has the same panel',await p.locator('.rsx .cp[data-mode="page"]').count()===1);
 ok(T+'research panel keeps expression',(await p.textContent('.rsx .cpex'))===exprBefore);
 ok(T+'url unchanged by mode switch',(await p.evaluate(()=>location.hash)).includes('focus='));
 await p.locator('.rsx .cp').scrollIntoViewIfNeeded();await p.waitForTimeout(500);
 ok(T+'research side filled',await p.locator('.rsx .cpside[data-filled]').count()===1);
 ok(T+'research keeps the gematria table',await p.locator('.rsx .gemt').count()===1);
 await p.evaluate(()=>{document.querySelector('[data-md="discover"]').click()});await p.waitForTimeout(600);
 ok(T+'back to discovery keeps expression',await p.locator('#s-core .cp').count()===1&&(await p.textContent('#s-core .cpex'))===exprBefore);
 /* ─ חלונית מהירה: מראה NumberDrawer2029 + הפניה לדף המלא ─ */
 await go('#/number/1820');
 await p.evaluate(()=>window.__S6.coreReads&&0);
 const reads0=await p.evaluate(()=>window.__S6.coreReads());
 await p.click('#bmo');await p.click('#qk');await p.waitForTimeout(450);
 ok(T+'drawer has central panel (drawer density)',await p.locator('#qd .cp[data-mode="drawer"]').count()===1);
 ok(T+'drawer labelled as canonical NumberDrawer2029',/NumberDrawer2029/.test(await p.textContent('#qd')));
 ok(T+'drawer has exactly one data-full link',await p.locator('#qd [data-full]').count()===1);
 ok(T+'drawer full link ≥44px',(await p.locator('#qd [data-full]').boundingBox()).height>=43.5);
 ok(T+'drawer full link text',/פתח דף מלא/.test(await p.textContent('#qd [data-full]')));
 await p.locator('#qd [data-cp="meth"]:not([aria-pressed="true"])').first().click();await p.waitForTimeout(200);
 const sel=await p.evaluate(()=>({m:document.querySelector('#qd .cp').dataset.method,e:document.querySelector('#qd .cp').dataset.expr,h:document.querySelector('#qd [data-full]').getAttribute('href')}));
 const qp=new URLSearchParams(sel.h.split('?')[1]||'');ok(T+'drawer link carries selected expr+method',qp.get('focus')===sel.e&&qp.get('method')===sel.m,sel.h);
 ok(T+'drawer selection does not rewrite page URL',!/method=/.test(await p.evaluate(()=>location.hash)));
 await p.locator('#qd .cpd > summary').click();await p.waitForTimeout(300);
 ok(T+'drawer lazy layers load on demand',await p.locator('#qd .cpside[data-filled]').count()===1);
 ok(T+'drawer keeps focus inside',await p.evaluate(()=>document.querySelector('#qd').contains(document.activeElement)));
 await p.click('#qd [data-full]');await p.waitForTimeout(700);
 const h=await p.evaluate(()=>location.hash);const hp=new URLSearchParams(h.split('?')[1]||'');
 ok(T+'full page opens with same expr+method',hp.get('focus')===sel.e&&hp.get('method')===sel.m&&/#\/number\/1820/.test(h),h);
 ok(T+'full page panel adopts the selection',await p.evaluate(s=>{const r=document.querySelector('#s-core .cp');return r&&r.dataset.expr===s.e&&r.dataset.method===s.m},sel));
 const reads1=await p.evaluate(()=>window.__S6.coreReads());
 ok(T+'no duplicate reads for same expression (items)',(reads1.calls.items||0)<=(reads0.calls.items||0)+3,JSON.stringify(reads1.calls));
 ok(T+'shared reader served repeats from memory',(reads1.hits.items||0)>=1,JSON.stringify(reads1.hits));
 /* ─ כתובת קנונית: from/m מתקבלים כחלופה, והכתובת מתיישרת ─ */
 await go('#/number/1820');const alt=await p.evaluate(()=>D.N[1820].eq[3][0]);
 await go('#/number/1820?from='+encodeURIComponent(alt)+'&m='+encodeURIComponent('גדול'));
 await p.locator('#s-core').scrollIntoViewIfNeeded();await p.waitForTimeout(400);
 ok(T+'legacy aliases accepted',(await p.evaluate(()=>document.querySelector('#s-core .cp').dataset.expr))===alt);
 /* SEO */
 const seo=await p.evaluate(()=>({can:(document.querySelector('link[rel=canonical]')||{}).href,rob:(document.querySelector('meta[name=robots]')||{}).content,ld:document.getElementById('ld').textContent}));
 ok(T+'canonical has no query',/\/number\/1820$/.test(seo.can||''),seo.can);
 ok(T+'robots index',/^index/.test(seo.rob||''));
 ok(T+'json-ld has ItemList',/ItemList/.test(seo.ld));
 /* search */
 await p.locator('#s-core .cpq input').fill('1237');await p.keyboard.press('Enter');await p.waitForTimeout(500);
 ok(T+'panel search navigates to number',/#\/number\/1237/.test(await p.evaluate(()=>location.hash)));
 /* אין גלישה אופקית */
 ok(T+'no horizontal overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 ok(T+'no page errors',errs.length===0,errs.slice(0,2).join('|'));
 await c.close();
}
await b.close();
console.log(res.join('\n'));console.log('FAILS:',res.filter(x=>x.startsWith('FAIL')).length,'of',res.length);
})();
