const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const env = process.env;
const path = require('node:path');
const out = env.ATLAS_QA_OUT;
if (out) fs.mkdirSync(out, { recursive:true });
const review = env.ATLAS_ACCESS ? JSON.parse(fs.readFileSync(env.ATLAS_ACCESS)).url : null;
const local = env.ATLAS_LOCAL || 'http://localhost:4403';
const photo = selector => async page => page.waitForFunction(selector => [...document.querySelectorAll(selector)].some(img => img.complete && img.naturalWidth > 100), selector);
const evidence = page => page.getByTestId('atlas-chosen-evidence');
const rows = page => page.locator('[data-atlas-shelf] .clean-atlas-row-list');
const link = (page,name) => page.getByRole('link',{name});
const book = '/book/ahavat-torah';
const cipher = 'התשפז-16965-igor-261106';
const video = '5ec9626f1b4aa2972253ee577712bf15';
const family = [
 ['מספרים', async (page,go) => {
   await go('/world');
   await page.getByRole('navigation',{name:'עיגול הבחירה של אטלס החיבורים'}).getByRole('link',{name:'מספרים',exact:true}).click();
   await page.locator('input[name=query]').fill('233');
   await page.getByRole('button',{name:'חיפוש',exact:true}).click();
   await rows(page).getByText('233',{exact:true}).click();
   const orbit = page.getByRole('navigation',{name:'דרכי עיון במספר 233'});
   await orbit.waitFor();
   assert.equal(await orbit.locator('.research-orbit-ring').count(), 3);
   await orbit.getByRole('link',{name:'ביטויים בגימטרייה'}).click();
   await page.getByRole('link',{name:'עץ החיים',exact:true}).waitFor();
   await page.getByRole('link',{name:'אור יהוה',exact:true}).waitFor();
   await orbit.getByRole('link',{name:'קשרים ומקור'}).click();
   await page.getByRole('link',{name:/המספר 2330/}).waitFor();
   await orbit.getByRole('link',{name:'דף המספר'}).click();
   await page.locator('[data-number-root="233"][data-material-state="ready"]').waitFor();
   return '233 · עץ החיים · אור יהוה · קשר ל־2330 · תוכן דף המספר';
 }],
 ['ממצאים', async (page,go) => {
   await go('/world?atlas=findings&q=787');
   await rows(page).getByRole('button',{name:/כל יצא צבא בישראל/}).first().click();
   await evidence(page).getByRole('link',{name:/פרק העדות המלא/}).click();
   await page.locator('[data-world-public-finding]').getByText(/כל יצא צבא בישראל/).first().waitFor();
   await page.locator('[data-world-public-finding]').getByRole('link',{name:/הופעת המקור|פתיחת המקור/}).first().click();
   await page.waitForFunction(() => [...document.querySelectorAll('[data-testid=atlas-chosen-evidence]')].some(node=>node.querySelector('pre')?.innerText.length>30 || node.querySelector('img')?.naturalWidth>100));
   return 'כל יצא צבא בישראל · 787 · פרק העדות והמקור';
 }],
 ['התכנסויות', async (page,go) => {
   await go('/world?atlas=convergences');
   await rows(page).getByRole('button',{name:/בינה מלאכותית/}).first().click();
   await evidence(page).getByText(/ערב שבת/).waitFor();
   await evidence(page).getByRole('link',{name:/פתיחת המקור/}).click();
   await page.locator('[data-atlas-shelf=entity]').getByRole('button',{name:/974|בינה מלאכותית/}).first().click();
   const graph = evidence(page);
   await graph.waitFor();
   assert.ok((await graph.innerText()).trim().length > 20);
   await go('/topic/har-hazeitim-machzoriut');
   await page.locator('.sod29-topic-hero').getByRole('heading',{level:1}).waitFor();
   const full = page.getByText('מה מחבר את הציר הזה?',{exact:true});
   await full.waitFor();
   return 'חיבור 974 וראיות · כרטיס נושא מלא של הר הזיתים';
 }],
 ['חוקרים', async (page,go) => {
   await go('/world?atlas=people&q=צבי');
   await rows(page).getByRole('button',{name:/צבי/}).first().click();
   await evidence(page).getByRole('link',{name:/פתיחת המקור/}).click();
   await link(page,/פתיחת דף הכותב/).click();
   await page.getByText(/צבי.*OPOC|OPOC.*צבי/).first().waitFor();
   await page.waitForFunction(() => document.querySelector('main')?.innerText.length>400);
   return 'פרופיל צבי ומקורות ופרסומים של הכותב';
 }],
 ['מקורות', async (page,go) => {
   await go('/world?atlas=sources');
   await rows(page).getByRole('button',{name:/תחת האלה אשר/}).first().click();
   const e = evidence(page);
   await e.getByRole('link',{name:/פתיחת המקור/}).click();
   const body = page.locator('[data-atlas-shelf=group-source] [data-testid=atlas-chosen-evidence] pre');
   await body.waitFor();
   assert.ok((await body.innerText()).trim().length > 100);
   return 'תחת האלה אשר · הודעה מלאה מהמקור';
 }],
 ['תמונות', async (page,go) => {
   await go('/world?atlas=media');
   await rows(page).getByRole('button').first().click();
   await evidence(page).locator('img').scrollIntoViewIfNeeded();
   await photo('[data-testid=atlas-chosen-evidence] img')(page);
   const [opened] = await Promise.all([page.waitForEvent('popup'), evidence(page).getByRole('link',{name:/פתיחת התמונה המלאה/}).click()]);
   await photo('img')(opened);
   await opened.close();
   return 'תמונת גלריה נטענה וקובץ המקור המלא זמין';
 }],
 ['סרטונים', async (page,go) => {
   await go('/world?atlas=media');
   await link(page,/^וידאו/).first().click();
   await link(page,'כל הסרטונים').click();
   await page.locator('[data-experience-capability=video-asset-card] a').first().waitFor();
   await go('/video/'+video);
   await page.getByRole('button',{name:'נגן סרטון',exact:true}).click();
   const frame = page.locator('video');
   await frame.first().waitFor();
   await page.waitForFunction(() => [...document.querySelectorAll('video')].some(node=>node.readyState>=2 && node.videoWidth>10),null,{timeout:60000});
   return 'ספריית הווידאו ונגן ציבורי עם פריים מהסרטון';
 }],
 ['ספרים', async (page,go) => {
   await go('/world?atlas=books&q=אהבת תורה');
   await rows(page).getByRole('button',{name:/אהבת תורה/}).first().click();
   await evidence(page).getByRole('link',{name:/פתיחת המקור/}).click();
   await page.waitForURL('**'+book);
   const h = page.getByRole('heading',{name:/מקור והסבר/}).first();
   await h.waitFor();
   assert.ok((await page.locator('main.ahavat29').innerText()).trim().length > 600);
   return 'אהבת תורה · תוכן עניינים, עמוד מקור וטקסט לקריאה';
 }],
 ['צפנים', async (page,go) => {
   await go('/world?atlas=ciphers');
   await rows(page).getByRole('button',{name:/איגור פיסצקי/}).first().click();
   await evidence(page).getByRole('link',{name:/פתיחת המקור/}).click();
   await page.waitForURL(url=>decodeURIComponent(url.pathname)==='/codes/'+cipher);
   await page.locator('.public-library29-detail .public-library29-prose').first().waitFor();
   const matrix = page.locator('.public-library29-source-image img');
   await matrix.first().scrollIntoViewIfNeeded();
   await photo('.public-library29-source-image img')(page);
   await link(page,/פתיחת הצופן השמור בכלי הקלאסי/).click();
   await page.getByText(/איגור פיסצקי/).first().waitFor();
   const tool = page.locator('iframe[src*="tzofen.html"]').first();
   if (await tool.count()) {
     await tool.scrollIntoViewIfNeeded().catch(()=>{});
     await page.waitForFunction(() => [...document.querySelectorAll('iframe[src*="tzofen.html"]')].some(f=>f.contentDocument?.querySelector('#torah-data')?.textContent?.length>1000));
   }
   return 'פרסום הצופן של איגור פיסצקי · תמונת המטריצה ופתיחה בקורא הקלאסי';
 }],
 ['מסעות', async (page,go) => {
   await go('/world?atlas=journeys');
   await link(page,/מפת המציאות/).first().click();
   await rows(page).getByRole('button').first().click();
   await evidence(page).locator('pre').first().waitFor();
   assert.ok((await evidence(page).locator('pre').first().innerText()).trim().length > 20);
   await go('/number/233');
   await page.locator('[data-number-root="233"][data-material-state="ready"]').waitFor();
   await page.getByRole('button',{name:/צא למסע בעולם של 233/}).click();
   await page.getByText(/הצעדים שבחרתי/).first().waitFor();
   return 'תחנה ממפת המציאות ומסע אורח שנפתח מבחירה במספר 233';
 }],
 ['גישה פרטית', async (page,go) => {
   for(const path of ['/heichal','/2029/journey','/2029/control/material']){
     await go(path);
     await page.getByTestId('admin-locked').waitFor();
   }
   assert.equal(await page.evaluate(()=>fetch('/api/atlas-catalog').then(r=>r.status)),401);
   return 'אורח חסום בהיכל, במלאי ובמסע החיים';
 }],
];
(async()=>{
 const wk=env.ATLAS_WEBKIT==='1';
 const b=await (wk?webkit:chromium).launch(wk?{executablePath:env.ATLAS_WEBKIT_BIN}:{executablePath:env.ATLAS_CHROMIUM_BIN,headless:true,args:['--no-sandbox']});
 const base = review ? new URL(review).origin : local;
 let cookies = [];
 if (review) {
   const p=await b.newPage();
   const entry=new URL(review);entry.pathname='/world';
   await p.goto(entry.href,{waitUntil:'domcontentloaded'});
   await p.getByTestId('clean-atlas').waitFor();
   cookies=await p.context().cookies(base);
   await p.close();
 }
 try{
   const requested=env.ATLAS_FAMILY?.split(',')||[];
   const selected=family.filter(([name])=>!requested.length || requested.includes(name));
   let failed=0;
   const work = [...selected];
   await Promise.all(Array.from({length:Math.min(work.length,Number(env.ATLAS_QA_THREADS)||3)},async()=>{
     while(work.length){
       const [name,run]=work.shift();
       const context=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
       if(cookies.length)await context.addCookies(cookies);
       const p=await context.newPage(), errors=[];
       p.setDefaultTimeout(40000);
       p.on('pageerror',error=>errors.push(error.message));
       const go=path=>p.goto(base+path,{waitUntil:'domcontentloaded'});
       try {
         const details=await run(p,go);
         assert.deepEqual(errors,[]);
         console.log(JSON.stringify({family:name,status:'PASS',details}));
       } catch(error) {
         failed++;
         const hints=(await p.locator('body').innerText().catch(()=>'' )).replace(/\s+/g,' ').slice(0,750);
         console.log(JSON.stringify({family:name,status:'FAIL',path:new URL(p.url()).pathname,error:error.message.replace(/(?:cookie|authorization):[^\n]*/gi,'[מוגן]').replace(/_vercel_share=[a-z0-9_.-]+/gi,'_vercel_share=[מוגן]').slice(0,450),hints,errors:errors.slice(0,3)}));
         if (out) await p.screenshot({path:path.join(out,'fail-'+name+'.png')}).catch(()=>{});
       } finally { await context.close(); }
     }
   }));
   if(failed)process.exitCode=1;
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
