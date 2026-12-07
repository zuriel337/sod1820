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
 /* gate */
 await go('#/');
 ok(T+'gate 4 modes',await p.locator('[data-gmode]').count()===4);
 await p.click('[data-gmode=rev]');await p.fill('#gi','1820');await p.click('#gf .r29-btn');ok(T+'rev result',/281/.test(await p.textContent('#gres')));
 await p.click('[data-gmode=method]');await p.fill('#gi','התגלות');await p.selectOption('#gm2','מסתתר');await p.click('#gf .r29-btn');ok(T+'method 1237',/1,237|1237/.test(await p.textContent('#gres')),(await p.textContent('#gres')).slice(0,60));
 await p.click('[data-gmode=cross]');await p.fill('#gi','מלך ישראל');await p.fill('#gi2','נפתלי בנט');await p.click('#gf .r29-btn');ok(T+'cross result',/שיטות|שיטה/.test(await p.textContent('#gres')),(await p.textContent('#gres')).slice(0,80));
 ok(T+'gate hot/anchors/disc/day',await p.locator('.gx details').count()===4);
 await p.click('[data-gmode=phrase]');await p.fill('#gi','1237');await p.click('#gf .r29-btn');await p.waitForTimeout(500);ok(T+'gate phrase->number',/number\/1237/.test(p.url()));
 /* number 1820 */
 await go('#/number/1820');
 ok(T+'pulse chips',await p.locator('.pulse .chip').count()>=2);
 await p.click('[data-tog=tier]');ok(T+'tier detail shows',await p.locator('[data-det=tier]').isVisible());
 await p.click('[data-tog=how]');ok(T+'how chosen shows',await p.locator('[data-det=how]').isVisible());
 ok(T+'lead pin tag',/נעיצת ZURIEL #2/.test(await p.textContent('#s-lead')));
 // bridges
 await p.locator('.bridge .pn').first().click({force:true});await p.waitForTimeout(150);
 ok(T+'bridge select caption',/נפגש עם/.test(await p.textContent('.bcap')));
 await p.locator('.bridge .bd').first().click({force:true});await p.waitForTimeout(150);
 ok(T+'bead caption',/שווים/.test(await p.textContent('.bcap')));
 ok(T+'bridge classes: threshold vs interesting',await p.locator('.bl .tag.ok').count()===1&&await p.locator('.bl .tag.warn').count()===2);
 // eq: all phrases rendered no cap
 const nStd=await p.locator('.eqbody .cloud a').count();ok(T+'eq standard 34 shown',nStd===34,String(nStd));
 await p.click('.eqs [data-m="__all"]');const nAll=await p.locator('.eqbody a').count();ok(T+'eq all methods >=185 links',nAll>=185,String(nAll));
 await p.click('.eqs [data-m="גדול"]');ok(T+'eq גדול 26',await p.locator('.eqbody .cloud a').count()===26);
 ok(T+'hash records method',/method=/.test(p.url()));
 await p.click('[data-meth="גדול"]');ok(T+'method def',await p.locator('.mdef').count()===1);
 ok(T+'no h-scroll in eq',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 // verses
 ok(T+'verses 6',/6 פסוקים/.test(await p.textContent('#s-verses h2')));
 await p.click('.vmore summary');ok(T+'verses rest open',await p.locator('.vmore .vq').count()===3);
 ok(T+'worlds present',await p.locator('.wrow').count()===3);
 ok(T+'media els images',await p.locator('.mfig img').count()>=2);
 // AI
 ok(T+'ai not auto-run',await p.locator('#ai-out').isHidden());
 await p.click('#ai-run');await p.waitForTimeout(1900);
 ok(T+'ai output visible',await p.locator('#ai-out').isVisible()&&/עובדות מאומתות/.test(await p.textContent('#ai-out'))&&/פרשנות/.test(await p.textContent('#ai-out')));
 ok(T+'ai no inner scroll',await p.evaluate(()=>{const e=document.querySelector('#ai-out');const s=getComputedStyle(e);return s.overflowY==='visible'&&e.scrollHeight<=e.clientHeight+1}));
 ok(T+'ai not claiming verified crossings',!/הצלבות מאומתות\s*(?!")/.test((await p.textContent('.aif')).replace(/הצלבות ברף/g,'')));
 // actions + login
 await p.click('#sv');ok(T+'login sheet for save',await p.locator('#lgs.on').count()===1);
 await p.click('#lg-ok');await p.waitForTimeout(200);ok(T+'save done after login',await p.getAttribute('#sv','aria-pressed')==='true');
 await p.click('#fl');await p.waitForTimeout(150);ok(T+'follow number',await p.getAttribute('#fl','aria-pressed')==='true');
 // quick drawer
 await p.click('#bmo');await p.click('#qk');await p.waitForTimeout(450);ok(T+'drawer open',await p.locator('#qd.on').count()===1);
 ok(T+'drawer focus inside',await p.evaluate(()=>document.querySelector('#qd').contains(document.activeElement)));
 await p.keyboard.press('Escape');await p.waitForTimeout(350);ok(T+'drawer closes Esc',await p.locator('#qd.on').count()===0);
 ok(T+'focus returns',await p.evaluate(()=>document.activeElement&&document.activeElement.id==='bmo'));
 // neighbor chip -> drawer
 await p.locator('.nbl a').first().click();await p.waitForTimeout(400);ok(T+'neighbor opens drawer',await p.locator('#qd.on').count()===1&&/\/number\/1820/.test(p.url()));
 await p.click('#qd [data-full]');await p.waitForTimeout(700);ok(T+'drawer full page nav',!/number\/1820/.test(p.url())&&/#\/number\//.test(p.url()),p.url().slice(-18));
 // exact return
 await go('#/number/1820');await p.evaluate(()=>scrollTo(0,3000));await p.waitForTimeout(400);
 const y0=await p.evaluate(()=>scrollY);
 await p.evaluate(()=>{location.hash='#/number/631'});await p.waitForTimeout(700);
 await p.goBack();await p.waitForTimeout(900);
 const y1=await p.evaluate(()=>scrollY);ok(T+'exact return scroll',Math.abs(y1-y0)<80,y0+' -> '+y1);
 // research
 await p.click('[data-md=research]:visible');await p.waitForTimeout(300);
 ok(T+'research lens rail',await p.locator('.lens').count()===9);
 for(const l of ['gem','cross','verses','worlds','evid','tree','math','tools','over']){await p.click(`[data-lens=${l}]:visible`);await p.waitForTimeout(80);ok(T+'lens '+l,(await p.textContent('#lbody')).trim().length>40)}
 await p.click('[data-lens=gem]:visible');await p.fill('#rf','בן');ok(T+'gem filter',/תוצאות/.test(await p.textContent('#rfc')));
 await p.click('[data-lens=tools]:visible');ok(T+'tools locked in live',await p.locator('.tool.lock').count()===2);
 await p.click('[data-flags=target]');ok(T+'tools open in target',await p.locator('.tool.lock').count()===0);
 ok(T+'research no page overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await p.click('[data-md=discover]:visible');
 // EN
 await p.click('#lg');ok(T+'EN dir ltr',await p.evaluate(()=>document.documentElement.dir==='ltr'&&document.documentElement.lang==='en'));
 ok(T+'EN chrome translated',/Research/.test(await p.textContent('.strip'))&&/Here/.test(await p.textContent('#isl')));
 ok(T+'EN no overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await p.click('#lg');ok(T+'HE back',await p.evaluate(()=>document.documentElement.dir==='rtl'));
 // phrase page
 await go('#/phrase/'+encodeURIComponent('מלך ישראל'));
 ok(T+'phrase ai',await p.locator('#ai-run').count()===1);
 ok(T+'phrase bridges',await p.locator('.bridge').count()===1);
 ok(T+'phrase no follow',await p.locator('#fl').count()===0);
 await go('#/phrase/'+encodeURIComponent('משהו חדש לגמרי'));
 ok(T+'new phrase honest',/חדש/.test(await p.textContent('.phr'))&&await p.locator('.bridge').count()===0);
 // number personalities & empties
 for(const n of [1237,14,424,631,4029,9002,777]){await go('#/number/'+n);
  const emptyComps=await p.evaluate(()=>[...document.querySelectorAll('section.sec.art:not(.trail)')].filter(s=>!s.querySelector('.wrap').textContent.trim()||!s.querySelector('h2,.leadph,.sub')).length);
  ok(T+'no empty sections '+n,emptyComps===0,String(emptyComps));
  ok(T+'no overflow '+n,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
 await go('#/number/9002');ok(T+'9002 noindex',/noindex/.test(await p.getAttribute('meta[name=robots]','content')));ok(T+'9002 no AI',await p.locator('#ai-run').count()===0);ok(T+'9002 no JSON-LD',(await p.textContent('#ld')).trim()==='');
 await go('#/number/4029');ok(T+'4029 index',/^index/.test(await p.getAttribute('meta[name=robots]','content')));
 await go('#/number/1820');ok(T+'1820 JSON-LD 3 types',(await p.textContent('#ld')).includes('DefinedTerm')&&(await p.textContent('#ld')).includes('BreadcrumbList'));
 await go('#/number/14');ok(T+'14 no bridges (no data)',await p.locator('#s-bridges').count()===0);
 await go('#/number/631');ok(T+'631 views counter above floor',await p.locator('[data-tog=views]').count()===1);
 await go('#/number/1820');ok(T+'1820 views hidden below floor',await p.locator('[data-tog=views]').count()===0);
 // buttons
 for(const h of ['#/number/1820','#/number','#/phrase/'+encodeURIComponent('מלך ישראל')]){await go(h);const small=await p.evaluate(()=>[...document.querySelectorAll('.r29-btn,.chip,.lens,nav.bot button,nav.bot a')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>e.className+':'+Math.round(e.getBoundingClientRect().height)).slice(0,4));ok(T+'targets>=44 '+h.slice(0,14),small.length===0,small.join(','))}
 const names=await (async()=>{await go('#/number/1820');return p.evaluate(()=>[...document.querySelectorAll('button,a,input,select')].filter(e=>e.offsetParent&&!(e.textContent.trim()||e.getAttribute('aria-label')||e.title||e.placeholder)).length)})();ok(T+'interactive named',names===0,String(names));
 ok(T+'imgs alt',await p.evaluate(()=>[...document.querySelectorAll('img')].every(i=>i.hasAttribute('alt'))));
 // themes overflow
 for(const th of ['day','parch','night']){await p.click(`[data-th=${th}]`);ok(T+'theme '+th+' ok',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))}
 ok(T+'no js errors',errs.length===0,errs.slice(0,3).join(' | '));
 await c.close();
}
console.log(res.join('\n'));console.log('FAILS',res.filter(r=>r.startsWith('FAIL')).length,'of',res.length);
await b.close();})();
