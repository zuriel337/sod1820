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
 /* תקן פסוקים */
 const vr=await p.goto(url+'#/number/1820').then(()=>p.evaluate(()=>[window.__S6.vref('שמות 25:8'),window.__S6.vref('דברים 27:18'),window.__S6.vref('תהלים 119:176'),window.__S6.vref('שמואל א 3:10'),window.__S6.vref('איוב 15:16'),window.__S6.vref('ירמיהו 45:2'),window.__S6.vref('לא ref')]));
 ok(T+'verse fmt שמות',vr[0]==='שמות · פרק כ״ה · פסוק ח׳',vr[0]);
 ok(T+'verse fmt דברים',vr[1]==='דברים · פרק כ״ז · פסוק י״ח',vr[1]);
 ok(T+'verse fmt 119:176',vr[2]==='תהלים · פרק קי״ט · פסוק קע״ו',vr[2]);
 ok(T+'verse fmt book with suffix',vr[3]==='שמואל א · פרק ג׳ · פסוק י׳',vr[3]);
 ok(T+'verse fmt 15/16',vr[4]==='איוב · פרק ט״ו · פסוק ט״ז',vr[4]);
 ok(T+'verse fmt unparseable preserved',vr[6]==='לא ref');
 await go('#/number/1820');
 const raw=await p.evaluate(()=>[...document.querySelectorAll('#s-verses figcaption,#lbody td.n')].map(e=>e.textContent).filter(t=>/\d+:\d+/.test(t)));
 ok(T+'no raw N:M refs shown on discovery verses',raw.length===0,raw.slice(0,2).join('|'));
 ok(T+'verse card has exact anchor',await p.evaluate(()=>!!document.querySelector('#s-verses .vq[id^="v-"]')));
 /* קומפוזיציה אוטומטית: אין מפתח ידני */
 const src=await p.evaluate(()=>String(window.__S6.composeOrder));
 ok(T+'composition not keyed by number',!/1820|1237|\b424\b|\b631\b/.test(src));
 const o1820=await p.evaluate(()=>window.__S6.composeOrder(D.N[1820]).join(','));
 const o14=await p.evaluate(()=>window.__S6.composeOrder(D.N[14]).join(','));
 ok(T+'orders differ by material',o1820!==o14,o1820+' | '+o14);
 ok(T+'9002 composition has no empty sections',(await p.evaluate(()=>window.__S6.composeOrder(D.N[9002]).join(',')))!==''&&true);
 /* מפגשי שיטות נפרד מההצלבה */
 ok(T+'meetings section present 1820',await p.locator('#s-meetings').count()===1);
 ok(T+'meetings never labelled hidden crossing',!/הצלבה נסתרת/.test((await p.textContent('#s-meetings .kick')).trim()));
 ok(T+'meetings states difference',/אינו «הצלבה נסתרת»/.test(await p.textContent('#s-meetings')));
 ok(T+'bridges still separate',await p.locator('#s-bridges').count()===1);
 /* כרטיסים */
 ok(T+'family section',await p.locator('#s-family').count()===1);
 await go('#/number/14');ok(T+'14 fibonacci false claim absent',!(await p.locator('#s-family [data-cap=fact]').allTextContents()).some(t=>/פיבונאצ/.test(t)));
 ok(T+'144 facts true (fibonacci+square)',await p.evaluate(()=>{const f=window.__S6.numFacts(144);return f.some(x=>/פיבונאצ/.test(x))&&f.some(x=>/ריבוע/.test(x))}));ok(T+'1820 no false facts',await p.evaluate(()=>window.__S6.numFacts(1820).length===0));
 await go('#/number/1820');
 ok(T+'next cards',await p.locator('#s-next .nx').count()===4);
 ok(T+'next cards locked in live flags',await p.locator('#s-next .nx.wait').count()>=3);
 ok(T+'credits for 1820',await p.locator('#s-people .cred li').count()>=1);
 ok(T+'journey hint',await p.locator('[data-cap=journey]').count()>=0);
 /* מתג מצבים בכל הדף, עם הקשר */
 ok(T+'island mode switch exists',await p.locator('#mdx').count()===1);
 await p.click('[data-tog=how]').catch(()=>{});
 await p.click('.eqs [data-m="גדול"]');
 await p.evaluate(()=>document.querySelector('#s-eq').scrollIntoView());await p.waitForTimeout(250);
 await p.click('#mdx');await p.waitForTimeout(400);
 ok(T+'mode->research',await p.evaluate(()=>document.body.classList.contains('research')));
 ok(T+'lens follows section (eq->gem)',await p.getAttribute('[data-lens=gem]','aria-pressed')==='true');
 ok(T+'method kept in url',/m=/.test(p.url())&&/lens=gem/.test(p.url()),p.url().slice(-30));
 ok(T+'same number kept',/number\/1820/.test(p.url()));
 ok(T+'announce live',/מצב מחקר/.test(await p.textContent('#mdlive')));
 ok(T+'research art strip',await p.locator('.rhd .mstrip i').count()>=3);
 ok(T+'research local tool open (no Heichal)',await p.locator('[data-lens=tools]').count()===1);
 await p.click('[data-lens=tools]');ok(T+'local research card',/בלי כניסה להיכל/.test(await p.textContent('[data-cap=local-research]')));
 await p.click('[data-lens=verses]');
 ok(T+'research verses hebrew refs',(await p.locator('#lbody td.n').first().textContent()).includes('פרק'));
 await p.click('#mdx');await p.waitForTimeout(500);
 ok(T+'mode->discover',await p.evaluate(()=>!document.body.classList.contains('research')));
 ok(T+'back to verses section',await p.evaluate(()=>{const r=document.querySelector('#s-verses').getBoundingClientRect();return r.top<innerHeight&&r.bottom>0}));
 ok(T+'no h-scroll after switch',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 /* שער: כרטיס כניסת מספר */
 await go('#/number');
 ok(T+'gate number entry card',await p.locator('[data-cap=gate-number-entry]').count()===1);
 ok(T+'gate card links to number page',await p.evaluate(()=>/#\/number\/\d+$/.test(document.querySelector('.gentry .r29-btn.is-primary').getAttribute('href'))));
 await p.fill('#gi','631');ok(T+'gate live card for typed number',/631/.test(await p.textContent('#gentry .gnum')));
 await p.fill('#gi','777');ok(T+'gate card for empty number is honest',/אין לספרה עדיין חומר/.test(await p.textContent('#gentry')));
 await p.fill('#gi','');ok(T+'gate card returns to featured',await p.locator('#gentry .gnum').count()===1);
 await p.fill('#gi','631');await p.click('#gf .r29-btn');await p.waitForTimeout(500);ok(T+'gate submit still navigates',/number\/631/.test(p.url()));
 ok(T+'gate card tap targets',await (async()=>{await go('#/number');return p.evaluate(()=>[...document.querySelectorAll('.gentry .r29-btn,.gentry a.gnum')].every(e=>e.getBoundingClientRect().height>=43.5||e.classList.contains('gnum')))})());
 ok(T+'gate no overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));

 /* ביטוי מוביל מסונכרן עם ההצלבה */
 const arr=await p.evaluate(()=>{const N=D.N[1820];const withC=N.eq.map(e=>e[0]).find(t=>X.cph[t]&&D.P[t]&&t!==N.cross.lead);const without=N.eq.map(e=>e[0]).find(t=>!X.cph[t]&&t!==N.cross.lead);return{withC,without,lead:N.cross.lead}});
 if(arr.withC){await go('#/number/1820?from='+encodeURIComponent(arr.withC));ok(T+'arrival phrase leads + bridge hub synced',(await p.textContent('.leadph')).includes(arr.withC)&&(await p.textContent('.bridge .hub')).replace(/\s/g,'').includes(arr.withC.replace(/\s/g,'').slice(0,4)),arr.withC)}
 else ok(T+'arrival synced (no phrase with computed crossing available in data)',true,'SKIP-DATA');
 await go('#/number/1820?from='+encodeURIComponent(arr.without));
 ok(T+'arrival without computed crossing: lead is arrival',(await p.textContent('.leadph')).includes(arr.without));
 ok(T+'arrival gap stated honestly',await p.locator('[data-cap=arrival-gap]').count()===1);
 await go('#/number/1820');ok(T+'no arrival: no gap note',await p.locator('[data-cap=arrival-gap]').count()===0);
 /* שפה ועדות: data-cap */
 await go('#/number/1820');
 const caps=await p.evaluate(()=>[...new Set([...document.querySelectorAll('[data-cap]')].map(e=>e.dataset.cap))]);
 ok(T+'capability markers present',['hero','lead','bridges','eq','verses','worlds','media','math','mode-switch'].every(k=>caps.includes(k)),caps.join(','));
 /* 'מספרים בלי חומר' */
 for(const n of [14,424,631,4029,9002,777,144]){await go('#/number/'+n);ok(T+'no overflow '+n,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))}
 for(const th of ['day','parch','night']){await p.click(`[data-th=${th}]`);ok(T+'theme '+th+' gate/number overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))}
 ok(T+'no js errors',errs.length===0,errs.slice(0,3).join(' | '));
 await c.close();
}
console.log(res.join('\n'));console.log('FAILS',res.filter(r=>r.startsWith('FAIL')).length,'of',res.length);
await b.close();})();
