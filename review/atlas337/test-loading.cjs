// Read-only startup/recovery regression checks, including failure before React imports.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const base=process.env.ATLAS_REVIEW_URL||'http://localhost:4387',storageState=process.env.ATLAS_VERIFIED_STORAGE||undefined;
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});const results=[];
 try{
  for(const width of [390,1440]){
   const context=await browser.newContext({viewport:{width,height:844},storageState}),page=await context.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/2029/control/material',{waitUntil:'networkidle'});
   await page.getByTestId('admin-locked').waitFor();assert.equal(await page.locator('#atlas-startup').isVisible(),false);assert.deepEqual(errors,[]);
   await page.getByRole('link',{name:'כניסה לחשבון מנהל',exact:true}).click();
   await page.getByRole('heading',{name:'טוב לראות אתכם כאן'}).waitFor();
   assert.equal(await page.locator('#atlas-startup').isVisible(),false);
   results.push({case:'guest-and-native-login',width,errors});await context.close();
  }
  const nojs=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844},storageState}),p=await nojs.newPage();
  await p.goto(base+'/2029/control/material');assert.equal(await p.locator('#atlas-startup').isVisible(),true);assert.match(await p.locator('body').innerText(),/כדי להציג את הפריוויו/);results.push({case:'javascript-disabled',visibleExplanation:true});await nojs.close();
  const context=await browser.newContext({viewport:{width:390,height:844},storageState}),page=await context.newPage();
  await context.route('**/assets/*.js',r=>r.abort('failed'));
  await page.goto(base+'/2029/control/material');await page.getByText('הפריוויו לא השלים את הטעינה',{exact:true}).waitFor();
  assert.equal(await page.locator('#atlas-startup').isVisible(),true);assert.equal(await page.locator('#atlas-startup-external').getAttribute('target'),'_blank');
  assert.match(await page.locator('#atlas-startup-code').innerText(),/337/);assert.equal(await page.getByTestId('admin-catalog').count(),0);
  await context.unroute('**/assets/*.js');await page.getByRole('link',{name:'טעינה מחדש',exact:true}).click();
  await page.getByTestId('admin-locked').waitFor();assert.equal(await page.locator('#atlas-startup').isVisible(),false);results.push({case:'failed-module-then-retry',recovered:true});await context.close();
  console.log(JSON.stringify(results));
  if(process.env.ATLAS_LOADING_RECEIPT)fs.writeFileSync(process.env.ATLAS_LOADING_RECEIPT,JSON.stringify(results,null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1)});
