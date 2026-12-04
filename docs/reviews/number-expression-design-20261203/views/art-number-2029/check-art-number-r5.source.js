const {chromium}=require('playwright');
const url='file://'+process.cwd()+'/site/index.html';
const nz=s=>decodeURIComponent(String(s).replace(/\+/g,' '));const res=[];const ok=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' '+x:''));
(async()=>{
const b=await chromium.launch();
for(const vp of [{width:390,height:844},{width:1440,height:900}]){
 const c=await b.newContext({viewport:vp,locale:'he-IL'});const p=await c.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const T=vp.width+' ';
 await p.goto(url+'#/number/1820');await p.waitForTimeout(700);
 await p.evaluate(()=>document.querySelectorAll('.rv').forEach(x=>x.classList.add('in')));
 const nb=await p.locator('.bridge .pn').count();
 ok(T+'bridges exist',nb>=1,String(nb));
 const name=await p.evaluate(()=>window.__B.rows[0][0]);
 await p.locator('.bridge .pn').first().click();await p.waitForTimeout(250);
 ok(T+'bridge selection written to URL as cross',nz(await p.evaluate(()=>location.hash)).includes('cross='+name));
 ok(T+'central panel full link carries cross',nz(await p.evaluate(()=>document.querySelector('#s-core [data-cp-full]').getAttribute('href'))).includes('cross='+name));
 // expression + method + cross together
 await p.locator('#s-core [data-cp="meth"]:not([aria-pressed="true"])').first().click();await p.waitForTimeout(200);
 const h=nz(await p.evaluate(()=>document.querySelector('#s-core [data-cp-full]').getAttribute('href')));
 ok(T+'link carries focus+method+cross',/focus=/.test(h)&&/method=/.test(h)&&h.includes('cross='+name),h);
 // drawer carries cross for the same number
 await p.click('#bmo');await p.click('#qk');await p.waitForTimeout(450);
 ok(T+'drawer full link carries cross',nz(await p.locator('#qd [data-full]').getAttribute('href')).includes('cross='+name));
 await p.keyboard.press('Escape');await p.waitForTimeout(200);
 // reload with cross in URL: bridge preselected
 const hash=await p.evaluate(()=>location.hash);
 await p.goto(url+'#/number/1820');await p.goto(url+hash);await p.reload();await p.waitForTimeout(800);
 ok(T+'cross restored on load (bridge selected)',await p.locator('.bridge .pn.sel, .bridge [data-i].sel').count()>=1);
 ok(T+'cross kept in URL after load',nz(await p.evaluate(()=>location.hash)).includes('cross='+name));
 // mode switch keeps it
 await p.evaluate(()=>{document.querySelector('[data-md="research"]').click()});await p.waitForTimeout(400);
 await p.evaluate(()=>{document.querySelector('[data-md="discover"]').click()});await p.waitForTimeout(500);
 ok(T+'mode round-trip keeps cross',nz(await p.evaluate(()=>location.hash)).includes('cross='+name));
 ok(T+'no page errors',errs.length===0,errs.slice(0,2).join('|'));
 await c.close();
}
await b.close();
console.log(res.join('\n'));console.log('FAILS:',res.filter(x=>x.startsWith('FAIL')).length,'of',res.length);
})();
