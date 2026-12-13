// The actual native React surface and canonical tool run together. Only the host adapter and
// server verification are test doubles; the oracle checks every candidate against the real corpus.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ELS_GOLDENS, ELS_GOLDEN_CORPUS_ID } from './fixtures/els-runtime-goldens.mjs';
import { libraryFixturePlugin } from './fixtures/els-library-browser-fixture.mjs';
import { captureElsResearchReturn, elsResearchReturnLoad } from '../src/lib/research/elsResearchReturnSnapshot.js';
import { groupElsLexiconDiscoveries, selectElsStructureCandidates } from '../src/lib/research/elsStructureInspection.js';
import { readElsMatrixShare } from '../src/lib/elsMatrixShare.js';
import { elsStateToUniversalFindings, universalFindingToResearchEntity } from '../src/lib/research/universalFinding.js';
import { makeJourneySnapshot } from '../src/lib/elsJourney.js';
import { resolveElsJourneyReopen } from '../src/lib/research/elsJourneyReopen.js';
import { captureElsDiscoverySource, buildSavedElsDiscovery, readSavedElsDiscovery, elsDiscoveryResponseMatches } from '../src/lib/research/elsSavedDiscovery.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const req = createRequire(import.meta.url);
const golden = ELS_GOLDENS.find((item) => item.id === 'torah-kedosha-10065-fwd');
const letters = readFileSync(join(root, 'tools/els/data/tk-letters.txt'), 'utf8');
const TORAH_LEN = 304805;
let pw, vite, react;
try {
  pw = req('playwright');
  vite = await import(pathToFileURL(req.resolve('vite')).href);
  react = (await import(pathToFileURL(req.resolve('@vitejs/plugin-react')).href)).default;
} catch { /* Optional local browser tooling; CI can require it explicitly. */ }
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH ||
  (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : pw?.chromium.executablePath());
const canRun = Boolean(pw && vite && react && executablePath && existsSync(executablePath));

const researchArea = page => page.getByRole('region',{name:'כלי מחקר במטריצה',exact:true});
const researchView = (page, name) => name === 'כלי מחקר' ? page.locator('[data-tool-action=discovery]:visible').first() : researchArea(page).getByRole('button',{name:({'גילוי':'ממצאים','מבנים':'מבנים וקבוצות','הציר':'העמקה'})[name] || name,exact:true});
async function openDiscoveryTools(page, view = 'גילוי') {
  const entry=researchView(page,'כלי מחקר');
  if(await entry.getAttribute('aria-expanded')!=='true') await entry.click();
  await researchView(page,view).click();
  // These scenarios exercise the dictionary engine explicitly; the default-language launch is checked below.
  await researchArea(page).getByLabel('מסלול הגילוי').selectOption('words');
  const settings=researchArea(page).getByText('פרטי הסריקה',{exact:true});
  if(!await settings.evaluate(el=>el.parentElement.open)) await settings.click();
}
async function openDiscoveryReport(panel) {
  const summary=panel.getByText('דוח הסריקה האחרונה והכיסוי',{exact:true});
  await summary.waitFor({timeout:60000});
  if(!await summary.evaluate(el=>el.parentElement.open)) await summary.click();
}
async function openFableExtension(page) {
  await openDiscoveryTools(page,'גילוי');
  const options=page.getByRole('region',{name:'אפשרויות Fable',exact:true});
  if(!await options.isVisible()) await researchArea(page).getByRole('button',{name:'הרחב עם Fable',exact:true}).click();
}

async function checkManualWordJump(page) {
  const entry=researchView(page,'כלי מחקר');
  if(await entry.getAttribute('aria-expanded')!=='true') await entry.click();
  await researchView(page,'גילוי').click();
  await researchArea(page).getByRole('button',{name:'חפש מילה מסוימת',exact:true}).click();
  const input=page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true});
  await page.waitForFunction(()=>document.activeElement?.id==='els29-secondary-term');
  assert.equal(await input.isEditable(),true);
  for(const control of [input,page.getByRole('button',{name:'חפש במטריצה',exact:true})]) {
    const box=await control.boundingBox(),viewport=page.viewportSize();
    assert.ok(box.y>=0&&box.y+box.height<=viewport.height&&box.x>=0&&box.x+box.width<=viewport.width,`the word and Search are both in view: ${JSON.stringify({box,viewport})}`);
  }
  const cue=await page.getByRole('button',{name:'חפש במטריצה',exact:true}).evaluate(el=>{
    const animation=el.getAnimations().find(a=>a.id==='els29-find-word-cue');
    return animation&&{duration:animation.effect.getTiming().duration,opacities:animation.effect.getKeyframes().map(k=>k.opacity)};
  });
  assert.ok(cue&&cue.duration<=2000,'one bounded Search cue');
  return {input,cue};
}


test('research window has three capability views, one explicit launch and shared progress',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:390,height:900},async page=>{
    if(await researchView(page,'כלי מחקר').getAttribute('aria-expanded')!=='true') await researchView(page,'כלי מחקר').click();
    const area=researchArea(page), panel=area.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true});
    await panel.waitFor();
    assert.deepEqual(await area.getByRole('group',{name:'תצוגות כלי המחקר'}).getByRole('button').allTextContents(),['ממצאים','מבנים וקבוצות','העמקה']);
    assert.equal(await panel.locator('.els29-discovery-settings').getAttribute('open'),null);
    assert.equal(await panel.getByLabel('לפני הפעלת גילוי').isVisible(),false);
    assert.equal(await panel.getByLabel('תמונת מצב המחקר').isVisible(),false);
    assert.equal(await panel.getByRole('button',{name:'בחר את המסלול המוצע — ללא הפעלה'}).count(),0);
    assert.match(await panel.getByLabel('מסלול הגילוי').locator('option:checked').textContent(),/מומלץ/);
    const primary=await panel.getByRole('button',{name:'התחל גילוי',exact:true}).boundingBox();
    const top=await panel.boundingBox();assert.ok(primary.y-top.y<320,'primary action appears before verbose details');

    assert.equal(await panel.getByLabel('מסלול הגילוי').inputValue(),'language','first launch offers longer language readings');
    assert.equal(await panel.evaluate(el=>Boolean(el.querySelector('.els29-discovery-header').compareDocumentPosition(el.querySelector('.els29-research-views'))&Node.DOCUMENT_POSITION_FOLLOWING)),true,'shared launch controls precede the result tabs');
    for(const view of ['מבנים','הציר','גילוי']) {
      await researchView(page,view).click();
      await panel.getByRole('button',{name:'התחל גילוי',exact:true}).waitFor();
    }
    assert.equal(page.__elsDynamicLexiconRequests.length,0);
    await panel.getByRole('button',{name:'התחל גילוי',exact:true}).click();
    await researchView(page,'מבנים').click();
    await page.waitForFunction(()=>window.__lens?.ok&&!window.__lens.pending,null,{timeout:60000});
    assert.equal(await page.evaluate(()=>window.__lens.plan.mode),'language','default launch runs the language reader');
    await panel.getByRole('button',{name:/קבוצות קרבה/}).waitFor();
    await researchView(page,'גילוי').click();
    const summary=panel.getByLabel('סיכום ממצאים'); await summary.waitFor();
    assert.match(await summary.textContent(),/ממתינים לאימות/);
    const ordering=panel.getByLabel('מיון הרשימה המשותפת');
    assert.equal(await ordering.inputValue(),'language');
    await ordering.selectOption('rare');
    assert.equal(await ordering.inputValue(),'rare');
    assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0);
    assert.equal(await page.evaluate(()=>window.__lensRuns.length),1,'switching views never starts another scan');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await panel.scrollIntoViewIfNeeded();
    await page.screenshot({path:'/tmp/els-research-window.png'});
  },{realHost:true});
 });

test('Discovery uses the shared inspector and preserves tools without automatic work',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 for(const width of [320,360,390,1024,1280,1440])await withNative({width,height:900},async page=>{
  const area=page.getByRole('region',{name:'כלי מחקר במטריצה',exact:true});
  const entry=researchView(page,'כלי מחקר');
  const panel=area.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true});
  const before=await identity(page);
  const sideLabels=()=>page.locator('.els29-native-toolstrip > button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')));
  const expected=['כלי מחקר','סריקה וממצאים','תוצאות','שמירה'];
  assert.equal(await page.locator('.els29-native-toolstrip').isVisible(),true);
  assert.equal(await entry.locator('.sod29-ui-icon').evaluate(el=>getComputedStyle(el).backgroundImage),'none','discovery uses the existing interface icon');
  assert.deepEqual(await sideLabels(),expected);
  assert.equal(await entry.getAttribute('aria-expanded'),'true');
  await panel.waitFor();
  const requests=await page.evaluate(()=>window.__log.filter(m=>m.type==='engine-request').length);
  assert.equal(await area.count(),1,'discovery opens by default without starting work');
  for(const name of ['סריקה וממצאים','תוצאות','שמירה']) {
    const tool=page.locator('.els29-native-toolstrip').getByRole('button',{name,exact:true});
    if(await tool.getAttribute('aria-expanded')!=='true') await tool.click();
    assert.equal(await panel.isVisible(),true,'other tools never close discovery');
    assert.equal(await page.locator('#els29-context-panel').isVisible(),true);
    const a=await page.locator('#els29-discovery-panel').boundingBox(),b=await page.locator('#els29-context-panel').boundingBox();
    if(width>=981) {
      assert.ok(a.x+a.width<=b.x+1||b.x+b.width<=a.x+1,'two independent columns');
      await alignedPanel(page, name+' alongside discovery');
      if(a.width<=302) assert.equal(await page.locator('#els29-discovery-panel .els29-discovery-actions').first().evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),2,'narrow side tools keep two equal action columns');
      if(process.env.ELS_PANEL_SCREENSHOTS){mkdirSync(process.env.ELS_PANEL_SCREENSHOTS,{recursive:true});await page.locator('.els29-native-layout').screenshot({path:join(process.env.ELS_PANEL_SCREENSHOTS,`panels-${width}-${name}.png`)});}
    }
    else assert.ok(b.y>=a.y+a.height-1,'readable stacked panels on mobile');
    await page.getByRole('button',{name:'סגור כלי מטריצה',exact:true}).click();
    assert.equal(await panel.isVisible(),true,'closing secondary tools preserves discovery');
  }

  assert.equal(await entry.getAttribute('aria-expanded'),'true');
  assert.deepEqual(await sideLabels(),expected,'discovery uses its own action alongside existing tools');
  assert.equal(await area.evaluate(el=>!!el.closest('.els29-native-context-panel')),true);
  assert.equal(await page.locator('[data-tool-action=discovery]:visible').count(),1);
  const launch=panel.locator('.els29-discovery-actions').filter({has:page.getByRole('button',{name:'התחל גילוי',exact:true})});
  if(process.env.ELS_PANEL_SCREENSHOTS){
    mkdirSync(process.env.ELS_PANEL_SCREENSHOTS,{recursive:true});
    await panel.locator('.els29-discovery-header').screenshot({path:join(process.env.ELS_PANEL_SCREENSHOTS,`paired-launch-${width}.png`)});
    await panel.locator('.els29-research-views').screenshot({path:join(process.env.ELS_PANEL_SCREENSHOTS,`paired-views-${width}.png`)});
  }
  const viewButtons=await panel.locator('.els29-research-views button').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));
  assert.ok(viewButtons.every(b=>b.h>=44&&b.h<=56),'view actions stay compact and readable');
  assert.ok(Math.abs(viewButtons[0].w-viewButtons[1].w)<1,'view actions have equal widths');
  const sizes=await launch.locator(':scope>button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));
  assert.ok(sizes.length>=2 && Math.abs(sizes[0]-sizes[1])<1,'equal launch button tracks');
  assert.equal(await launch.locator(':scope>button:not(.r29-btn)').count(),0,'Discovery uses the existing Royal button family');
  assert.equal(await panel.locator('.els29-research-views button:not(.r29-btn)').count(),0,'view buttons use the same Royal family');
  const actionBoxes=await launch.locator(':scope>button').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {y:r.y,height:r.height};}));
  assert.ok(Math.abs(actionBoxes[0].y-actionBoxes[1].y)<1,'paired actions remain on the same row on mobile and desktop');
  assert.ok(actionBoxes.every(box=>box.height>=44&&box.height<=56),`compact readable actions at ${width}: ${JSON.stringify(actionBoxes)}`);
  await panel.getByLabel('מסלול הגילוי').selectOption('language');
  await researchView(page,'מבנים').click();
  await panel.getByText('בדיקת הסימונים והשוואת מופעים',{exact:true}).click();
  for(const theme of ['light','parchment','dark']){
   await page.evaluate(t=>window.__setThemePreset(t),theme);
   await entry.scrollIntoViewIfNeeded();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${width}/${theme}: no overflow`);
   const box=await entry.boundingBox();assert.ok(box.width>=44&&box.height>=44);
   assert.equal(await entry.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),true,'entry remains reachable above frame overlays');
   assert.ok(await entry.locator('span,strong').evaluateAll(nodes=>nodes.every(el=>parseFloat(getComputedStyle(el).fontSize)>=16)));
   if(process.env.ELS_RESEARCH_AREA_SCREENSHOTS){mkdirSync(process.env.ELS_RESEARCH_AREA_SCREENSHOTS,{recursive:true});await page.screenshot({path:join(process.env.ELS_RESEARCH_AREA_SCREENSHOTS,`research-area-${width}-${theme}.png`)});await page.locator('.els29-native-panel-wrap').scrollIntoViewIfNeeded();await page.screenshot({path:join(process.env.ELS_RESEARCH_AREA_SCREENSHOTS,`research-tools-${width}-${theme}.png`)});}
  }
  await page.getByRole('button',{name:'סגור גילוי',exact:true}).click();assert.equal(await panel.isVisible(),false);
  assert.equal(await entry.evaluate(el=>el===document.activeElement),true);
  if(width>=981) for(const name of ['סריקה וממצאים','תוצאות','שמירה']) {
    await page.locator('.els29-native-toolstrip').getByRole('button',{name,exact:true}).click();
    await alignedPanel(page,name+' with discovery closed');
    await page.getByRole('button',{name:'סגור כלי מטריצה',exact:true}).click();
  }
  await entry.press('Enter');
  assert.equal(await researchView(page,'מבנים').getAttribute('aria-pressed'),'true','folding preserves the current view');
  assert.equal(await panel.locator('.els29-discovery-inspection').getAttribute('open'),'');
  await researchView(page,'גילוי').click();
  assert.equal(await panel.getByLabel('מסלול הגילוי').inputValue(),'language','folding preserves the current tool settings');
  await checkManualWordJump(page);
  await page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).fill('תורה');
  await page.locator('.els29-native-unified-rail .els29-native-rail-scroll').evaluate(el=>{el.scrollTop=el.scrollHeight;});
  const repeated=await checkManualWordJump(page);
  assert.equal(await repeated.input.inputValue(),'תורה','jumping back keeps the existing draft');
  if(width===1440)for(const setting of ['os','frame']) {
    await page.emulateMedia({reducedMotion:setting==='os'?'reduce':'no-preference'});
    await page.locator('.sod29-root').evaluate((el,on)=>el.dataset.frameReducedMotion=String(on),setting==='frame');
    const {cue}=await checkManualWordJump(page);
    assert.ok(cue.opacities.every(value=>value==='1'),`${setting}: static cue, no blinking`);
  }
  await page.evaluate(()=>{window.__fixtureResearchProfile=false;window.__forceParentRender();});
  assert.equal(await area.isVisible(),false,'Classic never acquires the research area');
  if(width<981)assert.equal(await page.locator('.els29-native-panel-wrap').evaluate(el=>getComputedStyle(el).gridRowStart),'3','Classic keeps its original panel row, without an empty research track');
  assert.deepEqual(await sideLabels(),expected.slice(1));
  await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
  if(await researchView(page,'כלי מחקר').getAttribute('aria-expanded')!=='true') await researchView(page,'כלי מחקר').click();
  assert.equal(await panel.getByLabel('מסלול הגילוי').inputValue(),'language');
  assert.deepEqual(await identity(page),before);
  assert.equal(await page.evaluate(()=>window.__log.filter(m=>m.type==='engine-request').length),requests);
  assert.equal(await page.evaluate(()=>window.__hostLog.filter(m=>m.type==='request-lens'&&m.lens==='matrix-lexicon').length),0);
  assert.equal(page.__elsDynamicLexiconRequests.length,0);
  assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0);
 },{realHost:true,fullFrame:true,matrixAnalysis:true,mobile:width<981});
});

test('matrix toolbar is compact, preserves every display action and clears the real dock in all presets',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 for(const width of [320,360,390,768,1440])await withNative({width,height:900},async page=>{
  const controls=page.getByRole('group',{name:'תצוגת המטריצה',exact:true});
  const before=await identity(page),requests=await page.evaluate(()=>window.__log.filter(m=>m.type==='engine-request').length);
  const more=page.getByRole('button',{name:'עוד אפשרויות תצוגה',exact:true});
  const options=page.getByRole('group',{name:'אפשרויות תצוגת המטריצה',exact:true});
  assert.equal(await more.getAttribute('aria-expanded'),'false');
  assert.equal(await options.isVisible(),false);
  assert.equal(await controls.locator(':scope > button').count(),4);
  const boxes=await controls.locator(':scope > button').evaluateAll(nodes=>nodes.map(el=>{const b=el.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,font:parseFloat(getComputedStyle(el).fontSize)};}));
  assert.ok(boxes.every(b=>Math.abs(b.y-boxes[0].y)<1&&Math.abs(b.width-boxes[0].width)<1&&b.width>=44&&b.height>=44&&b.font>=16),'one equal-width row, readable and touch-sized');
  assert.ok(boxes.slice(1).every(b=>boxes[0].x>b.x),'height is the rightmost action in the RTL row');
  const researchSize=controls.getByRole('button',{name:'גודל משטח המחקר',exact:true});
  const isResearch=await researchSize.count()>0;
  const grow=isResearch?researchSize:controls.getByRole('button',{name:'הגדל גובה ב־50%',exact:true});
  assert.equal(await controls.locator(':scope > button').first().getAttribute('aria-label'),isResearch?'גודל משטח המחקר':'הגדל גובה ב־50%');
  assert.equal(await controls.getByRole('button',{name:'התאם מטריצה למסך',exact:true,includeHidden:true}).count(),1);
  const regularHeight=await stageHeight(page);
  await setStageExpansion(page,true);
  assert.ok(Math.abs(await stageHeight(page)-regularHeight*1.5)<=1,'roomy preset preserves the previous spacious height');
  assert.equal(await more.getAttribute('aria-expanded'),'false');
  await setStageExpansion(page,false);
  assert.ok(Math.abs(await stageHeight(page)-regularHeight)<=1);
  assert.ok((await controls.boundingBox()).height<90,'closed controls are not a wall of buttons');
  await more.click();assert.equal(await more.getAttribute('aria-expanded'),'true');
  for(const name of ['התאם מטריצה למסך','מפת חום','סימון הציר הראשי','אותיות קלאסיות','הדגש פסוק במטריצה'])
   assert.equal(await options.getByRole('button',{name,exact:true}).isVisible(),true,name+' remains available');
  assert.ok(await page.getByRole('group',{name:'מצלמה והצגת המטריצה'}).getByRole('button',{name:'מצב מצלמה',exact:true}).isVisible());
  const wasFit=await options.getByRole('button',{name:'התאם מטריצה למסך',exact:true}).getAttribute('aria-pressed');
  await options.getByRole('button',{name:'התאם מטריצה למסך',exact:true}).click();
  await page.waitForFunction(v=>String(!!window.__state.ui.fit)!==v,wasFit);
  await options.getByRole('button',{name:'התאם מטריצה למסך',exact:true}).click();
  await page.waitForFunction(v=>String(!!window.__state.ui.fit)===v,wasFit);
  await options.getByRole('button',{name:'מפת חום',exact:true}).click();await page.waitForFunction(()=>window.__state.ui.heat);
  await options.getByRole('button',{name:'מפת חום',exact:true}).press('Escape');
  assert.equal(await more.getAttribute('aria-expanded'),'false');assert.equal(await more.evaluate(el=>el===document.activeElement),true);
  await more.press('Enter');await options.getByRole('button',{name:'מפת חום',exact:true}).click();await page.waitForFunction(()=>!window.__state.ui.heat);await more.click();
  await page.getByRole('button',{name:'סימון חופשי',exact:true}).click();await page.waitForFunction(()=>window.__state.ui.selMode);
  const indices=await page.evaluate(()=>window.__state.matrix.marks.filter(m=>m.type==='main').slice(0,3).map(m=>m.i));
  for(const index of indices)await page.locator(`[data-els-index="${index}"]`).press('Enter');
  await page.waitForFunction(()=>window.__state.ui.selCells.length===3);
  const selection=page.getByRole('region',{name:'סימון חופשי במטריצה',exact:true});
  assert.ok((await selection.boundingBox()).height<190,'selection stays compact with three letters');
  const help=selection.getByText('?',{exact:true});await help.click();
  await selection.getByText(/פותח חיפוש חדש/).waitFor();await help.click();
  for(const theme of ['light','parchment','dark']){
   await page.evaluate(t=>window.__setThemePreset(t),theme);
   assert.equal(await grow.isVisible(),true);
   assert.equal(await grow.evaluate(el=>getComputedStyle(el).borderTopColor===getComputedStyle(el).backgroundColor),false,'height stays prominent in every theme');
   await selection.evaluate(el=>el.scrollIntoView({block:'end',behavior:'instant'}));
   const overlays=await page.locator('.sod29-command-island,.sod29-feed-chip,.sod29-selection-cue').evaluateAll(nodes=>nodes.filter(el=>el.getClientRects().length).map(el=>el.getBoundingClientRect().top));
   const mark=await selection.boundingBox();
   assert.ok(mark.y+mark.height<=Math.min(...overlays)-8,`${width}/${theme}: the entire selection clears the dock AND update/selection cues`);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   for(const name of ['חפש את הבחירה כציר','נקה סימונים']){
    const target=selection.getByRole('button',{name,exact:true}),b=await target.boundingBox();assert.ok(b.width>=44&&b.height>=44);
    assert.equal(await target.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),true,'control not obscured');
   }
   if(process.env.ELS_TOOLBAR_SCREENSHOTS){mkdirSync(process.env.ELS_TOOLBAR_SCREENSHOTS,{recursive:true});await page.screenshot({path:`${process.env.ELS_TOOLBAR_SCREENSHOTS}/toolbar-${width}-${theme}.png`});}
  }
  assert.deepEqual(await identity(page),before);
  assert.equal(await page.evaluate(()=>window.__log.filter(m=>m.type==='engine-request').length),requests);
  assert.equal(page.__elsDynamicLexiconRequests.length,0);assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0);
 },{realHost:true,fullFrame:true,loadGolden:true,mobile:width<981});
});

test('manual letter selection uses canonical UI state, survives profiles, rejects stale controls and never scans',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 for(const width of [320,390,1440])await withNative({width,height:900},async page=>{
  const before=await identity(page), initial=await page.evaluate(()=>window.__state);
  const indices=initial.matrix.marks.filter(m=>m.type==='main').slice(0,3).map(m=>m.i);
  const baseline=await page.evaluate(()=>window.__log.filter(m=>m.type==='engine-request').length);
  const mode=page.getByRole('button',{name:'סימון חופשי',exact:true});
  await mode.click();await page.waitForFunction(()=>window.__state?.ui?.selMode===true);
  for(const index of indices){
   const cell=page.locator(`[data-els-index="${index}"]`);await cell.scrollIntoViewIfNeeded();
   const bounds=await cell.boundingBox();assert.ok(bounds.width>=44&&bounds.height>=44);
   if(width===1440)await cell.press('Enter');else await cell.tap();
   await page.waitForFunction(i=>window.__state.ui.selCells.includes(i),index);
  }
  assert.deepEqual(await page.evaluate(()=>window.__state.ui.selCells),indices);
  assert.equal(await page.evaluate(()=>window.__state.ui.selText),indices.map(i=>letters[i]).join(''));
  assert.equal(await page.locator('.is-manually-marked').count(),3);
  assert.equal(await page.locator('.els29-native-inline-inspection:visible').count(),0,'marking never opens source');
  for(const theme of ['light','parchment','dark']){
   await page.evaluate(t=>window.__setThemePreset(t),theme);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   if(process.env.ELS_MANUAL_SCREENSHOTS){mkdirSync(process.env.ELS_MANUAL_SCREENSHOTS,{recursive:true});await page.getByRole('region',{name:'סימון חופשי במטריצה'}).scrollIntoViewIfNeeded();await page.screenshot({path:`${process.env.ELS_MANUAL_SCREENSHOTS}/selection-${width}-${theme}.png`});}
  }
  await page.evaluate(()=>{window.__fixtureResearchProfile=false;window.__forceParentRender();});
  assert.equal(await mode.getAttribute('aria-pressed'),'true');
  await mode.click();await page.waitForFunction(()=>!window.__state.ui.selMode);
  assert.equal(await page.locator('.is-manually-marked').count(),3,'turning the tool off keeps marks');
  await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
  assert.deepEqual(await page.evaluate(()=>window.__state.ui.selCells),indices);
  await mode.click();await page.waitForFunction(()=>window.__state.ui.selMode);
  await page.locator(`[data-els-index="${indices[1]}"]`).press('Space');
  await page.waitForFunction(()=>window.__state.ui.selCells.length===2);
  const post=async(action,value)=>page.locator('iframe').evaluate((frame,payload)=>frame.contentWindow.postMessage({source:'sod-host',type:'native-control',...payload},location.origin),{action,value});
  for(const value of [{axisHitId:'stale',scope:initial.scope,index:indices[1]}, {axisHitId:initial.axis.hitId,scope:'wrong',index:indices[1]}, {axisHitId:initial.axis.hitId,scope:initial.scope,index:-1}, {axisHitId:initial.axis.hitId,scope:initial.scope,index:1.5}])await post('selection-toggle',value);
  await page.getByRole('button',{name:'הגדל מטריצה',exact:true}).click();
  await page.waitForFunction(z=>window.__state.ui.zoom!==z,initial.ui.zoom);
  assert.deepEqual(await page.evaluate(()=>window.__state.ui.selCells),[indices[0],indices[2]]);
  assert.deepEqual(await identity(page),before,'marks, zoom and profiles do not change evidence');
  assert.equal(await page.evaluate(()=>window.__log.filter(m=>m.type==='engine-request').length),baseline);
  assert.equal(page.__elsDynamicLexiconRequests.length,0);
  assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0);
  await page.getByRole('button',{name:'נקה סימונים',exact:true}).click();
  await page.waitForFunction(()=>window.__state.ui.selCells.length===0);
  assert.equal(await page.locator('.is-manually-marked').count(),0);
  assert.equal(await page.getByRole('button',{name:'חפש את הבחירה כציר',exact:true}).isDisabled(),true);
  const visible=await page.locator('.els29-native-cell[data-els-index]').evaluateAll(nodes=>nodes.filter(n=>n.textContent.trim()).slice(0,70).map(n=>Number(n.dataset.elsIndex)));
  for(const index of visible)await post('selection-toggle',{axisHitId:initial.axis.hitId,scope:initial.scope,index});
  await page.waitForFunction(()=>window.__state.ui.selCells.length===64);
  assert.equal(await page.evaluate(()=>window.__state.ui.selText.length),64);
  await page.getByRole('button',{name:'נקה סימונים',exact:true}).click();await page.waitForFunction(()=>!window.__state.ui.selCells.length);
  // The explicit search is a normal search, not a claim that an arbitrary manual path is ELS.
  for(const index of indices.slice(0,2)){await page.locator(`[data-els-index="${index}"]`).press('Enter');await page.waitForFunction(i=>window.__state.ui.selCells.includes(i),index);}
  const term=await page.evaluate(()=>window.__state.ui.selText);
  await page.getByRole('button',{name:'חפש את הבחירה כציר',exact:true}).click();
  await page.waitForFunction(()=>['done','empty'].includes(window.__operation?.status),null,{timeout:60000});
  assert.equal(await page.evaluate(()=>window.__state.term),term);
  assert.equal(await page.locator('.is-manually-marked').count(),0);
 },{realHost:true,loadGolden:true,matrixAnalysis:true,mobile:width<1000});
});

test('letter occurrence actions choose the same verified scan target and open its exact matrix',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 await withNative({width:1440,height:1000},async page=>{
  await addSecondary(page,'התורה');
  const state=await page.evaluate(()=>window.__state),finding=state.findings.find(f=>f.t==='התורה'),hit=finding.hits.find(h=>h.verified&&h.shown);
  assert.ok(hit);
  const index=state.matrix.marks.find(m=>m.type==='finding')?.i;assert.ok(Number.isInteger(index));
  await page.locator(`[data-els-index="${index}"]`).click();
  const choices=page.getByLabel('צירים שעוברים באות',{exact:true});await choices.waitFor();
  const chosen=await page.evaluate(()=>window.__lens.occurrences.find(o=>!o.primary));assert.ok(chosen);
  await choices.getByRole('button',{name:'בחר כציר לסריקה',exact:true}).last().click();
  assert.equal(await page.getByRole('button',{name:`בחר ציר לסריקה: ${chosen.term}`,exact:true}).getAttribute('aria-pressed'),'true');
  await page.locator(`[data-els-index="${index}"]`).click();await choices.waitFor();
  await choices.getByRole('button',{name:'פתח מטריצה של המופע',exact:true}).last().click();
  await page.waitForFunction(id=>window.__state?.axis?.hitId===id,chosen.hitId,{timeout:60000});
  // The promotion is one load operation: its carried words are restored (and placed in or out of the window) before it reports done.
  await page.waitForFunction(()=>{const key=window.__hostLog.filter(m=>m.type==='load-matrix').at(-1)?.loadKey;
    return !!key&&window.__operation?.kind==='load'&&window.__operation.requestId===key&&window.__operation.status==='done';},null,{timeout:60000});
  assert.equal(await page.evaluate(()=>window.__state.term),chosen.term);
  assert.equal(await page.evaluate(()=>window.__state.verification.state),'MATCH');
  const promoted=await page.evaluate(()=>window.__hostLog.filter(m=>m.type==='load-matrix').at(-1).item);
  assert.equal(promoted.journey,true);
  assert.deepEqual(promoted.words.find(w=>w.t===state.term).sh,[state.axis.hitId],'carry the exact old anchor through the existing Journey contract');
  const after=await page.evaluate(()=>window.__state),carried=after.findings.find(f=>f.t===state.term);
  assert.ok(carried,'previous term remains in the findings list');
  const b=after.geometry;
  assert.ok(golden.positions.some(i=>Math.floor(i/b.S)<b.r0||Math.floor(i/b.S)>b.r1||i%b.S<b.c0||i%b.S>=b.c0+b.cw),'fixture: old axis lies partly outside the new-width window');
  // A carried occurrence outside the new window stays the user's selection, marked as outside it (b1806d2a7): never presented as in view.
  const oldAxis=[...(carried.hits||[]),...(carried.sourceHits||[])].find(h=>h.hitId===state.axis.hitId);
  if(carried.shown.includes(state.axis.hitId)||oldAxis)assert.equal(oldAxis?.outsideWindow,true,'never pretend an out-of-window old axis is visible');
  assert.equal(await page.locator('iframe').count(),1);
  assert.equal(await page.evaluate(()=>window.__state.ui.selCells.length),0);
  assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0);
 },{realHost:true,loadGolden:true,matrixAnalysis:true});
});

test('matrix share: explicit, private-safe and exact canonical replay across all profiles',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 for(const profile of [{researchProfile:false},{researchProfile:true},{researchProfile:true,guided:true}])
  await withNative({width:320,height:900},async page=>{
   if(profile.guided) await page.getByRole('button',{name:'פתח מטריצה מדויקת'}).click();
   const before=await identity(page),share=page.locator('.els29-matrix-share'),trigger=page.getByRole('button',{name:'שתף מטריצה',exact:true});
   assert.equal(await share.count(),0);assert.equal(await trigger.getAttribute('aria-expanded'),'false');
   await page.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__copiedMatrix=value;}}});
    Object.defineProperty(navigator,'share',{configurable:true,value:async value=>{window.__sharedMatrix=value;}});
   });
   await trigger.click();
   const url=await share.getByRole('textbox',{name:'קישור למטריצה'}).inputValue();
   const restored=readElsMatrixShare(new URL(url).hash).loadItem;
   assert.ok(restored);assert.equal(restored.hitId,before.axis.hitId);
   assert.match(before.axis.occurrence_id,/^els:[\w.-]+:[א-ת]+:\d+:-?1:\d+$/,'the engine sends its occurrence_id on the axis');
   assert.equal(restored.occurrenceId,before.axis.occurrence_id,'a new link names the exact occurrence with its corpus');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await share.getByRole('button',{name:'העתק קישור',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.__copiedMatrix),url);
   await share.getByRole('button',{name:'שתף דרך המכשיר',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.__sharedMatrix.url),url);
   assert.match(await page.evaluate(()=>window.__sharedMatrix.text),/חפשו את שמכם בתורה/);
   assert.equal(await page.evaluate(()=>window.__saveCalls?.length||0),0,'no record save or publication');
   assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0,'no AI submission');
   assert.equal(page.__elsDynamicLexiconRequests.length,0);
   const send=item=>page.locator('iframe').evaluate((frame,item)=>frame.contentWindow.postMessage({source:'sod-host',type:'load-matrix',item},location.origin),item);
   await send({...restored,start:restored.start+1,hitId:`${restored.skip}_${restored.dir}_${restored.start+1}`});
   await page.waitForFunction(()=>window.__log.some(m=>m.type==='load-error'));
   await share.getByText('בחרו מופע מאומת והמתינו לסיום החיפוש כדי לשתף את המטריצה.',{exact:true}).waitFor();
   await send(restored);
   await page.waitForFunction(hitId=>window.__state?.status==='ok'&&window.__state?.axis?.hitId===hitId,restored.hitId);
   assert.equal(await page.evaluate(()=>window.__state.verification.state),'MATCH','shared coordinates must reverify');
   assert.deepEqual((await identity(page)).axis,before.axis);
   assert.equal(await page.evaluate(()=>window.__state.axis.occurrence_id),restored.occurrenceId,'the link opened the exact occurrence');
   // The same coordinates named in another corpus are another occurrence: refused, never opened here.
   const errors=()=>page.evaluate(()=>window.__log.filter(m=>m.type==='load-error').map(m=>m.reason));
   const before2=(await errors()).length;
   await send({...restored,occurrenceId:restored.occurrenceId.replace(/^els:[^:]+:/,'els:another-corpus:')});
   await page.waitForFunction(n=>window.__log.filter(m=>m.type==='load-error').length>n,before2);
   assert.equal((await errors()).at(-1),'corpus-mismatch');
   // An older link (hitId + corpusId, no occurrenceId) still opens the exact same occurrence.
   const {occurrenceId:_old,...older}=restored;
   await send({...older,researchNonce:undefined});
   await page.waitForFunction(id=>window.__state?.status==='ok'&&window.__state.axis?.occurrence_id===id,restored.occurrenceId);
   assert.deepEqual((await identity(page)).axis,before.axis,'an older link opens the same exact occurrence');
   assert.equal(await page.evaluate(()=>window.__saveCalls?.length||0),0);
  },{realHost:true,loadGolden:true,matrixAnalysis:true,...profile});
});

test('acceptance: the same letters and coordinates in the Torah and the Tanakh are two findings, each reopening its exact occurrence',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 await withNative({width:1440,height:1000},async page=>{
  const send=item=>page.locator('iframe').evaluate((frame,item)=>frame.contentWindow.postMessage({source:'sod-host',type:'load-matrix',item},location.origin),item);
  // Opened = a verified state in that corpus (and, when given, on that exact occurrence).
  const opened=(scope,id=null)=>page.waitForFunction(([scope,id])=>window.__state?.status==='ok'&&window.__state.scope===scope&&window.__state.verification?.state==='MATCH'&&(!id||window.__state.axis?.occurrence_id===id),[scope,id],{timeout:90000});
  const capture=()=>page.evaluate(()=>JSON.parse(JSON.stringify(window.__state)));
  // The same exact occurrence (term, skip, direction, start) opened in each corpus; the Tanakh begins with the Torah.
  const torah=await capture();
  const anchor={term:torah.term,skip:torah.axis.skip,dir:torah.axis.direction==='back'?-1:1,start:torah.axis.start,hitId:torah.axis.hitId,words:[]};
  await send({...anchor,scope:'tanakh'});await opened('tanakh');
  const tanakh=await capture();
  assert.equal(tanakh.axis.hitId,torah.axis.hitId,'same coordinates');assert.equal(tanakh.term,torah.term,'same letters');
  assert.notEqual(tanakh.verification.corpus_id,torah.verification.corpus_id,'two corpora');
  for(const s of [torah,tanakh])assert.equal(s.axis.occurrence_id,`els:${s.verification.corpus_id}:${s.term}:${s.axis.skip}:${anchor.dir}:${s.axis.start}`,'the engine id names the corpus');
  // Saved as findings the way "add to research" does (TzofenEmbed addAxisFinding): two findings, two workspace entries.
  const save=state=>{const f=elsStateToUniversalFindings(state,{inputRef:state.axis.hitId}).find(x=>x.view?.rendererHints?.role==='axis');
   f.projection={...f.projection,journeySnapshot:makeJourneySnapshot(state,{})};return f;};
  const saved=[save(torah),save(tanakh)];
  assert.notEqual(saved[0].id,saved[1].id,'two findings, not one');
  assert.equal(new Set(saved.map(f=>universalFindingToResearchEntity(f).id)).size,2,'the workspace keeps both (it dedupes by id)');
  assert.deepEqual(saved.map(f=>f.identity.sourceIdentity),[torah.axis.occurrence_id,tanakh.axis.occurrence_id]);
  // Each reopens in the cipher on its own exact occurrence.
  for(const [finding,state] of [[saved[0],torah],[saved[1],tanakh],[saved[0],torah]]){
   const reopen=resolveElsJourneyReopen(finding.id,saved);
   assert.equal(reopen.status,'ok');assert.equal(reopen.journeyLoad.occurrenceId,state.axis.occurrence_id);
   await send(reopen.journeyLoad);await opened(state.scope,state.axis.occurrence_id);
   assert.equal(await page.evaluate(()=>window.__state.axis.occurrence_id),state.axis.occurrence_id,`${state.scope} opens its exact occurrence`);
  }
  // An id that contradicts its corpus fails clearly, at the host and in the engine; nothing else is shown instead.
  const crossed={...saved[0],projection:{...saved[0].projection,journeySnapshot:{...saved[0].projection.journeySnapshot,axis:{...saved[0].projection.journeySnapshot.axis,occurrenceId:tanakh.axis.occurrence_id}}}};
  assert.equal(resolveElsJourneyReopen(crossed.id,[crossed]).status,'corpus-mismatch');
  const errors=()=>page.evaluate(()=>window.__log.filter(m=>m.type==='load-error').map(m=>m.reason));
  let n=(await errors()).length;
  await send({...anchor,scope:'torah',occurrenceId:tanakh.axis.occurrence_id});
  await page.waitForFunction(n=>window.__log.filter(m=>m.type==='load-error').length>n,n);
  assert.equal((await errors()).at(-1),'corpus-mismatch');
  n=(await errors()).length;
  await send({...anchor,scope:'torah',occurrenceId:torah.axis.occurrence_id.replace(/:\d+$/,m=>':'+(Number(m.slice(1))+1))});
  await page.waitForFunction(n=>window.__log.filter(m=>m.type==='load-error').length>n,n);
  assert.equal((await errors()).at(-1),'occurrence-mismatch');
  // An older finding (hitId identity, no id in its snapshot) still opens through the compatibility path.
  const older={...saved[0],id:'uf1:els:older',identity:{...saved[0].identity,sourceIdentity:torah.axis.hitId},
   projection:{...saved[0].projection,journeySnapshot:{...saved[0].projection.journeySnapshot,axis:{...saved[0].projection.journeySnapshot.axis,occurrenceId:undefined}}}};
  const compat=resolveElsJourneyReopen(older.id,[older]);
  assert.equal(compat.status,'ok');assert.equal(compat.journeyLoad.occurrenceId,undefined);
  await send({...compat.journeyLoad,researchNonce:undefined});await opened('torah',torah.axis.occurrence_id);
  assert.equal(await page.evaluate(()=>window.__state.axis.occurrence_id),torah.axis.occurrence_id,'the older finding opens the same exact occurrence');
 },{realHost:true,loadGolden:true});
});

test('Research has one regular/cross/advanced search surface with preserved drafts and no automatic work',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  for(const width of [320,390,1440])await withNative({width,height:900},async page=>{
    const ai=[];page.on('request',request=>{if(/ai-analyze/.test(request.url()))ai.push(request.url());});
    const box=page.locator('#els29-query'), advanced=page.locator('#els29-advanced-search');
    assert.equal(await box.getByRole('button',{name:'חיפוש רגיל',exact:true}).getAttribute('aria-pressed'),'true');
    assert.equal(await advanced.getByLabel('מונח לחיפוש מתקדם').isVisible(),false);
    await box.getByRole('textbox',{name:'מונח',exact:true}).fill('יום משיח בא');
    const count=await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='native-search').length);
    const frame=await page.locator('iframe').elementHandle();
    await box.getByRole('button',{name:'חיפוש מתקדם',exact:true}).click();
    await advanced.getByRole('button',{name:'השתמש בביטוי שהקלדתי: יום משיח בא',exact:true}).click();
    assert.equal(await advanced.getByLabel('מונח לחיפוש מתקדם').inputValue(),'יום משיח בא');
    await advanced.getByLabel('מונח לחיפוש מתקדם').fill('סוד החשמל');
    const below=page.getByRole('region',{name:'חיפוש מורחב מתחת למטריצה',exact:true});
    const matrixBox=await page.locator('.els29-native-stage').boundingBox();
    assert.ok((await below.boundingBox()).y>=matrixBox.y+matrixBox.height-1,'advanced controls live below matrix');
    await below.getByRole('button',{name:'חיפוש מורחב',exact:true}).click();
    assert.equal(await advanced.isVisible(),false);
    assert.match(await below.innerText(),/סוד החשמל/);
    await below.getByRole('button',{name:'חיפוש מורחב',exact:true}).click();
    assert.equal(await advanced.getByLabel('מונח לחיפוש מתקדם').inputValue(),'סוד החשמל');
    assert.equal(await box.locator('form form').count(),0);
    assert.equal(await box.getByRole('button',{name:'חפש',exact:true}).isVisible(),false);
    assert.match(await advanced.innerText(),/בוחרים ביטוי והיקף בדיקה/);
    assert.match(await advanced.getByLabel('מה ייבדק בלחיצה').innerText(),/2–80/);
    assert.equal(await advanced.locator('button[type=submit]:visible').count(),1);
    for(const theme of ['light','parchment','dark']){
      await page.evaluate(theme=>window.__setThemePreset(theme),theme);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${width}:${theme}`);
      assert.ok((await box.locator('button:visible').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height))).every(h=>h>=44));
      if(process.env.ELS_SEARCH_ORDER_SCREENSHOTS){mkdirSync(process.env.ELS_SEARCH_ORDER_SCREENSHOTS,{recursive:true});await box.scrollIntoViewIfNeeded();await page.screenshot({path:`${process.env.ELS_SEARCH_ORDER_SCREENSHOTS}/advanced-${width}-${theme}.png`});}
    }
    await box.getByRole('button',{name:'חיפוש רגיל',exact:true}).click();
    assert.equal(await box.getByRole('textbox',{name:'מונח',exact:true}).inputValue(),'יום משיח בא');
    await box.getByRole('button',{name:'חיפוש מתקדם',exact:true}).click();
    assert.equal(await advanced.getByLabel('מונח לחיפוש מתקדם').inputValue(),'סוד החשמל');
    await page.evaluate(()=>{window.__fixtureResearchProfile=false;window.__forceParentRender();});
    assert.equal(await box.getByRole('button',{name:'חיפוש מתקדם',exact:true}).count(),0);
    assert.equal(await advanced.getByLabel('מונח לחיפוש מתקדם').isVisible(),false);
    assert.equal(await box.getByRole('button',{name:'כל הכלים',exact:true}).count(),0);
    const actions=box.locator('.els29-native-query-actions'), search=actions.getByRole('button',{name:'חפש',exact:true});
    assert.equal(await actions.getByRole('button').count(),1);
    assert.ok(Math.abs((await search.boundingBox()).width-(await actions.boundingBox()).width)<=1,'Classic search fills the action row');
    await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    assert.equal(await page.locator('.els29-classic-fallback.is-open').count(),0,'Research cannot remain trapped in the full Classic tool');
    assert.equal(await frame.evaluate(node=>node===document.querySelector('iframe')),true,'one unchanged canonical engine');
    assert.equal(await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='native-search').length),count);
    assert.equal(page.__elsDynamicLexiconRequests.length,0);assert.deepEqual(ai,[]);
  },{realHost:true});
 });

test('unchecked third term preserves pairs, checked third requires three, and verified optional matches reach the matrix',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:240000},async()=>{
  await withNative({width:320,height:900},async page=>{
    const form=page.locator('#els29-query');await form.getByRole('button',{name:'הצלבה בין צירים',exact:true}).click();
    await form.getByRole('textbox',{name:'מונח ראשון'}).fill('תורהקדשה');
    await form.getByRole('textbox',{name:'מונח שני'}).fill('בחשרתע');
    const third=form.getByRole('textbox',{name:'מונח שלישי',exact:true}),required=form.getByRole('checkbox',{name:'חובה למצוא גם את המונח השלישי'});
    assert.equal(await required.isChecked(),false);
    await third.fill('תתתתתתתתתתתת');
    const search=async()=>{const before=await page.evaluate(()=>window.__operation?.requestId||0);await form.getByRole('button',{name:'חפש הצלבה'}).click();
      await page.waitForFunction(id=>window.__operation?.requestId>id&&['done','empty','error'].includes(window.__operation.status),before,{timeout:90000});
      return page.evaluate(()=>({op:window.__operation,state:window.__state}));};
    const pair=await search();assert.equal(pair.op.status,'done',JSON.stringify(pair.op));
    assert.equal(pair.op.progress.thirdRequired,false);
    assert.ok(pair.state.search.results.items.some(x=>x.available&&x.terms.length===1&&x.optionalThird.status==='NOT_FOUND_IN_WINDOW'));
    assert.equal(await page.evaluate(()=>window.__log.some(x=>x.type==='engine-request'&&x.payload?.term==='תתתתתתתתתתתת')),false,'no independent scan of optional third');
    await required.check();const strict=await search();assert.equal(strict.op.status,'empty');assert.equal(strict.op.progress.thirdRequired,true);
    await third.fill('כויזלת');await required.uncheck();const optional=await search();assert.equal(optional.op.status,'done');
    const found=optional.state.search.results.items.find(x=>x.available&&x.optionalThird?.status==='VERIFIED');assert.ok(found);
    await page.getByRole('button',{name:`פתח מפגש ${found.index+1}`,exact:true}).click();
    await page.waitForFunction(()=>window.__state?.findings?.some(x=>x.t==='כויזלת'&&x.shown?.length));
    assert.ok(await page.getByText('כויזלת: נמצא ואומת גם המונח השלישי',{exact:true}).count());
    await form.getByRole('textbox',{name:'מונח ראשון'}).fill('משיח טבת');
    await form.getByRole('textbox',{name:'מונח שני'}).fill('ישלח מלאכו');
    await third.fill('תתתתתתתתתתתת');
    const sourcePair=await search();assert.equal(sourcePair.op.status,'done',JSON.stringify(sourcePair.op));
    assert.ok(sourcePair.state.search.results.items.some(x=>x.available&&x.sourceSequence&&x.optionalThird.status==='NOT_FOUND_IN_WINDOW'),'optional third must retain literal-source pairs too');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  },{realHost:true,loadGolden:false});
 });

test('Research pair preparation is explicit, uses canonical crossed search and leaves Classic clean',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  for(const width of [320,390,1440])await withNative({width,height:900},async page=>{
    const ai=[];page.on('request',request=>{if(/ai-analyze/.test(request.url()))ai.push(request.url());});
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('קולומביה');
    await openDiscoveryTools(page,'מבנים');
    await page.getByText('הכנת זוגות לחיפוש',{exact:true}).click();
    const planner=page.getByRole('region',{name:'הכנת זוגות לחיפוש',exact:true});
    await planner.getByRole('textbox').fill('ספינת\nיכל אש\nספינת');
    const before=await page.evaluate(()=>window.__hostLog?.filter(x=>x.type==='native-search').length||0);
    await planner.getByRole('button',{name:'הכן זוגות לחיפוש',exact:true}).click();
    assert.equal(await planner.getByRole('radio').count(),2);
    assert.equal(await page.evaluate(()=>window.__hostLog?.filter(x=>x.type==='native-search').length||0),before);
    assert.equal(page.__elsDynamicLexiconRequests.length,0);
    // Changing the primary makes the old plan unusable rather than silently running it.
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('שלום');
    assert.equal(await planner.getByRole('button',{name:'חפש את הזוג שנבחר',exact:true}).count(),0);
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('קולומביה');
    await page.getByRole('button',{name:'הצלבה בין צירים',exact:true}).click();
    await page.getByLabel('מרחק מרבי מהציר בהצלבה',{exact:true}).fill('7');
    await page.getByLabel('מרווח מרבי בין אותיות הממצא בהצלבה',{exact:true}).fill('2');
    await planner.getByRole('button',{name:'הכן זוגות לחיפוש',exact:true}).click();
    for(const theme of ['light','parchment','dark']){
      await page.evaluate(theme=>window.__setThemePreset(theme),theme);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${width}:${theme}`);
      assert.ok((await planner.locator('button:visible,label.els29-planner-choice').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height))).every(h=>h>=44));
      if(process.env.ELS_PLANNER_SCREENSHOTS)await page.screenshot({path:`${process.env.ELS_PLANNER_SCREENSHOTS}/pairs-${width}-${theme}.png`});
    }
    await planner.getByRole('button',{name:'חפש את הזוג שנבחר',exact:true}).click();
    await page.waitForFunction(count=>(window.__hostLog?.filter(x=>x.type==='native-search').length||0)>count,before);
    const calls=await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='native-search'));
    assert.equal(calls.length,before+1);assert.equal(calls.at(-1).request.kind,'cross');
    assert.equal(calls.at(-1).request.axis,'קולומביה');assert.equal(calls.at(-1).request.term,'ספינת');
    assert.equal(calls.at(-1).request.radius,7);assert.equal(calls.at(-1).request.maxLetterGap,2);
    await page.evaluate(()=>{window.__fixtureResearchProfile=false;window.__forceParentRender();});
    assert.equal(await page.getByText('הכנת זוגות לחיפוש',{exact:true}).isVisible(),false);
    assert.equal(page.__elsDynamicLexiconRequests.length,0);assert.deepEqual(ai,[]);
  },{realHost:true});
 });

test('Research occurrence inspection uses exact loaded axes, is explicit and preserves the matrix',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:320,height:900},async page=>{
    const ai=[];page.on('request',request=>{if(/ai-analyze/.test(request.url()))ai.push(request.url());});
    await activate(page,'תוצאות');
    await page.getByText('בחירת מופעים להעמקה · עד שלושה',{exact:true}).click();
    const planner=page.getByRole('region',{name:'בחירת מופעים להעמקה',exact:true});
    await planner.getByRole('checkbox').first().check();
    assert.equal(page.__elsDynamicLexiconRequests.length,0,'no heavy load on opening or selection');
    const before=await page.evaluate(()=>window.__state);
    await planner.getByRole('button',{name:'בדוק את המופעים שנבחרו',exact:true}).click();
    await planner.getByText(/הבדיקה המבוקשת הסתיימה/).waitFor({timeout:60000});
    const lens=await page.evaluate(()=>window.__lens);
    assert.equal(lens.ok,true);assert.equal(lens.target.hitId,before.search.occurrences.items[0].hitId);
    assert.equal(page.__elsDynamicLexiconRequests.length,1);
    assert.deepEqual((await page.evaluate(()=>window.__state)).axis,before.axis);
    assert.deepEqual((await page.evaluate(()=>window.__state)).findings,before.findings);
    for(const theme of ['light','parchment','dark']){
      await page.evaluate(theme=>window.__setThemePreset(theme),theme);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,theme);
      if(process.env.ELS_PLANNER_SCREENSHOTS)await page.screenshot({path:`${process.env.ELS_PLANNER_SCREENSHOTS}/inspection-320-${theme}.png`});
    }
    await planner.getByRole('button',{name:/פתח מופע .* להעמקה/}).first().click();
    assert.equal(await page.evaluate(()=>window.__state.axis.hitId),lens.target.hitId);
    assert.deepEqual(ai,[]);
  },{realHost:true});
 });

test('Research occurrence queue caps selection, cancels late work and resets on a new results page',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:390,height:900},async page=>{
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('יהוה');await activate(page,'חפש');
    await page.waitForFunction(()=>window.__operation?.status==='done'&&window.__state.search.occurrences.items.length===80,null,{timeout:60000});
    await page.getByText('בחירת מופעים להעמקה · עד שלושה',{exact:true}).click();
    const planner=page.getByRole('region',{name:'בחירת מופעים להעמקה',exact:true});
    for(let i=0;i<3;i++)await planner.getByRole('checkbox').nth(i).check();
    assert.equal(await planner.getByRole('checkbox').nth(3).isDisabled(),true);
    let release,intercepted;
    const held=new Promise(resolve=>{release=resolve;});const requested=new Promise(resolve=>{intercepted=resolve;});
    await page.route('**/els-dynamic-lexicon-v1.gz64.txt*',async route=>{intercepted();await held;await route.continue();});
    await planner.getByRole('button',{name:'בדוק את המופעים שנבחרו',exact:true}).click();await requested;
    await planner.getByRole('button',{name:'בטל פעולה',exact:true}).click();
    await page.waitForFunction(()=>window.__hostLog.some(x=>x.type==='request-lens'&&x.target?.researchOccurrenceInspection&&x.target.cancel));
    release();
    await planner.getByText(/הבדיקה הופסקה/).waitFor();
    assert.equal(await planner.locator('article').count(),0);
    await page.unroute('**/els-dynamic-lexicon-v1.gz64.txt*');
    await planner.getByRole('button',{name:'בדוק את המופעים שנבחרו',exact:true}).click();
    await planner.getByText(/הבדיקה המבוקשת הסתיימה/).waitFor({timeout:60000});
    assert.equal(await planner.locator('article').count(),3);
    const requests=await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='request-lens'&&x.target?.researchOccurrenceInspection&&!x.target.cancel));
    assert.equal(requests.length,4,'one cancelled occurrence plus exactly three explicit inspections');
    assert.equal(new Set(requests.slice(1).map(x=>x.target.hitId)).size,3);
    await page.getByRole('button',{name:'עמוד הבא',exact:true}).click();
    await page.waitForFunction(()=>window.__state.search.occurrences.page===1);
    assert.equal(await planner.locator('article').count(),0,'old reports cannot be reused for a new page');
    assert.equal(await planner.getByRole('checkbox',{checked:true}).count(),0);
    assert.equal(await planner.getByRole('button',{name:'בדוק את המופעים שנבחרו',exact:true}).isDisabled(),true);
    assert.equal(await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='request-lens'&&x.target?.researchOccurrenceInspection&&!x.target.cancel).length),4);
  },{realHost:true});
 });

test('CI: native UI browser regression must not be skipped when required', () => {
  if (process.env.ELS_REQUIRE_EXECUTABLE) {
    assert.ok(canRun, 'ELS_REQUIRE_EXECUTABLE=1 requires Playwright, Vite/plugin-react and Chromium');
  }
});

test('background return restores verified manual findings and view through the existing engine load',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:90000},async()=>{
  await withNative({width:390,height:844},async page=>{
    await addSecondary(page,'תורה');
    for(const [action,value] of [['zoom-set',1.6],['heat-toggle'],['niqqud-toggle'],['axis-visibility']]){
      await page.locator('iframe').evaluate((el,payload)=>el.contentWindow.postMessage({source:'sod-host',type:'native-control',action:payload[0],value:payload[1]},location.origin),[action,value]);
    }
    await page.waitForFunction(()=>window.__state?.ui?.zoom===1.6&&window.__state.ui.heat&&window.__state.ui.niqqud&&window.__state.ui.hideMain);
    const before=await page.evaluate(()=>window.__state),snapshot=captureElsResearchReturn(before);
    assert.ok(snapshot);
    const origin={term:before.term,corpus:before.scope,corpusId:before.verification.corpus_id,start:before.axis.start,skip:before.axis.skip,dir:before.axis.direction==='back'?-1:1};
    await page.evaluate(item=>window.__loadResearch({...item,words:[],researchNonce:'different'}),ELS_GOLDENS[2]);
    await page.waitForFunction(()=>window.__state?.term==='אליהו'&&window.__state?.status==='ok');
    const load=elsResearchReturnLoad({origin,returnSnapshot:snapshot});
    await page.evaluate(item=>window.__loadResearch({...item,researchNonce:'restore'}),load);
    await page.waitForFunction(()=>window.__state?.term==='תורהקדשה'&&window.__state?.status==='ok'&&window.__state.findings?.some(f=>f.t==='תורה'&&f.shown?.length));
    const after=await page.evaluate(()=>window.__state);
    assert.deepEqual(after.axis,before.axis);
    for(const key of ['zoom','fit','heat','niqqud','hideMain','ctxR','showN','findingRadius'])assert.equal(after.ui[key],before.ui[key],key);
    assert.deepEqual(after.geometry,before.geometry);
    assert.deepEqual(after.findings.map(f=>({t:f.t,color:f.color,shown:f.shown})),before.findings.map(f=>({t:f.t,color:f.color,shown:f.shown})));
  },{realHost:true});
});

test('research structures are explicit, preserve Classic and compare exact snapshots without lexicon or AI',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  for(const width of [320,390,1440])await withNative({width,height:900},async page=>{
    const heavy=[];page.on('request',req=>{if(/ai-analyze|els-dynamic-lexicon|tanakh-verses/.test(req.url()))heavy.push(req.url());});
    await page.evaluate(()=>{window.__fixtureResearchProfile=false;window.__forceParentRender();});
    assert.equal(await page.getByRole('button',{name:'כלי מחקר',exact:true}).isVisible(),false);
    await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    await addSecondary(page,'תורה');
    const before=await page.evaluate(()=>window.__state);
    await openDiscoveryTools(page,'מבנים');
    await page.getByText('בדיקת הסימונים והשוואת מופעים',{exact:true}).click();
    const panel=page.getByRole('region',{name:'מבנים והשוואת מופעים',exact:true});
    await panel.waitFor();
    assert.equal(await panel.getByLabel('תוצאת בדיקת המבנים').count(),0);
    await panel.getByRole('button',{name:'בדוק מבנים בממצאים שנבחרו',exact:true}).click();
    await panel.getByLabel('תוצאת בדיקת המבנים').waitFor();
    await panel.getByRole('button',{name:'הוסף את המופע להשוואה',exact:true}).click();
    await page.evaluate(item=>window.__loadResearch({...item,words:[],researchNonce:'structure-second'}),ELS_GOLDENS[2]);
    await page.waitForFunction(()=>window.__state?.term==='אליהו'&&window.__state.status==='ok');
    await panel.getByRole('button',{name:'הוסף את המופע להשוואה',exact:true}).click();
    assert.equal(await panel.getByRole('button',{name:/פתח תמונת מצב/}).count(),2);
    await page.evaluate(()=>{window.__fixtureResearchProfile=false;window.__forceParentRender();});
    assert.equal(await panel.isVisible(),false);
    await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    await panel.getByRole('button',{name:'פתח תמונת מצב 1',exact:true}).click();
    await page.waitForFunction(()=>window.__state?.term==='תורהקדשה'&&window.__state.status==='ok'&&window.__state.findings?.some(f=>f.t==='תורה'&&f.shown.length));
    assert.deepEqual((await page.evaluate(()=>window.__state)).axis,before.axis);
    for(const theme of ['light','parchment','dark']){
      await page.evaluate(theme=>window.__setThemePreset(theme),theme);
      const size=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));
      assert.ok(size.s<=size.w+1,JSON.stringify({width,theme,size}));
      const targets=await panel.locator('button:visible').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));
      assert.ok(targets.every(h=>h>=44));
      assert.ok(await panel.locator('p').evaluateAll(nodes=>nodes.every(n=>parseFloat(getComputedStyle(n).fontSize)>=18)));
      assert.ok(await panel.locator('button').evaluateAll(nodes=>nodes.every(n=>parseFloat(getComputedStyle(n).fontSize)>=16)));
      if(process.env.ELS_STRUCTURE_SCREENSHOTS){await panel.scrollIntoViewIfNeeded();await page.screenshot({path:`${process.env.ELS_STRUCTURE_SCREENSHOTS}/structures-${width}-${theme}.png`});}
    }
    await page.evaluate(()=>{window.__fixtureTier='anon';window.__forceParentRender();});
    await page.waitForFunction(()=>!document.querySelector('[aria-label="תוצאת בדיקת המבנים"]'));
    assert.equal(await panel.getByRole('button',{name:/פתח תמונת מצב/}).count(),0,'principal change clears temporary comparisons');
    assert.deepEqual(heavy,[]);
  },{realHost:true});
 });

test('discovery plans and source-direction filtering stay explicit on the actual canonical scan',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:390,height:900},async page=>{
    await openDiscoveryTools(page);
    const panel=page.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true});
    await panel.getByText('תכנית סריקה · מהיר, רחב או עמוק',{exact:true}).click();
    await panel.getByRole('button',{name:'מהיר',exact:true}).click();
    assert.equal(await panel.getByLabel('מינימום אותיות בגילוי').inputValue(),'4');
    assert.equal(await panel.getByLabel('מרחק מהציר בגילוי').inputValue(),'12');
    assert.equal(page.__elsDynamicLexiconRequests.length,0,'settings never load dictionary');
    await panel.getByRole('button',{name:'התחל גילוי',exact:true}).click();
    await openDiscoveryReport(panel);
    const scan=await page.evaluate(()=>window.__lens);
    assert.equal(scan.plan.minLength,4);assert.equal(scan.plan.maxLength,8);assert.equal(scan.plan.maxDistance,12);
    assert.ok(scan.items.some(item=>item.term.length===4),'requested short tokens are reachable');
    assert.ok(scan.items.every(item=>item.distance<=12));
    const resume=panel.getByRole('button',{name:'המשך סריקה',exact:true});
    while (await page.evaluate(()=>window.__lens?.continuation&&window.__lens.coverage.source===0)) {
      const previous=await page.evaluate(()=>window.__lens.continuation);
      await resume.click();
      await page.waitForFunction(token=>!window.__lens?.pending&&window.__lens?.target?.resumeId===token,previous);
    }
    const lastBatch=await page.evaluate(()=>window.__lens.items);
    const starts=await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='request-lens'&&x.lens==='matrix-lexicon').length);
    await panel.getByLabel('סוג התוצאות',{exact:true}).selectOption('source');
    const countBefore=await panel.locator('[data-lexicon-hit]').count();assert.ok(countBefore>0);
    await panel.getByLabel('הסתר טקסט רגיל קדימה — דילוג 1',{exact:true}).check();
    assert.equal(await panel.locator('[data-lexicon-hit^="1_1_"]').count(),0);
    assert.equal(await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='request-lens'&&x.lens==='matrix-lexicon').length),starts);
    assert.deepEqual(await page.evaluate(()=>window.__lens.items),lastBatch,'raw result remains intact');
    await panel.getByLabel('הסתר טקסט רגיל קדימה — דילוג 1',{exact:true}).uncheck();
    assert.equal(await panel.locator('[data-lexicon-hit]').count(),countBefore);
    await panel.getByRole('button',{name:'הרחב עוד טבעת · סרוק מחדש עד 30 תאים',exact:true}).click();
    await page.waitForFunction(()=>window.__lens?.ok&&!window.__lens.pending&&window.__lens.plan?.maxDistance===30);
    assert.equal(page.__elsDynamicLexiconRequests.length,1,'explicit rerun reuses the same fingerprinted lexicon');
    for(const width of [320,390,1440])for(const theme of ['light','parchment','dark']) {
      await page.setViewportSize({width,height:900});await page.evaluate(theme=>window.__setThemePreset(theme),theme);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${width}/${theme}`);
      assert.ok(await panel.locator('button:visible,select:visible').evaluateAll(nodes=>nodes.every(n=>n.getBoundingClientRect().height>=44)));
      if(process.env.ELS_SCREENSHOT_DIR){mkdirSync(process.env.ELS_SCREENSHOT_DIR,{recursive:true});await panel.scrollIntoViewIfNeeded();await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`discovery-plan-${width}-${theme}.png`)});}
    }
    assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0);
  },{realHost:true,loadGolden:true});
 });

test('Research language wizard reuses the canonical reader and admits exact phrases without auto work',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:390,height:900},async page=>{
    const ai=[];page.on('request',request=>{if(/ai-analyze/.test(request.url()))ai.push(request.url());});
    await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    await openDiscoveryTools(page);
    const panel=page.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true});
    await panel.getByLabel('מסלול הגילוי').selectOption('language');
    assert.equal(page.__elsDynamicLexiconRequests.length,0,'choice/opening is not a scan');
    assert.equal(await panel.getByLabel('תוצאות הסריקה המילונית').count(),0);
    const before=await page.evaluate(()=>window.__state);
    await panel.getByRole('button',{name:'התחל גילוי',exact:true}).evaluate(button=>{button.click();button.click();});
    await page.waitForFunction(() => window.__lens?.lens === 'matrix-lexicon' && window.__lens.ok && !window.__lens.pending);
    const delivered = await page.evaluate(() => window.__lens);
    assert.equal(elsDiscoveryResponseMatches(captureElsDiscoverySource(before, before), delivered), true,
      JSON.stringify({ source: captureElsDiscoverySource(before, before), origin: delivered.origin, box: delivered.box }));
    await openDiscoveryReport(panel);
    const scan=await page.evaluate(()=>window.__lens);
    assert.equal(scan.plan.mode,'language');assert.equal(scan.coverage.complete,false);assert.equal(scan.modelCalls,0);
    assert.equal(scan.languageInspection.contract,'els_matrix_language_inspection_v1');
    const savedLanguage = buildSavedElsDiscovery({ id: 'canonical-language', source: captureElsDiscoverySource(before, before), data: scan,
      startedAt: '2026-11-19T10:00:00Z', endedAt: '2026-11-19T10:00:30Z' });
    assert.equal(savedLanguage.ok, true, JSON.stringify(savedLanguage));
    const restoredLanguage = readSavedElsDiscovery(JSON.parse(JSON.stringify(savedLanguage.entity))).scan;
    assert.deepEqual(restoredLanguage.data.items.map(item => [item.term, item.hitId, item.positions, item.language.tokens]),
      scan.items.map(item => [item.term, item.hitId, item.positions, item.language.tokens.map(({ letters, baseTerm, relation, root }) => ({ letters, baseTerm, relation, ...(root ? {root} : {}) }))]),
      'all canonical language candidates survive persistence');
    assert.equal(restoredLanguage.data.coverage.completedSegments, scan.coverage.completedSegments);
    assert.equal(page.__elsDynamicLexiconRequests.length,1);
    const requests=await page.evaluate(()=>window.__hostLog.filter(m=>m.type==='request-lens'&&m.lens==='matrix-lexicon').length);
    assert.equal(requests,1,'one existing operation even after double click');
    assert.deepEqual((await page.evaluate(()=>window.__state)).findings,before.findings);
    const renderedHits = new Set(await panel.locator('[data-lexicon-hit]:visible').evaluateAll(rows => rows.map(row => row.dataset.lexiconHit)));
    const phrase=scan.items.find(item=>item.kind==='els'&&item.language.tokens.length===2&&renderedHits.has(item.hitId)
      && scan.items.filter(candidate=>candidate.hitId===item.hitId).length===1);
    assert.ok(phrase,'actual bounded reader returns an exact two-token proposal');
    const row=panel.locator(`[data-lexicon-hit="${phrase.hitId}"]`).filter({has:page.getByRole('button',{name:`בדוק והוסף ${phrase.label}`,exact:true})});
    await row.getByText('האותיות והחלוקה המוצעת',{exact:true}).click();
    assert.match(await row.innerText(),new RegExp(phrase.term));
    await row.getByRole('button',{name:`בדוק והוסף ${phrase.label}`,exact:true}).click();
    await page.waitForFunction(item=>window.__state?.status==='ok'&&window.__state.findings?.some(f=>f.t===item.term&&f.hits.some(h=>h.hitId===item.hitId&&h.selected&&h.verified)),phrase,{timeout:30000});
    assert.deepEqual((await page.evaluate(()=>window.__state)).axis,before.axis);
    assert.equal((await page.evaluate(()=>window.__state)).verification.state,'MATCH');
    await panel.getByLabel('הסתר טקסט רגיל קדימה — דילוג 1',{exact:true}).check();
    await panel.getByLabel('סוג התוצאות',{exact:true}).selectOption('source');
    assert.equal(await panel.locator('[data-lexicon-hit^="1_1_"]').count(),0);
    assert.deepEqual(await page.evaluate(()=>window.__lens.items),scan.items);
    await panel.getByLabel('סוג התוצאות',{exact:true}).selectOption('els');
    await researchView(page,'הציר').click();
    await panel.getByText('מתקדם · קווים גולמיים והשערות חלוקה',{exact:true}).click();
    await panel.getByText('הקווים שנבדקו',{exact:true}).click();
    for(const width of [320,390,1440])for(const theme of ['light','parchment','dark']){
      await page.setViewportSize({width,height:900});await page.evaluate(theme=>window.__setThemePreset(theme),theme);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${width}/${theme}`);
      assert.ok(await panel.locator('button:visible,select:visible,summary:visible').evaluateAll(nodes=>nodes.every(n=>n.getBoundingClientRect().height>=44)));
      if(process.env.ELS_SCREENSHOT_DIR){mkdirSync(process.env.ELS_SCREENSHOT_DIR,{recursive:true});await panel.scrollIntoViewIfNeeded();await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`language-${width}-${theme}.png`)});}
    }
    await page.evaluate(()=>{window.__fixtureResearchProfile=false;window.__forceParentRender();});
    assert.equal(await panel.isVisible(),false,'Classic stays clean');
    await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    if(await researchView(page,'כלי מחקר').getAttribute('aria-expanded')!=='true') await researchView(page,'כלי מחקר').click();
  assert.equal(await panel.getByLabel('מסלול הגילוי').inputValue(),'language');
    assert.equal(await page.evaluate(()=>window.__hostLog.filter(m=>m.type==='request-lens'&&m.lens==='matrix-lexicon').length),requests,'profile round trip never rescans');
    await page.evaluate(item=>window.__loadResearch({...item,words:[],researchNonce:'language-new-axis'}),ELS_GOLDENS[2]);
    await page.waitForFunction(()=>window.__state?.term==='אליהו'&&window.__state.status==='ok');
    assert.equal(await panel.locator('[data-lexicon-hit]').count(),0,'previous-axis candidates cannot leak into new matrix');
    assert.deepEqual(ai,[]);assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0);
  },{realHost:true});
 });

test('explicit Research lexicon is lazy, exact, cancellable and responsive without AI',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  for(const width of [320,390,1440])await withNative({width,height:900},async page=>{
    const ai=[];page.on('request',req=>{if(/ai-analyze/.test(req.url()))ai.push(req.url());});
    assert.equal(page.__elsDynamicLexiconRequests.length,0);
    await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    await openDiscoveryTools(page);
    const panel=page.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true});await panel.waitFor();
    assert.equal(page.__elsDynamicLexiconRequests.length,0,'opening does not fetch lexicon');
    const before=await page.evaluate(()=>window.__state);
    await panel.getByRole('button',{name:'התחל גילוי',exact:true}).evaluate(button=>{button.click();button.click();});
    await openDiscoveryReport(panel);
    const scan=await page.evaluate(()=>window.__lens);
    assert.equal(scan.lens,'matrix-lexicon');assert.equal(scan.ok,true);assert.ok(scan.items.length>0);
    const savedWords = buildSavedElsDiscovery({ id: 'canonical-words', source: captureElsDiscoverySource(before, before), data: scan,
      startedAt: '2026-11-19T10:00:00Z', endedAt: '2026-11-19T10:00:30Z' });
    assert.equal(savedWords.ok, true, JSON.stringify(savedWords));
    assert.equal(readSavedElsDiscovery(savedWords.entity).scan.data.items.length, scan.items.length, 'all canonical word candidates survive persistence');
    assert.equal(scan.modelCalls,0);assert.equal(page.__elsDynamicLexiconRequests.length,1);
    assert.deepEqual((await page.evaluate(()=>window.__state)).findings,before.findings,'scan does not add findings');
    assert.equal(await page.locator('.els29-native-structure-entry').count(),1,'one research entry, no competing panels');
    await researchView(page,'מבנים').click();
    await panel.getByRole('button',{name:'אמת והצג קבוצה',exact:true}).first().waitFor();
    // One group goes through the existing replay admission and selects real occurrences.
    const card=panel.locator('[data-structure-card]').first();
    const id=await card.getAttribute('data-structure-card');
    const expectedGroup=groupElsLexiconDiscoveries(before,{...scan,items:selectElsStructureCandidates(scan.items)}).groups.find(group=>group.id===id);
    assert.ok(expectedGroup);
    await card.getByRole('button',{name:'אמת והצג קבוצה',exact:true}).click();
    await page.waitForFunction(items=>window.__state?.status==='ok'&&items.every(item=>window.__state.findings?.some(f=>f.t===item.term&&[...(f.hits||[]),...(f.sourceHits||[])].some(h=>h.hitId===item.hitId&&h.selected&&(item.kind==='source'||h.verified)))),expectedGroup.items,{timeout:30000});
    const grouped=await page.evaluate(()=>window.__state);
    assert.deepEqual(grouped.axis,before.axis);assert.equal(grouped.verification.state,'MATCH');
    assert.ok(grouped.findings.flatMap(f=>[...(f.hits||[]),...(f.sourceHits||[])]).filter(h=>h.selected).length>=1);
    const shownRelationship=panel.getByRole('region',{name:'הקשר במטריצה',exact:true});
    await shownRelationship.locator('.els29-split-band').first().waitFor();
    await researchView(page,'גילוי').click();
    await panel.getByLabel('סוג התוצאות',{exact:true}).selectOption('els');
    const first=scan.items.find(item=>item.kind==='els'&&!expectedGroup.items.some(member=>member.term===item.term&&member.hitId===item.hitId));assert.ok(first);
    await panel.getByRole('button',{name:`בדוק והוסף ${first.label}`,exact:true}).first().click();
    await page.waitForFunction(item=>window.__state?.status==='ok'&&window.__state.findings?.some(f=>f.t===item.term&&f.hits.some(h=>h.hitId===item.hitId&&h.selected&&h.verified)),first,{timeout:30000});
    assert.deepEqual((await page.evaluate(()=>window.__state)).axis,before.axis);
    for(const theme of ['light','parchment','dark']){
      await page.evaluate(theme=>window.__setThemePreset(theme),theme);
      const size=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));
      assert.ok(size.s<=size.w+1,JSON.stringify({width,theme,size}));
      assert.ok(await panel.locator('p:visible').evaluateAll(nodes=>nodes.every(n=>parseFloat(getComputedStyle(n).fontSize)>=18)));
      assert.ok(await panel.locator('button:visible,select:visible').evaluateAll(nodes=>nodes.every(n=>n.getBoundingClientRect().height>=44)));
      if(process.env.ELS_LEXICON_SCREENSHOTS){await panel.scrollIntoViewIfNeeded();await page.screenshot({path:`${process.env.ELS_LEXICON_SCREENSHOTS}/lexicon-${width}-${theme}.png`});}
      await researchView(page,'מבנים').click();
      assert.ok(await panel.getByRole('button',{name:'אמת והצג קבוצה',exact:true}).count()>0);
      const groupSize=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));
      assert.ok(groupSize.s<=groupSize.w+1,JSON.stringify({width,theme,groupSize}));
      if(process.env.ELS_LEXICON_SCREENSHOTS){await panel.locator('ol > li').first().scrollIntoViewIfNeeded();await page.screenshot({path:`${process.env.ELS_LEXICON_SCREENSHOTS}/groups-${width}-${theme}.png`});}
      await researchView(page,'גילוי').click();
      await panel.getByLabel('סוג התוצאות',{exact:true}).selectOption('els');
    }
    await page.evaluate(()=>{window.__fixtureResearchProfile=false;window.__forceParentRender();});
    assert.equal(await panel.isVisible(),false);
    await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    assert.equal(await panel.getByLabel('תוצאות הסריקה המילונית').isVisible(),true);
    await page.evaluate(item=>window.__loadResearch({...item,words:[],researchNonce:'lexicon-second'}),ELS_GOLDENS[2]);
    await page.waitForFunction(()=>window.__state?.term==='אליהו'&&window.__state.status==='ok');
    assert.equal(await panel.locator('[data-lexicon-hit]').count(),0,'old axis results are absent from the joint list');
    await page.evaluate(()=>{window.__fixtureTier='anon';window.__forceParentRender();});
    await page.waitForFunction(()=>!document.querySelector('[aria-label="תוצאות הסריקה המילונית"]'));
    assert.deepEqual(ai,[]);
  },{realHost:true});
 });

test('language cancellation discards late dictionary download and permits a fresh explicit run',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:90000},async()=>{
  await withNative({width:390,height:900},async page=>{
    let release,intercepted;
    const held=new Promise(resolve=>{release=resolve;});const requested=new Promise(resolve=>{intercepted=resolve;});
    await page.route('**/els-dynamic-lexicon-v1.gz64.txt*',async route=>{intercepted();await held;await route.continue();});
    await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    await openDiscoveryTools(page);
    const panel=page.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true});
    await panel.getByLabel('מסלול הגילוי',{exact:true}).selectOption('language');
    await panel.getByRole('button',{name:'התחל גילוי',exact:true}).click();await requested;
    await panel.getByRole('button',{name:'בטל פעולה',exact:true}).click();release();
    await page.waitForFunction(()=>window.__lens?.target?.cancel!==true);
    assert.equal(await panel.getByLabel('תוצאות הסריקה המילונית').count(),0);
    await panel.getByLabel('מסלול הגילוי',{exact:true}).selectOption('words');
    await panel.getByRole('button',{name:'התחל גילוי',exact:true}).click();
    await openDiscoveryReport(panel);
    assert.equal(page.__elsDynamicLexiconRequests.length,1,'shared checked cache reused');
  },{realHost:true});
 });

test('phrase discovery resumes its bounded nearby and stride waves without changing matrix identity',
 { skip: !canRun, timeout: 90000 }, async () => {
  await withNative({ width: 390, height: 900 }, async page => {
    await page.evaluate(() => {
      window.__fixtureResearchProfile = true;
      window.__forceParentRender();
    });
    const cdp = await page.context().newCDPSession(page);
    if (process.env.ELS_DISCOVERY_MOBILE_CPU) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await openDiscoveryTools(page);
    const panel = page.getByRole('region', { name: 'גילוי וקשרים במטריצה', exact: true });
    const base = await page.evaluate(() => window.__state);
    await panel.getByLabel('מסלול הגילוי', { exact: true }).selectOption('language');
    await panel.getByRole('button', { name: 'התחל גילוי', exact: true }).click();
    await page.waitForFunction(() => window.__lens?.ok && !window.__lens.pending);
    const first = await page.evaluate(() => window.__lens);
    assert.equal(first.plan.mode, 'language');
    assert.ok(first.continuation);
    assert.deepEqual([first.plan.minLength, first.plan.maxLength], [5, 16]);
    assert.ok(first.coverage.completedSegments > 0 && first.coverage.completedSegments < first.coverage.totalSegments);
    const resume = panel.getByRole('button', { name: 'המשך סריקה', exact: true });
    await resume.click();
    await page.waitForFunction(id => window.__lens?.target.resumeId === id && !window.__lens.pending, first.continuation);
    const next = await page.evaluate(() => window.__lens);
    assert.ok(next.coverage.completedSegments > first.coverage.completedSegments);
    assert.equal(next.coverage.totalSegments, first.coverage.totalSegments);
    assert.ok(next.coverage.windows > first.coverage.windows);
    assert.equal(new Set(next.items.map(item => `${item.term}:${item.hitId}`)).size, next.items.length);
    assert.ok(next.items.every(item => item.term.length >= 5 && item.term.length <= 16 && item.status === 'CANDIDATE'));
    const after = await page.evaluate(() => window.__state);
    assert.deepEqual(after.axis, base.axis);
    assert.deepEqual(after.geometry, base.geometry);
    assert.deepEqual(after.findings, base.findings);
    assert.equal(page.__elsDynamicLexiconRequests.length, 1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    const status = panel.getByLabel('כיסוי גילוי הביטויים');
    await status.waitFor();
    for (const [width, theme] of [[320, 'light'], [360, 'parchment'], [390, 'dark'], [430, 'dark']]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(theme => window.__setThemePreset(theme), theme);
      assert.ok(await status.isVisible());
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      assert.ok((await resume.boundingBox()).height >= 44);
    }
    if (process.env.ELS_DISCOVERY_MOBILE_CPU) {
      console.log(JSON.stringify({ first: first.coverage, second: next.coverage, viewport: 390, cpuThrottle: 4 }));
    }
  }, { realHost: true });
 });

test('word discovery can pause and resume, completes the 16965 axis window and separates source quotas',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:90000},async()=>{
  await withNative({width:390,height:900},async page=>{
    const renderWarnings=[];
    page.on('console',message=>{if(message.text().includes('Maximum update depth'))renderWarnings.push(message.text());});
    const row={id:'discovery-coverage',search_term:'התשפ״ז',skip_distance:16965,scope:'torah',direction:'fwd',start_index:83718,
      corpus_id:ELS_GOLDEN_CORPUS_ID,positions:{findings:[]}};
    await page.evaluate(row=>window.__openSavedMatrix(row),row);
    await page.waitForFunction(()=>window.__state?.axis?.hitId==='16965_1_83718'&&window.__operation?.kind==='load'&&window.__operation?.status==='done');
    const tool=page.frames().find(frame=>frame.url().includes('tzofen.html'));
    await tool.evaluate(()=>{
      const normal=window.setTimeout.bind(window);
      window.setTimeout=(callback,delay,...args)=>normal(callback,delay===0&&new Error().stack.includes('scanMatrixLexicon')?40:delay,...args);
      window.__restoreScanTimer=()=>{window.setTimeout=normal;};
    });
    await openDiscoveryTools(page);
    const panel=page.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true});
    await panel.getByRole('button',{name:'התחל גילוי',exact:true}).click();
    await page.waitForFunction(()=>window.__lens?.pending&&window.__lens?.coverage?.els>=5);
    await panel.getByRole('button',{name:'השהה סריקה',exact:true}).click();
    const resume=panel.getByRole('button',{name:'המשך סריקה',exact:true});
    await resume.waitFor();
    const paused=await page.evaluate(()=>window.__lens);
    assert.equal(paused.coverage.stop,'PAUSED');
    assert.ok(paused.items.length>0&&paused.coverage.remainingRays>0&&paused.coverage.remainingRays<paused.coverage.totalRays&&paused.coverage.directions===16);
    await tool.evaluate(()=>window.__restoreScanTimer());
    let found=paused;
    const hits=[...paused.items];
    for(let round=0;!found.coverage.complete&&round<5;round++){
      const previous=found;
      assert.ok(previous.continuation);
      await resume.click();
      await page.waitForFunction(token=>window.__lens?.target?.resumeId===token&&!window.__lens.pending,previous.continuation);
      found=await page.evaluate(()=>window.__lens);
      assert.ok(found.coverage?.windows>previous.coverage.windows,JSON.stringify(found.coverage||found.reason));
      if(!found.coverage.complete)assert.equal(found.coverage.stop,'TIME_LIMIT');
      hits.push(...found.items);
    }
    assert.equal(found.coverage?.complete,true,JSON.stringify(found.coverage||found.reason));
    const original=hits.filter(item=>[1,16964,16965,16966].includes(item.skip));
    assert.equal(original.length,341);
    assert.equal(original.filter(item=>item.kind==="els").length,90);
    assert.equal(hits.filter(item=>[16963,16967,33929,33931].includes(item.skip)).length,98);
    assert.equal(new Set(hits.map(item=>item.term+":"+item.hitId)).size,439);
    assert.deepEqual([found.coverage.completedRays,found.coverage.remainingRays,found.coverage.els,found.coverage.source],[812,0,188,251]);
    const coverage=panel.getByLabel('כיסוי הסריקה',{exact:true});
    assert.match(await coverage.textContent(),/812 מתוך 812.*0 נותרו.*188 מועמדי ELS.*251 רצפי מקור/);
    assert.equal(await resume.count(),0);
    assert.equal(page.__elsDynamicLexiconRequests.length,1);
    await panel.getByLabel('סוג התוצאות',{exact:true}).selectOption('all');
    assert.match(await panel.locator('.els29-joint-discovery h3').textContent(),/439/);
    await panel.getByLabel('הסתר טקסט רגיל קדימה — דילוג 1',{exact:true}).check();
    assert.match(await coverage.textContent(),/188 מועמדי ELS.*251 רצפי מקור/);
    assert.deepEqual(renderWarnings,[],'streaming coverage does not create a React update loop');
  },{realHost:true,loadGolden:false});
 });

test('completed phrase has no redundant skip continuation in Classic or Research; a lone axis explains pairs',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  for(const width of [320,1440])await withNative({width,height:900},async page=>{
    const heavy=[];page.on('request',req=>{if(/ai-analyze|els-dynamic-lexicon|tanakh-verses/.test(req.url()))heavy.push(req.url());});
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('יום משיח בא');
    await activate(page,'חפש');
    await page.waitForFunction(()=>window.__operation?.status==='done'&&window.__state?.term==='יוממשיחבא');
    const result=await page.evaluate(()=>window.__state.search.occurrences);
    assert.equal(result.total,1);assert.equal(result.discoveryComplete,true);assert.equal(result.continuation,null);
    assert.equal(result.items[0].hitId,'583_-1_239480');
    for(const research of [false,true]){
      await page.evaluate(value=>{window.__fixtureResearchProfile=value;window.__forceParentRender();},research);
      assert.equal(await page.getByRole('button',{name:/המשך.*(?:סריקה|מופעים).*דילוג|נסה שוב סריקת דילוגים/}).count(),0);
    }
    await openDiscoveryTools(page,'מבנים');
    await page.getByText('בדיקת הסימונים והשוואת מופעים',{exact:true}).click();
    const panel=page.getByRole('region',{name:'מבנים והשוואת מופעים',exact:true});await panel.waitFor();
    await panel.getByRole('button',{name:'בדוק מבנים בממצאים שנבחרו',exact:true}).click();
    assert.ok(await panel.getByText(/מסומן כרגע רק הציר הראשי — עדיין אין זוג לבדיקה/).isVisible());
    assert.equal(await panel.locator('summary').filter({hasText:'קווים מקבילים וקווים משותפים (0)'}).count(),0);
    assert.ok(await panel.getByText(/עדיין לא הוספתם תמונות מצב להשוואה/).isVisible());
    await panel.getByRole('button',{name:'חזור לגילוי מילים ומבנים',exact:true}).click();
    await researchView(page,'גילוי').waitFor();
    assert.equal(await researchView(page,'גילוי').getAttribute('aria-pressed'),'true');
    assert.equal(page.__elsDynamicLexiconRequests.length,0);
    await researchView(page,'מבנים').click();
    await panel.getByRole('button',{name:'חפש והוסף מילה למטריצה',exact:true}).click();
    await page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).waitFor();
    await addSecondary(page,'ישלח');
    await panel.getByRole('button',{name:'בדוק מבנים בממצאים שנבחרו',exact:true}).click();
    assert.equal(await panel.getByText(/מסומן כרגע רק הציר הראשי — עדיין אין זוג לבדיקה/).count(),0);
    assert.ok(await panel.locator('summary').filter({hasText:'קווים מקבילים וקווים משותפים'}).isVisible());
    for(const theme of ['light','parchment','dark']){
      await page.evaluate(theme=>window.__setThemePreset(theme),theme);
      const size=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));
      assert.ok(size.s<=size.w+1,JSON.stringify({width,theme,size}));
      if(process.env.ELS_CLARITY_SCREENSHOTS){mkdirSync(process.env.ELS_CLARITY_SCREENSHOTS,{recursive:true});await panel.scrollIntoViewIfNeeded();await page.screenshot({path:`${process.env.ELS_CLARITY_SCREENSHOTS}/clarity-${width}-${theme}.png`});}
    }
    assert.deepEqual(heavy,[]);
  },{realHost:true});
 });

// These presentation cases require a positioned year, unlike a saved search term.
// Check the replay fixture directly against the canonical letters.
test('the saved year used by the presentation fixtures has exact coordinates',()=>{
  assert.equal(Array.from({length:4},(_,i)=>letters[27911-i*1820]).join(''),'תשעו');
});

test('saved cipher presentation keeps one engine, opens only axis verses and plays inline on mobile',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  for(const width of [390,1440]) await withNative({width,height:900},async page=>{
    await page.evaluate(()=>window.__openReviewedCipher({
      id:'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9',visibility:'public',status:'published',
      title:'משיח טבת עשירי',search_term:'משיח טבת עשירי', scope:'torah',skip_distance:1820,
      corpus_id:'0b022e8eef6f9c16',start_index:15170,direction:'down',primary_number:1820,
      positions:{findings:[{t:'תשעו',sh:['1820_-1_27911'],color:0}],quality:{stars:5}},
    }));
    const layers=page.getByRole('region',{name:'שכבות הצופן השמור'});
    await layers.getByRole('link',{name:'1820',exact:true}).waitFor({timeout:45000});
    await layers.getByText('משיח זה תדר',{exact:true}).waitFor();
    assert.equal(await layers.locator('.els29-native-source-list').count(),0);
    await layers.getByText('פסוקי המקור של הציר',{exact:true}).click();
    const source=layers.locator('.els29-native-source-list');
    await source.getByRole('button').first().waitFor();
    assert.equal(await source.getByRole('button').count(),12);
    assert.match(await source.textContent(),/בראשית/);
    await page.getByRole('button',{name:'סרט אות אחר אות',exact:true}).click();
    const player=page.getByRole('region',{name:'מצב מצלמה',exact:true});
    await player.getByRole('button',{name:'השהה הצגה'}).waitFor();
    await player.getByRole('button',{name:'השהה הצגה'}).click();
    await player.getByRole('button',{name:'הבא',exact:true}).click();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  },{realHost:true,loadGolden:false,researchProfile:false,mobile:width===390});
 });

test('compact opening draws separate traces and starts the saved words only when visible',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:90000},async()=>{
  await withNative({width:390,height:844},async page=>{
    await page.evaluate(()=>{
      window.__fixtureCompactWorkspace=true;
      window.__fixtureHoldVerification=true;
      window.__openReviewedCipher({
        id:'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9',visibility:'public',status:'published',
        title:'משיח טבת עשירי',search_term:'משיח טבת עשירי',scope:'torah',skip_distance:1820,
        corpus_id:'0b022e8eef6f9c16',start_index:15170,direction:'down',
        positions:{findings:[{t:'נשבעתינאמיהוה',sh:['1_1_27907'],color:'#e0851b'}]},
      });
    });
    const stage=page.locator('.els29-native-stage');
    const traces=stage.locator('.els29-matrix-entry-pattern');
    await traces.locator('span').nth(3).waitFor({state:'attached'});
    const spans=await traces.locator('span').evaluateAll(nodes=>nodes.map(e=>({
      x:e.offsetLeft,y:e.offsetTop,w:e.offsetWidth,h:e.offsetHeight,origin:getComputedStyle(e).transformOrigin,
    })));
    assert.equal(spans.length,4);
    assert.equal(spans.filter(s=>s.h>s.w).length,2);
    for(const a of spans.filter(s=>s.h>s.w)) for(const b of spans.filter(s=>s.w>s.h))
      assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,'loading lines are disjoint');
    const shots=process.env.ELS_COMPACT_AUTO_CAPTURE_DIR;
    if(shots) await page.screenshot({path:join(shots,'els-337-compact-loading-traces-390.png'),animations:'disabled'});
    await page.waitForFunction(()=>typeof window.__fixtureReleaseVerification==='function');
    await page.evaluate(()=>{
      document.body.style.minHeight='2400px';
      window.scrollTo(0,1600);
      window.__fixtureHoldVerification=false;
      window.__fixtureReleaseVerification();
    });
    await page.waitForFunction(()=>typeof window.__releaseSavedLoad==='function');
    await page.evaluate(()=>{
      document.body.style.minHeight='2400px';
      window.scrollTo(0,1600);
      window.__releaseSavedLoad();
    });
    const grid=stage.locator('.els29-native-matrix-scroll');
    await grid.waitFor({state:'attached'});
    assert.equal(await grid.getAttribute('data-matrix-entry'),'waiting');
    const back=stage.getByRole('button',{name:'חזרה לצופן',exact:true});
    assert.equal(await back.count(),0);
    await page.evaluate(()=>window.scrollTo(0,0));
    await stage.locator('[data-matrix-entry="revealing"]').waitFor();
    assert.equal(await back.count(),0);
    const word=stage.locator('.els29-compact-word');
    await word.filter({hasText:'משיח טבת עשירי'}).waitFor();
    assert.equal(await grid.locator('.is-source-text:not(.is-axis)').count(),0);
    await word.filter({hasText:'נשבעתינאמיהוה'}).waitFor({timeout:18000});
    assert.ok(await grid.locator('.is-source-text').count()>0);
    if(shots) await page.screenshot({path:join(shots,'els-337-compact-autoplay-390.png')});
    await back.click();
    await stage.getByRole('button',{name:'רגיל',exact:true}).waitFor();
    assert.equal(await back.count(),0);
    assert.equal(await page.locator('iframe').count(),1);
  },{realHost:true,loadGolden:false,researchProfile:false,mobile:true,holdSavedLoad:true});
 });

test('compact saved workspace restores the controls, scale and position after the film',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  for(const width of [390,1440]) await withNative({width,height:900},async page=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(()=>{
      window.__fixtureMatrixFirst=true;
      window.__fixtureCompactWorkspace=true;
      window.__openReviewedCipher({
        id:'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9',visibility:'public',status:'published',
        title:'משיח טבת עשירי',search_term:'משיח טבת עשירי',scope:'torah',skip_distance:1820,
        corpus_id:'0b022e8eef6f9c16',start_index:15170,direction:'down',
        positions:{findings:[{t:'נשבעתינאמיהוה',sh:['1_1_27907'],color:'#e0851b'}]},
      });
    });
    const grid=page.locator('.els29-native-matrix-scroll');
    const stage=page.locator('.els29-native-stage');
    const actions=stage.locator('.els29-compact-actions');
    const watch=actions.getByRole('button',{name:'צפה בצופן',exact:true});
    const standard=actions.getByRole('button',{name:'רגיל',exact:true});
    const research=actions.getByRole('button',{name:'מחקר',exact:true});
    await standard.waitFor();
    assert.equal(await standard.getAttribute('aria-pressed'),'true');
    await research.click();
    await page.getByRole('button',{name:'סימון חופשי',exact:true}).waitFor();
    await stage.locator('[data-matrix-entry="ready"]').waitFor();
    await page.getByRole('button',{name:'הגדל מטריצה',exact:true}).click();
    await page.waitForFunction(()=>window.__state?.ui.zoom>1);
    await standard.click();
    await watch.scrollIntoViewIfNeeded();
    const view=await grid.evaluate(el=>{
      el.dataset.retainedNode='yes';
      el.scrollTo({left:420,top:200,behavior:'instant'});
      return {x:el.scrollLeft,y:el.scrollTop};
    });
    const zoom=await page.evaluate(()=>window.__state.ui.zoom);
    const hostLoads=await page.evaluate(()=>window.__hostLog.filter(item=>item.type==='load-matrix').length);
    await watch.click();
    const back=stage.getByRole('button',{name:'חזרה לצופן',exact:true});
    await back.waitFor();
    assert.equal(await actions.count(),0);
    await stage.getByRole('button',{name:'הבא',exact:true}).click();
    await back.click();
    await watch.waitFor();
    assert.equal(await grid.getAttribute('data-retained-node'),'yes');
    assert.deepEqual(await grid.evaluate(el=>({x:el.scrollLeft,y:el.scrollTop})),view);
    assert.equal(await page.evaluate(()=>window.__state.ui.zoom),zoom);
    assert.equal(await page.evaluate(()=>window.__hostLog.filter(item=>item.type==='load-matrix').length),hostLoads);
    await page.getByRole('button',{name:'עוד אפשרויות תצוגה',exact:true}).click();
    await page.getByRole('button',{name:'מסך מלא',exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  },{realHost:true,loadGolden:false,researchProfile:false,mobile:width===390});
 });

test('meeting preview reveals the exact shared cell, then widens the same grid',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  for(const width of [390,1440]) await withNative({width,height:900},async page=>{
    await page.evaluate(()=>{
      window.__fixtureMatrixFirst=true;
      window.__fixtureMeetingPreview=true;
      window.__openReviewedCipher({
        id:'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9',visibility:'public',status:'published',
        title:'משיח טבת עשירי',search_term:'משיח טבת עשירי',scope:'torah',skip_distance:1820,
        corpus_id:'0b022e8eef6f9c16',start_index:15170,direction:'down',primary_number:1820,
        positions:{findings:[{t:'נשבעתינאמיהוה',sh:['1_1_27907'],color:'#e0851b'}],quality:{stars:5}},
      });
    });
    const grid=page.locator('.els29-native-matrix-scroll');
    await page.locator('[data-meeting-phase="approach"]').waitFor();
    const first=await grid.locator('[data-els-index="27910"]').boundingBox();
    assert.equal(await grid.locator('[data-els-index="27910"].is-axis').count(),0);
    await page.locator('[data-meeting-phase="meeting"]').waitFor();
    const meet=grid.locator('.is-meeting-cell');
    assert.equal(await meet.getAttribute('data-els-index'),'27910');
    assert.equal(await meet.innerText(),'ע');
    const legend=page.getByRole('group',{name:'הביטויים במפגש'});
    assert.match(await legend.innerText(),/משיח טבת עשירי[\s\S]*נשבעתינאמיהוה/);
    const shots=process.env.ELS_MEETING_CAPTURE_DIR;
    if(shots) await page.screenshot({path:join(shots,`els-337-meeting-${width}.png`)});
    await page.locator('[data-meeting-phase="overview"]').waitFor();
    const wide=await grid.locator('[data-els-index="27910"]').boundingBox();
    assert.ok(wide.width<first.width&&wide.height<first.height,'overview scales the same indexed matrix');
    assert.equal(await grid.locator('.is-meeting-cell').count(),0);
    if(shots) await page.screenshot({path:join(shots,`els-337-meeting-overview-${width}.png`)});
    await page.getByRole('button',{name:'הצג מפגש',exact:true}).click();
    await page.locator('[data-meeting-phase="approach"]').waitFor();
    await page.getByRole('button',{name:'עצור תנועה',exact:true}).click();
    assert.equal(await grid.getAttribute('data-meeting-phase'),null);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.getByRole('button',{name:'הצג מפגש',exact:true}).click();
    await page.locator('[data-meeting-phase="overview"]').waitFor();
    await page.getByRole('button',{name:'פתח למחקר'}).click();
    assert.equal(await grid.getAttribute('data-meeting-phase'),null);
    assert.equal(await page.locator('iframe').count(),1);
  },{realHost:true,loadGolden:false,researchProfile:false,mobile:width===390});
 });

test('saved matrix views keep the same grid and wait for painting after finding restoration',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:390,height:844},async page=>{
    await page.evaluate(()=>{
      window.__openReviewedCipher({
        id:'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9',visibility:'public',status:'published',
        title:'משיח טבת עשירי',search_term:'משיח טבת עשירי',scope:'torah',skip_distance:1820,
        corpus_id:'0b022e8eef6f9c16',start_index:15170,direction:'down',
        positions:{findings:[{t:'תשעו',sh:['1820_-1_27911'],color:0}]},
      });
    });
    const watch=page.getByRole('button',{name:'צפה בצופן',exact:true});
    const stage=page.locator('.els29-native-stage');
    const open=page.getByRole('button',{name:'פתח למחקר'});
    const back=page.getByRole('button',{name:'חזור לגילוי'});
    const tour=page.getByRole('button',{name:'מצב מצלמה',exact:true});
    const region=stage.locator('.els29-native-matrix-scroll');
    await page.waitForFunction(()=>typeof window.__releaseSavedLoad==='function');
    assert.equal(await stage.getAttribute('aria-busy'),'true');
    assert.equal(await watch.isDisabled(),true);
    assert.equal(await region.count(),0);
    await stage.locator('.els29-matrix-entry-loading').waitFor();
    await open.click();
    assert.equal(await tour.isDisabled(),true);
    await back.click();
    await page.evaluate(()=>{
      document.body.style.minHeight='2400px';
      window.scrollTo(0,1600);
      window.__releaseSavedLoad();
    });
    await region.waitFor({state:'attached'});
    assert.equal(await region.getAttribute('data-matrix-entry'),'waiting');
    assert.equal(await watch.isDisabled(),true);
    assert.equal(await page.getByRole('button',{name:'עצור תנועה',exact:true}).count(),0);
    await page.evaluate(()=>window.scrollTo(0,0));
    await stage.locator('[data-matrix-entry="revealing"]').waitFor();
    assert.equal(await watch.isDisabled(),true);
    await stage.locator('[data-matrix-entry="ready"]').waitFor();
    await page.getByRole('button',{name:'עצור תנועה',exact:true}).waitFor();
    await page.emulateMedia({reducedMotion:'reduce'});
    await watch.click();
    const player=page.getByRole('region',{name:'מצב מצלמה',exact:true});
    assert.match(await player.getByRole('status').innerText(),/^1\s*\//);
    await player.getByRole('button',{name:'הבא',exact:true}).click();
    await region.evaluate(el=>{el.dataset.retainedGrid='true';});
    await open.click();
    await page.getByRole('button',{name:'סימון חופשי',exact:true}).waitFor();
    await back.click();
    assert.match(await player.getByRole('status').innerText(),/^2\s*\//);
    assert.equal(await region.getAttribute('data-retained-grid'),'true');
    await watch.click();
    assert.match(await player.getByRole('status').innerText(),/^1\s*\//);
    await player.getByRole('button',{name:'סיים הצגה'}).click();
    const anchor=await region.evaluate(el=>{
      el.scrollLeft=(el.scrollWidth-el.clientWidth)/2;
      el.scrollTop=(el.scrollHeight-el.clientHeight)/2;
      const box=el.getBoundingClientRect();
      const cell=[...el.querySelectorAll('[data-els-index]')].find(node=>{
        const r=node.getBoundingClientRect();
        return r.x>box.x+90&&r.x<box.x+150&&r.y>box.y+90&&r.y<box.y+160;
      });
      const rect=cell.getBoundingClientRect();
      return {id:cell.dataset.elsIndex,x:rect.x+rect.width/2,y:rect.y+rect.height/2,left:el.scrollLeft};
    });
    await region.focus();
    await page.keyboard.press('ArrowRight');
    assert.ok(await region.evaluate(el=>el.scrollLeft)<anchor.left,'right moves the matrix content right');
    await page.keyboard.press('ArrowLeft');
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
    const {x,y}=anchor, dx=23, dy=19;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-36,y},{x:x+36,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx-56,y:y+dy},{x:x+dx+56,y:y+dy}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForFunction(()=>window.__state?.ui?.zoom>1);
    await stage.locator('.els29-native-matrix-scroll:not(.is-pinching)').waitFor();
    const held=await region.locator(`[data-els-index="${anchor.id}"]`).boundingBox();
    assert.ok(Math.abs(held.x+held.width/2-x-dx)<5&&Math.abs(held.y+held.height/2-y-dy)<5,
      'the same letter stays under the moving midpoint after the engine confirms the zoom');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+dx-56,y:y+dy},{x:x+dx+56,y:y+dy}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-36,y},{x:x+36,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForFunction(()=>window.__state?.ui?.zoom<1.1);
    await stage.locator('.els29-native-matrix-scroll:not(.is-pinching)').waitFor();
    const restored=await region.locator(`[data-els-index="${anchor.id}"]`).boundingBox();
    assert.ok(Math.abs(restored.x+restored.width/2-x)<5&&Math.abs(restored.y+restored.height/2-y)<5,
      'pinching back out returns the same letter to the original midpoint');
    await cdp.detach();
  },{realHost:true,loadGolden:false,researchProfile:false,mobile:true,holdSavedLoad:true});
 });

test('matrix camera tours the existing marks, yields to manual input and respects motion settings',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:390,height:844},async page=>{
    await page.evaluate(()=>window.__openReviewedCipher({
      id:'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9',visibility:'public',status:'published',
      title:'משיח טבת עשירי',search_term:'משיח טבת עשירי',scope:'torah',skip_distance:1820,
      corpus_id:'0b022e8eef6f9c16',start_index:15170,direction:'down',primary_number:1820,
      positions:{findings:[{t:'תשעו',sh:['1820_-1_27911'],color:0}]},
    }));
    const stage=page.locator('.els29-native-stage');
    await stage.waitFor();
    await stage.evaluate(el=>el.scrollIntoView({block:'center'}));
    const controls=stage.getByRole('group',{name:'מצלמה והצגת המטריצה'});
    const stop=controls.getByRole('button',{name:'עצור תנועה'});
    await stop.waitFor({timeout:25000});
    const matrix=stage.locator('.els29-native-matrix-scroll');
    const marks=matrix.locator('.is-axis,.is-finding,.is-source-text');
    const original=await marks.count();
    assert.ok(original>12);
    const originalFontSize=await matrix.locator('.els29-native-cell').first().evaluate(el=>getComputedStyle(el).fontSize);
    const before=await identity(page);
    const commands=await page.evaluate(()=>window.__hostLog.length);
    const player=controls.getByRole('region',{name:'מצב מצלמה'});
    await player.getByRole('combobox',{name:'שניות לכל ממצא'}).selectOption('4');
    await player.getByRole('status').filter({hasText:'תשעו'}).waitFor({timeout:9000});
    assert.equal(await marks.count(),original);
    assert.equal(await page.evaluate(()=>window.__hostLog.length),commands,'camera frames never query the engine');
    assert.deepEqual(await identity(page),before);
    await player.getByRole('button',{name:'הצגה אוטומטית',exact:true}).click();
    await stop.waitFor();
    await matrix.dispatchEvent('pointerdown',{pointerType:'touch'});
    await stop.waitFor({state:'hidden'});
    await player.getByRole('button',{name:'הבא',exact:true}).click();
    assert.equal(await marks.count(),original);
    await page.emulateMedia({reducedMotion:'reduce'});
    await player.locator('button:disabled').filter({hasText:'הצגה אוטומטית'}).waitFor();
    await page.emulateMedia({reducedMotion:'no-preference'});
    await player.locator('button:enabled').filter({hasText:'הצגה אוטומטית'}).waitFor();
    assert.equal(await player.getByRole('button',{name:'הבא',exact:true}).isEnabled(),true);
    assert.equal(await matrix.locator('.els29-native-cell').first().evaluate(el=>getComputedStyle(el).fontSize),originalFontSize,
      'touring and reduced motion do not resize the letters');
    assert.ok(await matrix.evaluate(el=>el.scrollHeight>el.clientHeight));
  },{realHost:true,loadGolden:false,researchProfile:false,mobile:true});
 });

const host = `import React,{useRef,useEffect} from 'react';
export default function Host(props){
 const frame=useRef(null),latest=useRef(props),ready=useRef(false);latest.current=props;
 const send=message=>{window.__hostLog.push(message);frame.current?.contentWindow?.postMessage({source:'sod-host',...message},location.origin);};
 useEffect(()=>{
  window.__mounts=(window.__mounts||0)+1;
  const receive=async event=>{
   const message=event.data;
   if(event.source!==frame.current?.contentWindow||message?.source!=='tzofen')return;
   window.__log.push(message);
   if(message.type==='ready'){send({type:'tier',tier:'admin'});const first=ready.current!==frame.current.contentDocument;ready.current=frame.current.contentDocument;if(first&&window.__fixtureLoadGolden)send({type:'load-matrix',item:${JSON.stringify(golden)}});}
   if(message.type==='engine-request'){
    if(window.__fixtureHoldVerification)await new Promise(resolve=>{(window.__fixtureHeld||=[]).push(resolve);window.__fixtureReleaseVerification=()=>window.__fixtureHeld.splice(0).forEach(done=>done());});
    const result=await fetch('/oracle',{method:'POST',body:JSON.stringify({op:message.op,payload:message.payload,denied:window.__fixtureVerificationDenied})}).then(response=>response.json());
    send({type:'engine-result',requestId:message.requestId,...result});
   }
   if(message.type==='state'){window.__state=message;latest.current.onState?.(message);}
   if(message.type==='lens'){window.__lens=message;if(message.ok&&!message.pending&&Array.isArray(message.items))(window.__lensRuns=window.__lensRuns||[]).push(message);latest.current.onLens?.(message);}
   if(message.type==='gate')latest.current.onGate?.(message);
   if(message.type==='onboarding-required')latest.current.onOnboardingRequired?.(message);
   if(message.type==='operation'){window.__operation=message;latest.current.onOperation?.(message);}
  };
  addEventListener('message',receive);return()=>removeEventListener('message',receive);
 },[]);
 useEffect(()=>{if(ready.current&&props.lensRequest)send({type:'request-lens',...props.lensRequest});},[props.lensRequest]);
 useEffect(()=>{if(ready.current&&props.matrixWindowRequest)send({type:'request-lens',lens:'matrix-window',target:props.matrixWindowRequest});},[props.matrixWindowRequest]);
 useEffect(()=>{if(ready.current&&props.findingsRequest)send({type:'update-findings',findings:props.findingsRequest.findings,requestId:props.findingsRequest.seq,foldSearch:props.findingsRequest.foldSearch});},[props.findingsRequest]);
 useEffect(()=>{if(ready.current&&props.controlRequest)send({type:'native-control',...props.controlRequest});},[props.controlRequest]);
 useEffect(()=>{if(ready.current&&props.findingControlRequest)send({type:'native-finding-control',...props.findingControlRequest});},[props.findingControlRequest]);
 useEffect(()=>{if(ready.current&&props.searchRequest)send({type:'native-search',request:props.searchRequest,requestId:props.searchRequest.seq});},[props.searchRequest]);
 return React.createElement('iframe',{ref:frame,src:'/tzofen.html?embed=1&bridge=hidden'+(props.experience2029?'&experience=2029':''),title:'canonical engine fixture',style:{position:'absolute',width:1,height:1,clipPath:'inset(100%)'}});
}`;

const entry = `import React from 'react';import {flushSync} from 'react-dom';import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import Native from '/src/components/experience2029/ElsNativeClassic2029.jsx';
import ProfileSwitch from '/src/components/experience2029/ElsMatrixProfileSwitch.jsx';
import {reviewedCipherMatrix} from '/src/lib/research/cipherPresentationReview.js';
import Advanced from '/src/components/experience2029/ElsAdvancedSearch2029.jsx';
import '/src/components/experience2029/els2029-research.css';
import {resolve2029Palette,use2029Palette} from '/src/lib/palette2029.js';
import {useThemePreset,setThemePreset} from '/src/lib/themePreset2029.js';
import {findingColorChoices,projectFindingColor,nextFindingColor} from '/src/components/experience2029/elsFindingColors2029.js';
import '/src/components/experience2029/sod2029.css';
import '/src/components/experience2029/sod2029-closed.css';
import '/src/components/experience2029/systemFrame2029.css';
window.__log=[];window.__hostLog=[];
window.__setThemePreset=setThemePreset;
window.__findingColors={findingColorChoices,projectFindingColor,nextFindingColor,resolve2029Palette};
function Fixture(){
const [,forceRender]=React.useState(0);window.__forceParentRender=()=>flushSync(()=>forceRender(n=>n+1));
const [compactProfile,setCompactProfile]=React.useState('CLASSIC');
const compactWorkspace=!!window.__fixtureCompactWorkspace;
const compactProfiles=compactWorkspace?React.createElement(ProfileSwitch,{compact:true,profile:compactProfile,onChange:setCompactProfile,allowed:['CLASSIC','RESEARCH']}):null;
const [matrix,setMatrix]=React.useState(null);window.__openSavedMatrix=setMatrix;window.__openReviewedCipher=row=>setMatrix(reviewedCipherMatrix(row));window.__fixtureMatrix=matrix;
const [matrixReading,setMatrixReading]=React.useState(null);window.__setMatrixReading=setMatrixReading;
const [researchLoad,setResearchLoad]=React.useState(null);window.__loadResearch=setResearchLoad;
const restoreResearch=item=>setResearchLoad({...item,researchNonce:crypto.randomUUID()});
const [researchProbe,setResearchProbe]=React.useState(window.__fixtureInitialProbe||null),pendingProbe=React.useRef(window.__fixtureInitialProbe?.requestId??null);
window.__probeResearch=request=>{pendingProbe.current=request?.requestId??null;setResearchProbe(request);};
const palette=resolve2029Palette(useThemePreset(),'research_lab');
const fields={page:'pageBg',panel:'card','panel-soft':'cardSoft',line:'border','line-strong':'borderStrong',accent:'accent','accent-text':'accentText','accent-secondary':'accentSecondary',ink:'ink',muted:'inkSoft','focus-ring':'focusRing','on-accent':'onAccent','accent-btn':'accentBtn','warm-accent':'warmAccent','brand-gold':'brandGold','brand-sapphire':'brandSapphire',discovery:'accentDiscovery'};
const style={fontFamily:'Arial',color:palette.ink,background:palette.pageBg,minHeight:'100vh',padding:12};
for(const [key,value] of Object.entries(fields))style['--s29-'+key]=palette[value];
for(const [key,value] of Object.entries({micro:14,small:15,body:16,ui:15,lead:20,title:24}))style['--s29-type-'+key]=value+'px';
for(const key of ['body','ui','display','numeric'])style['--s29-font-'+key]='Arial';
const dock=React.createElement('div',{className:'sod29-command-island',role:'toolbar','aria-label':'מסלול המחקר והפעולות הזמינות עכשיו'},
 ...['חיפוש','פעולה','רזיאל','עכשיו','כלים','אישי'].map(label=>React.createElement('button',{type:'button',key:label,onClick:()=>window.__dockAction=label},label)));
return React.createElement('div',{style,className:'sod29-root closed-shell native-frame surface-els'},
 React.createElement('aside',{className:'sod29-sidebar','aria-label':'fixture sidebar'}),
 React.createElement('div',{className:'sod29-main'},
  React.createElement('div',{className:'sod29-main-stage'},
   React.createElement('main',{className:'sod29-content wide'},
    React.createElement('section',{className:'sod29-focus-stage','data-els-2029-surface':'v1'},
     React.createElement('section',{className:'sod29-section','data-els-classic-2029':'native-v1'},React.createElement(Native,{matrix,matrixFirst:!!window.__fixtureMatrixFirst,review:window.__fixtureReview,meetingPreview:!!window.__fixtureMeetingPreview,compactWorkspace,compactProfiles,unifiedWorkspace:!!window.__fixtureUnifiedWorkspace,matrixOpenKey:window.__fixtureMatrixArrival ? matrix?.id : null,publicationEntry:!!window.__fixturePublicationEntry,onResearchProfileChange:enabled=>setCompactProfile(enabled?'RESEARCH':'CLASSIC'),matrixReading,researchLoad,researchProbe,advancedSearch:React.createElement(Advanced,{onLoad:setResearchLoad}),onResearchRestore:restoreResearch,researchProfile:compactWorkspace?compactProfile==='RESEARCH':window.__fixtureResearchProfile!==false,guidedProfile:!!window.__fixtureGuided,onRazielMatrix:window.__fixtureMatrixAnalysis?async context=>{(window.__matrixSubmits||=[]).push(context);return {ok:true};}:undefined,onResearchProbeResult:result=>{(window.__probeHistory||=[]).push(result);if(result.requestId!==pendingProbe.current)return;pendingProbe.current=null;window.__probeResult=result;if(result.ok)setResearchLoad({term:result.term,scope:result.scope,skip:result.skip,dir:result.dir,start:result.start,hitId:result.hitId,corpusId:result.corpusId,words:[],researchNonce:result.requestId});}})))))),dock);
}
if(window.__fixtureFullFrame){
 const [{default:Frame},{BrowserRouter}]=await Promise.all([import('/src/components/experience2029/Sod2029Shell.jsx'),import('react-router-dom')]);
 const {RazielSessionProvider2029:ReadingProvider,useRazielSession2029:useReading}=await import('/src/lib/research/RazielSessionProvider2029.jsx');
 const readingAxis={term:'קולומביה',scope:'torah',corpusId:'0b022e8eef6f9c16',skip:4545,dir:1,start:248765,hitId:'4545_1_248765'};
 const readingContext={contract:'els_matrix_presentation_context_v1',axis:readingAxis,matrix:{width:4545,rowStart:54,colStart:3300,rows:['אבגד']}};
 const readingTransport=request=>{window.__readingCalls=(window.__readingCalls||0)+1;
 window.__readingProgress=(elapsedMs,phase='running')=>request.__razielProgress({kind:'els_matrix_reading',phase,elapsedMs,observedAt:Date.now(),polls:1});
 window.__readingProgress(125000);
 return new Promise(resolve=>{window.__readingFinish=(state='COMPLETE',reason=null)=>resolve({v:1,answer:'תוצאת Fable מדומה',els_matrix_reading:{contract:'els_matrix_reading_v1',state,reason,axis:readingAxis,timing:{elapsed_ms:840000},is_test_fixture:true,provider:{kind:'test_double'},findings:[]}});
 request.__razielCancelSignal.addEventListener('abort',()=>{window.__readingCancels=(window.__readingCancels||0)+1;window.__readingProgress(125000,'cancelling')});});};
 function ReadingProbe(){const session=useReading();window.__readingSession=session;return React.createElement('button',{onClick:()=>session.submitElsMatrixReading({context:readingContext})},'התחל Fable מדומה');}
 function PaletteProbe(){const p=use2029Palette();return React.createElement('span',{'data-palette-probe':JSON.stringify({accent:p.accent,panel:p.card}),hidden:true});}
 function FullFrameFixture(){
  const [matrix,setMatrix]=React.useState(null);window.__openSavedMatrix=setMatrix;
  const [visible,setVisible]=React.useState(!window.__readingLeft);window.__setNativeVisible=setVisible;
  const [,forceRender]=React.useState(0);window.__forceParentRender=()=>flushSync(()=>forceRender(n=>n+1));
  return React.createElement(BrowserRouter,null,React.createElement(Frame,{surface:'els',title:'צופן התנ״ך',wide:true,introVariant:'compact'},React.createElement(PaletteProbe),window.__fixtureReadingIndicator?React.createElement(ReadingProbe):null,
   React.createElement('section',{'data-els-classic-2029':'native-v1',className:'sod29-section'},visible?React.createElement(Native,{matrix,unifiedWorkspace:!!window.__fixtureUnifiedWorkspace,researchProfile:window.__fixtureResearchProfile!==false,onRazielMatrix:window.__fixtureMatrixAnalysis?async context=>{(window.__matrixSubmits||=[]).push(context);return {ok:true};}:undefined}):React.createElement('p',null,window.__fixtureReadingIndicator?'עמוד בדיקה אחר · הקריאה נשארת קשורה לקולומביה':'Library fixture'))));
 }
 function ReadingOwner(){const [owner,setOwner]=React.useState('a');window.__readingOwner=setOwner;return React.createElement(ReadingProvider,{key:owner,transport:readingTransport},React.createElement(FullFrameFixture));}
 createRoot(document.getElementById('root')).render(React.createElement(window.__fixtureReadingIndicator?ReadingOwner:FullFrameFixture));
}else createRoot(document.getElementById('root')).render(React.createElement(MemoryRouter,null,React.createElement(Fixture)));
`;

import { verify as verifyFixture } from "./fixtures/els-browser-oracle.js";
function verify(input) { return verifyFixture(input, letters, TORAH_LEN, ELS_GOLDEN_CORPUS_ID); }

// These read-only stubs let first-search acceptance exercise the real TzofenEmbed adapter and
// its gate portal, while keeping auth, saved matrices, tracking and workspace writes out of tests.
const realHostStubs = {
  '../lib/AuthContext.jsx': `export const useAuth=()=>({isAdmin:window.__fixtureTier==='admin',verified:window.__fixtureTier!=='anon',user:window.__fixtureTier==='anon'?null:{id:'fixture-owner'},loading:false});`,
  '../lib/tracking.js': `export const track=()=>{};export const getVisitorId=()=>'native-ui-fixture';`,
  '../lib/elsMatrices.js': `export const getSavedMatrices=async()=>[];
    export const getMatrixById=async id=>{
      (window.__readCalls||=[]).push(id);
      if(window.__readFails)throw new Error('fixture read failure');
      if(window.__holdRead)await new Promise(resolve=>window.__releaseRead=resolve);
      const row=(window.__savedRows||[]).find(row=>row.id===id);
      const allowed=row&&(row.visibility==='public'||row.self_published||window.__fixtureTier==='admin'||(window.__fixtureTier!=='anon'&&row.owner_user_id==='fixture-owner'));
      return structuredClone(allowed?row:null);
    };
    export const saveMatrix=async payload=>{
      (window.__saveCalls||=[]).push(structuredClone(payload));
      if(window.__saveFails)throw new Error('fixture save failure');
      const rows=window.__savedRows||=[];
      const old=rows.find(row=>row.search_term===payload.term&&row.skip_distance===payload.skip&&row.direction===payload.direction&&row.start_index===payload.startIndex&&
        (payload.isPublic?(row.self_published||row.visibility==='public')&&(window.__fixtureTier==='admin'||row.owner_user_id==='fixture-owner'&&row.status!=='published'):row.owner_user_id==='fixture-owner'&&row.visibility==='private'&&!row.self_published&&row.status!=='published'));
      const row={id:old?.id||'saved-'+(rows.length+1),slug:old?.slug||'native-save-'+(rows.length+1),search_term:payload.term,title:payload.title,
        scope:payload.scope,skip_distance:payload.skip,direction:payload.direction,start_index:payload.startIndex,corpus_id:'${ELS_GOLDEN_CORPUS_ID}',
        owner_user_id:'fixture-owner',visibility:payload.isPublic?'public':'private',status:payload.isPublic?(window.__prePublicationRpc?'draft':'published'):'draft',self_published:!!payload.isPublic,positions:payload.positions,description:payload.note,image_url:payload.imageUrl};
      if(old)Object.assign(old,row);else rows.push(row);return row.id;
    };
    export const selfPublishMatrix=async(id,on,choice)=>{
      if(on && choice!=='central_library_v1')throw new Error('library confirmation missing');
      (window.__publishCalls||=[]).push({id,on});
      const row=window.__savedRows?.find(item=>item.id===id);
      if(!row||row.owner_user_id!=='fixture-owner'||window.__fixtureTier==='anon'||!['draft','pending'].includes(row.status))return {ok:false};
      Object.assign(row,{self_published:on,status:on?'published':'draft',visibility:on?'public':'private'});
      return {ok:true,id,status:row.status,self_published:row.self_published,visibility:row.visibility};
    };
    export const saveMatrixAnon=async payload=>{window.__anonymousSaves=(window.__anonymousSaves||0)+1;
      if(!window.__allowAnonymousSave)throw new Error('unexpected anonymous save');
      (window.__anonymousSaveCalls||=[]).push(structuredClone(payload));return 'anonymous-pending';};export const moderateMatrix=async()=>{};`,
  '../lib/contributions.js': `export const addContribution=async()=>{};`,
  '../lib/supabase.js': `export const supabase={storage:{from:()=>({upload:async()=>{window.__publicUploads=(window.__publicUploads||0)+1;return {error:null};},getPublicUrl:name=>({data:{publicUrl:'https://fixture.invalid/gallery/'+name}})})},
    rpc:async(name,payload)=>{
      (window.__updateCalls||=[]).push({name,...structuredClone(payload)});
      const row=(window.__savedRows||[]).find(row=>row.id===payload.p_id);
      if(name!=='update_els_matrix'||window.__updateFails||!row||window.__fixtureTier==='anon'||(window.__fixtureTier!=='admin'&&(row.owner_user_id!=='fixture-owner'||row.status==='published')))return {error:{message:'update denied'}};
      row.positions=payload.p_positions;if(payload.p_image_url!=null)row.image_url=payload.p_image_url;
      row.description=payload.p_description;row.engine_detail=payload.p_engine_detail;return {error:null};
    },functions:{invoke:async(name,{body,signal})=>{const {op,...payload}=body;
    if(payload.strategy?.policy==='SAVED_SKIP_REPLAY_V1')window.__savedAxisCandidates=payload.candidates;
    if(window.__holdSavedFinding&&payload.strategy?.policy==='WINDOW_CANDIDATE_V1')await new Promise(resolve=>{window.__releaseSavedFinding=()=>{window.__holdSavedFinding=false;resolve();};});
    if(window.__fixtureHoldVerification)await new Promise(resolve=>{(window.__fixtureHeld||=[]).push(resolve);window.__fixtureReleaseVerification=()=>window.__fixtureHeld.splice(0).forEach(done=>done());signal?.addEventListener('abort',()=>{window.__fixtureAborts=(window.__fixtureAborts||0)+1;resolve();},{once:true});});
    if(Array.isArray(window.__fixtureHoldOps)&&window.__fixtureHoldOps.includes(op))await new Promise(resolve=>{(window.__fixtureHeldOps||=[]).push(resolve);window.__fixtureReleaseHeld=()=>window.__fixtureHeldOps.splice(0).forEach(done=>done());signal?.addEventListener('abort',resolve,{once:true});});
    if(signal?.aborted)return {data:null,error:{message:'aborted'}};
    if(window.__fixtureVerificationDelay)await new Promise(resolve=>setTimeout(resolve,window.__fixtureVerificationDelay));
    (window.__bridgeCalls||=[]).push({op,interactionId:payload.interaction_id});
    if(window.__fixtureRateLimited)return {data:null,error:{context:new Response('{"error":"rate_limited"}',{status:429})}};
    const response=await fetch('/oracle',{method:'POST',body:JSON.stringify({op,payload,denied:window.__fixtureVerificationDenied})}).then(result=>result.json());return response.ok?{data:response,error:null}:{data:null,error:{message:response.error}};}}};`,
  '../lib/img.js': `export const thumb=(value)=>value;`,
  '../lib/research/useUniversalWorkspace.js': `const workspace={upsertFinding:()=>{}};export const useUniversalWorkspace=()=>workspace;`,
  './SubscribeGate.jsx': `import React from 'react';export default function Gate(){return React.createElement('div',{'data-fixture-subscribe-gate':'true'},'Test registration gate');}`,
  'react-router-dom': `export const useNavigate=()=>()=>{};`,
};

// Use the actual SystemFrame/Command Island for integration acceptance. Only unrelated
// domain projections and external reads are isolated; no dock/registration test double.
const frameStubs = {
 '../../lib/supabase.js': `export const askRaziel=async()=>({});export const getNotificationPrefs=async()=>({});`,
 '../../lib/notifications.js': `export const getMyNotifications=async()=>[];export const getUnreadCount=async()=>0;export const markNotificationRead=async()=>{};export const topicLabel=x=>x;`,
 '../../lib/commandCenter.js': `export const getMyProfile=async()=>null;export const watchToggle=async()=>{};`,
 '../../lib/tracking.js': `export const getVisitorId=()=>'frame-fixture';`,
 '../ShareActions.jsx': `export default function Share(){return null;}`,
 '../ContactGateway.jsx': `export default function Contact(){return null;}`,
 '../number2029/NumberDrawer2029.jsx': `export default function Number(){return null;}`,
 './SurfaceContextRail2029.jsx': `export default function Context(){return null;}`,
};

async function withNative(viewport, run, options = {}) {
  const { telemetry = false, realHost = false, loadGolden = true, onboarded = true, tier = 'admin', mobile = false, fullFrame = false, leavesMatrix = false, reentrantRender = false, guided = false, matrixAnalysis = false, readingIndicator = false, researchProfile = true, initialProbe = null, holdSavedLoad = false } = options;
  const fixture = {
    name: 'els-native-browser-fixture', enforce: 'pre',
    transform(code,id){
      // Only host admission/auth are fixture inputs. Projection, event wiring, body validator and fetch transport are real.
      if(telemetry&&id.endsWith('/elsTelemetryRuntime2029.js'))return code.replace(/if\(!PUBLIC_READING_RELEASE[^\n]+return null;/,'').replace('return captureMeasurement();','return window.__measurementContext;');
    },
    resolveId(id, importer) {
      if (id === 'els-native-fixture') return '\0els-native-fixture';
      if (importer?.endsWith('/ElsAdvancedSearch2029.jsx') && id.endsWith('/ResearchProvider.jsx')) return '\0els-frame-research';
      if (importer?.endsWith('/ElsAdvancedSearch2029.jsx') && id.endsWith('/supabase.js')) return '\0els-host-stub:../lib/supabase.js';
      if (fullFrame && id.endsWith('/ResearchProvider.jsx')) return '\0els-frame-research';
      if (fullFrame && (id.endsWith('/MaintenanceLock.jsx') || id.endsWith('/featureState.js'))) return '\0els-frame-open-flags';
      if (fullFrame && (importer?.endsWith('/SystemFrame2029.jsx') || importer?.endsWith('/WorkspaceProjection2029.jsx')) && Object.hasOwn(frameStubs,id)) return '\0els-frame-stub:'+Object.keys(frameStubs).indexOf(id);   // the frame's personal panel moved to its own lazy module (16.11.2026): same isolation
      if (id.endsWith('/AuthContext.jsx')) return '\0els-host-stub:../lib/AuthContext.jsx';
      if (!realHost && id === '../TzofenEmbed.jsx' && importer?.endsWith('/ElsNativeClassic2029.jsx')) return '\0els-native-host';
      if (importer?.endsWith('/ElsSavePanel2029.jsx') && id.endsWith('/elsMatrices.js')) return '\0els-host-stub:../lib/elsMatrices.js';
      if (realHost && importer?.endsWith('/TzofenEmbed.jsx') && Object.hasOwn(realHostStubs, id)) return '\0els-host-stub:' + id;
    },
    load(id) {
      if (id === '\0els-native-fixture') return entry;
      if (id === '\0els-frame-research') return 'const state={context:null,cart:[],saved:[],updateResearchContext:()=>{}};export const useResearch=()=>state;';
      if (id === '\0els-frame-open-flags') return 'export const useFeatureState=flag=>({flag,loading:false,blocked:false,allowed:true});';
      if (id.startsWith('\0els-frame-stub:')) return Object.values(frameStubs)[Number(id.slice('\0els-frame-stub:'.length))];
      if (id === '\0els-native-host') return host;
      if (id.startsWith('\0els-host-stub:')) return realHostStubs[id.slice('\0els-host-stub:'.length)];
    },
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (request.url === '/oracle' && request.method === 'POST') {
          let body = '';
          for await (const part of request) body += part;
          response.setHeader('content-type', 'application/json');
          response.end(JSON.stringify(verify(JSON.parse(body))));
          return;
        }
        if (request.url === '/fixture') {
          response.setHeader('content-type', 'text/html; charset=utf-8');
          response.end(await server.transformIndexHtml('/fixture', '<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}</style><div id="root"></div><script type="module" src="/@id/els-native-fixture"></script></html>'));
          return;
        }
        next();
      });
    },
  };
  const server = await vite.createServer({ root, cacheDir: process.env.ELS_NATIVE_CACHE_DIR || undefined, configFile: false, plugins: [fixture, react()], server: { host: '127.0.0.1', port: 0 } });
  let browser;
  try {
    await server.listen();
    browser = await pw.chromium.launch({ headless: true, executablePath });
    const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile });
    if(readingIndicator||process.env.ELS_OFFLINE==='1')await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
    if(telemetry){
      page.__elsTelemetry=[];
      await page.route('**/*',route=>{
        const u=new URL(route.request().url());
        if(u.hostname==='127.0.0.1')return route.continue();
        if(u.pathname==='/rest/v1/rpc/ingest_event') {page.__elsTelemetry.push(route.request().postDataJSON());return route.fulfill({status:200,contentType:'application/json',body:'null',headers:{'access-control-allow-origin':'*'}});}
        return route.abort();
      });
      await page.addInitScript(()=>{window.__measurementContext={auth:{ready:true,userId:null,token:null},path:'/code',pagePath:'/code',sodId:'visitor-test-001',visitorId:'visitor-test-001',sessionId:'session-test-001',appContext:'chrome'};});
    }
    const errors = [];
    page.__elsDynamicLexiconRequests = [];
    page.__elsGuidedSnapshotRequests = [];
    page.on('request', request => {
      const pathname=new URL(request.url()).pathname;
      if (pathname.endsWith('/els-dynamic-lexicon-v1.gz64.txt')) {
        page.__elsDynamicLexiconRequests.push(request.url());
      }
      if(pathname.includes('ElsGuidedMatrixSnapshot2029'))page.__elsGuidedSnapshotRequests.push(request.url());
    });
    if(process.env.ELS_SAVE_DIAGNOSTICS)page.on('response',async response=>{if(response.status()>=400)console.error('HTTP',response.status(),response.url(),(await response.text()).slice(0,700));});
    page.on('pageerror', (error) => {errors.push(error.message);if(process.env.ELS_SAVE_DIAGNOSTICS)console.error('BROWSER',error.message);});
    await page.addInitScript(({ realHost, loadGolden, onboarded, tier, fullFrame, reentrantRender, guided, matrixAnalysis, readingIndicator, researchProfile, initialProbe }) => {
      window.__fixtureInitialProbe=initialProbe;
      window.__fixtureFullFrame=fullFrame;
      window.__fixtureGuided=guided;
      window.__fixtureMatrixAnalysis=matrixAnalysis;window.__fixtureReadingIndicator=readingIndicator;
      window.__fixtureResearchProfile=researchProfile;
      if (onboarded) localStorage.setItem('tzofen_onboarded_v1', '1');
      window.__fixtureLoadGolden = loadGolden;
      window.__fixtureTier = sessionStorage.getItem('fixture-tier-after-login') || tier;
      if (!realHost) return;
      if (window === window.parent) {
        window.__mounts = 0;
        const observer = new MutationObserver((records) => {
          for (const record of records) for (const node of record.addedNodes) {
            if (node instanceof Element) window.__mounts += node.matches('iframe') ? 1 : node.querySelectorAll('iframe').length;
          }
        });
        observer.observe(document, { childList: true, subtree: true });
        addEventListener('message', (event) => {
          const frame = document.querySelector('iframe');
          const message = event.data;
          if (event.source !== frame?.contentWindow || message?.source !== 'tzofen') return;
          (window.__log ||= []).push(message);
          if (message.type === 'state') { window.__state = message;if(reentrantRender){window.__reentrantCount=(window.__reentrantCount||0)+1;window.__forceParentRender?.();} }
          if (message.type === 'lens') { window.__lens = message; if (message.ok && !message.pending && Array.isArray(message.items)) (window.__lensRuns = window.__lensRuns || []).push(message); }
          if (message.type === 'operation') window.__operation = message;
          if (message.type === 'ready' && loadGolden && !window.__fixtureGoldenInjected) {
            window.__fixtureGoldenInjected = true;
            frame.contentWindow.postMessage({ source: 'sod-host', type: 'load-matrix', item: window.__fixtureGolden }, location.origin);
          }
        });
      }
      if (window !== window.parent) addEventListener('message', (event) => {
        if (event.source === window.parent && event.data?.source === 'sod-host') (window.parent.__hostLog ||= []).push(event.data);
      });
    }, { realHost, loadGolden, onboarded, tier, fullFrame, reentrantRender, guided, matrixAnalysis, readingIndicator, researchProfile, initialProbe });
    if (realHost && loadGolden) await page.addInitScript((item) => { window.__fixtureGolden = item; }, golden);
    if (holdSavedLoad) await page.addInitScript(()=>{
      if (window !== window.parent) return;
      window.__fixtureMatrixFirst=true;
      const holdLoad = event => {
        if(event.data?.type!=='operation'||event.data.kind!=='load'||event.data.status!=='done') return;
        event.stopImmediatePropagation();
        window.removeEventListener('message',holdLoad,true);
        window.__releaseSavedLoad=()=>window.dispatchEvent(new MessageEvent('message',{
          data:event.data,origin:event.origin,source:event.source,
        }));
      };
      window.addEventListener('message',holdLoad,true);
    });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/fixture`);
    if (loadGolden) {
      await page.waitForFunction((id) => window.__state?.provenance?.editId === id, golden.id, { timeout: 60000 });
      await page.waitForFunction(() => document.querySelector('.els29-native-cell.is-axis'));
    } else {
      await page.waitForFunction(() => window.__log?.some((message) => message.type === 'ready'), null, { timeout: 60000 });
    }
    await run(page);
    assert.equal(await page.locator('iframe').count(), leavesMatrix ? 0 : 1, 'one canonical engine while the matrix is mounted');
    assert.equal(await page.evaluate(() => window.__mounts), 1, 'panel actions never remount the engine');
    assert.deepEqual(errors, [], 'no uncaught React/tool errors');
  } finally {
    await browser?.close();
    await server.close();
  }
}

const button = (page, name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
// Dispatch actions directly so Playwright does not scroll an offscreen inspector button into view.
async function activate(page, name) {
  await revealMatrixOption(page,name);
  await button(page, name).dispatchEvent('click');
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}
async function revealMatrixOption(page,name) {
  const candidate=page.getByRole('button',{name,exact:true,includeHidden:true});
  if(await candidate.count()===1&&await candidate.evaluate(el=>!!el.closest('.els29-matrix-display-options[hidden]')))
    await page.getByRole('button',{name:'עוד אפשרויות תצוגה',exact:true}).click();
}
const capture = (page) => page.evaluate(() => {
  const matrix = document.querySelector('.els29-native-matrix-scroll');
  const rect = matrix.getBoundingClientRect();
  return { x: rect.x, width: rect.width, left: matrix.scrollLeft, top: matrix.scrollTop, pageX: scrollX, pageY: scrollY };
});
async function expectStable(page, before, label) {
  const after = await capture(page);
  for (const key of Object.keys(before)) assert.ok(Math.abs(after[key] - before[key]) <= 1, `${label}: ${key} changed ${before[key]} → ${after[key]}`);
}
// Explicit tool navigation brings the selected inspector into view.
// All matrix geometry and internal pan must remain exact; subsequent actions also retain pageY.
async function expectPanelNavigation(page,before,label) {
  const {pageY,...matrixBefore}=before;
  await expectStable(page,matrixBefore,label);
  const panel=await page.locator('#els29-context-panel').boundingBox();
  assert.ok(panel.y>=0&&panel.y<page.viewportSize().height,label+': selected inspector is in view');
  return capture(page);
}
async function pan(page) {
  await page.locator('.els29-native-matrix-scroll').evaluate((matrix) => { matrix.scrollLeft = 120; matrix.scrollTop = 90; });
  return capture(page);
}
async function changeRange(page, label, value) {
  await page.getByRole('slider', { name: label, exact: true }).evaluate((input, number) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, String(number));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}
async function inspectAndScanPrimary(page, before) {
  await openPanel(page);
  await selectAxis(page, golden.term);
  assert.equal(await button(page, 'סרוק לאורך הציר הנבחר').count(), 1, 'one shared scan action');
  const requests = await page.evaluate(() => window.__hostLog.filter((message) => message.type === 'request-lens').length);
  await button(page, 'סרוק לאורך הציר הנבחר').evaluate((element) => { element.click(); element.click(); element.click(); });
  await button(page, 'סמן את תורה ברצף').waitFor();
  assert.equal(await page.evaluate(() => window.__hostLog.filter((message) => message.type === 'request-lens').length), requests + 1, 'scan spam produces one pending lens request');
  await expectStable(page, before, 'scan primary line');
  await activate(page, 'סמן את תורה ברצף');
  assert.equal(await page.locator('[data-experience-capability="els-line-inspection"] .is-word').count(), 4);
  await expectStable(page, before, 'highlight line word');
}

async function openPanel(page) {
  if (await button(page, 'סריקה וממצאים').getAttribute('aria-expanded') !== 'true') await activate(page, 'סריקה וממצאים');
}
async function selectAxis(page, term) {
  await openPanel(page);
  await activate(page, `בחר ציר לסריקה: ${term}`);
}
async function addSecondary(page, term) {
  await openPanel(page);
  await page.getByRole('textbox', { name: 'חיפוש משני במטריצה', exact: true }).fill(term);
  await activate(page, 'חפש במטריצה');
  await page.waitForFunction((word) => window.__state?.findings?.some((finding) => finding.t === word && finding.hits?.some((hit) => hit.shown && hit.verified)), term);
}
async function radius(page, value) {
  const control = page.getByLabel('מרחק מרבי מהציר הראשי', { exact: true });
  if (await control.evaluate((element) => element.tagName) === 'SELECT') await control.selectOption(value === null ? 'all' : String(value));
  else {
    await control.fill(value === null ? '' : String(value));
    await control.dispatchEvent('change');
  }
}
async function alignedPanel(page, label) {
  const stage = await page.locator('.els29-native-stage').boundingBox();
  const panel = await page.locator('#els29-context-panel').boundingBox();
  const discovery = page.locator('#els29-discovery-panel');
  if (await discovery.isVisible()) {
    const other = await discovery.boundingBox();
    assert.ok(Math.abs(panel.y - stage.y) <= 2, `${label}: inspectors stay beside the matrix`);
    assert.ok(panel.x + panel.width <= stage.x + 2 || panel.x >= stage.x + stage.width - 2, `${label}: tools do not cover the matrix`);
    assert.ok(Math.abs(other.y - panel.y) <= 1, `${label}: inspector tops align`);
    assert.ok(Math.abs(other.height - panel.height) <= 1, `${label}: inspector bottoms align`);
    assert.ok(Math.abs(stage.height - panel.height) <= 1, `${label}: inspector height follows matrix height: ${JSON.stringify({stage,panel})}`);
  } else {
    assert.ok(Math.abs(stage.y - panel.y) <= 1, `${label}: panel top matches the matrix`);
    assert.ok(Math.abs(stage.y + stage.height - panel.y - panel.height) <= 1, `${label}: panel bottom matches the matrix`);
  }
}
async function injectToolMessage(page, message) {
  const frame = page.frames().find((item) => item.parentFrame());
  assert.ok(frame, 'canonical iframe exists');
  await frame.evaluate((data) => parent.postMessage(data, location.origin), message);
}

const stageHeight = (page) => page.locator('.els29-native-stage').evaluate((stage) => stage.getBoundingClientRect().height);
const identity = (page) => page.evaluate(() => {
  const state = window.__state;
  return { term: state.term, scope: state.scope, axis: state.axis, geometry: state.geometry, occurrence: state.occurrence, findings: state.findings, verification: state.verification };
});
async function expectNative(page, url, label) {
  assert.equal(page.url(), url, `${label}: stays at the same URL`);
  assert.equal(await page.locator('.els29-native-stage').isVisible(), true, `${label}: native matrix is visible`);
  assert.equal(await page.locator('.els29-classic-fallback.is-open').count(), 0, `${label}: classic iframe does not cover the result`);
  assert.equal(await page.locator('iframe').count(), 1, `${label}: retains one canonical iframe`);
  assert.equal(await page.evaluate(() => window.__mounts), 1, `${label}: retains the same engine mount`);
}
async function setStageExpansion(page, expanded) {
  const trigger=page.getByRole('button',{name:'גודל משטח המחקר',exact:true});
  if(await trigger.count()) {
    if(await trigger.getAttribute('aria-expanded')!=='true') await trigger.click();
    const option=page.getByRole('group',{name:'הגדרות גודל משטח המחקר',exact:true}).getByRole('button',{name:expanded?'גובה מרווח':'גובה רגיל',exact:true});
    await option.press('Enter');
    await option.scrollIntoViewIfNeeded();
    const bounds=await option.boundingBox();assert.ok(bounds.y>=0&&bounds.y+bounds.height<=page.viewportSize().height+1,'size controls remain reachable');
    await option.press('Escape');
  } else await activate(page, expanded?'הגדל גובה ב־50%':'חזור לגובה הרגיל');
}
async function expectHeightControl(page) {
  const baseline = await stageHeight(page);
  const engine = await identity(page);
  const footer = page.locator('.els29-native-bottom-controls');
  assert.equal(await footer.locator('.els29-native-stage').count(), 0, 'bottom controls are outside the fixed matrix stage');
  const bounds = await page.locator('.els29-native-stage').boundingBox();
  const footerBounds = await footer.boundingBox();
  assert.ok(footerBounds.y >= bounds.y + bounds.height - 1, 'controls sit below the matrix');
  await setStageExpansion(page,true);
  assert.ok(Math.abs(await stageHeight(page) - baseline * 1.5) <= 1, 'height toggle adds 50% of the regular stage height');
  await setStageExpansion(page,false);
  assert.ok(Math.abs(await stageHeight(page) - baseline) <= 1, 'height restores the regular stage');
  assert.deepEqual(await identity(page), engine, 'height changes presentation only');
}


test('Fable existing results project exact letters without search, AI, manual-finding mutation or axis loss',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
   const baseline=await identity(page);
   const expected=await page.evaluate(()=>{
    const s=window.__state,m=s.matrix,axis={term:s.term,scope:s.scope,start:s.axis.start,skip:s.axis.skip,dir:s.axis.direction==='back'?-1:1,corpusId:s.verification.corpus_id};
    const make=(start,skip,dir,length)=>{
     const positions=Array.from({length},(_,i)=>start+skip*dir*i);
     const text=positions.map(p=>m.rows[Math.floor(p/m.S)-m.r0][p%m.S-m.c0]).join('');
     const key='els:'+axis.corpusId+':'+text+':'+skip+':'+dir+':'+start;
     return {id:key,text,parts:[text],occurrence:{start,skip,dir,length},verification:{state:'ENGINE_VERIFIED',letters_match:true,occurrences_verified:1,engine:{contract:'els_occurrence_replay_v1',verification_state:'MATCH',corpus_id:axis.corpusId,occurrence_id:key}}};
    };
    const findings=Array.from({length:24},(_,i)=>make((m.r0+3)*m.S+m.c0+i,m.S,1,5));
    findings.push(make(axis.start+axis.dir*axis.skip,axis.skip,axis.dir,3));
    const result={contract:'els_matrix_reading_v1',state:'COMPLETE',is_test_fixture:true,provider:{kind:'test_double'},axis:{...axis,corpus_id:axis.corpusId},findings};
    const reading={mode:'on',isAdmin:true,session:{busy:false,thread:[{role:'raziel',elsMatrixReading:result,continuation:{contextSnapshot:{elsMatrixContext:{axis}}}}]}};
    window.__readingFixture=reading;window.__setMatrixReading(reading);
    return {selected:findings[0].verification.engine.occurrence_id,positions:Array.from({length:5},(_,i)=>findings[0].occurrence.start+i*m.S)};
   });
   await openFableExtension(page);
   await page.getByRole('heading',{name:'ממצאים שאומתו במנוע · 25',exact:true}).waitFor();
   assert.equal(await page.locator('.els29-matrix-ai-card').count(),1,'one persistent card');
   await researchView(page,'גילוי').click();
   const joint=page.getByRole('region',{name:'רשימת הממצאים המשותפת',exact:true});
   await joint.waitFor();
   assert.equal(await page.locator('.els29-matrix-reading-result li').count(),0,'the extension does not duplicate the list');
   assert.equal(await joint.locator('[data-joint-row]').count(),20);
   await joint.getByRole('button',{name:'הבא',exact:true}).click();
   assert.equal(await joint.locator('[data-joint-row]').count(),4,'the second page omits the piece of the axis');
   const target=joint.locator('[data-joint-row="'+expected.selected+'"]');
   if(!await target.count()) await joint.getByRole('button',{name:'הקודם',exact:true}).click();
   assert.ok(await page.locator('.els29-native-cell.is-ai-reading').count()>100);
   const hostCount=await page.evaluate(()=>window.__hostLog.length);
   for(const width of [320,390,1440])for(const theme of ['dark','light','parchment']){
    await page.setViewportSize({width,height:900});await page.evaluate(preset=>window.__setThemePreset(preset),theme);
    await target.getByRole('button',{name:/^הצג במטריצה:/}).click();
    await page.waitForFunction(()=>document.querySelectorAll('.is-ai-reading-selected').length===5);
    assert.deepEqual(await page.locator('.is-ai-reading-selected').evaluateAll(cells=>cells.map(c=>Number(c.dataset.elsIndex))),expected.positions);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${width} ${theme}: no page overflow`);
    assert.equal(await page.locator('.els29-native-cell.is-axis').count(),baseline.axis.length,'main axis preserved');
    if(process.env.ELS_SCREENSHOT_DIR){mkdirSync(process.env.ELS_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`reading-matrix-${width}-${theme}.png`)});}
   }
   assert.deepEqual(await identity(page),baseline,'projection does not mutate canonical findings or geometry');
   assert.equal(await page.evaluate(()=>window.__hostLog.length),hostCount,'selection and themes send no engine requests');
   assert.equal(await page.evaluate(()=>window.__matrixSubmits?.length||0),0,'zero AI submits');
   await researchView(page,'הציר').click();
   await page.getByRole('button',{name:'הסתר סימוני AI מהמטריצה',exact:true}).click();
   assert.equal(await page.locator('.is-ai-reading').count(),0);assert.equal(await page.locator('.is-axis').count(),baseline.axis.length);
   await page.getByRole('button',{name:'הצג ממצאי AI במטריצה',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('.is-ai-reading'));
   await page.evaluate(()=>{const changed=structuredClone(window.__readingFixture);changed.session.thread[0].continuation.contextSnapshot.elsMatrixContext.axis.start++;window.__setMatrixReading(changed);});
   await page.waitForFunction(()=>!document.querySelector('.is-ai-reading'));
   await researchView(page,'גילוי').click();
   await joint.waitFor();
   assert.equal(await joint.locator('[data-joint-row]').count(),0,'different occurrence cannot attach');
  },{matrixAnalysis:true});
 });

test('Classic opens on unmarked Genesis letters, right aligned, with no sample cipher',
 {skip:!canRun,timeout:90000},async()=>{
  for(const width of [390,1440]) await withNative({width,height:900},async page=>{
    await page.waitForFunction(()=>window.__state?.status==='ready');
    const state=await page.evaluate(()=>window.__state);
    assert.equal(state.matrix.rows[0].slice(0,6),'בראשית');
    assert.equal(state.axis,undefined);
    assert.deepEqual(state.matrix.marks,[]);
    assert.equal(await page.locator('.els29-native-cell.is-axis').count(),0);
    assert.equal(await page.locator('.els29-native-cell').first().textContent(),'ב');
    const region=await page.getByRole('region',{name:'טקסט התורה מבראשית, ללא צופן נבחר'}).boundingBox();
    const first=await page.locator('.els29-native-cell').first().boundingBox();
    assert.ok(first.x+first.width<=region.x+region.width+2&&first.x+first.width>=region.x+region.width-55,'בראשית starts at the visible right edge');
    assert.equal(await page.locator('.els29-native-stage-head h3').textContent(),'הצופן הקלאסי');
    assert.equal(page.__elsDynamicLexiconRequests.length,0,'opening Classic never downloads the guided language asset');
    const requestId=await page.evaluate(()=>window.__operation?.requestId||0);
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('משה');
    await activate(page,'חפש');
    await page.waitForFunction(id=>window.__operation?.kind==='search'&&window.__operation.requestId>id&&window.__operation.status==='done',requestId,{timeout:90000});
    assert.equal(page.__elsDynamicLexiconRequests.length,0,'a regular Classic search never downloads the guided language asset');
    assert.equal(page.__elsGuidedSnapshotRequests.length,0,'Classic never downloads the Guided snapshot component');
    assert.equal(await page.locator('[data-els-smart-matrix-snapshot="v1"]').count(),0,'Classic never renders the Guided snapshot');
  },{realHost:true,loadGolden:false,mobile:width===390});
});

test('native UI: one unified rail scans exact primary and secondary targets without moving the matrix',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
   const url=page.url(),initial=await identity(page);let before=await pan(page);
   await alignedPanel(page,'initial pinned rail');
   await activate(page,'סגור כלי מטריצה');await expectStable(page,before,'close unified rail');
   await openPanel(page);before=await expectPanelNavigation(page,before,'reopen unified rail');
   await inspectAndScanPrimary(page,before);
   assert.deepEqual(await identity(page),initial,'primary scan preserves verified identity');
   const primary=await page.evaluate(()=>window.__lens);
   await addSecondary(page,'התורה');
   const state=await page.evaluate(()=>window.__state);
   const hit=state.findings.find(f=>f.t==='התורה').hits.find(h=>h.shown&&h.verified);
   const input=page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true});
   await input.fill('דוד');const draft=await input.inputValue(),secondaryPan=await pan(page);
   await selectAxis(page,'התורה');await activate(page,'סרוק לאורך הציר הנבחר');
   await page.waitForFunction(id=>window.__lens?.lens==='line-context'&&window.__lens?.hitId===id&&window.__lens?.target?.term==='התורה'&&window.__lens?.scan,hit.hitId);
   await expectStable(page,secondaryPan,'secondary scan');await expectNative(page,url,'secondary scan');
   assert.equal(await input.inputValue(),draft,'scan retains the secondary input');
   assert.equal(await button(page,'בחר ציר לסריקה: התורה').isVisible(),true,'scan retains the finding list');
   assert.equal(await button(page,'סרוק לאורך הציר הנבחר').count(),1,'still one shared scan action');
   assert.deepEqual(await identity(page),{term:state.term,scope:state.scope,axis:state.axis,geometry:state.geometry,occurrence:state.occurrence,findings:state.findings,verification:state.verification});
   // Append a dictionary candidate from a selected secondary line, without losing that line.
   await activate(page,'סמן את תורה ברצף');
   const retained=await page.locator('.els29-native-line-cells').textContent();
   await page.evaluate(()=>window.__fixtureHoldVerification=true);
   await activate(page,'הוסף את תורה לממצאים');
   await page.waitForFunction(()=>typeof window.__fixtureReleaseVerification==='function');
   assert.equal(await button(page,'בחר ציר לסריקה: התורה').getAttribute('aria-pressed'),'true','secondary target is retained while its candidates are reverified');
   assert.equal(await page.locator('.els29-native-line-cells').textContent(),retained,'secondary scan stays open through verification');
   assert.equal(await page.locator('.els29-native-line-cells .is-word').count(),4,'candidate highlight survives verification');
   assert.equal(await input.inputValue(),draft,'candidate append retains the secondary draft');
   for(const label of ['סרוק לאורך הציר הנבחר','מקור הממצא הנבחר','הוסף את תורה לממצאים'])assert.equal(await button(page,label).isDisabled(),true,label+' is disabled during candidate verification');
   await page.evaluate(()=>{window.__fixtureHoldVerification=false;window.__fixtureReleaseVerification()});
   await page.waitForFunction(()=>window.__state?.findings?.find(f=>f.t==='תורה')?.hits?.some(hit=>hit.shown&&hit.verified));
   await page.waitForFunction(()=>!document.querySelector('[aria-label="סרוק לאורך הציר הנבחר"]').disabled);
   assert.equal(await button(page,'בחר ציר לסריקה: התורה').getAttribute('aria-pressed'),'true','original secondary target is revalidated after completion');
   assert.equal(await input.inputValue(),draft);
   assert.equal(await page.locator('.els29-native-line-cells').textContent(),retained);
   assert.equal(await page.locator('.els29-native-line-cells .is-word').count(),4);
   assert.equal(await page.locator('[data-experience-capability="els-line-inspection"]').innerText().then(text=>text.includes('לאורך הציר · התורה')),true);
   await activate(page,'מקור הממצא הנבחר');
   await page.waitForFunction(id=>window.__lens?.lens==='verse-context'&&window.__lens?.hitId===id&&window.__lens?.target?.term==='התורה',hit.hitId);
   await expectStable(page,secondaryPan,'inline source');assert.equal(await input.isVisible(),true);
   assert.equal(await button(page,'בחר ציר לסריקה: התורה').isVisible(),true);
   // A delayed old primary completion must not replace the selected secondary result.
   await injectToolMessage(page,primary);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   assert.equal(await page.locator('[data-experience-capability="els-line-inspection"]').count(),0,'stale primary scan cannot replace the newer inline source');
   const body=page.locator('.els29-native-rail-scroll').filter({visible:true});
   await body.evaluate(element=>element.scrollTop=element.scrollHeight);
   await alignedPanel(page,'scrolled rail');
   for(const label of ['סרוק לאורך הציר הנבחר','מקור הממצא הנבחר']){
    const action=await button(page,label).boundingBox(),panel=await page.locator('#els29-context-panel').boundingBox();
    assert.ok(action.height>=44&&action.y>=panel.y&&action.y+action.height<=panel.y+panel.height+1,label+' stays reachable in the persistent footer');
   }
   await expectStable(page,secondaryPan,'internal rail scroll');
  });
 });

test('native UI: selected targets are invalidated by radius, hiding, removal and a new main axis',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
   await addSecondary(page,'תורה');await selectAxis(page,'תורה');
   const initial=await page.evaluate(()=>window.__state),old=initial.findings.find(f=>f.t==='תורה').hits.find(h=>h.shown&&h.verified);
   assert.ok(old.axisDistance>1,'fixture has a secondary hit outside the narrow radius');
   await radius(page,1);
   await page.waitForFunction(()=>window.__state?.findings?.find(f=>f.t==='תורה')?.hits?.every(hit=>!hit.shown||hit.axisDistance<=1));
   assert.notEqual(await button(page,'בחר ציר לסריקה: תורה').getAttribute('aria-pressed'),'true','radius invalidates the unavailable selected hit');
   assert.equal(await page.locator('[data-experience-capability="els-line-inspection"]').count(),0);
   await radius(page,null);await page.waitForFunction(()=>window.__state?.findings?.find(f=>f.t==='תורה')?.hits?.some(hit=>hit.shown&&hit.verified));
   await selectAxis(page,'תורה');
   await activate(page,'מופעים וצבע של תורה');
   const group=page.locator('.els29-native-finding-group').filter({has:page.getByRole('button',{name:'בחר ציר לסריקה: תורה',exact:true})});
   await group.locator('input[type="checkbox"]:checked').first().dispatchEvent('click');
   await page.waitForFunction(id=>!window.__state?.findings?.find(f=>f.t==='תורה')?.hits?.some(hit=>hit.hitId===id&&hit.shown),old.hitId);
   assert.notEqual(await button(page,'בחר ציר לסריקה: תורה').getAttribute('aria-pressed'),'true','hiding invalidates the selected hit');
   await activate(page,'מחק את המילה תורה וכל מופעיה');
   await page.waitForFunction(()=>!window.__state?.findings?.some(f=>f.t==='תורה'));
   assert.equal(await button(page,'בחר ציר לסריקה: תורה').count(),0);
   await selectAxis(page,golden.term);
   await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('אליהו');await activate(page,'חפש');
   await page.waitForFunction(()=>window.__state?.term==='אליהו'&&window.__state?.status==='ok');
   assert.equal(await button(page,'בחר ציר לסריקה: '+golden.term).count(),0,'old primary target disappears after main-axis replacement');
   await selectAxis(page,'אליהו');await activate(page,'סרוק לאורך הציר הנבחר');
   await page.waitForFunction(()=>window.__lens?.lens==='line-context'&&window.__lens?.word==='אליהו'&&window.__lens?.scan);
   // Exhaustive low-skip discovery changes the first Elijah matrix. Use a fixed,
   // known window for the cancellation race so a secondary candidate must exist.
   await page.locator('iframe').evaluate((element,item)=>element.contentWindow.postMessage({source:'sod-host',type:'load-matrix',item},location.origin),golden);
   await page.waitForFunction(id=>window.__state?.axis?.hitId===id,`${golden.skip}_${golden.dir}_${golden.start}`);
   const reloadItem=await page.evaluate(()=>{const state=window.__state;return{term:state.term,scope:state.scope,skip:state.axis.skip,start:state.axis.start,dir:state.axis.direction==='back'?-1:1}});
   const restoredAxis=await page.evaluate(()=>window.__state.axis.hitId);
   // A same-axis reload must terminate pending operations even without an axis identity change.
   for(const kind of ['findings','search']){
    await page.evaluate(()=>{window.__fixtureHoldVerification=true;delete window.__fixtureReleaseVerification});
    if(kind==='findings'){
     await page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).fill('תורה');await activate(page,'חפש במטריצה');
    }else{
     await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('משיח');await activate(page,'חפש');
    }
    await page.waitForFunction(()=>typeof window.__fixtureReleaseVerification==='function');
    const requestId=await page.evaluate(currentKind=>window.__hostLog.findLast(message=>message.type===(currentKind==='search'?'native-search':'update-findings')).requestId,kind);
    await page.evaluate(()=>{window.__fixtureHoldVerification=false;window.__fixtureHeldRelease=window.__fixtureReleaseVerification});
    await page.locator('iframe').evaluate((element,item)=>element.contentWindow.postMessage({source:'sod-host',type:'load-matrix',item},location.origin),{...reloadItem,id:'same-axis-'+kind+'-cancel'});
    await page.waitForFunction(({kind,requestId})=>window.__log.some(message=>message.type==='operation'&&message.kind===kind&&message.requestId===requestId&&message.status==='cancelled'),{kind,requestId});
    await page.waitForFunction(id=>window.__state?.provenance?.editId===id,'same-axis-'+kind+'-cancel');
    await page.waitForFunction(()=>!document.querySelector('.els29-native-search').disabled&&!document.querySelector('[aria-label="חיפוש משני במטריצה"]').disabled);
    assert.equal(await page.evaluate(()=>window.__state.axis.hitId),restoredAxis,'reload retains the same main axis');
    await page.evaluate(()=>window.__fixtureHeldRelease());
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert.equal(await page.evaluate(()=>window.__state.axis.hitId),restoredAxis,'late cancelled verification cannot replace the restored axis');
   }
  });
 });

test('native UI: inline mobile tools and wide 90% panels preserve geometry, pan and reachable height controls',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:2560,height:1000},async page=>{
   const margins=await page.evaluate(()=>{const frame=document.querySelector('.sod29-main').getBoundingClientRect(),content=document.querySelector('.sod29-content').getBoundingClientRect();return{ratio:content.width/frame.width,left:content.left-frame.left,right:frame.right-content.right}});
   assert.ok(Math.abs(margins.ratio-.9)<=.001&&Math.abs(margins.left-margins.right)<=1);
   // The two inspectors now occupy their own side columns, not a second row.
   // Keep the wide work area and verify the matrix gets all remaining space.
   const matrixWidth=(await capture(page)).width;
   const inspectorWidth=(await page.locator('.els29-native-panel-wrap').boundingBox()).width;
   assert.ok(matrixWidth+inspectorWidth>1450,'wide workspace is preserved across matrix and side tools');
   assert.ok(matrixWidth>inspectorWidth*2,'the matrix retains most of the wide workspace');
   await alignedPanel(page,'wide pinned rail');
   const pinned=await pan(page);await activate(page,'בטל הצמדה');const overlay=await pan(page);assert.ok(overlay.width>pinned.width);
   await activate(page,'סגור כלי מטריצה');await expectStable(page,overlay,'overlay close');await openPanel(page);await expectPanelNavigation(page,overlay,'overlay reopen');
   await activate(page,'הצמד');const repinned=await pan(page);assert.ok(Math.abs(repinned.width-pinned.width)<=1);
   const baseline=await stageHeight(page);await setStageExpansion(page,true);assert.ok(Math.abs(await stageHeight(page)-baseline*1.5)<=1);await alignedPanel(page,'expanded pinned rail');
   await setStageExpansion(page,false);await alignedPanel(page,'restored pinned rail');
   await activate(page,'סגור כלי מטריצה');await expectHeightControl(page);
   await page.setViewportSize({width:390,height:844});await openPanel(page);
   const before=await pan(page),sheet=page.getByRole('complementary',{name:'כלי ELS והקשר המטריצה',exact:true});
   const bounds=await sheet.boundingBox();assert.ok(bounds.height<=844-200&&bounds.x>=0&&bounds.x+bounds.width<=390);
   assert.equal(await page.locator('.els29-native-panel-wrap').evaluate(el=>getComputedStyle(el).position),'relative');
   await inspectAndScanPrimary(page,before);
   await activate(page,'סגור כלי מטריצה');await expectHeightControl(page);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  });
 });

test('native UI: mobile scan is inline below the matrix and supports native clipboard paste',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  for(const width of [320,360,390])await withNative({width,height:844},async page=>{
   const panel=page.getByRole('complementary',{name:'כלי ELS והקשר המטריצה',exact:true});
   const dock=page.getByRole('toolbar',{name:'מסלול המחקר והפעולות הזמינות עכשיו',exact:true});
   await button(page,'סריקה וממצאים').tap();
   const before=await identity(page);
   const resizeSettled=async height=>{
    // setViewportSize can resolve before the page's resize listener scrolls the active
    // inline panel. Observe that event and its layout frames before reading geometry.
    // This does not move the panel or relax any visibility/occlusion assertion.
    await page.evaluate(()=>{
     window.__elsResizeSettled=false;
     window.addEventListener('resize',()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      window.__elsResizeSettled=true;
     })),{once:true});
    });
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>window.__elsResizeSettled===true,null,{timeout:5000});
    await page.evaluate(()=>{delete window.__elsResizeSettled;});
   };
   const unobscured=async(label)=>{
    const bounds=await panel.boundingBox(),bar=await dock.boundingBox();
    assert.ok(bounds.y>=0&&bounds.y+bounds.height<=bar.y-1,`${width} ${label}: inline panel ${JSON.stringify(bounds)} clears dock ${JSON.stringify(bar)}`);
    const layout=await page.evaluate(()=>({
      position:getComputedStyle(document.querySelector('.els29-native-panel-wrap')).position,
      matrixEnd:document.querySelector('.els29-native-stage-column').getBoundingClientRect().bottom,
      panelStart:document.querySelector('.els29-native-panel-wrap').getBoundingClientRect().top,
      overflow:document.documentElement.scrollWidth>innerWidth,
    }));
    assert.equal(layout.position,'relative');assert.ok(layout.panelStart>=layout.matrixEnd);
    assert.equal(layout.overflow,false,`${width} ${label}: no horizontal overflow`);
    assert.equal(await button(page,'בטל הצמדה').count(),0,'mobile region is always in the page flow');
    for(const name of ['סגור כלי מטריצה','סרוק לאורך הציר הנבחר']){
     const target=button(page,name),rect=await target.boundingBox();
     assert.ok(rect.width>=44&&rect.height>=44,`${width} ${name}: touch target`);
     assert.ok(await target.evaluate(element=>{const r=element.getBoundingClientRect();return element.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),`${width} ${name}: no overlay intercepts the control`);
    }
   };
   await unobscured('open');
   await resizeSettled(568);await unobscured('short viewport');
   await resizeSettled(844);
   await page.context().grantPermissions(['clipboard-read','clipboard-write']);
   await page.evaluate(()=>navigator.clipboard.writeText('תורה'));
   const input=page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true});
   await input.tap();await input.press('Control+V');
   assert.equal(await input.inputValue(),'תורה',`${width}: browser paste reaches the controlled input`);
   await button(page,'חפש במטריצה').tap();
   await page.waitForFunction(()=>window.__state?.findings?.some(f=>f.t==='תורה'));
   // Inline content follows page scroll; it is not pinned to viewport coordinates.
   await panel.evaluate(el=>el.scrollIntoView({block:'start'}));
   await unobscured('after pasted search');
   await dock.getByRole('button',{name:'רזיאל',exact:true}).tap();
   assert.equal(await page.evaluate(()=>window.__dockAction),'רזיאל');
   assert.equal(await panel.isVisible(),true,'an inline region does not compete with the global dock');
   await button(page,'סרוק לאורך הציר הנבחר').tap();
   await button(page,'סמן את תורה ברצף').waitFor();
   await unobscured('after scan');
   assert.deepEqual((await identity(page)).axis,before.axis,`${width}: tools preserve the axis`);
   await button(page,'סגור כלי מטריצה').tap();
   assert.equal(await panel.isVisible(),false);
  },{mobile:true});
 });

test('native UI: actual SystemFrame dock owns search, tools, Raziel and registration cleanup',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  for(const width of [320,390,1440])await withNative({width,height:900},async page=>{
   const dock=page.getByRole('toolbar',{name:'מסלול המחקר והפעולות הזמינות עכשיו',exact:true});
   await page.waitForFunction(()=>document.querySelector('.sod29-command-island')?.dataset.commandMode==='tool');
   assert.equal(await dock.count(),1);assert.equal(await page.locator('.els29-native-toolstrip:visible').count(),1,'matrix tools stay available beside the matrix');
   const before=await identity(page),commands=await page.evaluate(()=>window.__hostLog.length);
   const orb=()=>dock.locator('.sod29-raziel-orb');
   const orbX=(await orb().boundingBox()).x;
   for(const item of await dock.locator('button').all()){
    const box=await item.boundingBox();assert.ok(box.width>=44&&box.height>=44,`${width}: dock target ${JSON.stringify(box)}`);
    const label=item.locator('small');if(await label.count())assert.ok(await label.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=14),'dock labels remain readable');
   }
   assert.equal(await dock.getByRole('button',{name:'חיפוש בצופן',exact:true}).count(),0,'search is not a dock action; the page form owns it');
   const panel=page.locator('#els29-context-panel');
   for(const [label,title] of [['שמירה','שמירה ופרסום הצופן'],['תוצאות','תוצאות החיפוש'],['סריקה וממצאים','סריקה וממצאים']]){
    await dock.getByRole('button',{name:label,exact:true}).click();
    assert.equal(await panel.locator('header strong').innerText(),title);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
    assert.equal(await page.getByRole('dialog').count(),0,'native tool stays in its page region');
   }
   if(width<981){
    const position=await page.locator('.els29-native-panel-wrap').evaluate(el=>getComputedStyle(el).position);assert.equal(position,'relative');
    const bounds=await panel.boundingBox(),bar=await dock.boundingBox();assert.ok(bounds.y+bounds.height<bar.y,'inline tools clear the one dock');
   }
   await orb().click();
   await page.getByRole('dialog',{name:'רזיאל',exact:true}).waitFor();
   assert.equal(await page.getByRole('dialog').count(),1,'the approved Frame uses one contextual sidecar/sheet on every viewport');
   assert.equal(await page.locator('.sod29-companion-raziel:visible').count(),0,'the retired sources companion stays hidden');

   assert.ok(await dock.evaluate(el=>{const b=el.getBoundingClientRect();return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),'Raziel keeps the dock reachable');
   await dock.getByRole('button',{name:'שמירה',exact:true}).click();
   assert.equal(await page.getByRole('dialog').count(),0,'a native action dismisses the shared transient');
   await dock.getByRole('button',{name:'פעולות המערכת',exact:true}).click();
   assert.equal(await dock.getAttribute('data-command-mode'),'global');
   const globalOrb=await orb().boundingBox();
   assert.ok(Math.abs(globalOrb.x-orbX)<1,`Raziel keeps its stable slot: ${JSON.stringify({width,toolX:orbX,globalX:globalOrb.x})}`);
   // The central single command bar keeps global search and return-to-tool in More.
   await dock.getByRole('button',{name:'עוד · פעולות, כלים, חיפוש ואזור אישי',exact:true}).click();
   const more=page.getByRole('dialog',{name:'עוד',exact:true});
   await more.getByRole('button',{name:/^כלים/}).click();
   await page.getByRole('dialog',{name:'כלים',exact:true}).getByRole('button',{name:'חיפוש באתר',exact:true}).click();
   await page.getByRole('dialog',{name:'חיפוש באתר',exact:true}).waitFor();
   await page.keyboard.press('Escape');assert.equal(await page.getByRole('dialog').count(),0);
   await dock.getByRole('button',{name:'עוד · פעולות, כלים, חיפוש ואזור אישי',exact:true}).click();
   await more.getByRole('button',{name:/^חזור לכלי הצופן/}).click();
   assert.equal(await dock.getAttribute('data-command-mode'),'tool');
   assert.deepEqual((await identity(page)).axis,before.axis);
   assert.equal(await page.evaluate(()=>window.__hostLog.length),commands,'changing panels never executes an engine search');
   assert.equal(await page.locator('iframe').count(),1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(process.env.ELS_SCREENSHOT_DIR){await dock.getByRole('button',{name:'סריקה וממצאים',exact:true}).click();await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`dock-frame-${width}.png`)});}
   await page.evaluate(()=>window.__setNativeVisible(false));
   await page.waitForFunction(()=>!document.querySelector('.sod29-command-island')?.dataset.toolOwner);
   assert.equal(await dock.getAttribute('data-command-mode'),'global');
   assert.equal(await dock.locator('[data-tool-action]').count(),0,'leaving the matrix removes its tool registration');
   assert.equal(await dock.getByRole('button',{name:/^עכשיו(?: · \d+ חדשים)?$/}).count(),1);
   await dock.getByRole('button',{name:/^עכשיו(?: · \d+ חדשים)?$/}).click();
   // The Now window renders its tabs a moment after the dialog opens (lazy content); wait for them, then assert exactly one.
   const forMeTab=page.getByRole('dialog',{name:'עכשיו',exact:true}).getByRole('button',{name:'עכשיו · בשבילי',exact:true});
   await forMeTab.waitFor({timeout:10000});
   assert.equal(await forMeTab.count(),1);
   await page.keyboard.press('Escape');
  },{fullFrame:true,leavesMatrix:true,mobile:width<981});
 });

test('native UI: vivid colors and exact finding focus stay readable in every theme without changing research',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
   await addSecondary(page,'תורה');await addSecondary(page,'התורה');
   const baseline=await identity(page);
   const requests=await page.evaluate(()=>window.__hostLog.length);
   const contrast=(a,b)=>{
    const lum=color=>{
     const channels=color.startsWith('#')?color.slice(1).match(/../g).map(x=>parseInt(x,16)):color.match(/[\d.]+/g).slice(0,3).map(x=>Number(x)*(color.startsWith('color(srgb')?255:1));
     const linear=channels.map(x=>{const c=x/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});
     return linear[0]*.2126+linear[1]*.7152+linear[2]*.0722;
    };
    const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
   };
   const activeIndices=()=>page.locator('.els29-native-cell.is-active-finding').evaluateAll(cells=>cells.map(c=>Number(c.dataset.elsIndex)).sort((a,b)=>a-b));
   const sourceIndices=await page.evaluate(()=>{
    const f=window.__state.findings.find(f=>f.t==='תורה');
    const h=[...f.hits,...f.sourceHits].find(h=>h.shown&&h.withinRadius!==false&&(h.verified||h.kind==='source-sequence'));
    const [skip,dir,start]=h.hitId.split('_').map(Number);
    const visible=new Set([...document.querySelectorAll('.els29-native-cell')].map(c=>Number(c.dataset.elsIndex)));
    return Array.from(f.t,(_,i)=>start+Math.abs(skip)*dir*i).filter(i=>visible.has(i)).sort((a,b)=>a-b);
   });
   assert.ok(sourceIndices.length>0);
   const surfaces=[];
   for(const preset of ['dark','light','parchment']){
    await page.evaluate(preset=>window.__setThemePreset(preset),preset);
    await selectAxis(page,'תורה');
    assert.deepEqual(await activeIndices(),sourceIndices,`${preset}: highlight only the selected exact occurrence`);
    const colors=await page.evaluate(()=>{
     const cell=document.querySelector('.els29-native-cell.is-active-finding');
     const plain=document.querySelector('.els29-native-cell:not(.is-axis):not(.is-finding):not(.is-source-text)');
     const matrix=document.querySelector('.els29-native-matrix-scroll');
     const row=document.querySelector('.els29-native-finding-group.is-selected .els29-native-color-dot');
     const selectedRow=row.closest('.els29-native-finding-group');
     const {findingColorChoices,projectFindingColor,nextFindingColor,resolve2029Palette}=window.__findingColors;
     const palette=resolve2029Palette(document.documentElement.dataset['theme-2029'],'research_lab');
     const choices=findingColorChoices(palette),assigned=[];
     for(let i=0;i<12;i++)assigned.push({color:nextFindingColor(assigned,palette)});
     return {fill:getComputedStyle(cell).backgroundColor,ink:getComputedStyle(cell).color,swatch:getComputedStyle(row).backgroundColor,rowInk:getComputedStyle(selectedRow.querySelector('small')).color,rowFill:getComputedStyle(selectedRow).backgroundColor,plain:getComputedStyle(plain).color,canvas:getComputedStyle(matrix).backgroundColor,panel:palette.card,onMark:palette.matrix.onMark,axis:palette.matrix.axis,choices,assigned:assigned.map(f=>projectFindingColor(f.color,palette))};
    });
    assert.equal(colors.fill,colors.swatch,`${preset}: selected row and matrix share a color`);
    assert.notEqual(colors.canvas,colors.panel);
    assert.ok(contrast(colors.fill,colors.ink)>=4.5,`${preset}: selected letters meet readable contrast`);
    assert.ok(contrast(colors.rowFill,colors.rowInk)>=4.5,`${preset}: selected finding details meet readable contrast`);
    assert.ok(contrast(colors.canvas,colors.plain)>=4.5,`${preset}: source letters meet readable contrast`);
    assert.ok(contrast(colors.axis,colors.onMark)>=4.5,`${preset}: yellow axis contrast`);
    assert.equal(new Set(colors.assigned).size,12,'automatic colors stay distinct for the twelve colours of the palette');
    assert.equal(colors.choices[0].label,'אדום');
    for(const choice of colors.choices)assert.ok(contrast(choice.color,colors.onMark)>=4.5,`${preset} ${choice.label}: mark contrast`);
    surfaces.push(colors.canvas);
    await selectAxis(page,golden.term);
    const axis=await page.locator('.els29-native-cell.is-axis').evaluateAll(cells=>cells.map(c=>Number(c.dataset.elsIndex)).sort((a,b)=>a-b));
    assert.deepEqual(await activeIndices(),axis,`${preset}: primary selection returns to the yellow axis`);
    await selectAxis(page,'תורה');
    assert.deepEqual(await activeIndices(),sourceIndices,`${preset}: repeated selection stays on the same occurrence`);
    if(process.env.ELS_SCREENSHOT_DIR){
     mkdirSync(process.env.ELS_SCREENSHOT_DIR,{recursive:true});
     await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`matrix-${preset}-desktop.png`),fullPage:true});
    }
    await page.setViewportSize({width:390,height:844});
    await activate(page,'סגור כלי מטריצה');
    await page.locator('.els29-native-matrix-scroll').evaluate(el=>el.scrollIntoView({block:'start'}));
    assert.deepEqual(await activeIndices(),sourceIndices,`${preset}: closing mobile panel retains the selected finding`);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.ELS_SCREENSHOT_DIR)await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`matrix-${preset}-mobile.png`)});
    await page.setViewportSize({width:1440,height:1000});
   }
   assert.equal(new Set(surfaces).size,3,'each theme has a distinct matrix surface');
   assert.deepEqual(await identity(page),baseline,'colors, selection and theme never alter canonical research');
   assert.equal(await page.evaluate(()=>window.__hostLog.length),requests,'selecting and changing theme never reruns or recolors the engine');
  });
 });

test('native UI: unified scan stays native; heat paints only unmarked cells without changing research state',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
   const url=page.url();await selectAxis(page,golden.term);
   assert.equal(await button(page,'כל הכלים').count(),0);
   assert.equal(await page.locator('.els29-classic-fallback.is-open').count(),0);
   await page.getByRole('button',{name:'סרוק לאורך הציר הנבחר',exact:true,includeHidden:true}).dispatchEvent('click');
   await button(page,'סמן את תורה ברצף').waitFor();await expectNative(page,url,'scan after Classic');
   await activate(page,'סגור כלי מטריצה');await revealMatrixOption(page,'מפת חום');await button(page,'מפת חום').scrollIntoViewIfNeeded();
   const initial=await identity(page),before=await pan(page);
   const marked=()=>page.locator('.els29-native-cell.is-axis,.els29-native-cell.is-finding').evaluateAll(cells=>cells.map(cell=>({index:cell.dataset.elsIndex,background:getComputedStyle(cell).backgroundColor,color:getComputedStyle(cell).color})));
   const backgrounds=()=>page.locator('.els29-native-cell:not(.is-axis):not(.is-finding)').evaluateAll(cells=>cells.map(cell=>getComputedStyle(cell).backgroundColor));
   const originalMarks=await marked(),originalBackgrounds=await backgrounds();
   await activate(page,'מפת חום');await page.waitForFunction(()=>window.__state?.ui?.heat===true);
   assert.deepEqual(await marked(),originalMarks);assert.notDeepEqual(await backgrounds(),originalBackgrounds);assert.deepEqual(await identity(page),initial);await expectStable(page,before,'heat on');
   await activate(page,'מפת חום');await page.waitForFunction(()=>window.__state?.ui?.heat===false);
   assert.deepEqual(await marked(),originalMarks);assert.deepEqual(await backgrounds(),originalBackgrounds);await expectStable(page,before,'heat off');
  },{researchProfile:false});
 });

test('native UI: fresh anonymous 2029 searches bypass legacy demo gates while canonical verification remains required',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
   const url=page.url();assert.equal(await page.evaluate(()=>localStorage.getItem('tzofen_onboarded_v1')),null);
   assert.ok((await page.locator('iframe').getAttribute('src')).includes('experience=2029'));
   for(const [index,term] of ['תורה','אליהו','דוד','משיח'].entries()){
    const oldOperation=await page.evaluate(()=>window.__operation);
    if(index===3)await page.evaluate(()=>window.__fixtureHoldVerification=true);
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill(term);await activate(page,'חפש');
    if(index===3){
     await page.waitForFunction(()=>typeof window.__fixtureReleaseVerification==='function');
     assert.equal(await page.locator('.els29-native-search').isDisabled(),true,'primary search stays disabled while verification is pending');
     await openPanel(page);
     await revealMatrixOption(page,'התאם מטריצה למסך');
     for(const label of ['סרוק לאורך הציר הנבחר','מקור הממצא הנבחר','חפש במטריצה','הגדל מטריצה','התאם מטריצה למסך'])assert.equal(await button(page,label).isDisabled(),true,label+' is disabled during main verification');
     assert.equal(await page.getByLabel('גודל חלון החיפוש',{exact:true}).isDisabled(),true);
     assert.equal(await page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).isDisabled(),true);
     assert.equal(await page.getByLabel('מרחק מרבי מהציר הראשי',{exact:true}).isDisabled(),true);
     const requests=await page.evaluate(()=>window.__hostLog.filter(message=>message.type==='native-search').length);
     await page.locator('.els29-native-search').evaluate(element=>{element.click();element.click();element.click()});
     assert.equal(await page.evaluate(()=>window.__hostLog.filter(message=>message.type==='native-search').length),requests,'disabled search ignores repeated clicks');
     await injectToolMessage(page,{...oldOperation,status:'done'});
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
     assert.equal(await page.locator('.els29-native-search').isDisabled(),true,'stale completion cannot clear the current pending search');
     await page.evaluate(()=>{window.__fixtureHoldVerification=false;window.__fixtureReleaseVerification()});
    }
    await page.waitForFunction(word=>window.__state?.term===word&&window.__state?.status==='ok'&&window.__state?.verification?.state==='MATCH',term,{timeout:60000});
    await page.waitForFunction(()=>!document.querySelector('.els29-native-search').disabled);
    await expectNative(page,url,'fresh anonymous '+term);
   }
   await activate(page,'כל התנ״ך');await page.waitForFunction(()=>window.__state?.scope==='tanakh'&&window.__state?.status==='ok');
   assert.equal(await page.evaluate(()=>window.__log.some(message=>message.type==='gate'||message.type==='onboarding-required')),false,'no local demo or scope signup gates');
   assert.equal(await page.locator('[data-fixture-subscribe-gate]').count(),0);
   assert.equal(await page.evaluate(()=>localStorage.getItem('tzofen_onboarded_v1')),null);
   await page.evaluate(()=>window.__fixtureVerificationDenied=true);
   const retained=await identity(page);
   await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('גאולה');await activate(page,'חפש');
   await page.waitForFunction(()=>window.__operation?.status==='error');
   assert.deepEqual(await identity(page),retained,'server verification denial preserves only the prior axis');
   assert.equal(await page.evaluate(()=>window.__log.some(message=>message.type==='state'&&message.term==='גאולה'&&message.axis)),false);
   await expectNative(page,url,'canonical verification denial');
  },{realHost:true,loadGolden:false,onboarded:false,tier:'anon'});
 });

test('native UI: compact findings, vowels and classic letters retain exact base letters and source indices',
  { skip: !canRun && 'Native browser tooling unavailable', timeout: 180000 }, async () => {
    await withNative({ width: 1440, height: 1000 }, async (page) => {
      await addSecondary(page, 'תורה');
      const finding = page.locator('.els29-native-finding-group').filter({ has: page.getByRole('button', { name: 'בחר ציר לסריקה: תורה', exact: true }) });
      assert.equal(await finding.count(), 1);
      for (const name of ['בחר ציר לסריקה: תורה', 'מופעים וצבע של תורה']) {
        const target = finding.getByRole('button', { name, exact: true });
        const bounds = await target.boundingBox();
        assert.ok(bounds.width >= 44 && bounds.height >= 44, `${name}: compact action retains a usable hit target`);
      }
      const disclosure = finding.getByRole('button', { name: 'מופעים וצבע של תורה', exact: true });
      assert.equal(await disclosure.getAttribute('aria-expanded'), 'false', 'extra controls start collapsed');
      const extraId = await disclosure.getAttribute('aria-controls');
      const extra = page.locator(`[id="${extraId}"]`);
      assert.equal(await extra.isVisible(), false, 'occurrence and color controls stay out of the compact row');
      const row = await finding.boundingBox();
      assert.ok(row.height < 200, 'finding uses two compact rows at rest');
      await disclosure.dispatchEvent('click');
      assert.equal(await disclosure.getAttribute('aria-expanded'), 'true');
      assert.equal(await extra.isVisible(), true, 'one disclosure reveals the occurrence and color controls');
      for(const name of ['העלה את תורה','הורד את תורה','מחק את המילה תורה וכל מופעיה']){const bounds=await finding.getByRole('button',{name,exact:true}).boundingBox();assert.ok(bounds.width>=44&&bounds.height>=44,name+' remains touch accessible inside the disclosure');}
      await disclosure.dispatchEvent('click');
      await activate(page, 'סגור כלי מטריצה');
      const url = page.url();
      const baseline = await identity(page);
      const baseCells = () => page.locator('.els29-native-cell').evaluateAll((cells) => cells.map((cell) => ({ index: cell.dataset.elsIndex, text: cell.textContent.replace(/[\u0591-\u05C7]/g, '') })));
      const original = await baseCells();
      const engineRows = await page.evaluate(() => window.__state.matrix.rows);
      // In Research a click on an axis letter opens the axis research tools (7cfc3c64a); the letter inspection is checked on
      // the source letter right next to the axis start, which every transformation below keeps in the same place.
      const mainIndex = await page.evaluate((start) => [start + 1, start - 1].find((i) => { const c = document.querySelector(`[data-els-index="${i}"]`); return c && !c.classList.contains('is-axis'); }), baseline.axis.start);
      assert.ok(Number.isInteger(mainIndex), 'a source letter beside the axis start is on the matrix');
      const showSource = async (label) => {
        // A real pointer click also checks that the transformed/vowel cell remains reachable.
        await page.locator(`[data-els-index="${mainIndex}"]`).click();
        await page.waitForFunction((index) => window.__lens?.lens === 'letter-context' && window.__lens?.index === index, mainIndex);
        assert.equal(await page.evaluate(() => window.__lens.letter), original.find((cell) => Number(cell.index) === mainIndex).text, `${label}: exact base letter source`);
        await expectNative(page, url, label);
        await activate(page, 'סגור כלי מטריצה');
      };

      await activate(page, 'ניקוד');
      await page.waitForFunction(() => window.__state?.ui?.niqqud === true && window.__state?.matrix?.niqqud?.cells?.length > 0);
      assert.ok(await page.locator('.els29-native-cell').evaluateAll((cells) => cells.some((cell) => /[\u0591-\u05C7]/.test(cell.textContent))), 'canonical Torah vowels appear on the same cells');
      assert.deepEqual(await baseCells(), original, 'vowels keep every base letter and index');
      assert.deepEqual(await page.evaluate(() => window.__state.matrix.rows), engineRows, 'vowels do not alter canonical matrix rows');
      assert.deepEqual(await identity(page), baseline);
      await showSource('vowel cell inspection');
      await activate(page, 'ניקוד');
      await page.waitForFunction(() => window.__state?.ui?.niqqud === false);
      assert.equal(await page.locator('.els29-native-cell').evaluateAll((cells) => cells.some((cell) => /[\u0591-\u05C7]/.test(cell.textContent))), false, 'vowels off restores the original text');

      for (const [label, className] of [['אותיות קלאסיות', 'is-classic-glyphs']]) {
        const originalFont = await page.locator('.els29-native-cell').first().evaluate((cell) => getComputedStyle(cell).fontFamily);
        await activate(page, label);
        assert.equal(await button(page, label).getAttribute('aria-pressed'), 'true');
        assert.equal(await page.locator(`.els29-native-matrix.${className}`).count(), 1);
        assert.deepEqual(await baseCells(), original, `${label}: unchanged letters and indices`);
        assert.deepEqual(await identity(page), baseline, `${label}: unchanged verified identity`);
        assert.notEqual(await page.locator('.els29-native-cell').first().evaluate((cell) => getComputedStyle(cell).fontFamily), originalFont, 'classic mode changes the displayed letter font');
        await showSource(`${label} cell inspection`);
        await activate(page, label);
        assert.equal(await button(page, label).getAttribute('aria-pressed'), 'false');
        assert.equal(await page.locator(`.els29-native-matrix.${className}`).count(), 0);
        assert.deepEqual(await baseCells(), original, `${label}: reversible presentation`);
      }
      await page.setViewportSize({ width: 390, height: 844 });
      for (const label of ['אותיות קלאסיות']) {
        const target = await button(page, label).boundingBox();
        assert.ok(target.width >= 44 && target.height >= 44, `${label}: mobile touch control stays usable`);
        await activate(page, label);
        assert.deepEqual(await baseCells(), original, `${label}: mobile preserves letters and indices`);
        await showSource(`mobile ${label}`);
        await activate(page, label);
      }
      await activate(page, 'ניקוד');
      await page.waitForFunction(() => window.__state?.ui?.niqqud === true);
      assert.deepEqual(await baseCells(), original, 'mobile vowels preserve base letters');
      await showSource('mobile vowel source');
      await activate(page, 'ניקוד');
      await page.waitForFunction(() => window.__state?.ui?.niqqud === false);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'presentation modes do not create mobile page overflow');
    });
  });

test('native UI: cross meetings have exact numbered navigation, real compact bounds and adaptive expansion',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:240000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
   const searchCross=async(axis,term,radius=18)=>{
    const seq=await page.evaluate(()=>window.__operation?.requestId||0);
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill(axis);
    if(!(await page.locator('.els29-native-cross-row').count()))await activate(page,'הצלבה בין צירים');
    await page.getByRole('textbox',{name:'מונח שני',exact:true}).fill(term);
    await changeRange(page,'מרחק מרבי מהציר בהצלבה',radius);await activate(page,'חפש הצלבה');
    await page.waitForFunction(n=>window.__operation?.kind==='search'&&window.__operation.requestId>n&&window.__operation.status==='done',seq,{timeout:90000});
   };
   const resize=async(size)=>{
    const seq=await page.evaluate(()=>window.__operation.requestId);
    await page.getByLabel('גודל חלון החיפוש',{exact:true}).selectOption(size);
    await page.waitForFunction(n=>window.__operation?.kind==='search'&&window.__operation.requestId>n&&window.__operation.status==='done',seq,{timeout:90000});
   };
   await searchCross('משיח טבת','ישלח מלאכו');
   const compact=await page.evaluate(()=>window.__state);
   assert.equal(compact.ui.windowSize,'small');assert.equal(compact.geometry.cw,40);assert.equal(compact.ui.ctxR,1);
   assert.equal(compact.search.zones,1);assert.equal(compact.occurrence.count,7);
   assert.equal(await button(page,'מפגש הבא').isDisabled(),true,'one meeting is not seven main-axis occurrences');
   assert.equal(await button(page,'מופע הבא').count(),0,'cross controls do not clear findings by navigating unrelated occurrences');
   assert.equal(await button(page,'פתח מפגש 1').getAttribute('aria-pressed'),'true');
   assert.equal(compact.search.results.items[0].sourceSequence,true,'literal source sequence is distinguished from a verified ELS');
   assert.equal(await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).inputValue(),'משיח טבת');
   const matrix=page.locator('.els29-native-matrix-scroll');await matrix.scrollIntoViewIfNeeded();
   await matrix.evaluate(el=>el.scrollLeft=(el.scrollWidth-el.clientWidth)/2);
   const box=await matrix.boundingBox(),before=await capture(page);
   await page.mouse.move(box.x+box.width/2,box.y+80);await page.mouse.down();
   await page.mouse.move(box.x+box.width/2+80,box.y+80,{steps:8});await page.mouse.up();
   assert.ok((await capture(page)).left<before.left-60,'real mouse drag pans horizontally');
   await matrix.focus();const left=await matrix.evaluate(el=>el.scrollLeft);await page.keyboard.press('ArrowRight');
   assert.ok((await matrix.evaluate(el=>el.scrollLeft))>left,'keyboard can pan the same matrix');
   const oldSet=compact.search.results.id;
   await resize('large');const large=await page.evaluate(()=>window.__state);
   assert.equal(large.geometry.cw,80);assert.equal(large.ui.ctxR,8);
   assert.ok(large.matrix.rows.length*large.geometry.cw>compact.matrix.rows.length*compact.geometry.cw,'larger selection changes canonical search geometry');
   assert.equal(large.search.crossA,'משיח טבת');assert.equal(large.search.crossB,'ישלח מלאכו');
   await resize('small');await searchCross('משיח טבת','ישלח מלאכו',20);
   const expanded=await page.evaluate(()=>window.__state);
   assert.equal(expanded.ui.windowRequested,'small');assert.equal(expanded.ui.windowSize,'medium');assert.equal(expanded.geometry.cw,60);
   assert.equal(await page.getByText('החלון הורחב כדי להכיל את הציר והמרחק',{exact:true}).count(),1);
   await searchCross('משיח','גאולה',18);
   const multi=await page.evaluate(()=>window.__state);
   assert.ok(multi.search.zones>1,'fixture has multiple canonical meetings');
   await activate(page,'מפגש הבא');await page.waitForFunction(()=>window.__state.search.zoneIndex===1);
   assert.equal((await page.evaluate(()=>window.__state)).axis.hitId,multi.search.results.items[1].hitId);
   assert.ok((await page.evaluate(()=>window.__state)).findings.length>0,'meeting navigation retains the secondary terms');
   await page.evaluate(setId=>document.querySelector('iframe').contentWindow.postMessage({source:'sod-host',type:'native-control',action:'meeting-select',value:{setId,index:0}},location.origin),oldSet);
   await page.waitForFunction(setId=>window.__hostLog.some(message=>message.action==='meeting-select'&&message.value?.setId===setId),oldSet);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   assert.equal((await page.evaluate(()=>window.__state)).search.zoneIndex,1,'stale result-list selection cannot open a different meeting in the current list');
   await page.locator('.els29-native-results summary').click();
   await page.getByLabel('מיון מפגשי ההצלבה',{exact:true}).selectOption('skip');
   const skips=await page.locator('.els29-native-result b').allTextContents();
   const numbers=skips.map(s=>Number(s.match(/דילוג (\d+)/)[1]));assert.deepEqual(numbers,[...numbers].sort((a,b)=>a-b));
   const visibleLabel=await page.locator('.els29-native-result').first().getAttribute('aria-label');
   const sortedIndex=Number(visibleLabel.match(/\d+/)[0])-1;
   const third=multi.search.results.items.find(item=>item.available&&item.index===sortedIndex);
   assert.ok(third);await activate(page,visibleLabel);await page.waitForFunction(index=>window.__state.search.zoneIndex===index,sortedIndex);
   assert.equal((await page.evaluate(()=>window.__state)).axis.hitId,third.hitId,'sorting retains original exact meeting identity');
   const skipFilter=page.getByLabel('דילוג מינימלי בתוצאות',{exact:true});
   // Browser focus may reveal the field after the taller search controls. Measure
   // filtering itself only after focus, so its no-pan assertion stays meaningful.
   await skipFilter.focus();const panBefore=await capture(page);
   await skipFilter.fill('999999');
   assert.equal(await page.locator('.els29-native-result').count(),0);await expectStable(page,panBefore,'local results filter');
   await page.getByLabel('דילוג מינימלי בתוצאות',{exact:true}).fill('');
   // A saved compact matrix restores its search geometry, and cannot retain the previous cross list.
   const item={term:compact.termRaw,scope:compact.scope,skip:compact.axis.skip,start:compact.axis.start,dir:1,hitId:compact.axis.hitId,words:[],searchWindow:{ctxR:1,windowColumns:40,windowSize:'small',windowRequested:'small'}};
   await page.evaluate(item=>document.querySelector('iframe').contentWindow.postMessage({source:'sod-host',type:'load-matrix',item},location.origin),item);
   await page.waitForFunction(id=>window.__state?.axis?.hitId===id&&window.__state?.search?.mode==='regular',compact.axis.hitId);
   const restored=await page.evaluate(()=>window.__state);assert.equal(restored.search.results,null);assert.equal(restored.geometry.cw,40);assert.equal(restored.ui.ctxR,1);
   await page.evaluate(item=>document.querySelector('iframe').contentWindow.postMessage({source:'sod-host',type:'load-matrix',item},location.origin),{...item,searchWindow:{ctxR:8,windowColumns:80,windowSize:'large',windowRequested:'large'}});
   await page.waitForFunction(()=>window.__state?.ui?.windowRequested==='large');
   assert.equal(await page.getByLabel('גודל חלון החיפוש',{exact:true}).inputValue(),'large','saved search size is reflected by the native control');
   await page.evaluate(item=>document.querySelector('iframe').contentWindow.postMessage({source:'sod-host',type:'load-matrix',item},location.origin),{...item,searchWindow:null});
   await page.waitForFunction(()=>window.__state?.ui?.windowRequested==='legacy');
   assert.equal((await page.evaluate(()=>window.__state)).geometry.cw,80,'older saves retain their original window');
   assert.equal(await page.getByText('מוצג החלון המקורי',{exact:true}).count(),1);
   await activate(page,'חיפוש רגיל');
   await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('תורהקדשה');await activate(page,'חפש');
   await page.waitForFunction(()=>window.__state?.term==='תורהקדשה'&&window.__operation?.status==='done');
   assert.equal((await page.evaluate(()=>window.__state)).search.mode,'regular','fresh regular search clears cross identity');
  },{realHost:true,loadGolden:false,tier:'anon'});
 });

async function reliabilityCross(page, axis, term) {
  const seq=await page.evaluate(()=>window.__operation?.requestId||0);
  await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill(axis);
  if(!(await page.locator('.els29-native-cross-row').count()))await activate(page,'הצלבה בין צירים');
  await page.getByRole('textbox',{name:'מונח שני',exact:true}).fill(term);
  // Historical exact-result goldens exercise the formerly broad search explicitly; default zero-gap is tested separately.
  await page.getByRole('slider',{name:'מרווח מרבי בין אותיות הממצא בהצלבה'}).fill('20');
  await activate(page,'חפש הצלבה');
  await page.waitForFunction(n=>window.__operation?.kind==='search'&&window.__operation.requestId>n&&window.__operation.status==='done',seq,{timeout:90000});
  return page.evaluate(()=>window.__state);
}

test('native transition: minus-two reading layout preserves exact cells and opens names cross without refresh',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
    const url=page.url();
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('בעל משבר מאים בעקירה');await activate(page,'חפש');
    await page.waitForFunction(()=>window.__state?.axis?.hitId==='2_-1_49435'&&window.__operation?.status==='done');
    const original=await identity(page);
    const cells=()=>page.locator('.els29-native-cell').evaluateAll(nodes=>nodes.map(n=>({i:Number(n.dataset.elsIndex),text:n.textContent,axis:n.classList.contains('is-axis')})));
    const originalCells=await cells();
    assert.equal(original.geometry.S,2);assert.equal(original.geometry.cw,2);
    assert.equal(originalCells.filter(c=>c.axis).reverse().map(c=>c.text).join(''),'בעלמשברמאימבעקירה');
    assert.equal(await page.locator('.els29-native-matrix.is-reading').count(),1,'short skip defaults to a broad reading layout');
    const rowWidth=()=>page.locator('.els29-native-cell').evaluateAll(nodes=>{const first=nodes[0].getBoundingClientRect();return nodes.filter(n=>Math.abs(n.getBoundingClientRect().top-first.top)<1).length;});
    assert.ok(await rowWidth()>8,'source cells actually reflow into broader rows');
    const beforeMessages=await page.evaluate(()=>window.__hostLog.filter(m=>['native-search','request-lens','native-control'].includes(m.type)).length);
    await page.getByLabel('תצוגת דילוג קטן',{exact:true}).selectOption('columns');
    assert.equal(await rowWidth(),2,'original skip columns remain available');
    assert.deepEqual(await cells(),originalCells);assert.deepEqual(await identity(page),original);
    await page.getByLabel('תצוגת דילוג קטן',{exact:true}).selectOption('reading');
    assert.equal(await page.evaluate(()=>window.__hostLog.filter(m=>['native-search','request-lens','native-control'].includes(m.type)).length),beforeMessages,'changing layout never searches or changes engine geometry');
    for(const width of [1440,390]){
      await page.setViewportSize({width,height:900});
      assert.deepEqual(await cells(),originalCells,'responsive wrapping preserves each exact source index');
      assert.ok(await rowWidth()>2);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await page.setViewportSize({width:1440,height:1000});
    // 49435 is the axis start; in Research its click opens the axis tools (7cfc3c64a). The source letter beside it is inspected.
    await page.locator('[data-els-index="49434"]').dispatchEvent('click');
    await page.waitForFunction(()=>window.__lens?.lens==='letter-context'&&window.__lens.target?.i===49434);
    assert.equal(await page.evaluate(()=>window.__lens.ok),true,'reading view uses the same exact verse inspection');
    assert.equal(await page.evaluate(()=>window.__lens.letter),originalCells.find(c=>c.i===49434).text.replace(/[\u0591-\u05C7]/g,''));
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('צוריאל');await activate(page,'הצלבה בין צירים');
    await page.getByRole('textbox',{name:'מונח שני',exact:true}).fill('פולייס');
    await page.getByRole('slider',{name:'מרווח מרבי בין אותיות הממצא בהצלבה'}).fill('20');
    assert.equal(await button(page,'חפש הצלבה').count(),1,'one submission control for the active search mode');
    assert.equal(await button(page,'חפש').count(),0);
    // Enter in the PRIMARY input must honor the open cross mode as well.
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).press('Enter');
    await page.waitForFunction(()=>window.__state?.search?.mode==='cross-simple'&&window.__operation?.status==='done');
    const names=await page.evaluate(()=>window.__state);
    assert.equal(names.axis.hitId,'14870_-1_251278');assert.equal(names.search.zones,3);
    assert.equal(names.geometry.cw,40);assert.equal(names.ui.windowSize,'small');
    assert.equal(await page.locator('.els29-native-stage h3').textContent(),'פולייס');
    assert.equal(await page.locator('.els29-native-matrix.is-reading').count(),0,'cross displays its canonical matrix geometry');
    assert.equal(await page.locator('.els29-native-matrix-status').textContent(),'מטריצה פעילה');
    assert.equal(await page.locator('.els29-native-progress').count(),0);
    assert.equal(await page.locator('.els29-native-result').count(),3);
    await activate(page,'מפגש הבא');await page.waitForFunction(()=>window.__state.axis.hitId==='17529_-1_139194');
    assert.equal(await page.locator('.els29-native-stage h3').textContent(),'פולייס');
    await expectNative(page,url,'minus-two to names cross');
  },{realHost:true,loadGolden:false,tier:'anon'});
 });

test('native transition: a failed cross labels the retained result and retry replaces it in the same tab',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('בעל משבר מאים בעקירה');await activate(page,'חפש');
    await page.waitForFunction(()=>window.__state?.axis?.hitId==='2_-1_49435'&&window.__operation?.status==='done');
    const original=await identity(page);
    await page.evaluate(()=>window.__fixtureVerificationDenied=true);
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('צוריאל');await activate(page,'הצלבה בין צירים');
    await page.getByRole('textbox',{name:'מונח שני',exact:true}).fill('פולייס');await activate(page,'חפש הצלבה');
    await page.waitForFunction(()=>window.__operation?.kind==='search'&&window.__operation.status==='error');
    assert.deepEqual(await identity(page),original,'failed verification preserves the last successful matrix');
    assert.match(await page.locator('.els29-native-matrix-status').textContent(),/הממצא הקודם.*לא הושלם/);
    assert.equal(await page.locator('.els29-native-progress').count(),0);
    await page.evaluate(()=>window.__fixtureVerificationDenied=false);
    // Enter in the secondary input follows the SAME form submission and is a real retry.
    await page.getByRole('textbox',{name:'מונח שני',exact:true}).press('Enter');
    await page.waitForFunction(()=>window.__state?.search?.mode==='cross-simple'&&window.__operation?.status==='done');
    assert.equal((await identity(page)).axis.hitId,'14870_-1_251278');
    assert.equal(await page.locator('.els29-native-matrix-status').textContent(),'מטריצה פעילה');
    assert.equal(await page.locator('.els29-native-notice').count(),0);
  },{realHost:true,loadGolden:false,tier:'anon'});
 });

test('native reliability: both user examples, reversed roles, literal source inspection and compact cross geometry',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
    const first=await reliabilityCross(page,'משיח טבת עשירי','ישלח מלאכו');
    assert.equal(first.axis.hitId,'1820_1_15170');
    assert.equal(first.geometry.cw,40);assert.equal(first.ui.ctxR,2);assert.equal(first.ui.windowSize,'small');
    const source=first.findings.find(w=>w.t==='ישלחמלאכו');
    assert.deepEqual(source.shown,[],'source is not promoted to canonical ELS');
    assert.equal(source.sourceHits[0].kind,'source-sequence');assert.equal(source.sourceHits[0].shown,true);
    assert.equal(source.sourceHits[0].hitId,'1_1_29729');
    assert.deepEqual(first.matrix.sourceMarks.map(m=>m.i),Array.from({length:9},(_,k)=>29729+k));
    assert.equal(first.matrix.sourceMarks.map(m=>letters[m.i]).join(''),'ישלחמלאכו');
    assert.equal(first.matrix.marks.filter(m=>m.type==='finding').length,0,'canonical marks remain MATCH-only');
    assert.equal(await page.locator('.els29-native-cell.is-source-text').count(),9);
    await selectAxis(page,'ישלחמלאכו');await activate(page,'מקור הממצא הנבחר');
    await page.waitForFunction(()=>window.__lens?.lens==='verse-context'&&window.__lens?.target?.kind==='source-sequence');
    assert.equal(await page.evaluate(()=>window.__lens.hitId),'1_1_29729');
    await activate(page,'סרוק לאורך הציר הנבחר');
    await page.waitForFunction(()=>window.__lens?.lens==='line-context'&&window.__lens?.target?.kind==='source-sequence');
    assert.equal(await page.evaluate(()=>window.__lens.skip),1);
    await activate(page,'מופעים וצבע של ישלחמלאכו');
    const checkbox=page.locator('.els29-native-finding-extra:visible input[type="checkbox"]').first();
    await checkbox.dispatchEvent('click');await page.waitForFunction(()=>window.__state.matrix.sourceMarks.length===0);
    await checkbox.dispatchEvent('click');await page.waitForFunction(()=>window.__state.matrix.sourceMarks.length===9);
    const reverse=await reliabilityCross(page,'ישלח מלאכו','משיח טבת עשירי');
    assert.deepEqual(reverse.search.results.items,first.search.results.items,'input order preserves the exact meeting');
    const names=await reliabilityCross(page,'צוריאל','פולייס');
    assert.equal(names.geometry.cw,40);assert.equal(names.ui.windowSize,'small');
    assert.deepEqual(names.search.results.items.filter(m=>m.sourceSequence).map(m=>m.hitId),['14870_-1_251278','17529_-1_139194']);
    assert.ok(names.search.results.items.some(m=>m.axis==='צוריאל'&&m.hitId==='1418_-1_69122'),'both axis perspectives survive merging');
    assert.ok(!names.search.results.items.some(m=>m.hitId==='23174_-1_216135'),'secondary outside Torah cannot create a meeting');
    assert.equal(names.search.coverage.truncated,true,'bounded coverage is disclosed');
    assert.ok(names.search.coverage.scanned<names.search.coverage.available);
    await activate(page,'מפגש הבא');await page.waitForFunction(()=>window.__state.search.zoneIndex===1);
    assert.equal((await page.evaluate(()=>window.__state)).axis.hitId,'17529_-1_139194');
    await selectAxis(page,'צוריאל');await radius(page,5);
    await page.waitForFunction(()=>window.__state.findings[0].sourceHits[0].withinRadius===false);
    assert.equal(await page.locator('.els29-native-cell.is-source-text').count(),0);
    await radius(page,null);await page.waitForFunction(()=>window.__state.matrix.sourceMarks.length===6);
    const otherOrder=await reliabilityCross(page,'פולייס','צוריאל');
    assert.deepEqual(otherOrder.search.results.items,names.search.results.items);
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'source findings preserve mobile bounds');
  },{realHost:true,loadGolden:false,tier:'anon'});
 });

test('native reliability: cancel aborts verification, rolls back secondary edits and rejects late progress after replacement',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
    const original=await identity(page);
    await page.evaluate(()=>window.__fixtureHoldVerification=true);
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('ישראל');await activate(page,'חפש');
    await page.waitForFunction(()=>window.__operation?.kind==='search'&&window.__operation.status==='verifying'&&window.__fixtureReleaseVerification);
    const old=await page.evaluate(()=>window.__operation);
    assert.equal(await button(page,'בטל חיפוש').count(),1);
    assert.match(await page.locator('.els29-native-progress').textContent(),/זמן הסיום עדיין לא ידוע/);
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'pending progress fits mobile');
    await activate(page,'בטל חיפוש');
    await page.waitForFunction(()=>window.__fixtureAborts>=1);
    assert.equal(await page.locator('.els29-native-progress').count(),0);
    assert.deepEqual(await identity(page),original,'cancel retains the last successful matrix');
    await page.evaluate(()=>{window.__fixtureHoldVerification=false;window.__fixtureReleaseVerification?.();});
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('תורהקדשה');await activate(page,'חפש');
    await page.waitForFunction(()=>window.__state?.term==='תורהקדשה'&&window.__operation.status==='done');
    await injectToolMessage(page,{source:'tzofen',type:'operation',kind:'search',requestId:old.requestId,status:'verifying'});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert.equal(await page.locator('.els29-native-progress').count(),0,'late progress cannot reopen loading UI');
    const after=await identity(page), aborts=await page.evaluate(()=>window.__fixtureAborts);
    await page.evaluate(()=>{window.__fixtureHoldVerification=true;window.__fixtureReleaseVerification=null;});
    await openPanel(page);await page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).fill('התורה');await activate(page,'חפש במטריצה');
    await page.waitForFunction(()=>window.__operation.kind==='findings'&&window.__operation.status==='verifying'&&window.__fixtureReleaseVerification);
    await activate(page,'בטל חיפוש משני');await page.waitForFunction(n=>window.__fixtureAborts>n,aborts);
    await page.waitForFunction(()=>window.__state.findings.length===0);
    assert.equal(await page.locator('.els29-native-progress').count(),0);
    assert.deepEqual(await identity(page),after,'secondary cancel restores the previous findings');
    await page.evaluate(()=>{window.__fixtureHoldVerification=false;window.__fixtureReleaseVerification?.();});
    const frame=page.frames().find(frame=>frame.parentFrame());
    assert.equal(await frame.locator('#searchLoad.show').count(),0,'native searches do not leave the legacy loader open');
  },{realHost:true});
 });

test('Research matrix scrolls and drags vertically as well as horizontally, and has no side +/- zoom',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:1440,height:900},async page=>{
    const rail=page.locator('.els29-native-side-rail');
    assert.equal(await rail.getByRole('button',{name:/הגדל מטריצה|הקטן מטריצה/}).count(),0,'the duplicate side zoom is removed');
    assert.equal(await page.getByRole('button',{name:'הגדל מטריצה',exact:true}).count(),1,'the zoom bar above the matrix stays');
    const box=page.locator('.els29-native-matrix-scroll');
    const measure=()=>box.evaluate(el=>({sh:el.scrollHeight,ch:el.clientHeight}));
    let sizes=await measure();
    if(sizes.sh<=sizes.ch+40){
      assert.ok(sizes.ch<=sizes.sh+1,'a fitting matrix does not get extra blank scroll area');
      const zoom=page.getByRole('button',{name:'הגדל מטריצה',exact:true});
      for(let i=0;i<3 && sizes.sh<=sizes.ch+40;i++){
        const current=await page.evaluate(()=>window.__state.ui.zoom);
        await zoom.click();
        await page.waitForFunction(old=>window.__state.ui.zoom>old,current);
        sizes=await measure();
      }
    }
    assert.ok(sizes.sh>sizes.ch+40,'the oversized matrix has vertical overflow inside its own box');
    const before=await box.evaluate(el=>el.scrollTop);
    await box.scrollIntoViewIfNeeded();
    // The fixed bottom bar (.sod29-command-island) covers the lowest part of the viewport: a press there reaches the bar, not the matrix.
    const barTop=await page.evaluate(()=>document.querySelector('.sod29-command-island')?.getBoundingClientRect().top??Infinity);
    const full=await box.boundingBox(), top=Math.max(full.y,0), bottom=Math.min(full.y+full.height,900,barTop);
    const rect={x:full.x,width:full.width,y:top,height:bottom-top};   // the visible part: pointer coordinates must be inside the viewport, above the bar
    const atBottom=before>=sizes.sh-sizes.ch-2;   // the axis may already centre the view at the bottom edge
    await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height*(atBottom?0.2:0.8));await page.mouse.down();
    await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height*(atBottom?0.8:0.2),{steps:8});await page.mouse.up();
    const after=await box.evaluate(el=>el.scrollTop);
    assert.ok(Math.abs(after-before)>20,`a vertical drag moves the matrix (scrollTop ${before} -> ${after}, max ${sizes.sh-sizes.ch})`);
  },{researchProfile:true});
 });

test('native save: private by default; publishing on my page is an explicit choice',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:150000},async()=>{
  for (const preRollout of [false, true]) await withNative({width:1440,height:1000},async page=>{
    await unsavedPrivacyAxis(page);
    await activate(page,'שמירה');
    const box=page.getByRole('checkbox',{name:'פרסם בספרייה המרכזית (פתוח לכולם)',exact:true});
    assert.equal(await box.isChecked(),false,'private is the default');
    assert.equal(await page.getByText('שמור אצלי').count(),0,'no "save on my side" concept');
    await page.evaluate(older => { window.__fixtureTier='registered'; window.__prePublicationRpc=older; },preRollout);
    await box.check();
    if(process.env.ELS_SCREENSHOT_DIR && !preRollout)await page.locator('.els29-native-save').screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,'library-consent-desktop.png')});
    await page.getByRole('textbox',{name:'מה רואים בצופן?',exact:true}).fill('ממצא שמתפרסם לציבור בבחירה מפורשת');
    await activate(page,'שמור ופרסם');
    await page.waitForFunction(()=>window.__savedRows?.length===1);
    assert.equal(await page.evaluate(()=>window.__saveCalls.at(-1).isPublic),true);
    assert.equal(await page.evaluate(()=>window.__saveCalls.at(-1).libraryConsent),'central_library_v1');
    assert.equal(await page.evaluate(()=>window.__savedRows[0].self_published),true);
    assert.equal(await page.evaluate(()=>window.__savedRows[0].status),preRollout?'draft':'published','show the actual server decision');
    const media = await page.evaluate(() => ({
      matrix: window.__savedRows[0].positions?.shapeUrl,
      mini: window.__savedRows[0].positions?.mediaVariants?.mini,
      library: window.__savedRows[0].positions?.mediaVariants?.library,
      share: window.__savedRows[0].image_url,
      uploads: window.__publicUploads,
    }));
    for (const variant of [media.matrix, media.mini, media.library]) assert.match(variant, /\.png$/);
    assert.match(media.share, /\.png$/);
    assert.equal(new Set([media.matrix, media.mini, media.library, media.share]).size, 4);
    assert.equal(media.uploads, 4);
    const asset = await page.evaluate(()=>window.__savedRows[0].positions.matrixImage);
    assert.equal(asset.status,'ready');
    assert.equal(asset.version,1);
    assert.ok(Date.parse(asset.generatedAt));
    assert.equal(asset.inline,undefined);
    assert.match(media.matrix,/c-[a-f0-9]{16}-[a-f0-9]{12}\.png$/);
    const receipt = page.locator('.els29-native-save-result');
    await receipt.waitFor();
    assert.equal(await receipt.locator('a[href^="/codes/"]').count(),preRollout?0:1);
    assert.match(await receipt.innerText(),preRollout?/בדף שלי בלבד/:/פורסם בספריית האתר/);
  },{realHost:true,tier:'registered'});
 });

test('unified research matrix places its controls left or above and shows three verified findings',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:90000},async()=>{
  for(const mobile of [false,true])await withNative({width:mobile?390:1440,height:900},async page=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(()=>{
      window.__fixtureMatrixFirst=true;window.__fixtureCompactWorkspace=true;window.__fixtureUnifiedWorkspace=true;
      window.__openSavedMatrix({id:'research-layout-fixture',title:'תורה קדשה',search_term:'תורה קדשה',scope:'torah',
        status:'published',visibility:'public',skip_distance:10065,start_index:50890,direction:'fwd',corpus_id:'0b022e8eef6f9c16',
        positions:{findings:[
          {t:'התורה',sh:['20132_-1_131400'],color:'#2f9e5a'},
          {t:'אמיתית',sh:['10066_-1_111271'],color:'#3b82d6'},
          {t:'בריתאור',sh:['2_1_60935'],color:'#e0851b'},
        ]}});
    });
    const rail=page.getByRole('group',{name:'פריסת שורות',exact:true});
    const actions=page.getByRole('group',{name:'שמירה ופרסום',exact:true});
    const save=actions.getByRole('button',{name:'שמירה',exact:true});
    const research=page.getByRole('button',{name:'פתח למחקר',exact:true});
    await page.waitForFunction(()=>window.__state?.axis?.hitId==='10065_1_50890'&&window.__state?.findings?.length===3);
    await research.scrollIntoViewIfNeeded();
    const scrollBeforeResearch=await page.evaluate(()=>scrollY);
    await research.click();
    await rail.waitFor();
    await page.getByRole('button',{name:'מסך מלא',exact:true}).waitFor();
    assert.ok(await page.evaluate(before=>scrollY<=before+240,scrollBeforeResearch),'opening research does not jump to the discovery panel');
    const restored=await page.evaluate(()=>({
      axis:window.__state.axis.hitId,
      findings:window.__state.findings.map(finding=>[finding.t,finding.hits.filter(hit=>hit.verified&&hit.shown).map(hit=>hit.hitId)]),
    }));
    assert.deepEqual(restored,{axis:'10065_1_50890',findings:[
      ['התורה',['20132_-1_131400']],['אמיתית',['10066_-1_111271']],['בריתאור',['2_1_60935']],
    ]});
    const stage=page.locator('.els29-native-stage');
    assert.equal(await stage.locator('.is-finding[data-els-index="60941"]').count(),1);
    const reading=stage.locator('.els29-axis-phrase');
    const orderedFindings=page.getByRole('group',{name:'ממצאי הצופן לפי סדר ההצגה',exact:true});
    assert.deepEqual(await reading.getByRole('button').allTextContents(),['תורה','קדשה']);
    assert.deepEqual(await orderedFindings.getByRole('button').allTextContents(),['התורה','אמיתית','בריתאור']);
    const [stageBounds, findingsBounds] = await Promise.all([stage.boundingBox(), orderedFindings.boundingBox()]);
    assert.ok(findingsBounds.y >= stageBounds.y + stageBounds.height - 1);
    const finding=orderedFindings.getByRole('button',{name:'בריתאור',exact:true});
    await finding.click();
    assert.equal(await finding.getAttribute('aria-pressed'),'true');
    assert.equal(await page.evaluate(()=>window.__state.axis.hitId),restored.axis);
    for(const width of mobile?[320,360,390,430]:[1440]){
      await page.setViewportSize({width,height:900});
      for(const theme of ['light','parchment','dark']){
        await page.evaluate(next=>window.__setThemePreset(next),theme);
        const geometry=await rail.evaluate(element=>{
          const box=element.getBoundingClientRect();
          const matrix=element.nextElementSibling.getBoundingClientRect();
          return {railRight:box.right,railTop:box.top,railBottom:box.bottom,matrixLeft:matrix.left,matrixTop:matrix.top,
            matrixBottom:matrix.bottom,overflow:document.documentElement.scrollWidth>innerWidth};
        });
        if(mobile){
          assert.ok(geometry.railBottom<=geometry.matrixTop+1,JSON.stringify({width,theme,geometry}));
          assert.ok(geometry.railBottom-geometry.railTop<=56,JSON.stringify({width,theme,geometry}));
          const rowCount=await reading.getByRole('button').evaluateAll(elements=>new Set(elements.map(element=>element.getBoundingClientRect().top)).size);
          assert.equal(rowCount,1,`${width}/${theme}`);
        }
        else {
          assert.ok(geometry.railRight<=geometry.matrixLeft+1,JSON.stringify(geometry));
          assert.ok(geometry.railTop<geometry.matrixBottom,JSON.stringify(geometry));
        }
        assert.equal(geometry.overflow,false,`${width}/${theme}`);
        assert.equal(await actions.getByRole('button').count(),1,'the cipher has one saving and publishing entry');
        const saveHeight=await save.evaluate(element=>element.getBoundingClientRect().height);
        assert.ok(saveHeight>=50,JSON.stringify({width,theme,saveHeight}));
      }
    }
    const contextControls=page.getByRole('group',{name:'כלים ליד המטריצה',exact:true});
    for(const [tool,label] of [['results','מופעי החיפוש'],['findings','ממצאים וחקירה']]){
      const control=contextControls.getByRole('button',{name:label,exact:true});
      const measurement=await control.evaluate(async element=>{
        const {elsUiAction}=await import('/src/lib/research/elsTelemetry2029.js');
        return elsUiAction({type:'click',target:element},element.closest('[data-els-native-telemetry]'));
      });
      assert.equal(measurement.region,'matrix_controls');
      assert.equal(measurement.control,tool);
      await control.click();
      await page.locator('#els29-context-panel').getByText(label,{exact:true}).waitFor();
      await page.getByRole('button',{name:'סגור כלי מטריצה',exact:true}).click();
      assert.equal(await control.evaluate(element=>element===document.activeElement),true);
    }
    if(process.env.ELS_SCREENSHOT_DIR){
      if(!mobile)await stage.locator('.els29-native-matrix-scroll').evaluate(view=>{
        const cells=Array.from(view.querySelectorAll('.is-axis,.is-finding'),element=>element.getBoundingClientRect());
        const viewport=view.getBoundingClientRect();
        view.scrollLeft+=(Math.min(...cells.map(cell=>cell.left))+Math.max(...cells.map(cell=>cell.right)))/2-(viewport.left+viewport.width/2);
      });
      await stage.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`els-research-matrix-${mobile?'mobile':'desktop'}.png`)});
    }
    const watch=page.getByRole('button',{name:'צפה בצופן',exact:true});
    await watch.click();
    const player=page.getByRole('group',{name:'מצלמה והצגת המטריצה',exact:true});
    for(const [index,term] of ['תורה','קדשה','התורה','אמיתית','בריתאור'].entries()){
      if(index) await player.getByRole('button',{name:'הבא',exact:true}).click();
      assert.equal(await player.getByRole('status').textContent(),term);
      assert.equal(await reading.or(orderedFindings).getByRole('button',{name:term,exact:true}).getAttribute('aria-pressed'),'true');
    }
  },{realHost:true,loadGolden:false,mobile,tier:'registered'});
 });

test('matrix publish requires consent and preserves the same record when publishing a saved draft',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:390,height:900},async page=>{
    await unsavedPrivacyAxis(page);
    const actions=page.getByRole('group',{name:'שמירה ופרסום',exact:true});
    assert.equal(await actions.getByRole('button').count(),1);
    const launch=actions.getByRole('button',{name:'שמור ופרסם את הצופן',exact:true});
    const panel=page.locator('#els29-context-panel .els29-native-save');
    const note=panel.getByRole('textbox',{name:'מה רואים בצופן?',exact:true});
    const consent=panel.getByRole('checkbox',{name:'פרסם בספרייה המרכזית (פתוח לכולם)',exact:true});
    const submit=panel.locator('button[type=submit]');
    await launch.click();
    await note.fill('ממצא במטריצה שנבדקה בסביבה מבודדת.');
    assert.equal(await consent.isChecked(),false);
    assert.equal(await submit.textContent(),'שמירת צופן');
    assert.equal(await page.evaluate(()=>window.__saveCalls?.length||0),0);
    await consent.check();
    assert.equal(await submit.textContent(),'שמור ופרסם');
    await page.getByRole('button',{name:'סגור כלי מטריצה',exact:true}).click();
    await launch.click();
    assert.equal(await consent.isChecked(),false);
    assert.equal(await note.inputValue(),'ממצא במטריצה שנבדקה בסביבה מבודדת.');
    await submit.click();
    const id=await page.waitForFunction(()=>window.__savedRows?.[0]?.id).then(handle=>handle.jsonValue());
    assert.equal(await page.evaluate(()=>window.__savedRows[0].visibility),'private');
    const publication=panel.getByText('פרסום הגרסה השמורה',{exact:true});
    await publication.click();
    const confirm=panel.getByRole('button',{name:'פרסם בספרייה המרכזית',exact:true});
    assert.equal(await page.evaluate(()=>window.__publishCalls?.length||0),0);
    assert.equal(await page.evaluate(()=>window.__savedRows[0].visibility),'private');
    await confirm.click();
    await page.getByRole('link',{name:'לקריאת הצופן בספרייה',exact:true}).waitFor();
    assert.match(await page.locator('.els29-native-save-result').innerText(),/פורסם בספריית האתר/);
    const state=await page.evaluate(()=>({writes:window.__saveCalls.length,rows:window.__savedRows,publications:window.__publishCalls}));
    assert.equal(state.writes,1);
    assert.equal(state.rows.length,1);
    assert.equal(state.rows[0].status,'published');
    assert.equal(state.rows[0].visibility,'public');
    assert.deepEqual(state.publications,[{id,on:true}]);
  },{realHost:true,mobile:true,tier:'registered'});
 });

test('native save: private retry, same-record update and exact restore preserve findings without legacy dialogs or public uploads',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:150000},async()=>{
  await withNative({width:390,height:844},async page=>{
    await openPanel(page);
    await page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).fill('התורה');await activate(page,'חפש במטריצה');
    await page.waitForFunction(()=>window.__state?.findings?.some(f=>f.t==='התורה'&&f.shown.length));
    await radius(page,5);
    await activate(page,'שמירה');
    await page.getByText('חלוקת הציר למילים',{exact:true}).click();
    const phrase=page.getByRole('textbox',{name:'הביטוי כפי שתרצו לקרוא אותו',exact:true});
    await phrase.fill('תורה אחרת');
    assert.equal(await phrase.getAttribute('aria-invalid'),'true');
    await phrase.fill('תורה קדשה');
    assert.equal(await phrase.getAttribute('aria-invalid'),null);
    await page.getByRole('textbox',{name:'שם הצופן',exact:true}).fill('מחקר שמור לבדיקה');
    const note='מצאתי הצטלבות מעניינת, ואחזור לבדוק את הפסוקים בהמשך.';
    await page.getByRole('textbox',{name:'מה רואים בצופן?',exact:true}).fill(note);
    await activate(page,'סריקה וממצאים');await activate(page,'שמירה');
    assert.equal(await page.getByRole('textbox',{name:'מה רואים בצופן?',exact:true}).inputValue(),note,'switching tabs preserves the unsaved explanation');
    await page.evaluate(()=>window.__saveFails=true);await activate(page,'שמירת צופן');
    await page.waitForFunction(()=>document.querySelector('.els29-native-save-result')?.textContent.includes('לא הושלמה'));
    assert.equal(await page.getByRole('textbox',{name:'מה רואים בצופן?',exact:true}).inputValue(),note);
    await page.evaluate(()=>window.__saveFails=false);await activate(page,'שמירת צופן');
    await page.waitForFunction(()=>document.querySelector('.els29-native-save-result')?.textContent.includes('הצופן נשמר'));
    if(process.env.ELS_SCREENSHOT_DIR)await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,'save-mobile.png')});
    const saved=await page.evaluate(()=>window.__savedRows[0]);
    const state=await page.evaluate(()=>window.__state);
    assert.equal(saved.start_index,state.axis.start);assert.equal(saved.direction,state.axis.direction);
    assert.equal(saved.positions.axisReading,'תורה קדשה');
    assert.equal(saved.title,'מחקר שמור לבדיקה');assert.equal(saved.description,note);
    assert.equal(saved.positions.view.findingRadius,5);
    assert.equal(saved.positions.matrixImage.status,'ready');
    assert.ok(Date.parse(saved.positions.matrixImage.generatedAt));
    assert.match(saved.positions.matrixImage.inline,/^data:image\/(webp|jpeg);base64,/);
    assert.ok(saved.positions.matrixImage.inline.length<=48000);
    assert.equal(saved.positions.shapeUrl,null);
    assert.equal(saved.image_url,null);
    assert.equal(saved.positions.findings[0].color,state.findings[0].color);
    assert.ok(saved.positions.findings[0].sh.length>0);
    assert.equal(await page.evaluate(()=>window.__saveCalls.every(call=>call.isPublic===false)),true);
    assert.equal(await page.evaluate(()=>window.__publicUploads||0),0);
    assert.equal(await page.locator('.els29-classic-fallback.is-open').count(),0);
    const frame=page.frames().find(f=>f.parentFrame());
    assert.equal(await frame.locator('.shareov').count(),0,'saving never opens the legacy description dialog');
    await page.getByRole('textbox',{name:'שם הצופן',exact:true}).fill('כותרת מעודכנת');await activate(page,'שמירת צופן');
    await page.waitForFunction(()=>window.__savedRows?.[0]?.title==='כותרת מעודכנת');
    assert.equal(await page.evaluate(()=>window.__savedRows.length),1,'repeat saving updates the same exact private record');
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('בעל משבר מאים בעקירה');await activate(page,'חפש');
    await page.waitForFunction(()=>window.__state.axis?.hitId==='2_-1_49435');
    await page.evaluate(row=>window.__openSavedMatrix(row),saved);
    await page.waitForFunction(id=>window.__state?.axis?.hitId===id&&window.__state?.findings?.[0]?.hits?.some(hit=>hit.verified),state.axis.hitId);
    const restored=await page.evaluate(()=>window.__state);
    assert.deepEqual(restored.geometry,state.geometry);
    assert.equal(restored.ui.findingRadius,5);
    assert.deepEqual(restored.findings.map(f=>({t:f.t,color:f.color,shown:f.shown})),state.findings.map(f=>({t:f.t,color:f.color,shown:f.shown})));
    assert.equal(restored.provenance.desc,note);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.evaluate(row=>window.__openSavedMatrix({...row,id:'bad-skip',skip_distance:row.skip_distance+1}),saved);
    await page.waitForFunction(()=>window.__state?.status==='empty');
    assert.equal(await page.locator('.els29-native-cell.is-axis').count(),0,'another valid skip at the same start is not the saved occurrence');
    // Explicit bad coordinates must not silently fall back to another hit of the same word.
    await page.evaluate(row=>window.__openSavedMatrix({...row,id:'bad-anchor',start_index:row.start_index+1}),saved);
    await page.waitForFunction(()=>window.__state?.status==='empty');
    assert.equal(await page.locator('.els29-native-cell.is-axis').count(),0);
    assert.match(await page.locator('.els29-native-notice').textContent(),/לשחזר/);
  },{realHost:true,mobile:true});
 });

async function privacyRecord(page, overrides = {}) {
  return page.evaluate(overrides => {
    const s=window.__state;
    const row={id:'privacy-record',slug:'privacy-record',search_term:s.term,title:s.term,scope:s.scope,
      skip_distance:s.axis.skip,direction:s.axis.direction,start_index:s.axis.start,corpus_id:s.verification.corpus_id,
      owner_user_id:'fixture-owner',visibility:'private',status:'draft',self_published:false,
      positions:{findings:[],privateMarker:'preserve'},description:'private original',...overrides};
    (window.__savedRows||=[]).push(row);return structuredClone(row);
  },overrides);
}
async function unsavedPrivacyAxis(page) {
  await page.evaluate(item=>document.querySelector('iframe').contentWindow.postMessage({source:'sod-host',type:'load-matrix',item:{...item,id:null}},location.origin),golden);
  await page.waitForFunction(()=>window.__state?.verification?.state==='MATCH'&&!window.__state?.provenance?.editId);
}

test('native fixture handshake loads its Golden once and never replays it over a user-selected axis',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:60000},async()=>{
  await withNative({width:390,height:844},async page=>{
    await unsavedPrivacyAxis(page);
    const before=await page.evaluate(id=>({
      ready:window.__log.filter(message=>message.type==='ready').length,
      goldenLoads:window.__hostLog.filter(message=>message.type==='load-matrix'&&message.item?.id===id).length,
    }),golden.id);
    const frame=page.frames().find(candidate=>candidate.parentFrame());
    await frame.evaluate(()=>parent.postMessage({source:'tzofen',type:'ready'},location.origin));
    await page.waitForFunction(count=>window.__log.filter(message=>message.type==='ready').length>count,before.ready);
    const after=await page.evaluate(id=>({
      goldenLoads:window.__hostLog.filter(message=>message.type==='load-matrix'&&message.item?.id===id).length,
      editId:window.__state?.provenance?.editId||null,
    }),golden.id);
    assert.equal(after.goldenLoads,before.goldenLoads,'a repeated ready handshake must not inject the fixture Golden again');
    assert.equal(after.editId,null,'the user-selected unsaved axis remains active');
  },{realHost:true,mobile:true});
 });
async function classicPrivacySave(page, overrides = null) {
  const before=await page.evaluate(()=>window.__hostLog.filter(m=>m.type==='saved').length);
  const frame=page.frames().find(f=>f.parentFrame());
  if(overrides===null){
    // Real Classic UI -> description dialog -> canonical engine -> real host save handler.
    if(await button(page,'כל הכלים').count())await activate(page,'כל הכלים');
    await frame.locator('.save-act').first().dispatchEvent('click');
    await frame.locator('.sh-desc').fill('בדיקת שמירה פרטית במסלול הקלאסי ללא פרסום תמונות');
    await frame.locator('.sh-save').dispatchEvent('click');
  }else{
    const payload=await page.evaluate(overrides=>{
      const s=window.__state;
      return {source:'tzofen',type:'save',term:s.term,scope:s.scope,skip:s.axis.skip,direction:s.axis.direction,start:s.axis.start,
        findings:[],desc:'changed privately',image:'data:image/png;base64,aGVsbG8=',shape:'data:image/png;base64,aGVsbG8=',...overrides};
    },overrides);
    // Adversarial target/error cases enter through the real source-checked message listener.
    await frame.evaluate(payload=>parent.postMessage(payload,location.origin),payload);
  }
  await page.waitForFunction(n=>window.__hostLog.filter(m=>m.type==='saved').length>n,before);
  return page.evaluate(()=>window.__hostLog.filter(m=>m.type==='saved').at(-1));
}

test('an opened personal cipher updates its exact saved record after findings change',
 {skip:!canRun,timeout:120000},async()=>{
 await withNative({width:390,height:844},async page=>{
  const row=await privacyRecord(page);
  await page.evaluate(value=>window.__openSavedMatrix(value),row);
  await page.waitForFunction(()=>window.__state?.provenance?.editId==='privacy-record'&&window.__state?.verification?.state==='MATCH');
  await openPanel(page);
  await page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).fill('התורה');
  await activate(page,'חפש במטריצה');
  await page.waitForFunction(()=>window.__state?.findings?.some(item=>item.t==='התורה'&&item.shown.length));
  await activate(page,'שמירה');
  assert.equal(await button(page,'עדכן ממצא').count(),1);
  assert.equal(await page.getByRole('textbox',{name:'שם הצופן',exact:true}).isDisabled(),true);
  await page.getByRole('textbox',{name:'מה רואים בצופן?',exact:true}).fill('הוספתי את התורה כממצא נוסף על הציר השמור.');
  await activate(page,'עדכן ממצא');
  await page.waitForFunction(()=>document.querySelector('.els29-native-save-result')?.textContent.includes('עודכן'));
  assert.equal(await page.evaluate(()=>window.__updateCalls.at(-1).p_id),'privacy-record');
  assert.equal(await page.evaluate(()=>window.__savedRows.length),1);
  assert.equal(await page.evaluate(()=>window.__savedRows[0].positions.findings[0].t),'התורה');
  await activate(page,'סריקה וממצאים');
  await activate(page,'מופעים וצבע של התורה');
  await activate(page,'מחק את המילה התורה וכל מופעיה');
  await page.waitForFunction(()=>window.__state?.findings?.length===0);
  await activate(page,'שמירה');
  await activate(page,'עדכן ממצא');
  await page.waitForFunction(()=>window.__savedRows[0].positions.findings.length===0);
  assert.equal(await page.evaluate(()=>window.__updateCalls.at(-1).p_id),'privacy-record');
  assert.equal(await page.evaluate(()=>window.__savedRows.length),1);
  assert.equal(await page.evaluate(()=>window.__publicUploads||0),0);
 },{realHost:true,mobile:true});
});

test('privacy F4: real Classic save of opened private row and native-to-Classic keep images private; failed update never publishes',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:390,height:844},async page=>{
    const row=await privacyRecord(page);
    await page.evaluate(row=>window.__openSavedMatrix(row),row);
    await page.waitForFunction(()=>window.__state?.provenance?.editId==='privacy-record'&&window.__state?.verification?.state==='MATCH');
    assert.equal((await classicPrivacySave(page)).ok,true);
    assert.equal(await page.evaluate(()=>window.__publicUploads||0),0);
    assert.equal(await page.evaluate(()=>window.__updateCalls.at(-1).p_id),row.id);
    assert.equal(await page.evaluate(()=>window.__savedRows[0].positions.privateMarker),'preserve');
    assert.equal(await page.evaluate(()=>window.__saveCalls?.length||0),0);
    await page.evaluate(()=>window.__updateFails=true);
    assert.equal((await classicPrivacySave(page,{})).ok,false);
    assert.equal(await page.evaluate(()=>window.__publicUploads||0),0);
    assert.equal(await page.evaluate(()=>window.__saveCalls?.length||0),0,'failed heuristic private update cannot create public copy');
    assert.equal(await page.evaluate(()=>window.__anonymousSaves||0),0);
    await page.evaluate(()=>window.__updateFails=false);
    const publicRow=await privacyRecord(page,{id:'public-target',visibility:'public',status:'published',self_published:true,positions:{publicMarker:'untouched'}});
    assert.equal((await classicPrivacySave(page,{editId:publicRow.id})).ok,false,'private context cannot be copied into a different public edit target');
    assert.deepEqual(await page.evaluate(()=>window.__savedRows.find(row=>row.id==='public-target').positions),{publicMarker:'untouched'});
    assert.equal(await page.evaluate(()=>window.__publicUploads||0),0);
    assert.equal((await classicPrivacySave(page,{term:'ציר אחר',editId:null})).ok,true,'new axis under private context stays private');
    assert.equal(await page.evaluate(()=>window.__saveCalls.at(-1).isPublic),false);
    assert.equal(await page.evaluate(()=>window.__publicUploads||0),0);
  },{realHost:true,mobile:true});
  await withNative({width:1440,height:1000},async page=>{
    await unsavedPrivacyAxis(page);
    await activate(page,'שמירה');
    await page.getByRole('textbox',{name:'מה רואים בצופן?',exact:true}).fill('מחקר פרטי שנשמר לפני המעבר לכלים הקלאסיים');
    await activate(page,'שמירת צופן');
    await page.waitForFunction(()=>window.__savedRows?.length===1);
    assert.equal(await page.evaluate(()=>window.__fixtureMatrix),null,'fresh native save has no opened matrix prop');
    assert.equal((await classicPrivacySave(page)).ok,true);
    assert.equal(await page.evaluate(()=>window.__publicUploads||0),0);
    assert.equal(await page.evaluate(()=>window.__savedRows.length),1);
    assert.equal(await page.evaluate(()=>window.__savedRows[0].visibility),'private');
    assert.equal(await page.evaluate(()=>window.__saveCalls.length),1,'Classic updates the same native private record');
  },{realHost:true});
 });

test('privacy F4: explicit private targets, missing access, lookup failures and account changes fail before public uploads',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
    const row=await privacyRecord(page);
    assert.equal((await classicPrivacySave(page,{editId:row.id})).ok,true,'private edit target resolved even without route context');
    assert.equal(await page.evaluate(()=>window.__publicUploads||0),0);
    const calls=await page.evaluate(()=>window.__updateCalls.length);
    assert.equal((await classicPrivacySave(page,{editId:'missing'})).ok,false);
    await page.evaluate(()=>window.__readFails=true);
    assert.equal((await classicPrivacySave(page,{editId:row.id})).ok,false);
    await page.evaluate(()=>{window.__readFails=false;window.__savedRows[0].visibility=null;});
    assert.equal((await classicPrivacySave(page,{editId:row.id})).ok,false,'unknown privacy fails closed');
    await page.evaluate(()=>{window.__savedRows[0].visibility='private';window.__savedRows[0].owner_user_id='another-owner';window.__fixtureTier='registered';window.__forceParentRender();});
    assert.equal((await classicPrivacySave(page,{editId:row.id})).ok,false,'foreign private target unavailable to member');
    await page.evaluate(()=>{window.__savedRows[0].owner_user_id='fixture-owner';window.__fixtureTier='anon';window.__forceParentRender();});
    assert.equal((await classicPrivacySave(page,{editId:row.id})).ok,false,'signed out private update fails');
    assert.equal(await page.evaluate(()=>window.__updateCalls.length),calls);
    assert.equal(await page.evaluate(()=>window.__publicUploads||0),0);
    assert.equal(await page.evaluate(()=>window.__saveCalls?.length||0),0);
    assert.equal(await page.evaluate(()=>window.__anonymousSaves||0),0);
    await page.evaluate(()=>{window.__fixtureTier='admin';window.__forceParentRender();window.__holdRead=true;});
    const publicRow=await privacyRecord(page,{id:'public-race',visibility:'public',status:'published',self_published:true});
    const saving=classicPrivacySave(page,{editId:publicRow.id});
    await page.waitForFunction(()=>typeof window.__releaseRead==='function');
    await page.evaluate(()=>{window.__fixtureTier='anon';window.__forceParentRender();window.__holdRead=false;window.__releaseRead();});
    assert.equal((await saving).ok,false,'account change while reading public edit target aborts before upload');
    assert.equal(await page.evaluate(()=>window.__publicUploads||0),0);
  },{realHost:true});
 });

test('privacy F4: public re-save by another member or guest retains attribution and preserves the original',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  for(const tier of ['registered','anon'])await withNative({width:1440,height:1000},async page=>{
    const row=await privacyRecord(page,{owner_user_id:'public-author',visibility:'public',status:'published',self_published:true});
    await page.evaluate(row=>{window.__allowAnonymousSave=true;window.__openSavedMatrix(row);},row);
    await page.waitForFunction(()=>window.__state?.provenance?.editId==='privacy-record'&&window.__state?.verification?.state==='MATCH');
    assert.equal((await classicPrivacySave(page,{editId:null})).ok,true);
    const payload=await page.evaluate(()=>window.__saveCalls?.at(-1)||window.__anonymousSaveCalls?.at(-1));
    assert.equal(payload.positions.variantOf,row.id);
    assert.equal(await page.evaluate(()=>window.__savedRows[0].description),'private original','public source remains unchanged');
    assert.equal(await page.evaluate(()=>window.__publicUploads),2);
    if(tier==='registered'){assert.equal(payload.isPublic,true);assert.equal(payload.libraryConsent,undefined);}
    else assert.equal(await page.evaluate(()=>window.__anonymousSaves),1);
  },{realHost:true,tier});
 });

test('privacy F4: new and existing public Classic saves retain permitted uploads and update flow',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
    await unsavedPrivacyAxis(page);
    assert.equal((await classicPrivacySave(page)).ok,true);
    assert.equal(await page.evaluate(()=>window.__publicUploads),2,'real engine card and grid upload for explicit public Classic save');
    assert.equal(await page.evaluate(()=>window.__saveCalls[0].isPublic),true);
    const row=await page.evaluate(()=>window.__savedRows[0]);
    assert.equal(row.visibility,'public');assert.equal(row.status,'published');
    await page.evaluate(row=>window.__openSavedMatrix(row),row);
    await page.waitForFunction(id=>window.__state?.provenance?.editId===id&&window.__state?.verification?.state==='MATCH',row.id);
    assert.equal((await classicPrivacySave(page,{editId:row.id})).ok,true);
    assert.equal(await page.evaluate(()=>window.__publicUploads),4);
    assert.equal(await page.evaluate(()=>window.__updateCalls.at(-1).p_id),row.id);
    assert.equal(await page.evaluate(()=>window.__savedRows.length),1);
  },{realHost:true});
 });

test('native reliability: cancellation terminates discovery and cross workers; partial progress belongs only to its request',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
    const baseline=await identity(page), frame=page.frames().find(frame=>frame.parentFrame());
    await frame.evaluate(()=>{
      const send=Worker.prototype.postMessage, stop=Worker.prototype.terminate;
      window.__fixtureHoldWorker='routed-discover';window.__fixtureHeldWorkers=0;window.__fixtureStoppedWorkers=0;window.__fixtureCrossChunks=0;
      Worker.prototype.postMessage=function(message,...rest){
        if(message.type===window.__fixtureHoldWorker){
          if(message.type!=='hitchunk'||++window.__fixtureCrossChunks>1){window.__fixtureHeldWorkers++;return;}
        }
        return send.call(this,message,...rest);
      };
      Worker.prototype.terminate=function(){window.__fixtureStoppedWorkers++;return stop.call(this);};
    });
    // Nothing is found yet (the ordered page is held too), so the button cancels and the matrix on screen stays. A stop after
    // something was found keeps it (ZURIEL 18.11.2026); that path has its own case below and in the "owner 18.11" test.
    await page.evaluate(()=>{window.__fixtureHoldOps=['page'];});
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('צוריאל');await activate(page,'כל התנ״ך');
    await frame.waitForFunction(()=>window.__fixtureHeldWorkers>0);
    await activate(page,'בטל חיפוש');await frame.waitForFunction(()=>window.__fixtureStoppedWorkers>0);
    await page.evaluate(()=>{window.__fixtureHoldOps=null;window.__fixtureReleaseHeld?.();});
    await activate(page,'מפת חום');await page.waitForFunction(()=>window.__state.ui.heat===true);
    assert.deepEqual(await identity(page),baseline);
    await frame.evaluate(()=>{window.__fixtureHoldWorker='hitchunk';window.__fixtureHeldWorkers=0;});
    await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('צוריאל');await activate(page,'הצלבה בין צירים');
    await page.getByRole('textbox',{name:'מונח שני',exact:true}).fill('פולייס');await activate(page,'חפש הצלבה');
    await page.waitForFunction(()=>window.__operation?.progress?.completed===8);
    const progress=await page.evaluate(()=>window.__operation.progress);
    assert.ok(progress.total>progress.completed);assert.equal(progress.phase,'cross');
    assert.equal(await page.getByRole('progressbar',{name:'מיקומי ציר שנבדקו'}).getAttribute('value'),'8');
    const terminated=await frame.evaluate(()=>window.__fixtureStoppedWorkers);
    const foundSoFar=await page.evaluate(()=>window.__operation.found||0),stoppedRequest=await page.evaluate(()=>window.__operation.requestId);
    if(foundSoFar>0){
      // Meetings were already found in the finished wave: the stop keeps them, ends the wave in flight and offers to continue the scan.
      await activate(page,'עצור והצג את מה שנמצא');await frame.waitForFunction(n=>window.__fixtureStoppedWorkers>n,terminated);
      await page.waitForFunction(id=>window.__operation?.requestId===id&&window.__operation.status==='done'&&window.__operation.partial===true,stoppedRequest,{timeout:60000});
      const kept=await page.evaluate(()=>window.__state);
      assert.equal(kept.search.mode,'cross-simple');assert.ok(kept.search.zones>=1&&kept.search.zones<=3);
      assert.equal(kept.search.coverage.canContinue,true,'the part of the scan that was not done can be continued');
    }else{
      await activate(page,'בטל חיפוש');await frame.waitForFunction(n=>window.__fixtureStoppedWorkers>n,terminated);
      assert.deepEqual(await identity(page),baseline,'cancelled scan never commits its pending geometry or results');
    }
    assert.equal(await page.locator('.els29-native-progress').count(),0);
    await frame.evaluate(()=>window.__fixtureHoldWorker=null);
    const complete=await reliabilityCross(page,'צוריאל','פולייס');
    assert.equal(complete.search.zones,3,'new workers complete the replacement search');
  },{realHost:true});
 });

test('native library: paginated existing records, legacy disclosure and account changes remain scoped',
  { skip: !canRun, timeout: 120000 }, async () => {
  const server = await vite.createServer({ root, configFile: false, plugins: [libraryFixturePlugin(), react()],
    define: { 'import.meta.env.VITE_ELS_UNIFIED_WORKSPACE': JSON.stringify('true') }, server: { host: '127.0.0.1', port: 0 } });
  let browser;
  try {
    await server.listen();
    browser = await pw.chromium.launch({ headless: true, executablePath });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/fixture?library=mine`);
    await page.waitForFunction(() => window.__switchLibraryUser && window.__libraryCalls?.length);
    await page.evaluate(corpus => {
      const row = (id, owner = 'owner-a', extra = {}) => ({ id, owner_user_id: owner, search_term: 'תורהקדשה', title: 'צופן '+id,
        status: 'draft', visibility: 'private', scope: 'torah', skip_distance: 10065, direction: 'fwd', start_index: 32836,
        corpus_id: corpus, positions: { findings: [{ t: 'התורה', c: '#FF3C61' }] }, description: 'הסבר על הצופן השמור',
        created_at: '2026-11-10T21:30:00Z', ...extra });
      window.__libraryRows = [
        ...Array.from({length:25},(_,i)=>row('mine-'+i)),
        row('legacy','owner-a',{start_index:null,direction:null,image_url:'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='}),
        row('other','owner-b'),
        row('public','owner-b',{status:'published',visibility:'public'}),
        row('research','owner-b',{status:'published',visibility:'public',source:'research'}),
      ];
    }, ELS_GOLDEN_CORPUS_ID);
    await button(page,'צפנים שפורסמו').click();
    const publicCards = page.locator('.els29-library-card');
    await page.waitForFunction(() => document.querySelectorAll('.els29-library-card').length === 2);
    for (const name of ['צופן public', 'צופן research']) {
      assert.equal(await publicCards.filter({ hasText: name }).count(), 1);
    }
    await button(page,'הצפנים שלי').click();
    await page.waitForFunction(()=>document.querySelectorAll('.els29-library-card').length===24);
    const ownCard = publicCards.filter({ has: page.getByRole('heading', { name: 'צופן mine-0', exact: true }) });
    assert.equal(await ownCard.locator('.cipher-card-date bdi').textContent(), '10.11.2026');
    assert.match(await ownCard.locator('.cipher-card-date [lang="he"]').textContent(), /ה׳תשפ״ז$/);
    assert.equal(await ownCard.locator('.cipher-card-art img').count(), 0, 'a private card never loads a public thumbnail');
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await ownCard.evaluate(card => card.scrollWidth <= card.clientWidth + 1), true);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await button(page,'טען צפנים נוספים').click();
    await page.waitForFunction(()=>document.querySelectorAll('.els29-library-card').length===26);
    assert.deepEqual(await page.evaluate(()=>window.__libraryCalls.filter(c=>c.eq.some(([key])=>key==='owner_user_id')).slice(-2).map(c=>c.range)),[[0,24],[24,48]]);
    assert.equal(await button(page,'טען צפנים נוספים').count(),0);
    assert.equal(await page.locator('.els29-library-card').filter({hasText:'צופן other'}).count(),0);
    await page.getByLabel('חיפוש בצפנים').fill('legacy');await button(page,'חפש בספרייה').click();
    await page.waitForFunction(()=>document.querySelectorAll('.els29-library-card').length===1);
    await page.locator('.els29-library-card a').click();
    await page.waitForFunction(()=>window.__libraryMatrix?.id==='legacy');
    const historical = page.locator('[data-fixture-matrix="legacy"]');
    assert.equal(await historical.getAttribute('data-fixture-royal'), 'true');
    assert.equal(await historical.getAttribute('data-fixture-matrix-first'), 'true');
    await page.getByText('פרטי הצופן', { exact: true }).click();
    assert.match(await page.locator('.els29-saved-record').textContent(),/אינה שחזור מדויק/);
    assert.equal(await page.evaluate(()=>window.__libraryMatrix.start_index),null,'old anchors are never synthesized by the library');
    await page.getByText('התמונה המקורית שנשמרה',{exact:true}).click();
    assert.equal(await page.locator('.els29-saved-record img').isVisible(),true);
    await button(page,'לכל הצפנים').click();
    await button(page,'הצפנים שלי').click();
    await page.waitForFunction(()=>document.querySelectorAll('.els29-library-card').length===24);
    await page.locator('.els29-library-card a').first().click();
    await page.waitForFunction(()=>window.__libraryMatrix?.id==='mine-0');
    assert.equal(await page.locator('.els29-saved-record').getByText(/אינה שחזור מדויק/).count(),0);
    assert.equal(await page.evaluate(()=>window.__libraryMatrix.positions.findings[0].t),'התורה');
    await page.evaluate(()=>window.__switchLibraryUser(null));
    await page.getByRole('heading',{name:'הצופן אינו זמין'}).waitFor();
    assert.equal(await page.locator('[data-fixture-matrix="mine-0"]').count(),0,'sign-out removes the private matrix');
    await button(page,'הצפנים שלי').click();
    await page.getByText('כדי לראות את הצפנים שלך,',{exact:false}).waitFor();
    await page.evaluate(()=>{window.__libraryHold=true;window.__switchLibraryUser('owner-a');});
    await page.waitForFunction(()=>window.__releaseLibrary);
    await page.evaluate(()=>window.__switchLibraryUser('owner-b'));
    await page.waitForFunction(()=>document.querySelectorAll('.els29-library-card').length===3);
    await page.evaluate(()=>window.__releaseLibrary());
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert.equal(await page.locator('.els29-library-card').filter({hasText:'mine-0'}).count(),0,'late old-account responses are discarded');
    await page.evaluate(()=>window.__libraryFailure=true);
    await button(page,'צפנים שפורסמו').click();
    await page.getByRole('alert').waitFor();
    await page.evaluate(()=>window.__libraryFailure=false);await button(page,'נסה שוב').click();
    await page.waitForFunction(() => document.querySelectorAll('.els29-library-card').length === 2);
    assert.equal(await publicCards.filter({ hasText: 'צופן research' }).count(), 1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'library fits mobile width');
    assert.deepEqual(errors,[]);
    if(process.env.ELS_SCREENSHOT_DIR)await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,'library-mobile.png'),fullPage:true});
  } finally {
    await browser?.close();await server.close();
  }
});

test('native presentation: verse words alternate from either entry and camera reveals admitted findings without engine changes',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
 await withNative({width:1440,height:1000},async page=>{
  await addSecondary(page,'תורה');
  const before=await identity(page);
  assert.equal(await page.getByRole('button',{name:'תצוגת עומק',exact:true}).count(),0);
  const cell=page.locator('.els29-native-cell.is-axis').first();
  const index=Number(await cell.getAttribute('data-els-index'));
  await activate(page,'הדגש פסוק במטריצה');
  await cell.dispatchEvent('click');
  await page.waitForFunction(()=>document.querySelectorAll('.is-verse-word').length>0);
  const verse=await page.evaluate(()=>window.__lens.verse);
  const expected=new Map();let pos=verse.from;
  verse.text.split(/[\s־–-]+/u).map(w=>(w.match(/[א-ת]/gu)||[]).length).filter(Boolean).forEach((count,word)=>{for(let n=0;n<count;n++)expected.set(pos++,word%2);});
  const highlighted=await page.locator('.is-verse-word').evaluateAll(cells=>cells.map(c=>({i:Number(c.dataset.elsIndex),word:Number(c.dataset.verseWord)})));
  for(const c of highlighted)assert.equal(c.word,expected.get(c.i));
  if(process.env.ELS_SCREENSHOT_DIR)await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,'verse-words-1440.png')});
  assert.ok(highlighted.some(c=>c.word===0)&&highlighted.some(c=>c.word===1));
  assert.equal(await page.locator(`[data-els-index="${index}"]`).evaluate(c=>c.classList.contains('is-axis')),true,'verse preserves primary mark');
  await activate(page,'הדגש פסוק במטריצה');assert.equal(await page.locator('.is-verse-word').count(),0);
  await activate(page,'הדגש פסוק');assert.ok(await page.locator('.is-verse-word').count()>0,'source card highlights the same verse');
  await activate(page,'הדגש פסוק במטריצה');
  await activate(page,'מקור הממצא הנבחר');
  await page.waitForFunction(()=>window.__lens?.lens==='verse-context');
  await page.locator('.els29-native-source-list button').first().dispatchEvent('click');
  assert.ok(await page.locator('.is-verse-word').count()>0,'verse list supports exact highlighting');
  await activate(page,'הדגש פסוק במטריצה');
  const commands=await page.evaluate(()=>window.__hostLog.length);
  const originalMarks=await page.locator('.els29-native-cell.is-axis,.els29-native-cell.is-finding,.els29-native-cell.is-source-text').count();
  await activate(page,'הצגה מדורגת');
  const presenter=page.getByRole('region',{name:'מצב מצלמה',exact:true});
  assert.equal(await page.locator('.els29-native-cell.is-axis,.els29-native-cell.is-finding,.els29-native-cell.is-source-text').count(),0);
  await presenter.getByRole('button',{name:'מסך מלא',exact:true}).click();
  await page.waitForFunction(()=>document.fullscreenElement?.classList.contains('els29-native-stage-column'));
  assert.ok((await page.locator('.els29-native-matrix-scroll').boundingBox()).height>200);
  assert.ok((await presenter.boundingBox()).y+(await presenter.boundingBox()).height<=1000);
  await presenter.getByRole('button',{name:'צא ממסך מלא',exact:true}).click();
  await page.waitForFunction(()=>!document.fullscreenElement);

  await presenter.getByRole('button',{name:'הבא',exact:true}).click();
  assert.ok(await page.locator('.els29-native-cell.is-axis').count()>0);
  assert.ok(await page.locator('[data-present-concealed="true"]').count()>0);
  await presenter.getByRole('button',{name:'הבא',exact:true}).click();
  assert.equal(await page.locator('[data-present-concealed="true"]').count(),0);
  assert.equal(await page.locator('.els29-native-cell.is-axis,.els29-native-cell.is-finding,.els29-native-cell.is-source-text').count(),originalMarks);
  await presenter.getByRole('button',{name:'הקודם',exact:true}).click();
  await presenter.getByRole('combobox',{name:'שניות לכל ממצא'}).selectOption('1');
  await presenter.getByRole('button',{name:'הצגה אוטומטית',exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector('[data-present-concealed="true"]'));
  assert.equal(await presenter.getByRole('button',{name:'הצגה אוטומטית',exact:true}).getAttribute('aria-pressed'),'false','auto stops at the last word');
  assert.deepEqual(await identity(page),before);
  assert.equal(await page.evaluate(()=>window.__hostLog.length),commands,'presentation never searches or mutates engine');
  await activate(page,'סיים הצגה');
  await page.setViewportSize({width:390,height:844});
  await activate(page,'הצגה מדורגת');

  await presenter.getByRole('button',{name:'מסך מלא',exact:true}).click();
  await page.waitForFunction(()=>document.fullscreenElement);
  if(process.env.ELS_SCREENSHOT_DIR)await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,'camera-390.png')});

  await presenter.getByRole('combobox',{name:'שניות לכל ממצא'}).selectOption('1');
  await presenter.getByRole('button',{name:'הצגה אוטומטית',exact:true}).dispatchEvent('click');
  await activate(page,'סיים הצגה');
  await page.waitForTimeout(1200);
  assert.equal(await presenter.count(),0);assert.equal(await page.locator('[data-present-concealed="true"]').count(),0);
  assert.equal(await page.evaluate(()=>document.fullscreenElement),null,'exit leaves the camera fullscreen');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await activate(page,'הדגש פסוק במטריצה');await cell.dispatchEvent('click');
  await page.waitForFunction(()=>document.querySelector('.is-verse-word'));
  await activate(page,'הצגה מדורגת');
  await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('משה');
  await activate(page,'חפש');
  assert.equal(await page.locator('.is-verse-word').count(),0);assert.equal(await presenter.count(),0,'new search clears presentation and its timer');
 });
});

test('native film reveals one admitted letter at a time and holds when paused',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:90000},async()=>{
  await withNative({width:390,height:850},async page=>{
    await activate(page,'סרט אות אחר אות');
    const presenter=page.getByRole('region',{name:'מצב מצלמה',exact:true});
    await presenter.getByRole('button',{name:'השהה הצגה',exact:true}).click();
    while(await presenter.getByRole('button',{name:'הקודם',exact:true}).isEnabled()){
      await presenter.getByRole('button',{name:'הקודם',exact:true}).click();
    }
    const marks=page.locator('.els29-native-cell.is-axis,.els29-native-cell.is-finding,.els29-native-cell.is-source-text');
    assert.equal(await marks.count(),0);
    await presenter.getByRole('button',{name:'הבא',exact:true}).click();
    assert.equal(await marks.count(),1);
    await page.waitForTimeout(300);
    assert.equal(await marks.count(),1);
    await presenter.getByRole('button',{name:'הבא',exact:true}).click();
    assert.equal(await marks.count(),2);
    await presenter.getByRole('button',{name:'סיים הצגה',exact:true}).click();
    assert.equal(await presenter.count(),0);
  },{mobile:true,researchProfile:false});
});

test('guided discovery inspects at most four exact occurrences, keeps raw runs advanced and fits 320px',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:240000},async()=>{
  for(const width of [320,1440])await withNative({width,height:900},async page=>{
    assert.equal(page.__elsDynamicLexiconRequests.length,0,'opening Guided does not download the language asset before explicit discovery');
    assert.equal(page.__elsGuidedSnapshotRequests.length,0,'opening Guided does not download snapshot presentation before explicit discovery');
    await page.evaluate(()=>window.__loadResearch({
      contract:'els_anchor_context_request_v1',researchCommand:true,guidedDiscovery:true,researchNonce:1,
      term:'יהוה',scope:'torah',contextTerms:[{term:'משה'},{term:'תורה'},{term:'ישראל'},{term:'אש'}],
      discoveryGoal:{primaryAxes:1,connectedSupports:2,sourceSequence:'WHEN_AVAILABLE',resultPolicy:'ONE_BEST_STRUCTURE'},
    }));
    await page.waitForFunction(()=>window.__operation?.kind==='search'&&window.__operation.status==='done',null,{timeout:90000});
    const coverage=page.locator('[data-els-guided-occurrence-coverage="v1"]');
    await coverage.waitFor({timeout:120000});
    await page.waitForFunction(()=>{
      const node=document.querySelector('[data-els-guided-occurrence-coverage="v1"]');
      return node&&(/נבדקו [1-4] מתוך/.test(node.textContent)||node.textContent.includes('הבדיקה הראשונה הושלמה')||node.textContent.includes('נמצא חיבור חזק'));
    },null,{timeout:120000});
    const requests=await page.evaluate(()=>window.__hostLog.filter(message=>message.type==='request-lens'&&message.lens==='matrix-discovery'));
    assert.ok(requests.length>=1&&requests.length<=4,'the automatic first wave stays within four occurrences');
    assert.ok(requests.every(message=>message.target.guidedOccurrenceCoverage===true&&message.target.setId&&message.target.hitId));
    assert.ok(requests.every(message=>message.target.contextTerms.includes('אש')),'short story context reaches the canonical local discovery lens');
    const reports=await page.evaluate(()=>window.__log.filter(message=>message.type==='lens'&&message.lens==='matrix-discovery'&&message.ok));
    assert.equal(page.__elsDynamicLexiconRequests.length,1,'one lazy language asset request serves every inspected occurrence');
    assert.ok(reports.length>=1&&reports.every(report=>report.languageInspection?.contract==='els_matrix_language_inspection_v1'));
    assert.ok(reports.every(report=>report.searchRule==='lazy-bounded-dynamic-lexicon'&&report.defaultLexiconLoaded===false&&report.dynamicLexiconLoaded===true));
    assert.ok(reports.every(report=>report.languageInspection.modelCallsTriggered===0&&report.languageInspection.coverage.returnedRays<=24&&report.languageInspection.coverage.maxLetters===24&&report.languageInspection.coverage.maxCandidateWindows===9216&&report.languageInspection.coverage.candidatesExamined<=9216&&report.languageInspection.coverage.maxLexiconLookups===196608&&report.languageInspection.coverage.lexiconLookups<=196608&&report.languageInspection.coverage.returnedReadings<=24&&report.languageInspection.coverage.returnedSegmentations<=24&&report.languageInspection.coverage.returnedRelations<=3&&Number(report.languageInspection.coverage.relationReplayCalls||0)<=2&&Number(report.languageInspection.canonicalReplayCalls||0)<=2));
    assert.ok(reports.every(report=>report.languageInspection.dynamicLexicon?.contract==='els_dynamic_lexicon_profile_v1'&&report.languageInspection.dynamicLexicon.entryCount>40000&&report.languageInspection.dynamicLexicon.coreEntryCount>4000&&report.languageInspection.dynamicLexicon.lazyLoaded===true&&report.languageInspection.dynamicLexicon.vocabularyScanned===false&&report.languageInspection.dynamicLexicon.modelCallsTriggered===0));
    assert.ok(reports.every(report=>report.languageInspection.dynamicLexicon.asset?.path==='els-dynamic-lexicon-v1.gz64.txt'&&report.languageInspection.dynamicLexicon.asset.loadTrigger==='VERIFIED_MATRIX_DISCOVERY'&&report.languageInspection.dynamicLexicon.asset.cachePolicy==='force-cache'&&report.languageInspection.dynamicLexicon.asset.requestCount===1));
    assert.ok(reports.every(report=>(report.languageInspection.readings||[]).every(reading=>reading.status==='UNVERIFIED_READING'&&reading.truthPromotion===false)));
    assert.ok(reports.every(report=>(report.languageInspection.relations||[]).every(relation=>['UNVERIFIED_RELATION','VERIFIED_RELATION'].includes(relation.status)&&relation.truthPromotion===false)));
    assert.ok(reports.every(report=>report.languageInspection.boundaryProfile?.contract==='torah_language_boundary_profile_v1'&&report.languageInspection.boundaryProfile.vocabularyRetained===false&&report.languageInspection.boundaryProfile.modelCallsTriggered===0));
    assert.ok(reports.every(report=>report.languageInspection.coverage.returnedBoundaries<=480&&report.languageInspection.coverage.boundaryProfileComparisons<=816));
    assert.ok(reports.every(report=>(report.languageInspection.boundaries||[]).every(boundary=>boundary.status==='UNVERIFIED_BOUNDARY'&&boundary.interpretationRequired===true&&boundary.truthPromotion===false)));
    assert.equal(await page.evaluate(()=>window.__hostLog.some(message=>message.type==='update-findings')),false,'inspection never adds findings without the explicit button');
    const guidedMatrix=page.locator('[data-els-guided-matrix="exact-v1"]');
    assert.equal(await page.locator('[data-els-guided-result-surface="results-first-v1"]').count(),1,'Guided owns a distinct results-first surface');
    assert.equal(await page.locator('.els29-native-query').isVisible(),false,'Classic search and cross controls never appear inside Guided');
    assert.equal(await guidedMatrix.isVisible(),false,'the exact matrix does not dominate the Guided result surface');
    const searchRequestCount=await page.evaluate(()=>window.__hostLog.filter(message=>message.type==='native-search').length);
    await page.getByRole('button',{name:'פתח מטריצה מדויקת',exact:true}).dispatchEvent('click');
    assert.equal(await guidedMatrix.isVisible(),true,'the matrix opens only after an explicit inspection action');
    assert.equal(await page.evaluate(()=>window.__hostLog.filter(message=>message.type==='native-search').length),searchRequestCount,'opening the matrix does not start another search');
    await page.getByRole('button',{name:'סגור מטריצה',exact:true}).dispatchEvent('click');
    assert.equal(await guidedMatrix.isVisible(),false);
    assert.ok((await coverage.innerText()).includes('מופעים מאומתים'),'exact axis count is separate from local discoveries');
    assert.equal(await coverage.getByText(/דפוסים גולמיים/).count()<=1,true,'raw patterns have one advanced disclosure only');
    assert.equal(await coverage.locator('[data-els-language-inspection="candidate-only"]').count(),1,'language candidates stay in one Advanced disclosure');
    const dynamicLexicon=coverage.locator('[data-els-dynamic-lexicon="lazy-bounded"]');
    assert.equal(await dynamicLexicon.count(),1,'the lazy broad lexicon is disclosed once under Advanced');
    const dynamicCopy=await dynamicLexicon.textContent();assert.match(dynamicCopy,/לא נסרקו/);assert.match(dynamicCopy,/בדיקות אינדקס ישירות/);assert.match(dynamicCopy,/ללא קריאת AI/);
    const boundaryPanel=coverage.locator('[data-els-language-boundaries="unverified"]');
    assert.ok(await boundaryPanel.count()<=1,'unverified boundary candidates have one Advanced section only');
    if(await boundaryPanel.count()){
      const boundaryCopy=await boundaryPanel.textContent();
      assert.match(boundaryCopy,/אינו מחזיק מילון/);assert.match(boundaryCopy,/אינו קובע שאלה מילים/);assert.match(boundaryCopy,/לא מאומת/);
    }
    const smartSnapshot=coverage.locator('[data-els-smart-matrix-snapshot="v1"]');
    assert.ok(await smartSnapshot.count()<=1,'one quiet matrix snapshot owns the verified visible findings');
    assert.ok(page.__elsGuidedSnapshotRequests.length>=1,'the snapshot presentation is loaded only after Guided has verified material');
    if(await smartSnapshot.count()){
      const cards=smartSnapshot.locator('[data-snapshot-kind]'),copy=await smartSnapshot.innerText(),count=await cards.count();
      assert.ok(count>=1&&count<=5,'the attention budget exposes at most five verified items');
      assert.ok((await cards.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-snapshot-kind')))).every(kind=>['verified-pair','verified-language-relation','verified-finding'].includes(kind)));
      assert.match(copy,/אימות קנוני/);assert.match(copy,/מספר דילוג לבדו/);assert.match(copy,/הקשר ומשמעות נשארים פרשנות לבדיקה/);
      assert.ok(await smartSnapshot.getByRole('button',{name:'פתח את מופע הציר'}).count()>=1);
      assert.equal(await page.evaluate(()=>window.__hostLog.filter(message=>message.type==='request-lens'&&message.lens==='verse-context'&&message.target?.guidedSnapshotSource===true).length),0,
        'source context stays on-demand after the snapshot appears');
      const firstCard=cards.first(),itemId=await firstCard.getAttribute('data-snapshot-item-id');
      await firstCard.getByRole('button',{name:'מקור ופסוקים',exact:true}).dispatchEvent('click');
      if(process.env.ELS_SAVE_DIAGNOSTICS){await page.waitForTimeout(600);console.error('GUIDED-SOURCE-DIAG',width,JSON.stringify(await page.evaluate(()=>({state:window.__state?.axis,requests:window.__hostLog.filter(message=>message.type==='request-lens').slice(-4).map(message=>({lens:message.lens,target:message.target})),responses:window.__log.filter(message=>message.type==='lens').slice(-4).map(message=>({lens:message.lens,ok:message.ok,target:message.target})),sourceNodes:[...document.querySelectorAll('[data-els-guided-source-context]')].map(node=>node.getAttribute('data-els-guided-source-context'))}))));}
      await page.waitForFunction(id=>window.__log.some(message=>message.type==='lens'&&message.lens==='verse-context'&&message.target?.guidedSnapshotItemId===id),itemId,{timeout:30000});
      const source=smartSnapshot.locator('[data-els-guided-source-context="ready"]');await source.waitFor({timeout:30000});
      const sourceCard=source.locator('xpath=ancestor::article[@data-snapshot-item-id][1]');
      assert.equal(await sourceCard.getAttribute('data-snapshot-item-id'),itemId,'background ranking may move but never mix the opened source item');
      assert.ok(await source.locator('.els29-smart-source-verses>article').count()<=3,'source attention stays bounded');
      assert.equal(await source.getAttribute('data-source-hit-id'),await page.evaluate(()=>window.__state.axis.hitId));
      assert.equal(await guidedMatrix.isVisible(),false,'opening canonical source does not reveal the matrix implicitly');
      if(process.env.ELS_SCREENSHOT_DIR){mkdirSync(process.env.ELS_SCREENSHOT_DIR,{recursive:true});await source.scrollIntoViewIfNeeded();await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`guided-source-context-${width}.png`),fullPage:true});}
      await source.getByRole('button',{name:'חזור לממצא המדורג',exact:true}).dispatchEvent('click');
      assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-snapshot-item-id')),itemId,'exact return restores the ranked item');
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'guided package has no horizontal page overflow');
    if(process.env.ELS_SCREENSHOT_DIR){mkdirSync(process.env.ELS_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`guided-smart-snapshot-${width}.png`),fullPage:true});}
  },{realHost:true,loadGolden:false,mobile:width===320,guided:true});
 });

test('guided golden: מקדש ירד keeps two exact axes and recognizes the general defective spelling ירושלם',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:390,height:844},async page=>{
    await page.evaluate(()=>window.__loadResearch({
      contract:'els_anchor_context_request_v1',researchCommand:true,guidedDiscovery:true,researchNonce:2,
      term:'מקדש ירד',scope:'torah',contextTerms:[],
      discoveryGoal:{primaryAxes:1,connectedSupports:2,sourceSequence:'WHEN_AVAILABLE',resultPolicy:'ONE_BEST_STRUCTURE'},
    }));
    await page.waitForFunction(()=>window.__operation?.kind==='search'&&window.__operation.status==='done',null,{timeout:90000});
    assert.equal(await page.evaluate(()=>window.__state.search.occurrences.total),2,'the exact axis count remains two');
    await page.waitForFunction(()=>window.__log?.filter(message=>message.type==='lens'&&message.lens==='matrix-discovery'&&message.ok).length===2,null,{timeout:90000});
    const reports=await page.evaluate(()=>window.__log.filter(message=>message.type==='lens'&&message.lens==='matrix-discovery'&&message.ok));
    const recognized=reports.flatMap(report=>report.items||[]).find(item=>item.term==='ירושלמ');
    assert.ok(recognized,`the general plene/defective recognizer sees the exact matrix letters; reports=${JSON.stringify(reports.map(report=>({axis:report.axis,items:report.items,raw:report.rawPatterns?.slice(0,8),failure:report.discoveryBundle?.failureCause,budget:report.budget})))}`);
    assert.ok(recognized.occurrenceCount>=2,'the recognized form repeats twice in the bounded matrix');
    assert.equal(recognized.readingLabel,'ירושלים','the fuller reading stays annotation, not replacement text');
    const packageNode=page.locator('[data-els-guided-occurrence-coverage="v1"]'),packageText=await packageNode.innerText();
    assert.match(packageText,/ירושלם/,'the recognized exact form is visible in the guided research package');
    const snapshot=packageNode.locator('[data-els-smart-matrix-snapshot="v1"]');
    assert.equal(await snapshot.count(),1,'the verified local finding is consolidated into one smart snapshot');
    assert.ok(await snapshot.locator('[data-snapshot-kind]').count()<=5);
    assert.equal(await page.evaluate(()=>window.__hostLog.filter(message=>message.type==='request-lens'&&message.lens==='verse-context'&&message.target?.guidedSnapshotSource===true).length),0,
      'Guided does not load source text before an explicit source action');
    const rankedItem=snapshot.locator('[data-snapshot-item-id]').first(),rankedItemId=await rankedItem.getAttribute('data-snapshot-item-id');
    await rankedItem.getByRole('button',{name:'מקור ופסוקים',exact:true}).dispatchEvent('click');
    if(process.env.ELS_SAVE_DIAGNOSTICS){await page.waitForTimeout(600);console.error('GUIDED-SOURCE-DIAG',JSON.stringify(await page.evaluate(()=>({state:window.__state?.axis,requests:window.__hostLog.filter(message=>message.type==='request-lens').slice(-4).map(message=>({lens:message.lens,target:message.target})),responses:window.__log.filter(message=>message.type==='lens').slice(-4).map(message=>({lens:message.lens,ok:message.ok,target:message.target})),sourceNodes:[...document.querySelectorAll('[data-els-guided-source-context]')].map(node=>node.getAttribute('data-els-guided-source-context'))}))));}
    await page.waitForFunction(id=>window.__log.some(message=>message.type==='lens'&&message.lens==='verse-context'&&message.target?.guidedSnapshotItemId===id),rankedItemId,{timeout:30000});
    const sourceContext=rankedItem.locator('[data-els-guided-source-context="ready"]');
    await sourceContext.waitFor({timeout:30000});
    const sourceRequests=await page.evaluate(()=>window.__hostLog.filter(message=>message.type==='request-lens'&&message.lens==='verse-context'&&message.target?.guidedSnapshotSource===true));
    assert.equal(sourceRequests.length,1,'one explicit action uses the existing canonical verse lens once');
    assert.equal(sourceRequests[0].target.guidedSnapshotItemId,rankedItemId);
    assert.ok(sourceRequests[0].target.resultSetId&&Number.isInteger(sourceRequests[0].target.index)&&sourceRequests[0].target.hitId&&sourceRequests[0].target.occurrenceRef);
    assert.equal(await sourceContext.getAttribute('data-source-hit-id'),await page.evaluate(()=>window.__state.axis.hitId),'source text belongs to the exact active occurrence');
    const visibleVerses=sourceContext.locator('.els29-smart-source-verses>article');
    assert.ok(await visibleVerses.count()>=1&&await visibleVerses.count()<=3,'the quiet source package shows at most three canonical verses');
    assert.match(await sourceContext.innerText(),/עדשת המקור הקנונית/);
    await sourceContext.getByRole('button',{name:'הדגש פסוק במטריצה'}).first().dispatchEvent('click');
    assert.equal(await page.locator('[data-els-guided-matrix="exact-v1"]').isVisible(),true,'verse inspection reveals the exact matrix explicitly');
    assert.ok(await page.locator('.is-verse-word').count()>0,'the package reuses the existing exact verse highlight');
    await sourceContext.getByRole('button',{name:'חזור לממצא המדורג',exact:true}).dispatchEvent('click');
    assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-snapshot-item-id')),rankedItemId,'return focuses the exact ranked item');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'source package keeps the 390px page within bounds');
  },{realHost:true,loadGolden:false,mobile:true,guided:true});
 });

test('guided three-term cross stays bounded and never promotes a partial result',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:240000},async()=>{
 for(const width of [320,1440])await withNative({width,height:900},async page=>{
   await page.evaluate(()=>window.__loadResearch({contract:'els_anchor_context_request_v1',researchCommand:true,guidedDiscovery:true,
     term:'קולומביה',axes:['קולומביה','ספינת','זזזזזז'],searchMode:'crossed_three',scope:'torah',researchNonce:901}));
   await page.waitForFunction(()=>window.__operation?.requestId&&['done','empty','error'].includes(window.__operation.status),null,{timeout:90000});
   const operation=await page.evaluate(()=>window.__operation);
   assert.equal(operation.status,'empty','a nonexistent third term cannot become a full triple');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.evaluate(()=>{window.__fixtureVerificationDenied=true;window.__loadResearch({contract:'els_anchor_context_request_v1',researchCommand:true,guidedDiscovery:true,
     term:'תורהקדשה',axes:['תורהקדשה','בחשרתע','כויזלת'],searchMode:'crossed_three',scope:'torah',researchNonce:903});});
   await page.waitForFunction(id=>window.__operation?.requestId>id&&['done','empty','error'].includes(window.__operation.status),operation.requestId,{timeout:90000});
   assert.equal(await page.evaluate(()=>window.__operation.status),'error','an unavailable verifier must not produce a result or negative claim');
 },{realHost:true,loadGolden:false,mobile:width===320,guided:true});
});

test('guided three-term cross displays only canonically replayed complete meetings',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 await withNative({width:390,height:844},async page=>{
   await page.evaluate(()=>window.__loadResearch({contract:'els_anchor_context_request_v1',researchCommand:true,guidedDiscovery:true,
     term:'תורהקדשה',axes:['תורהקדשה','בחשרתע','כויזלת'],searchMode:'crossed_three',scope:'torah',researchNonce:902}));
   await page.waitForFunction(()=>window.__operation?.requestId&&['done','empty','error'].includes(window.__operation.status),null,{timeout:120000});
   const state=await page.evaluate(()=>({operation:window.__operation,state:window.__state,requests:window.__log.filter(x=>x.type==='engine-request')}));
   assert.equal(state.operation.status,'done',JSON.stringify(state.operation));
   assert.equal(state.state.verification.state,'MATCH');
   assert.ok(state.state.search.results.items.every(item=>!item.available||item.terms.length===2));
   assert.ok(state.requests.filter(request=>request.op==='verify_batch'&&request.payload?.strategy?.policy==='GUIDED_THREE_TERM_REPLAY_V1').length>=2);
 },{realHost:true,loadGolden:false,mobile:true,guided:true});
});

test('native results: regular and crossed searches expose selectable results in Torah and Tanakh, with terminal recovery',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:240000},async()=>{
 await withNative({width:390,height:844},async page=>{
  let stale;
  for(const [scope,label] of [['torah','תורה'],['tanakh','כל התנ״ך']]){
   await activate(page,'חיפוש רגיל');
   await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('יהוה');
   const request=await page.evaluate(()=>window.__operation?.requestId||0);
   if(scope==='torah')await activate(page,'חפש');else await activate(page,label);
   await page.waitForFunction(({scope,request})=>window.__operation?.requestId>request&&window.__operation.status==='done'&&window.__state?.scope===scope,{scope,request},{timeout:90000});
   const state=await page.evaluate(()=>window.__state),results=state.search.occurrences;
   assert.equal(state.term,'יהוה');assert.equal(state.verification.state,'MATCH');assert.ok(results.total>80);
   assert.equal(results.items.length,80);assert.equal(results.total,state.verification.verified_hits);
   assert.equal(await page.locator('#els29-context-panel .els29-native-panel-head strong').innerText(),'תוצאות החיפוש');
   const list=page.locator('[aria-label="רשימת תוצאות החיפוש"]');
   await page.waitForFunction(()=>document.querySelectorAll('[aria-label="רשימת תוצאות החיפוש"] .els29-native-result').length===80);
   assert.equal(await list.isVisible(),true);assert.equal(await list.locator('.els29-native-result').count(),80);
   await page.waitForFunction(()=>{
    const bounds=document.querySelector('#els29-context-panel .els29-native-panel-head')?.getBoundingClientRect();
    return bounds?.height>0&&bounds.y>=0&&bounds.bottom<=innerHeight;
   },null,{timeout:3000});
   assert.equal(await page.getByRole('dialog').count(),0);
   assert.ok(results.items.every(item=>item.skip>=2&&item.ref&&['fwd','back'].includes(item.direction)));
   await activate(page,'מופע קודם');
   await page.waitForFunction(()=>window.__state.search.occurrences.selectedOrdinal===window.__state.search.occurrences.total);
   assert.equal(await page.evaluate(()=>window.__state.status),'ok','previous wraps across verified ELS only, never literal hits');
   await activate(page,'מופע הבא');await page.waitForFunction(()=>window.__state.search.occurrences.selectedOrdinal===1);
   await activate(page,'עמוד הבא');await page.waitForFunction(()=>window.__state.search.occurrences.page===1);
   const next=await page.evaluate(()=>window.__state.search.occurrences.items[0]);
   assert.equal(next.ordinal,81);
   await activate(page,'פתח מופע 81');await page.waitForFunction(id=>window.__state.axis.hitId===id,next.hitId);
   assert.ok((await page.locator('.els29-native-stage-column').boundingBox()).y<844,'choosing a mobile result reveals the matrix');
   const selected=await identity(page);
   if(stale){await page.locator('iframe').evaluate((frame,value)=>frame.contentWindow.postMessage({source:'sod-host',type:'native-control',action:'occurrence-select',value},location.origin),stale);await page.waitForTimeout(100);assert.deepEqual(await identity(page),selected,'stale set cannot change the active corpus/result');}
   stale={setId:results.id,index:results.items[0].index,hitId:results.items[0].hitId};
   if(process.env.ELS_SCREENSHOT_DIR){await page.locator('.els29-native-panel-wrap').scrollIntoViewIfNeeded();await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`regular-results-${scope}-390.png`)});}
   const crossed=await reliabilityCross(page,'צוריאל','פולייס');
   assert.equal(crossed.scope,scope);assert.ok(crossed.search.results.items.some(item=>item.available));
   assert.equal(crossed.search.occurrences,null);
   assert.equal(await page.locator('#els29-context-panel .els29-native-panel-head strong').innerText(),'תוצאות הצלבה');
   assert.ok(await page.locator('.els29-native-results:visible .els29-native-result').count()>0);
   const meeting=crossed.search.results.items.find(item=>item.available&&item.index!==crossed.search.zoneIndex);
   if(meeting){await activate(page,`פתח מפגש ${meeting.index+1}`);await page.waitForFunction(id=>window.__state.axis.hitId===id,meeting.hitId);}
  }
  await activate(page,'חיפוש רגיל');
  await page.evaluate(()=>window.__fixtureVerificationDenied=true);
  await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('תורה');await activate(page,'חפש');
  await page.waitForFunction(()=>window.__operation?.status==='error');
  assert.equal(await page.locator('.els29-native-results:visible .els29-native-result').count(),0,'failure never displays the previous list as a new result');
  assert.ok((await page.locator('.els29-native-results:visible').innerText()).includes('האימות'));
  await page.evaluate(()=>window.__fixtureVerificationDenied=false);
  await activate(page,'נסה שוב');await page.waitForFunction(()=>window.__operation?.status==='done');
  assert.ok(await page.locator('.els29-native-results:visible .els29-native-result').count()>0);
  await page.evaluate(()=>window.__fixtureHoldVerification=true);
  await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('משה');await activate(page,'חפש');
  await page.waitForFunction(()=>typeof window.__fixtureReleaseVerification==='function');
  await activate(page,'בטל חיפוש');
  assert.ok((await page.locator('.els29-native-results:visible').innerText()).includes('בוטל'));
  await page.evaluate(()=>{window.__fixtureHoldVerification=false;window.__fixtureReleaseVerification();});
  await page.waitForTimeout(200);
  assert.equal(await page.locator('.els29-native-results:visible .els29-native-result').count(),0);
 },{realHost:true,loadGolden:false,onboarded:false,tier:'anon',mobile:true});
});

 test('native bridge: parent research updates during a state message cannot discard the completed result',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:45000},async()=>{
 await withNative({width:390,height:844},async page=>{
  await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('יהוה');await activate(page,'חפש');
  await page.waitForFunction(()=>window.__operation?.status==='done');
  assert.ok(await page.evaluate(()=>window.__reentrantCount>0));
  assert.equal(await page.locator('.els29-native-stage-head h3').innerText(),'יהוה','native matrix receives the exact state despite synchronous parent updates');
  assert.equal(await page.locator('.els29-native-results:visible .els29-native-result').count(),80);
 },{realHost:true,loadGolden:false,reentrantRender:true});
 });

test('native form: crossing terms stay adjacent before the shared submit on mobile and desktop',
 {skip:!canRun,timeout:90000},async()=>{
 for(const width of [390,1440]) await withNative({width,height:1000},async page=>{
  const form=page.locator('#els29-query');
  await form.getByRole('button',{name:'הצלבה בין צירים',exact:true}).click();
  const first=form.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}),second=form.getByRole('textbox',{name:'מונח שני',exact:true});
  await first.fill('צוריאל');await second.fill('פולייס');
  const a=await first.boundingBox(),b=await second.boundingBox();
  assert.ok(b.y>=a.y+a.height&&b.y-(a.y+a.height)<55,'second term follows the first, with no controls between');
  assert.ok(Math.abs(a.x-b.x)<2&&Math.abs(a.width-b.width)<2,'terms share the same column');
  const submit=form.locator('button[type=submit]:visible');
  assert.equal(await submit.count(),1);
  assert.equal(await submit.textContent(),'חפש הצלבה');
  assert.ok(await submit.evaluate(button=>Boolean(document.querySelector('[data-els-native-cross] input').compareDocumentPosition(button)&Node.DOCUMENT_POSITION_FOLLOWING)));
  await form.getByRole('button',{name:'חיפוש רגיל',exact:true}).click();
  assert.equal(await first.inputValue(),'צוריאל');assert.equal(await second.count(),0);
  await form.getByRole('button',{name:'הצלבה בין צירים',exact:true}).click();
  assert.equal(await second.inputValue(),'פולייס','mode switch retains the draft');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(process.env.ELS_SCREENSHOT_DIR)await form.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`cross-form-${width}.png`)});
 });
});

test('matrix analysis submits only on explicit action and keeps successive axis identities separate',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 for(const width of [320,1440])await withNative({width,height:900},async page=>{
  assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0);
  await openFableExtension(page);
  assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0,'opening AI panel never submits');
  await page.getByRole('button',{name:'בקש מרזיאל לבדוק את המטריצה'}).click();
  const first=await page.evaluate(()=>window.__matrixSubmits[0]);
  assert.equal(first.trust.matrix,'unverified_presentation');
  const form=page.locator('#els29-query');await form.getByRole('textbox',{name:'מונח',exact:true}).fill('משיח טבת עשירי');
  await form.getByRole('button',{name:'חפש',exact:true}).click();
  await page.waitForFunction(()=>window.__operation?.status==='done',null,{timeout:90000});
  assert.equal(await page.evaluate(()=>window.__matrixSubmits.length),1,'search does not submit AI');
  await openFableExtension(page);
  await page.getByRole('button',{name:'בקש מרזיאל לבדוק את המטריצה'}).click();
  const items=await page.evaluate(()=>window.__matrixSubmits);
  assert.equal(items.length,2);assert.notEqual(items[0].axis.hitId,items[1].axis.hitId);
  assert.equal(items[1].axis.term,'משיחטבתעשירי');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 },{realHost:true,loadGolden:true,matrixAnalysis:true});
});

test('Fable has one explicit entry in Research and no standalone action in any profile',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 for(const profile of [{researchProfile:false},{researchProfile:true},{researchProfile:true,guided:true}])
  for(const width of [320,1440]) await withNative({width,height:900},async page=>{
   if(profile.guided) await page.getByRole('button',{name:'פתח מטריצה מדויקת'}).click();
   assert.equal(await page.getByRole('button',{name:/גילוי עם AI/}).count(),0);
   const extension=page.getByRole('button',{name:'הרחב עם Fable',exact:true});
   assert.equal(await page.getByRole('region',{name:'שלב 2, המשך עם Fable',exact:true}).count(),0,'the Fable card remains lazy');
   if(profile.researchProfile&&!profile.guided){
     await openFableExtension(page);
     assert.equal(await extension.count(),1);
     await page.getByRole('button',{name:'בקש מרזיאל לבדוק את המטריצה',exact:true}).waitFor();
   }else{
     assert.equal(await researchArea(page).isVisible(),false);
   }
   assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0);
   assert.equal(page.__elsDynamicLexiconRequests.length,0);
   assert.equal(page.__elsGuidedSnapshotRequests.length,0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  },{realHost:true,loadGolden:true,matrixAnalysis:true,...profile});
});

test('Research removes the redundant unified button but regular search still accepts the complete phrase',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 for(const width of [320,1440])await withNative({width,height:900},async page=>{
  const form=page.locator('#els29-query');
  await form.getByRole('button',{name:'הצלבה בין צירים',exact:true}).click();
  await form.getByRole('textbox',{name:'מונח ראשון'}).fill('משיח');
  await form.getByRole('textbox',{name:'מונח שני'}).fill('טבת');
  assert.equal(await form.getByRole('button',{name:'חפש את המילים כציר מאוחד'}).count(),0);
  assert.equal(await form.getByRole('button',{name:'כל הכלים',exact:true}).count(),0);
  await form.getByRole('button',{name:'חיפוש רגיל',exact:true}).click();
  await form.getByRole('textbox',{name:'מונח',exact:true}).fill('משיח טבת עשירי');
  await form.getByRole('button',{name:'חפש',exact:true}).click();
  await page.waitForFunction(()=>['done','empty','error'].includes(window.__operation?.status),null,{timeout:90000});
  const result=await page.evaluate(()=>({request:window.__hostLog.filter(x=>x.type==='native-search').at(-1)?.request,operation:window.__operation,state:window.__state}));
  assert.equal(result.request.kind,'regular');assert.equal(result.request.term,'משיח טבת עשירי');
  assert.equal(result.operation.status,'done',JSON.stringify(result.operation));
  assert.equal(result.state.verification.state,'MATCH');
  assert.ok(result.state.search.occurrences.items.some(item=>item.skip===1820), 'verified 1820 occurrence appears');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 },{realHost:true,loadGolden:false});
});

test('research form: optional third axis uses the existing verified triple or the original pair path',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:240000},async()=>{
 for(const width of [320,1440])await withNative({width,height:900},async page=>{
  const form=page.locator('#els29-query');
  await form.getByRole('button',{name:'הצלבה בין צירים',exact:true}).click();
  const first=form.getByRole('textbox',{name:'מונח ראשון'}), second=form.getByRole('textbox',{name:'מונח שני'}), third=form.getByRole('textbox',{name:'מונח שלישי',exact:true});
  const required=form.getByRole('checkbox',{name:'חובה למצוא גם את המונח השלישי'});
  assert.equal(await required.isChecked(),false);
  const gap=form.getByRole('slider',{name:'מרווח מרבי בין אותיות הממצא בהצלבה'});
  assert.equal(await gap.inputValue(),'0');
  await first.fill('תורהקדשה');await second.fill('בחשרתע');await third.fill('כויזלת');
  await required.check();
  const before=await page.evaluate(()=>window.__operation?.requestId||0);
  await form.getByRole('button',{name:'חפש הצלבה'}).click();
  await page.waitForFunction(id=>window.__operation?.requestId>id&&['done','empty','error'].includes(window.__operation.status),before,{timeout:120000});
  const triple=await page.evaluate(()=>({operation:window.__operation,state:window.__state,requests:window.__log.filter(x=>x.type==='engine-request')}));
  assert.equal(await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='native-search').at(-1)?.request?.kind),'cross-three');
  assert.equal(await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='native-search').at(-1)?.request?.maxLetterGap),0);
  assert.equal(triple.operation.status,'done',JSON.stringify(triple.operation));
  assert.equal(triple.state.verification.state,'MATCH');
  assert.ok(triple.state.search.results.items.every(item=>!item.available||item.terms.length===2));
  assert.ok(triple.requests.filter(request=>request.op==='verify_batch'&&request.payload?.strategy?.policy==='GUIDED_THREE_TERM_REPLAY_V1').length>=2);
  assert.equal(await first.inputValue(),'תורהקדשה');assert.equal(await second.inputValue(),'בחשרתע');assert.equal(await third.inputValue(),'כויזלת');
  assert.ok((await page.locator('[aria-label="רשימת מפגשי ההצלבה"]').innerText()).includes('תורהקדשה × בחשרתע × כויזלת'));
  assert.ok((await page.locator('[aria-label="רשימת מפגשי ההצלבה"]').innerText()).includes('זו אינה סריקה מלאה של כל הטקסט'));
  await third.clear();await gap.fill('1');await form.getByRole('button',{name:'חפש הצלבה'}).click();
  await page.waitForFunction(id=>window.__operation?.requestId>id&&['done','empty','error'].includes(window.__operation.status),triple.operation.requestId,{timeout:120000});
  assert.equal((await page.evaluate(()=>window.__operation)).status,'done');
  assert.equal(await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='native-search').at(-1)?.request?.kind),'cross');
  assert.equal(await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='native-search').at(-1)?.request?.maxLetterGap),1);
  const count=await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='native-search').length);
  await third.fill('בחשרתע');await form.getByRole('button',{name:'חפש הצלבה'}).click();
  assert.ok(await page.getByText('להצלבה משולשת נדרשים שלושה מונחים שונים, בני 2–12 אותיות כל אחד.').isVisible());
  assert.equal(await page.evaluate(()=>window.__hostLog.filter(x=>x.type==='native-search').length),count,'invalid triple never starts a search');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 },{realHost:true,loadGolden:false});
});

test('three-term research can continue the available axes after a bounded first wave',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:300000},async t=>{
 await withNative({width:320,height:900},async page=>{
  const form=page.locator('#els29-query');await form.getByRole('button',{name:'הצלבה בין צירים',exact:true}).click();
  await form.getByRole('textbox',{name:'מונח ראשון'}).fill('משיח');
  await form.getByRole('textbox',{name:'מונח שני'}).fill('טבת');
  await form.getByRole('textbox',{name:'מונח שלישי',exact:true}).fill('עשירי');
  await form.getByRole('checkbox',{name:'חובה למצוא גם את המונח השלישי'}).check();
  await form.getByRole('button',{name:'חפש הצלבה'}).click();
  await page.waitForFunction(()=>['done','empty','error'].includes(window.__operation?.status),null,{timeout:180000});
  const first=await page.evaluate(()=>window.__operation);
  assert.equal(first.status,'empty','the no-hit first wave still offers continuation');
  assert.equal(first.progress.phase,'cross-three-wave');
  assert.ok(first.progress.canContinue,JSON.stringify(first.progress));
  await page.getByRole('button',{name:'המשך לגל הבא'}).click();
  await page.waitForFunction(id=>window.__operation?.requestId>id&&['done','empty','error'].includes(window.__operation.status),first.requestId,{timeout:180000});
  const next=await page.evaluate(()=>window.__operation);
  t.diagnostic(JSON.stringify({first:first.status,second:next.status,firstScanned:first.progress.scanned,secondScanned:next.progress.scanned,available:next.progress.available}));
  assert.ok(['done','empty'].includes(next.status),JSON.stringify(next));
  assert.equal(next.progress.token,first.progress.token);
  assert.ok(next.progress.scanned>first.progress.scanned,JSON.stringify(next.progress));
  assert.equal(next.progress.available,first.progress.available);
  assert.ok((await page.locator('[aria-label="רשימת מפגשי ההצלבה"]').innerText()).includes('זו אינה סריקה מלאה של כל הטקסט'));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await form.getByRole('button',{name:'חיפוש רגיל',exact:true}).click();
  await form.getByRole('textbox',{name:'מונח',exact:true}).fill('מקדש ירד');
  await form.getByRole('button',{name:'חפש',exact:true}).click();
  await page.waitForFunction(id=>window.__operation?.requestId>id&&window.__operation.status==='done',next.requestId,{timeout:90000});
  const current=await page.evaluate(()=>window.__state.axis.hitId);
  await page.locator('iframe').evaluate((frame,token)=>frame.contentWindow.postMessage({source:'sod-host',type:'native-search',request:{kind:'cross-three-continue',token,scope:'torah'},requestId:999999},location.origin),first.progress.token);
  await page.waitForFunction(()=>window.__operation?.requestId===999999&&window.__operation.status==='error',null,{timeout:15000});
  assert.equal(await page.evaluate(()=>window.__state.axis.hitId),current,'stale continuation cannot replace the new axis');
 },{realHost:true,loadGolden:false});
});

test('research keeps the additional third-axis tool hidden while its engine contract stays verified',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 await withNative({width:320,height:900},async page=>{
  const form=page.locator('#els29-query');await form.getByRole('button',{name:'הצלבה בין צירים',exact:true}).click();
  await form.getByRole('textbox',{name:'מונח ראשון'}).fill('תורהקדשה');await form.getByRole('textbox',{name:'מונח שני'}).fill('בחשרתע');
  await form.getByRole('button',{name:'חפש הצלבה'}).click();
  await page.waitForFunction(()=>window.__operation?.status==='done',null,{timeout:90000});
  const original=await page.evaluate(()=>({id:window.__state.search.results.id,axis:window.__state.axis.hitId,count:window.__hostLog.filter(x=>x.type==='native-search').length}));
  assert.equal(await page.getByRole('region',{name:'חיפוש ציר שלישי בתוך מפגשי ההצלבה'}).count(),0);
  const request={setId:original.id,term:'כויזלת',meetingScope:'selected',meetingIndex:0,maxDistance:18,nativeSeq:999};
  await page.locator('iframe').evaluate((frame,target)=>frame.contentWindow.postMessage({source:'sod-host',type:'request-lens',lens:'cross-third-axis',target},location.origin),request);
  await page.waitForFunction(()=>window.__lens?.lens==='cross-third-axis',null,{timeout:90000});
  const result=await page.evaluate(()=>({lens:window.__lens,state:window.__state,count:window.__hostLog.filter(x=>x.type==='native-search').length}));
  assert.equal(result.lens.ok,true,JSON.stringify(result.lens));
  assert.equal(result.lens.target.setId,original.id);assert.equal(result.state.axis.hitId,original.axis);assert.equal(result.count,original.count);
  assert.ok(result.lens.items.length>0,'a known third axis is returned, not merely an empty successful response');
  assert.ok(result.lens.items.every(item=>['VERIFIED','SOURCE_EXACT'].includes(item.status)));
  await page.evaluate(()=>{window.__fixtureVerificationDenied=true;window.__lens=null;});
  await page.locator('iframe').evaluate((frame,target)=>frame.contentWindow.postMessage({source:'sod-host',type:'request-lens',lens:'cross-third-axis',target},location.origin),request);
  await page.waitForFunction(()=>window.__lens?.lens==='cross-third-axis',null,{timeout:90000});
  assert.equal((await page.evaluate(()=>window.__lens)).ok,false,'verification outage cannot be reported as no-hit or a verified third axis');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 },{realHost:true,loadGolden:false});
});

test('mobile matrix controls center the occurrence and zoom, with readable touch targets and working fit',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:90000},async()=>{
  await withNative({width:390,height:844},async page=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    const toolbar=page.getByRole('group',{name:'שליטה במטריצת ELS',exact:true});
    const occurrences=toolbar.getByRole('group',{name:'מעבר בין מופעים',exact:true});
    const zoom=toolbar.getByRole('group',{name:'זום במטריצה',exact:true});
    const minus=zoom.getByRole('button',{name:'הקטן מטריצה'}), plus=zoom.getByRole('button',{name:'הגדל מטריצה'});
    const matrix=page.locator('.els29-native-matrix-scroll');
    const cell=matrix.locator('.is-axis').first();
    for(const width of [320,360,390,430]){
      await page.setViewportSize({width,height:844});
      const [bar,occ,scale,smaller,larger]=await Promise.all([toolbar,occurrences,zoom,minus,plus].map(element=>element.boundingBox()));
      assert.ok(smaller.x<larger.x&&smaller.width>=44&&larger.width>=44&&smaller.height>=44&&larger.height>=44);
      assert.ok(occ.x>=bar.x&&scale.x>=bar.x&&occ.x+occ.width<=bar.x+bar.width&&scale.x+scale.width<=bar.x+bar.width);
      if(width>=360)assert.ok(Math.abs(occ.y-scale.y)<1,`${width}: occurrence and zoom share one row`);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    const modes=page.locator('.els29-matrix-mode-buttons');
    assert.equal(await modes.getByRole('button').count(),3);
    assert.deepEqual(await modes.locator('[data-icon-name]').evaluateAll(icons=>icons.map(icon=>icon.dataset.iconName)),['scan','layers','video']);
    assert.equal(await modes.getByRole('button').evaluateAll(nodes=>new Set(nodes.map(node=>node.getBoundingClientRect().top)).size),1);
    const fullscreen=await page.locator('.els29-native-side-rail').getByRole('button',{name:'מסך מלא',exact:true}).boundingBox();
    assert.ok(fullscreen.width>=44&&fullscreen.height>=44);
    await page.setViewportSize({width:390,height:844});
    const original=await identity(page);
    for(const research of [true,false]){
      await page.evaluate(research=>{window.__fixtureResearchProfile=research;window.__forceParentRender();},research);
      if(!await matrix.locator('.els29-native-matrix').evaluate(el=>el.classList.contains('is-fit')))
        await toolbar.getByRole('button',{name:'התאם למסך',exact:true}).tap();
      await matrix.locator('.els29-native-matrix.is-fit').waitFor();
      const before=await cell.evaluate(el=>el.getBoundingClientRect().width);
      const start=await page.evaluate(()=>window.__state.ui.zoom);
      await plus.tap();
      await page.waitForFunction(start=>window.__state.ui.zoom>start,start);
      assert.ok(await cell.evaluate(el=>el.getBoundingClientRect().width)>before,`fit plus changes cell width in ${research?'research':'classic'}`);
      await minus.tap();
      await page.waitForFunction(start=>Math.abs(window.__state.ui.zoom-start)<.02,start);
      assert.deepEqual(await identity(page),original);
    }
    if(process.env.ELS_SCREENSHOT_DIR){
      await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
      for(const theme of ['light','parchment','dark']){
        await page.evaluate(theme=>window.__setThemePreset(theme),theme);
        await page.locator('.els29-native-stage').screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`matrix-toolbar-390-${theme}.png`)});
      }
    }
  },{realHost:true,mobile:true});
});

test('matrix pinch zoom changes only presentation on mobile',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:90000},async()=>{
 for(const width of [320,390])await withNative({width,height:844},async page=>{
  const matrix=page.locator('.els29-native-matrix-scroll');await matrix.scrollIntoViewIfNeeded();
  const before=await identity(page), zoom=await page.evaluate(()=>window.__state.ui.zoom), rect=await matrix.boundingBox();
  const cdp=await page.context().newCDPSession(page);await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  const x=rect.x+rect.width/2,y=rect.y+Math.min(rect.height/2,120);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-24,y},{x:x+24,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-48,y},{x:x+48,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForFunction(z=>window.__state?.ui?.zoom>z,zoom,{timeout:15000});
  assert.deepEqual(await identity(page),before,'pinch must not alter the selected occurrence, geometry or findings');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await cdp.detach();
 },{realHost:true,mobile:true});
});

test('connected cross results expose only adjacent letters',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async(t)=>{
 for(const width of [320,1440])for(const scope of ['torah','tanakh'])await withNative({width,height:900},async page=>{
  const form=page.locator('#els29-query');await form.getByRole('button',{name:'הצלבה בין צירים',exact:true}).click();
  await form.getByRole('textbox',{name:'מונח ראשון'}).fill('צוריאל');await form.getByRole('textbox',{name:'מונח שני'}).fill('פולייס');
  await form.getByRole('button',{name:scope==='torah'?'חפש הצלבה':'כל התנ״ך'}).click();
  await page.waitForFunction(()=>['done','empty','error'].includes(window.__operation?.status),null,{timeout:90000});
  const observed=await page.evaluate(()=>({operation:window.__operation,state:window.__state}));
  t.diagnostic(JSON.stringify({width,scope,status:observed.operation.status,items:observed.state?.search?.results?.items?.length||0}));
  assert.notEqual(observed.operation.status,'error');
  if(observed.operation.status==='done'){
   for(const finding of observed.state.findings)for(const hit of finding.hits.filter(hit=>hit.shown&&hit.verified)){
    const S=observed.state.geometry.S,positions=Array.from(finding.t,(_,i)=>hit.start+hit.dir*hit.skip*i);
    assert.ok(positions.slice(1).every((p,i)=>Math.abs(Math.floor(p/S)-Math.floor(positions[i]/S))<=1&&Math.abs(p%S-positions[i]%S)<=1));
   }
  }
  await form.getByRole('slider',{name:'מרווח מרבי בין אותיות הממצא בהצלבה'}).fill('20');
  await form.getByRole('button',{name:'חפש הצלבה'}).click();
  await page.waitForFunction(id=>window.__operation?.requestId>id&&['done','empty','error'].includes(window.__operation.status),observed.operation.requestId,{timeout:90000});
  const wide=await page.evaluate(()=>({status:window.__operation.status,items:window.__state?.search?.results?.items?.length||0}));
  assert.notEqual(wide.status,'error');t.diagnostic(JSON.stringify({width,scope,gap:20,...wide}));
 },{realHost:true,loadGolden:false});
});

test('native form: a phrase and its split-and-cross action stay in one centered search bundle',
 {skip:!canRun,timeout:90000},async()=>{
 for(const width of [390,1440]) await withNative({width,height:1000},async page=>{
  const form=page.locator('#els29-query');
  const term=form.getByRole('textbox',{name:'מונח',exact:true});
  await term.fill('תורת אמת');
  const coach=form.locator('.els29-native-search-coach');
  const split=coach.getByRole('button',{name:'פצל והצלב',exact:true});
  assert.equal(await coach.evaluate(node=>node.parentElement.className),'els29-native-query-terms');
  const field=await term.boundingBox(),note=await coach.boundingBox(),outer=await form.boundingBox();
  const region=await page.locator('.sod29-content.wide').boundingBox();
  assert.ok(note.y>=field.y+field.height&&note.y-(field.y+field.height)<24,'split action follows its term without an intervening panel');
  assert.ok(Math.abs(note.x-field.x)<2&&Math.abs(note.width-field.width)<2,'term and split action share one column');
  assert.ok(Math.abs((outer.x+outer.width/2)-(region.x+region.width/2))<8,'search bundle is centered within the content area');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await split.click();
  assert.equal(await form.getByRole('textbox',{name:'מונח ראשון',exact:true}).inputValue(),'תורת');
  assert.equal(await form.getByRole('textbox',{name:'מונח שני',exact:true}).inputValue(),'אמת');
  assert.equal(await form.locator('button[type=submit]:visible').textContent(),'חפש הצלבה');
 });
});

test('Research exact probe is one-shot across repeated ready before and after verification',
 {skip:!canRun,timeout:90000},async()=>{
 await withNative({width:390,height:844},async page=>{
  await page.evaluate(()=>{
   window.__fixtureHoldVerification=true;
   window.__probeResearch({term:'תורה קדשה',scope:'torah',skip:10065,requestId:101});
  });
  await page.waitForFunction(()=>window.__fixtureHeld?.length===1);
  const frame=page.frames().find(candidate=>candidate.url().includes('tzofen.html'));
  const tiersBefore=await page.evaluate(()=>window.__hostLog.filter(message=>message.type==='tier').length);
  await frame.evaluate(()=>parent.postMessage({source:'tzofen',type:'ready'},location.origin));
  // A tier acknowledgement is the barrier: the host processed repeat readiness.
  await page.waitForFunction(before=>window.__hostLog.filter(message=>message.type==='tier').length>before,tiersBefore);
  await page.evaluate(()=>{
   window.__fixtureHoldVerification=false;
   // Release ONLY the original probe. Opening its verified matrix used to
   // cancel a second probe that the ready replay had unnecessarily started.
   window.__fixtureHeld.shift()();
  });
  await page.waitForFunction(()=>window.__state?.status==='ok'&&window.__state?.axis?.hitId==='10065_1_50890');
  const evidence=await page.evaluate(()=>({
   history:window.__probeHistory.filter(result=>result.requestId===101).map(result=>({ok:result.ok,reason:result.reason})),
   requests:window.__hostLog.filter(message=>message.type==='probe-exact-skip'&&message.request.requestId===101).length,
   cancelled:window.__log.filter(message=>message.type==='engine-cancel').length,
  }));
  assert.deepEqual(evidence.history,[{ok:true,reason:null}],JSON.stringify(evidence));
  assert.equal(evidence.requests,1,'one explicit probe, no replay on a duplicate ready');
  const before=await page.evaluate(()=>({tiers:window.__hostLog.filter(m=>m.type==='tier').length,
   probes:window.__hostLog.filter(m=>m.type==='probe-exact-skip').length,
   loads:window.__hostLog.filter(m=>m.type==='load-matrix').length}));
  await frame.evaluate(()=>parent.postMessage({source:'tzofen',type:'ready'},location.origin));
  await page.waitForFunction(n=>window.__hostLog.filter(m=>m.type==='tier').length>n,before.tiers);
  const after=await page.evaluate(()=>({probes:window.__hostLog.filter(m=>m.type==='probe-exact-skip').length,
   loads:window.__hostLog.filter(m=>m.type==='load-matrix').length}));
  assert.equal(after.probes,before.probes,'completed probes do not repeat');
  assert.equal(after.loads,before.loads,'repeat readiness must not reload the current matrix');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 },{realHost:true,loadGolden:false});
});

test('Research exact probe ignores delayed success after a newer no-hit request and allows explicit retry',
 {skip:!canRun,timeout:90000},async()=>{
 await withNative({width:320,height:844},async page=>{
  await page.evaluate(()=>{
   window.__fixtureHoldVerification=true;
   window.__probeResearch({term:'תורה קדשה',scope:'torah',skip:10065,requestId:201});
  });
  await page.waitForFunction(()=>window.__fixtureHeld?.length===1);
  await page.evaluate(()=>window.__probeResearch({term:'תורה קדשה',scope:'torah',skip:400000,requestId:202}));
  await page.waitForFunction(()=>window.__probeResult?.requestId===202);
  assert.equal(await page.evaluate(()=>window.__probeResult.ok),false);
  await page.evaluate(()=>{window.__fixtureHoldVerification=false;window.__fixtureReleaseVerification();});
  await page.waitForFunction(()=>window.__log.some(m=>m.type==='exact-skip-probe-result'&&m.requestId===201&&m.ok));
  // Real verification of the old request succeeds, but must never reach the
  // consumer for the new request or load the old axis into its empty matrix.
  assert.deepEqual(await page.evaluate(()=>window.__probeHistory.map(m=>[m.requestId,m.ok])),[[202,false]]);
  assert.equal(await page.evaluate(()=>window.__state?.status==='ok'),false);
  await page.evaluate(()=>window.__probeResearch({term:'תורה קדשה',scope:'torah',skip:400000,requestId:203}));
  await page.waitForFunction(()=>window.__probeResult?.requestId===203);
  assert.deepEqual(await page.evaluate(()=>window.__probeHistory.map(m=>[m.requestId,m.ok])),[[202,false],[203,false]]);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 },{realHost:true,loadGolden:false});
});

test('Research exact probe queued before iframe readiness survives load without duplicate work on iframe reload',
 {skip:!canRun,timeout:90000},async()=>{
 await withNative({width:1440,height:1000},async page=>{
  await page.waitForFunction(()=>window.__probeResult?.requestId===301&&window.__state?.status==='ok');
  assert.equal(await page.evaluate(()=>window.__probeResult.ok),true);
  assert.equal(await page.evaluate(()=>window.__hostLog.filter(m=>m.type==='probe-exact-skip').length),1);
  const frame=page.frames().find(candidate=>candidate.url().includes('tzofen.html'));
  const readyBefore=await page.evaluate(()=>window.__log.filter(m=>m.type==='ready').length);
  await frame.evaluate(()=>location.reload());
  await page.waitForFunction(n=>window.__log.filter(m=>m.type==='ready').length>n,readyBefore);
  await page.waitForFunction(()=>window.__hostLog.filter(m=>m.type==='load-matrix').length>=2);
  await page.waitForFunction(()=>window.__state?.status==='ok'&&window.__state?.axis?.hitId==='10065_1_50890');
  assert.equal(await page.evaluate(()=>window.__hostLog.filter(m=>m.type==='probe-exact-skip').length),1,'reload restores the exact matrix but does not repeat a completed probe');
  assert.deepEqual(await page.evaluate(()=>window.__probeHistory.map(m=>[m.requestId,m.ok])),[[301,true]]);
 },{realHost:true,loadGolden:false,initialProbe:{term:'תורה קדשה',scope:'torah',skip:10065,requestId:301}});
});

test('Research exact skip above the page ceiling loads a canonical verified axis without remounting Classic',
 {skip:!canRun,timeout:90000},async()=>{
 await withNative({width:1440,height:1000},async page=>{
  await page.evaluate(()=>window.__probeResearch({term:'תורה קדשה',scope:'torah',skip:10065,requestId:1}));
  await page.waitForFunction(()=>window.__probeResult?.requestId===1,null,{timeout:60000});
  await page.waitForFunction(()=>window.__state?.status==='ok'&&window.__state?.axis?.skip===10065,null,{timeout:60000});
  assert.equal(await page.evaluate(()=>window.__probeResult?.ok),true);
  assert.equal(await page.evaluate(()=>window.__state.axis.hitId),'10065_1_50890');
  assert.equal(await page.evaluate(()=>window.__state.verification.state),'MATCH');
  await page.evaluate(()=>window.__probeResearch({term:'תורה קדשה',scope:'torah',skip:400000,requestId:2}));
  await page.waitForFunction(()=>window.__probeResult?.requestId===2);
  assert.equal(await page.evaluate(()=>window.__probeResult.ok),false,'no-hit probe does not claim success');
  assert.equal(await page.evaluate(()=>window.__state.axis.hitId),'10065_1_50890','no-hit probe preserves the current matrix');
  await page.evaluate(()=>window.__probeResearch({term:'תורה קדשה',scope:'torah',skip:400000,requestId:3}));
  await page.waitForFunction(()=>window.__probeResult?.requestId===3);
  assert.equal(await page.evaluate(()=>window.__probeResult.ok),false,'retry of same skip remains a new failed request');
  const probeHistory=await page.evaluate(()=>window.__probeHistory.map(result=>({requestId:result.requestId,ok:result.ok})));
  assert.ok(probeHistory.filter(result=>result.requestId===1).every(result=>result.ok===true),'verified probe responses remain attached to request 1');
  assert.ok(probeHistory.filter(result=>result.requestId===2).every(result=>result.ok===false),'no-hit responses remain attached to request 2');
  assert.ok(probeHistory.filter(result=>result.requestId===3).every(result=>result.ok===false),'no-hit retry responses remain attached to request 3');
 },{realHost:true,loadGolden:false});
});

test('native folder: bounded recent cards, collapse, save refresh and library return preserve the workspace',
 {skip:!canRun,timeout:60000},async()=>{
 const server=await vite.createServer({root,configFile:false,plugins:[libraryFixturePlugin(),react()],server:{host:'127.0.0.1',port:0}});let browser;
 try{
  await server.listen();browser=await pw.chromium.launch({headless:true,executablePath});
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/fixture?mode=classic`);
  await page.waitForFunction(()=>window.__libraryEngineMounts===1);
  const folder=page.getByRole('region',{name:'תיקיית הצפנים'});
  const toggle=folder.getByRole('button',{name:/תיקיית הצפנים/});
  assert.equal(await toggle.getAttribute('aria-expanded'),'false','mobile starts with a compact folder');
  assert.equal(await page.evaluate(()=>window.__libraryCalls.length),0,'collapsed folder does not fetch');
  await page.evaluate(corpus=>{window.__libraryRows=Array.from({length:7},(_,i)=>({id:'recent-'+i,owner_user_id:'owner-a',title:'צופן שמור '+i,search_term:'תורה',scope:'torah',skip_distance:50,direction:i?'fwd':null,start_index:5,corpus_id:corpus,status:'draft',visibility:'private',created_at:'2026-10-09T12:00:00Z',positions:{findings:[]}}));},ELS_GOLDEN_CORPUS_ID);
  await toggle.click();await folder.locator('.els29-library-card').nth(3).waitFor();
  assert.equal(await folder.locator('.els29-library-card').count(),4);
  const call=await page.evaluate(()=>window.__libraryCalls.at(-1));assert.deepEqual(call.range,[0,4]);
  assert.ok(!call.columns.split(',').includes('positions'),'card fetch excludes heavy saved geometry');
  const savedDate = folder.locator('time.cipher-card-date').first();
  assert.equal(await savedDate.getAttribute('datetime'), '2026-10-09T12:00:00Z');
  assert.equal(await savedDate.locator('.cipher-card-date-label').textContent(), 'נשמר');
  assert.equal(await savedDate.locator('[lang="he"]').textContent(), 'כ״ח בתשרי ה׳תשפ״ז');
  assert.equal(await savedDate.locator('bdi[dir="ltr"]').textContent(), '09.10.2026');
  assert.equal(await folder.getByText('צופן ותיק · חיפוש מחדש',{exact:true}).isVisible(),true,'legacy restore disclosure stays visible in compact mobile cards');
  await page.getByLabel('טיוטת חיפוש').fill('צוריאל');
  await button(page,'חיפוש לדוגמה').click();await page.waitForFunction(()=>document.querySelector('.els29-recent-toggle')?.getAttribute('aria-expanded')==='false');
  await toggle.click();await folder.locator('.els29-library-card').nth(3).waitFor();
  await button(page,'לכל הצפנים').click();
  await page.getByRole('region',{name:'ספריית הצפנים'}).locator('.els29-library-card').nth(6).waitFor();
  await button(page,'חזור לחיפוש').click();
  assert.equal(await page.getByLabel('טיוטת חיפוש').inputValue(),'צוריאל');
  assert.equal(await page.evaluate(()=>window.__libraryEngineMounts),1,'library round-trip keeps the same engine');
  await page.evaluate(()=>window.__libraryRows.unshift({...window.__libraryRows[0],id:'new-save',title:'שמירה חדשה'}));
  await button(page,'שמירה לדוגמה').click();await folder.getByRole('heading',{name:'שמירה חדשה'}).waitFor();
  const modes=page.getByRole('group',{name:'מצב מטריצה',exact:true});
  const classic=modes.getByRole('button',{name:'קלאסי',exact:true});
  const research=modes.getByRole('button',{name:'מחקר',exact:true});
  assert.equal(await classic.getAttribute('aria-pressed'),'true');
  assert.equal(await classic.getByText('FREE',{exact:true}).isVisible(),true);
  for(const width of [320,1440]){
    await page.setViewportSize({width,height:900});
    assert.equal(await modes.getByRole('button').count(),2);
    assert.ok(await modes.getByRole('button').evaluateAll(nodes=>nodes.every(node=>node.getBoundingClientRect().height>=64)));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
  await research.click();
  const saved=folder.getByRole('link',{name:/צופן שמור 1/});
  assert.match(await saved.getAttribute('href'),/record=recent-1&mode=research$/);
  await saved.click();
  await page.waitForFunction(()=>document.querySelector('[data-fixture-matrix="recent-1"]'));
  assert.equal(await research.getAttribute('aria-pressed'),'true','opening a saved cipher keeps Research');
  assert.equal(await button(page,'חיפוש מתקדם').isVisible(),true);
  await page.getByRole('heading',{name:'צופן שמור 1',exact:true}).waitFor();
  await page.getByLabel('טיוטת חיפוש').fill('קולומביה');
  await button(page,'חיפוש לדוגמה').click();
  await page.waitForFunction(()=>!new URLSearchParams(location.search).has('record'));
  await page.getByRole('heading',{name:'צופן שמור 1',exact:true}).waitFor({state:'detached'});
  assert.equal(await research.getAttribute('aria-pressed'),'true');
  await page.goBack();
  await page.waitForFunction(()=>document.querySelector('[data-fixture-matrix="recent-1"]'));
  await classic.click();
  if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
  const next=folder.getByRole('link',{name:/צופן שמור 2/});
  assert.match(await next.getAttribute('href'),/record=recent-2&mode=classic$/);
  await next.click();
  await page.waitForFunction(()=>document.querySelector('[data-fixture-matrix="recent-2"]'));
  assert.equal(await classic.getAttribute('aria-pressed'),'true','opening a saved cipher keeps Classic');
  await page.evaluate(()=>window.__switchLibraryUser(null));
  await page.getByRole('heading',{name:'הצופן אינו זמין',exact:true}).waitFor();
  assert.equal(await folder.locator('.els29-library-card').count(),0,'private ciphers leave immediately on sign-out');
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();await server.close();}
});

test('historical search repairs: pending identity, saved skip, ordered continuation and finding pages',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 await withNative({width:1440,height:1000},async page=>{
  const send=message=>page.locator('iframe').evaluate((frame,message)=>frame.contentWindow.postMessage({source:'sod-host',...message},location.origin),message);
  const before=await identity(page);
  await page.evaluate(()=>window.__fixtureHoldVerification=true);
  await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('משיח');
  await activate(page,'כל התנ״ך');
  await page.waitForFunction(()=>window.__fixtureReleaseVerification&&['searching','verifying'].includes(window.__operation?.status));
  await send({type:'native-control',action:'heat-toggle'});
  await send({type:'tier',tier:'admin'});
  await page.waitForTimeout(100);
  assert.deepEqual(await identity(page),before,'pending scope never relabels the committed matrix');
  await activate(page,'בטל חיפוש');
  await page.evaluate(()=>{window.__fixtureHoldVerification=false;window.__fixtureReleaseVerification?.();});
  await page.waitForTimeout(120);
  assert.deepEqual(await identity(page),before,'cancel keeps the committed scope and axis');

  await send({type:'load-matrix',item:{term:'אחרית',scope:'torah',skip:15,words:[]}});
  await page.waitForFunction(()=>window.__state?.term==='אחרית'&&window.__state.status==='ok');
  assert.equal(await page.evaluate(()=>window.__state.axis.skip),15,'never substitute skip 12 for legacy skip 15');

  await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('משיח');await activate(page,'חפש');
  await page.waitForFunction(()=>window.__operation?.status==='done'&&window.__state?.term==='משיח');
  const first=await page.evaluate(()=>window.__state.search.occurrences);
  assert.equal(first.ordered.completeThrough,50);
  assert.equal(first.items.filter(h=>h.skip===2).length,31,'every skip-2 occurrence is exposed, not only the sampled two');
  const axis=await identity(page);
  await activate(page,'המשך סריקה בדילוגים 51–100');
  await page.waitForFunction(()=>window.__operation?.status==='done'&&window.__state.search.occurrences.ordered.completeThrough===100);
  const continued=await identity(page);assert.deepEqual([continued.axis,continued.scope,continued.geometry],[axis.axis,axis.scope,axis.geometry],'continuation preserves the selected occurrence');

  await send({type:'load-matrix',item:{term:'תורה',scope:'torah',skip:50,start:5,dir:1,words:['משה']}});
  await page.waitForFunction(()=>window.__state?.axis?.hitId==='50_1_5'&&window.__state.findings[0]?.hits.some(h=>h.verified));
  await openPanel(page);
  await activate(page,'מופעים וצבע של משה');
  const old=await page.evaluate(()=>window.__state.findings[0]);
  assert.ok(old.total>40&&old.pageTotal>1,'late findings stay in the full retained set');
  await activate(page,'מופעים נוספים');
  await page.waitForFunction(()=>window.__state.findings[0].page===1);
  const second=await page.evaluate(()=>window.__state.findings[0]);
  assert.ok(second.hits.some(h=>h.candidateIndex>=40));
  const pick=second.hits.find(h=>!h.selectedOnly&&!h.selected);
  await send({type:'native-finding-control',term:'משה',action:'toggle-hit',axisHitId:'50_1_5',candidateIndex:pick.candidateIndex,revision:pick.revision});
  await page.waitForFunction(index=>window.__state.findings[0].hits.some(h=>h.candidateIndex===index&&h.verified&&h.shown),pick.candidateIndex);

  await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('צוריאל פולייס');
  await activate(page,'פצל והצלב');
  assert.equal(await page.getByRole('textbox',{name:'מונח ראשון',exact:true}).inputValue(),'צוריאל');
  assert.equal(await page.getByRole('textbox',{name:'מונח שני',exact:true}).inputValue(),'פולייס');
 },{realHost:true});
});

test('historical cross repairs: every found meeting is pageable and continuation advances the unscanned tail',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 await withNative({width:390,height:844},async page=>{
  const first=await reliabilityCross(page,'ישראל','משה');
  assert.ok(first.search.results.items.length>24,'no top-24 deletion');
  const list=page.locator('[aria-label="רשימת מפגשי ההצלבה"]');
  assert.ok(await list.locator('.els29-native-result').count()<=40,'DOM remains bounded');
  if(first.search.results.items.length>40){await activate(page,'מפגשים נוספים');assert.equal(await button(page,'פתח מפגש 41').count(),1);}
  const oldKeys=first.search.results.items.filter(x=>x.available).map(x=>`${x.axis}:${x.hitId}`);
  await activate(page,'המשך סריקת צירים');
  await page.waitForFunction(scanned=>window.__operation?.status==='done'&&window.__state.search.coverage.scanned>scanned,first.search.coverage.scanned,{timeout:90000});
  const next=await page.evaluate(()=>window.__state);
  assert.equal(next.search.coverage.scanned,Math.min(first.search.coverage.scanned+300,first.search.coverage.available));
  assert.equal(next.axis.hitId,first.axis.hitId,'continuation does not switch the selected matrix');
  const keys=new Set(next.search.results.items.filter(x=>x.available).map(x=>`${x.axis}:${x.hitId}`));
  assert.ok(oldKeys.every(key=>keys.has(key)),'new wave retains every previously found meeting');
  assert.ok(await list.locator('.els29-native-result').count()<=40);
 },{realHost:true,loadGolden:false});
});

test('design integration: royal controls preserve matrix identity and stable touch targets in all presets and widths',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:240000},async()=>{
  for(const width of [320,390,1440]) await withNative({width,height:1000},async page=>{
   const baseline=await identity(page);
   const dock=page.locator('.sod29-command-island');
   await page.waitForFunction(()=>document.querySelector('.sod29-command-island')?.dataset.commandMode==='tool');
   for(const preset of ['light','parchment','dark']){
    await page.evaluate(preset=>window.__setThemePreset(preset),preset);
    await page.locator('#els29-query input').first().focus();
    const submit=page.locator('.els29-native-search');
    const primary=await submit.evaluate(el=>({background:getComputedStyle(el).backgroundImage,color:getComputedStyle(el).color,font:getComputedStyle(el).fontFamily}));
    // The primary action role is royal blue in every preset (Design V2 section 4); Night keeps the approved
    // warm black-brown surfaces and Crown gold as identity atmosphere, not as the action color.
    // Interaction tests below still enforce the same matrix identity and touch geometry in all presets.
    // Night primary is the stronger royal of Design V2 section 14.9 (ZURIEL 19.11.2026); Day and Parchment keep #315DD5.
    assert.match(primary.background,preset==='dark'?/58, 107, 238/:/49, 93, 213/,`${preset}: shared primary palette`);
    assert.equal(primary.color,'rgb(255, 255, 255)');
    assert.match(primary.font,/Rubik/);
    assert.ok(await page.locator('[data-palette-probe]').evaluate(el=>{const p=JSON.parse(el.dataset.paletteProbe),root=getComputedStyle(el.closest('.sod29-root'));return p.accent===root.getPropertyValue('--s29-accent').trim()&&p.panel===root.getPropertyValue('--s29-panel').trim();}),'frame children inherit the same preset/environment palette as its CSS');
    const mode=page.locator('.els29-native-search-mode button').last();
    await mode.scrollIntoViewIfNeeded();
    const before=await mode.boundingBox();
    if(width<981){
     const cdp=await page.context().newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:before.x+3,y:before.y+before.height/2}]});
     assert.deepEqual(await mode.boundingBox(),before,`${width}/${preset}: pressure keeps the entire target stable`);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cdp.detach();
    }else{
     await page.mouse.move(before.x+3,before.y+before.height/2);await page.mouse.down();
     assert.deepEqual(await mode.boundingBox(),before,'mouse pressure keeps the target stable');
     await page.mouse.up();
    }
    await page.waitForFunction(()=>document.querySelector('.els29-native-search-mode button:last-child')?.getAttribute('aria-pressed')==='true');
    await page.locator('.els29-native-search-mode button').first().click();
    if(await page.locator('#els29-context-panel').isVisible())await page.getByRole('button',{name:'סגור כלי מטריצה',exact:true}).click();
    await page.evaluate(()=>{
      window.__elsIconPressObserved=0;
      window.__elsOriginalAnimate=Element.prototype.animate;
      Element.prototype.animate=function(frames,options){
        if(options?.id==='sod29-icon-press')window.__elsIconPressObserved++;
        return window.__elsOriginalAnimate.call(this,frames,options);
      };
    });
    await dock.getByRole('button',{name:'סריקה וממצאים',exact:true}).focus();
    await page.keyboard.press('Enter');
    assert.ok(await page.evaluate(()=>window.__elsIconPressObserved>0),'shared SVG reacts to keyboard activation');
    await page.evaluate(()=>{Element.prototype.animate=window.__elsOriginalAnimate;});
    await page.locator('#els29-context-panel').waitFor();
    const controls=await page.locator('.els29-native-query button,.els29-native-context-panel button,.els29-native-context-panel select').evaluateAll(els=>els.filter(el=>el.getClientRects().length).map(el=>({name:el.textContent.trim().slice(0,50),width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,font:parseFloat(getComputedStyle(el).fontSize)})));
    for(const c of controls)assert.ok(c.width>=43.9&&c.height>=43.9,`${width}/${preset}: 44px ${JSON.stringify(c)}`);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}/${preset}: no document overflow`);
    assert.deepEqual((await identity(page)).axis,baseline.axis,'presentation does not replace the axis');
    const matrix=await page.locator('.els29-native-matrix-scroll').evaluate(el=>getComputedStyle(el).backgroundColor);
    assert.equal(matrix,{light:'rgb(255, 254, 249)',parchment:'rgb(255, 244, 212)',dark:'rgb(23, 18, 14)'}[preset]);
    if(process.env.ELS_SCREENSHOT_DIR){mkdirSync(process.env.ELS_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,`integrated-${preset}-${width}.png`),fullPage:true});}
   }
   for(const setting of ['os','frame']){
    if(setting==='os')await page.emulateMedia({reducedMotion:'reduce'});
    else{await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('.sod29-root').evaluate(el=>el.dataset.frameReducedMotion='true');}
    const action=dock.getByRole('button',{name:'שמירה',exact:true});
    if(await page.locator('#els29-context-panel').isVisible())await activate(page,'סגור כלי מטריצה');
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await action.press('Enter');
    await page.waitForFunction(()=>document.querySelector('#els29-context-panel header strong')?.textContent==='שמירה ופרסום הצופן');
    assert.equal(await page.locator('#els29-context-panel header strong').innerText(),'שמירה ופרסום הצופן');
    assert.equal(await action.evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.id==='sod29-icon-press').length),0,`${setting}: no decorative pulse`);
   }
  },{fullFrame:true,mobile:width<981});
 });

test('owner 18.11: a crossed search with no meeting closes the earlier pair; a draft typed during a search survives and can be submitted',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:240000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
    const first=page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}),second=page.getByRole('textbox',{name:'מונח שני',exact:true});
    const found=await reliabilityCross(page,'משיח טבת עשירי','ישלח מלאכו');
    assert.equal(found.search.mode,'cross-simple');assert.equal(found.axis.hitId,'1820_1_15170');
    // A second pair that has no meeting: before, the matrix stayed on the first pair under a small "previous result" label.
    const seq=await page.evaluate(()=>window.__operation.requestId);
    await first.fill('צוריאל');await second.fill('קטגוריה');await activate(page,'חפש הצלבה');
    await page.waitForFunction(n=>window.__operation?.requestId>n&&window.__operation.status==='empty',seq,{timeout:120000});
    await page.waitForFunction(()=>window.__state?.status==='empty');
    const empty=await page.evaluate(()=>window.__state);
    assert.equal(empty.termRaw,'צוריאל','the state is the new search');assert.equal(empty.axis,undefined);assert.equal(empty.matrix,undefined);
    assert.equal(await page.locator('.els29-native-cell.is-axis').count(),0,'the earlier matrix is closed');
    assert.doesNotMatch(await page.locator('.els29-native-matrix-status').textContent(),/הממצא הקודם/);
    assert.match(await page.locator('.els29-native-notice').textContent(),/לא נמצא מפגש בין המונחים/);
    assert.equal(await first.inputValue(),'צוריאל');assert.equal(await second.inputValue(),'קטגוריה');
    // The next pair replaces it at once.
    const again=await reliabilityCross(page,'צוריאל','פולייס');
    assert.equal(again.search.crossA,'צוריאל');assert.equal(again.search.crossB,'פולייס');assert.equal(again.axis.hitId,'14870_-1_251278');
    // A term typed while a search runs is the person's next search: the running result must not overwrite it, and it can be submitted.
    await activate(page,'חיפוש רגיל');
    await page.evaluate(()=>window.__fixtureVerificationDelay=1500);
    await first.fill('בעל משבר מאים בעקירה');await activate(page,'חפש');
    await page.waitForFunction(()=>['searching','verifying'].includes(window.__operation?.status));
    const submit=page.locator('.els29-native-search');
    assert.equal(await submit.isDisabled(),true,'the same search cannot be sent twice');
    await first.fill('תורה');
    assert.equal(await submit.isDisabled(),false,'an edited form can be submitted while the earlier search runs');
    assert.equal(await submit.textContent(),'חפש');
    await page.evaluate(()=>window.__fixtureVerificationDelay=0);
    await submit.dispatchEvent('click');
    await page.waitForFunction(()=>window.__operation?.status==='done'&&window.__state?.termRaw==='תורה',null,{timeout:120000});
    assert.equal(await first.inputValue(),'תורה');
    assert.equal(await page.evaluate(()=>window.__state.search.mode),'regular');
  },{realHost:true,loadGolden:false,tier:'anon'});
});

test('owner 18.11: discoveries added from the research tools accumulate, keep the crossed pair and survive a slow verifier',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:240000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
    await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    const cross=await reliabilityCross(page,'משיח טבת עשירי','ישלח מלאכו');
    assert.equal(cross.search.mode,'cross-simple');const partner=cross.findings.find(f=>f.t==='ישלחמלאכו');assert.ok(partner);
    const partnerShown=state=>{const f=state.findings.find(f=>f.t==='ישלחמלאכו');return [...(f?.hits||[]),...(f?.sourceHits||[])].filter(h=>h.selected||h.shown).map(h=>h.hitId).sort();};
    const before=partnerShown(cross);assert.ok(before.length>0,'the crossed partner is on the matrix');
    await openDiscoveryTools(page);
    const panel=page.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true});await panel.waitFor();
    await panel.getByRole('button',{name:'התחל גילוי',exact:true}).click();
    await openDiscoveryReport(panel);
    const scan=await page.evaluate(()=>window.__lens);assert.equal(scan.ok,true);
    await panel.getByLabel('סוג התוצאות',{exact:true}).selectOption('els');
    const renderedHits = new Set(await panel.locator('[data-lexicon-hit]:visible').evaluateAll(rows => rows.map(row => row.dataset.lexiconHit)));
    const picks=[];
    for(const item of scan.items){
      if(item.kind==='els'&&renderedHits.has(item.hitId)&&!cross.findings.some(f=>f.t===item.term)&&!picks.some(p=>p.term===item.term))picks.push(item);
      if(picks.length===3)break;
    }
    assert.equal(picks.length,3,'three different words to add');
    const added=item=>page.waitForFunction(item=>window.__state?.status==='ok'&&window.__state.findings?.some(f=>f.t===item.term&&f.hits.some(h=>h.hitId===item.hitId&&h.selected&&h.verified)),item,{timeout:60000});
    const loads=()=>page.evaluate(()=>(window.__hostLog||[]).filter(m=>m.type==='load-matrix').length);
    const loadsBefore=await loads();
    // The verifier is slow, as it is live. Before, a click during that wait dropped the marks of every earlier word.
    await page.evaluate(()=>window.__fixtureVerificationDelay=1200);
    for(const [index,item] of picks.entries()){
      const button=panel.getByRole('button',{name:`בדוק והוסף ${item.label}`,exact:true}).first();
      await button.click();
      if(index===0){
        // A second click while the first addition is still being verified is refused in words, never applied over half a state.
        const other=panel.getByRole('button',{name:`בדוק והוסף ${picks[1].label}`,exact:true}).first();
        await page.waitForFunction(()=>['searching','verifying'].includes(window.__operation?.status)&&window.__operation.kind==='findings');
        assert.equal(await other.isDisabled(),true,'no second addition while the first is being verified');
      }
      await added(item);
      await page.waitForFunction(()=>window.__operation?.kind==='findings'&&window.__operation.status==='done');
      const state=await page.evaluate(()=>window.__state);
      assert.equal(state.search.mode,'cross-simple','the crossed search stays a crossed search');
      assert.equal(state.search.zones,cross.search.zones);assert.deepEqual(state.axis,cross.axis);
      assert.deepEqual(partnerShown(state),before,'the crossed partner keeps its marks');
      for(const earlier of picks.slice(0,index+1))assert.ok(state.findings.some(f=>f.t===earlier.term&&f.hits.some(h=>h.hitId===earlier.hitId&&h.selected&&h.verified)),`${earlier.term} stays after adding ${item.term}`);
    }
    assert.equal(await loads(),loadsBefore,'an addition never reloads the matrix');
    assert.equal((await page.evaluate(()=>window.__state)).findings.length,cross.findings.length+3);
  },{realHost:true,loadGolden:false,tier:'anon'});
});

test('owner 18.11: the meter counts what was found so far, and stopping keeps the verified occurrences and the meetings already found',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:300000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
    const first=page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/});
    const founds=()=>page.evaluate(()=>window.__log.filter(m=>m.type==='operation'&&m.kind==='search'&&Number.isInteger(m.found)).map(m=>[m.requestId,m.status,m.found]));
    // Regular search: the ordered page answers first; the discovery verification is held, as a slow verifier would hold it.
    await page.evaluate(()=>{window.__fixtureHoldOps=['verify_batch'];});
    await first.fill('תורה');await activate(page,'חפש');
    await page.waitForFunction(()=>window.__operation?.found>0&&['searching','verifying'].includes(window.__operation.status),null,{timeout:60000});
    const running=await page.evaluate(()=>window.__operation);
    const progress=page.locator('.els29-native-progress');
    assert.match(await progress.locator('[data-els-found-so-far]').textContent(),new RegExp(`נמצאו עד כה: ${running.found} מופעים מאומתים`));
    assert.match(await page.locator('[data-els-operation-meter]').textContent(),/נמצאו עד כה: \d+ מופעים מאומתים/,'the sticky meter shows the same count');
    const stop=progress.getByRole('button',{name:'עצור והצג את מה שנמצא',exact:true});
    await stop.click();
    await page.waitForFunction(()=>window.__operation?.status==='done'&&window.__operation.partial===true,null,{timeout:60000});
    const kept=await page.evaluate(()=>window.__state);
    assert.equal(kept.status,'ok');assert.equal(kept.termRaw,'תורה');assert.equal(kept.verification.state,'MATCH');
    assert.ok(kept.search.occurrences.total>=running.found,'every occurrence counted before the stop is in the result');
    assert.match(await page.locator('.els29-native-notice').textContent(),/החיפוש נעצר\. מוצגים המופעים שאומתו עד העצירה/);
    assert.equal(await progress.count(),0);
    await page.evaluate(()=>{window.__fixtureHoldOps=null;window.__fixtureReleaseHeld?.();});
    // Stopping before anything was found is the cancel it always was: the matrix on screen stays.
    await page.evaluate(()=>{window.__fixtureHoldOps=['page','verify_batch'];});
    await first.fill('משיח');await activate(page,'חפש');
    await page.waitForFunction(()=>window.__operation?.requestId>1&&['searching','verifying'].includes(window.__operation.status));
    await page.waitForTimeout(600);
    assert.equal(await progress.getByRole('button',{name:'בטל חיפוש',exact:true}).count(),1,'nothing found yet: the button still cancels');
    await progress.getByRole('button',{name:'בטל חיפוש',exact:true}).click();
    await page.waitForFunction(()=>!document.querySelector('.els29-native-progress'));
    assert.equal((await page.evaluate(()=>window.__state)).termRaw,'תורה','a cancelled search keeps the matrix that was on screen');
    await page.evaluate(()=>{window.__fixtureHoldOps=null;window.__fixtureReleaseHeld?.();});
    // Crossed search: the count is meetings; a stop keeps the meetings found and the scan can be continued.
    await first.fill('משיח טבת עשירי');await activate(page,'הצלבה בין צירים');
    await page.getByRole('textbox',{name:'מונח שני',exact:true}).fill('ישלח מלאכו');
    await page.getByRole('slider',{name:'מרווח מרבי בין אותיות הממצא בהצלבה'}).fill('20');
    const before=(await founds()).length;
    await activate(page,'חפש הצלבה');
    await page.waitForFunction(()=>window.__operation?.status==='done',null,{timeout:120000});
    const crossFound=(await founds()).slice(before);
    assert.ok(crossFound.length>0,'the crossed search reported its meetings while it ran');
    assert.ok(crossFound.every((row,i)=>i===0||row[2]>=crossFound[i-1][2]),'the count never goes down');
    assert.equal(crossFound.at(-1)[2],(await page.evaluate(()=>window.__state.search.zones)),'the last count is the number of meetings shown');
  },{realHost:true,loadGolden:false,tier:'anon'});
});

test('owner 18.11: fullscreen is the same interface re-laid: the page\'s own tool strip, search form and research tools, with the axis in view',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:300000},async()=>{
  for(const [width,height] of [[1440,900],[390,844]])await withNative({width,height},async page=>{
    await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    const mark=sel=>page.evaluate(sel=>{const el=document.querySelector(sel);el.dataset.sameElement='1';return true;},sel);
    // Tag the normal page's elements; fullscreen must show these very elements, not copies.
    for(const sel of ['#els29-query','.els29-native-toolstrip','.els29-native-structure-entry','.els29-native-matrix-scroll'])await mark(sel);
    const stripBefore=await page.locator('.els29-native-toolstrip button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')));
    await page.locator('.els29-fs-toggle').first().dispatchEvent('click');await page.waitForSelector('.els29-native-classic.is-fullscreen');
    assert.equal(await page.locator('.els29-fs-bar').count(),0,'no separate fullscreen toolbar');
    const strip=page.locator('.els29-native-toolstrip');
    assert.equal(await strip.count(),1);assert.equal(await strip.getAttribute('data-same-element'),'1');assert.equal(await strip.isVisible(),true);
    const labels=await strip.locator('button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')));
    assert.deepEqual(labels,['חלון החיפוש',...stripBefore,'יציאה ממסך מלא'],'the page\'s tools plus the three fullscreen controls');
    const box=sel=>page.evaluate(sel=>{const el=document.querySelector(sel);if(!el||getComputedStyle(el).display==='none')return null;const r=el.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height};},sel);
    const inView=async sel=>{const b=await box(sel);return !!b&&b.l>=-1&&b.t>=-1&&b.r<=width+1&&b.b<=height+1;};
    // The matrix has the screen: on a phone it used to share it with a second toolbar row.
    const scroll=await box('.els29-native-matrix-scroll');
    if(scroll.h<height*0.6){
      const stage=await page.locator('.els29-native-stage').evaluate(el=>[...el.children].map(node=>({class:node.className,height:node.getBoundingClientRect().height})));
      assert.fail(JSON.stringify({width,scroll,stage}));
    }
    // The axis is in view after the box was resized (it used to slide out).
    await page.waitForFunction(()=>{const s=document.querySelector('.els29-native-matrix-scroll'),a=s?.querySelector('.els29-native-cell.is-axis');if(!a)return false;
      const v=s.getBoundingClientRect(),r=a.getBoundingClientRect();return r.left>=v.left-1&&r.right<=v.right+1&&r.top>=v.top-1&&r.bottom<=v.bottom+1;},null,{timeout:5000});
    // The search window is the page's form; submitting from it closes the window so the matrix and the meter are in view.
    assert.equal(await box('#els29-query'),null);
    await strip.getByRole('button',{name:'חלון החיפוש',exact:true}).click();
    assert.ok(await inView('#els29-query'));assert.equal(await page.locator('#els29-query').getAttribute('data-same-element'),'1');
    assert.equal(await page.locator('#els29-query').getByRole('button',{name:'חיפוש מתקדם',exact:true}).count(),1,'regular, cross and advanced search are the page\'s own mode group');
    // The research tools ("deep research") are the page's section, opened as a window.
    await strip.getByRole('button',{name:'כלי מחקר',exact:true}).click();
    assert.equal(await box('#els29-query'),null,'one window at a time');
    assert.ok(await inView('.els29-native-structure-entry'));assert.equal(await page.locator('.els29-native-structure-entry').getAttribute('data-same-element'),'1');
    await page.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true}).waitFor();
    const discovery = page.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true});
    const start = discovery.getByRole('button',{name:'התחל גילוי',exact:true});
    assert.equal(await start.count(),1);
    const stripBox=await box('.els29-native-toolstrip'),research=await box('.els29-native-structure-entry');
    assert.ok(research.r<=stripBox.l+1||research.l>=stripBox.r-1||research.t>=stripBox.b-1,'the window never covers the strip that closes it: '+JSON.stringify({stripBox,research}));
    if(width===390){
      await start.tap();
      await page.waitForFunction(()=>window.__lensRuns?.some(lens=>lens.lens==='matrix-lexicon') || window.__lens?.target?.scanId);
      await page.waitForFunction(()=>window.__lens?.ok && !window.__lens.pending);
    }
    await checkManualWordJump(page);
    assert.ok(await box('.els29-native-structure-entry'),'manual search leaves discovery open');
    // A tool panel opens from the same strip button as on the page.
    await strip.getByRole('button',{name:'תוצאות',exact:true}).click();assert.ok(await inView('.els29-native-panel-wrap'));
    await strip.getByRole('button',{name:'תוצאות',exact:true}).click();
    // Zooming out to the minimum keeps the matrix box on the whole screen area and the controls reachable.
    for(let i=0;i<8;i++)await page.getByRole('button',{name:'הקטן מטריצה',exact:true}).first().dispatchEvent('click');
    await page.waitForFunction(()=>window.__state?.ui?.zoom===0.5);
    const small=await box('.els29-native-matrix-scroll');assert.ok(Math.abs(small.h-scroll.h)<=2&&Math.abs(small.w-scroll.w)<=2,'the matrix area does not collapse when the cells shrink');
    assert.ok(await inView('.els29-native-bottom-controls'));
    await strip.getByRole('button',{name:'יציאה ממסך מלא',exact:true}).click();
    await page.waitForFunction(()=>!document.querySelector('.els29-native-classic.is-fullscreen'));
    assert.equal(await page.evaluate(()=>document.documentElement.style.overflow),'','the page scrolls again');
    assert.deepEqual(await page.locator('.els29-native-toolstrip button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label'))),stripBefore);
  },{mobile:width===390});
});

test('owner 18.11: findings stay on the matrix through zoom and while another word is verified; 24 words fit on one matrix',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:300000},async()=>{
  await withNative({width:1440,height:1000},async page=>{
    await addSecondary(page,'תורה');await addSecondary(page,'התורה');
    const marks=()=>page.evaluate(()=>(window.__state?.matrix?.marks||[]).filter(m=>m.type==='finding').length);
    const before=await marks();assert.ok(before>0,'two verified words are marked');
    // A slow verifier, as live (1.5-10 s). Before, every redraw dropped the verdicts and the marks vanished until it answered.
    await page.evaluate(()=>window.__fixtureVerificationDelay=4000);
    const samples=[];
    for(const name of ['הקטן מטריצה','הקטן מטריצה','הגדל מטריצה','הגדל מטריצה']){
      await page.getByRole('button',{name,exact:true}).first().dispatchEvent('click');
      await page.waitForTimeout(150);samples.push(await marks());
    }
    assert.deepEqual(samples,samples.map(()=>before),'zoom never hides a verified finding: '+JSON.stringify({before,samples}));
    // Adding a word: the earlier words keep their marks while the new one is being verified.
    await openPanel(page);
    await page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).fill('קדש');
    await activate(page,'חפש במטריצה');
    await page.waitForFunction(()=>window.__operation?.kind==='findings'&&['searching','verifying'].includes(window.__operation.status));
    const during=[];for(let i=0;i<5;i++){during.push(await marks());await page.waitForTimeout(300);}
    assert.ok(during.every(n=>n>=before),'earlier findings stay while the new word is verified: '+JSON.stringify({before,during}));
    await page.evaluate(()=>window.__fixtureVerificationDelay=0);
    await page.waitForFunction(()=>window.__operation?.kind==='findings'&&window.__operation.status==='done',null,{timeout:60000});
    // 24 words fit; the 25th is refused by the engine and by the form.
    const words=['ת','ו','ר','ה','ק','ד','ש','א','ב','ג','ל','מ','נ','י','כ','ע','פ','צ','ס','ח','ט','ז','ן','ם'];
    await page.evaluate(list=>{const frame=document.querySelector('iframe');const findings=[...window.__state.findings.map(f=>({t:f.t,color:f.color})),...list.map(t=>({t}))];
      frame.contentWindow.postMessage({source:'sod-host',type:'update-findings',findings,requestId:9001},location.origin);},words);
    await page.waitForFunction(()=>window.__state?.findings?.length>=24,null,{timeout:60000});
    assert.equal(await page.evaluate(()=>window.__state.findings.length),24,'the engine keeps exactly 24 words');
    await openPanel(page);
    assert.match(await page.locator('.els29-native-rail-head small').first().textContent(),/^24\/24/);
    assert.equal(await page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).isDisabled(),true,'a 25th word cannot be added');
  },{realHost:true});
});

test('owner 18.11: one research panel — engine discovery, then Fable, one joint list; a Fable finding joins the matrix through the engine',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:300000},async()=>{
  await withNative({width:390,height:900},async page=>{
    await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    await openDiscoveryTools(page);
    const panel=page.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true});await panel.waitFor();
    const joint=page.getByRole('region',{name:'רשימת הממצאים המשותפת',exact:true});await joint.waitFor();
    assert.match(await joint.textContent(),/הריצו סריקת גילוי/,'empty before any run');
    // One click runs both engine scanners on the same window.
    await panel.getByLabel('מסלול הגילוי').selectOption('both');
    await panel.getByRole('button',{name:'התחל גילוי',exact:true}).click();
    await page.waitForFunction(()=>window.__lensRuns?.length===2,null,{timeout:60000});
    assert.deepEqual(await page.evaluate(()=>window.__lensRuns.map(run=>run.plan.mode || 'words')),['language','words']);
    assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0);
    await researchView(page,'מבנים').click();
    await panel.getByText('מקורות לניתוח המבנים · 2/2',{exact:true}).waitFor();
    await panel.getByLabel('כיסוי המבנים המשולבים').getByText(/2 סריקות/).first().waitFor();
    const discoveryCalls = await page.evaluate(()=>window.__hostLog.filter(m=>m.type==='request-lens'&&m.lens==='matrix-lexicon').length);
    assert.equal(discoveryCalls,2,'combining canonical scans does not launch a third scan');
    const familyCards=panel.locator('[data-structure-family]');
    assert.ok(await familyCards.count()>0,'structures have occurrence families');
    const counted=await panel.locator('[data-structure-card]').evaluateAll(nodes=>nodes.map(n=>n.dataset.structureCard));
    assert.equal(new Set(counted).size,counted.length,'no duplicate group inside the presented families');
    const extraRelations=panel.locator('[data-structure-family]>details>summary').first();
    assert.ok(await extraRelations.count()>0,'dense findings include folded relationships');
    await extraRelations.click();
    assert.equal(await extraRelations.evaluate(el=>el.parentElement.open),true);
    const hiddenAction=extraRelations.locator('..').getByRole('button',{name:/אמת והצג קבוצה|הצג את הקשר/}).first();
    assert.equal(await hiddenAction.isVisible(),true,'folded relationships keep their original verification action');
    for(const sort of ['length','distance','type','diverse']) {
      await panel.getByLabel('סדר המבנים',{exact:true}).selectOption(sort);
      assert.ok(await familyCards.count()>0);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    }
    assert.equal(await page.evaluate(()=>window.__hostLog.filter(m=>m.type==='request-lens'&&m.lens==='matrix-lexicon').length),discoveryCalls,'sorting and expanding never scan again');

    await researchView(page,'גילוי').click();
    await page.waitForFunction(()=>document.querySelectorAll('[data-joint-row]').length>0,null,{timeout:30000});
    assert.equal(await joint.locator('[data-joint-row][data-joint-source="engine"]').count()>0,true,'engine rows');
    // A Fable result for the same axis: one occurrence the engine also found, one only Fable found.
    const plan=await page.evaluate(()=>{
      const s=window.__state,m=s.matrix,axis={term:s.term,scope:s.scope,start:s.axis.start,skip:s.axis.skip,dir:s.axis.direction==='back'?-1:1,corpusId:s.verification.corpus_id};
      const inView=p=>{const r=Math.floor(p/m.S)-m.r0,c=p%m.S-m.c0;return r>=0&&r<m.rows.length&&c>=0&&c<m.cw;};
      const make=(start,skip,dir,length)=>{const positions=Array.from({length},(_,i)=>start+skip*dir*i);const text=positions.map(p=>m.rows[Math.floor(p/m.S)-m.r0][p%m.S-m.c0]).join('');
        const key='els:'+axis.corpusId+':'+text+':'+skip+':'+dir+':'+start;
        return {id:key,text,parts:[text],occurrence:{start,skip,dir,length},chance:{expected_occurrences:0.5},verification:{state:'ENGINE_VERIFIED',letters_match:true,occurrences_verified:1,engine:{contract:'els_occurrence_replay_v1',verification_state:'MATCH',corpus_id:axis.corpusId,occurrence_id:key}}};};
      const shared=window.__lensRuns?.flatMap(r=>r.items)||[];
      const known=new Set(shared.map(i=>i.term+':'+i.skip+':'+i.dir+':'+i.start));
      const both=shared.find(i=>i.skip>=2);
      const fromEngine=i=>{const key='els:'+axis.corpusId+':'+i.term+':'+i.skip+':'+i.dir+':'+i.start;
        return {id:key,text:i.term,parts:[i.term],occurrence:{start:i.start,skip:i.skip,dir:i.dir,length:i.term.length},chance:{expected_occurrences:0.5},verification:{state:'ENGINE_VERIFIED',letters_match:true,occurrences_verified:1,engine:{contract:'els_occurrence_replay_v1',verification_state:'MATCH',corpus_id:axis.corpusId,occurrence_id:key}}};};
      let only=null;for(let c=2;c<m.cw-2&&!only;c++){const start=(m.r0+2)*m.S+m.c0+c,f=make(start,m.S,1,4);if(!known.has(f.text+':'+m.S+':1:'+start))only=f;}
      const findings=[...(both?[fromEngine(both)]:[]),only];
      const result={contract:'els_matrix_reading_v1',state:'COMPLETE',is_test_fixture:true,provider:{kind:'test_double'},axis:{...axis,corpus_id:axis.corpusId},findings};
      window.__setMatrixReading({mode:'on',isAdmin:true,session:{busy:false,thread:[{role:'raziel',elsMatrixReading:result,continuation:{contextSnapshot:{elsMatrixContext:{axis}}}}]}});
      return {both:both?'els:'+axis.corpusId+':'+both.term+':'+both.skip+':'+both.dir+':'+both.start:null,only:{text:only.text,hitId:m.S+'_1_'+only.occurrence.start,key:only.id}};
    });
    assert.ok(plan.both,'an engine ELS inside the view, shared with the Fable result');
    // The extension sits in the same panel and opens only on request.
    await openFableExtension(page);
    const step2=page.getByRole('region',{name:'שלב 2, המשך עם Fable',exact:true});await step2.waitFor();
    assert.equal(await step2.getByRole('button',{name:'המשך עם Fable',exact:true}).count(),1);
    // The engine found hundreds of candidates; the source filter shows what Fable found (alone or with the engine).
    await page.waitForFunction(()=>[...document.querySelectorAll('button[data-joint-source="fable"]')].some(b=>/Fable · [1-9]/.test(b.textContent)),null,{timeout:30000});
    await researchView(page,'גילוי').click();
    await joint.locator('button[data-joint-source="fable"]').click();
    await page.waitForFunction(()=>document.querySelectorAll('[data-joint-row][data-joint-source="fable"]').length>0,null,{timeout:30000});
    if(plan.both){assert.equal(await joint.locator(`[data-joint-row="${plan.both}"]`).getAttribute('data-joint-source'),'both','an occurrence both found is one row with both sources');}
    const onlyRow=joint.locator(`[data-joint-row="${plan.only.key}"]`);
    assert.equal(await onlyRow.count(),1);assert.match(await onlyRow.textContent(),/Fable/);assert.match(await onlyRow.textContent(),/מאומת במנוע/);assert.match(await onlyRow.textContent(),/E 0\.50/);
    assert.match(await joint.locator('button[data-joint-source="fable"]').textContent(),plan.both?/Fable · 2/:/Fable · 1/);
    assert.equal(await joint.locator('[data-joint-row]').count(),plan.both?2:1,'the Fable filter shows exactly what Fable found');
    // Adding a Fable finding goes through the engine's findings update and its own verification.
    await onlyRow.getByRole('button',{name:`הוסף למטריצה: ${plan.only.text}`,exact:true}).click();
    await page.waitForFunction(only=>window.__state?.findings?.some(f=>f.t===only.text&&f.hits.some(h=>h.hitId===only.hitId&&h.selected&&h.verified)),plan.only,{timeout:30000});
    await page.waitForFunction(text=>[...document.querySelectorAll('[data-joint-row] button')].some(b=>b.getAttribute('aria-label')===`${text} כבר במטריצה`),plan.only.text,{timeout:15000});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'no horizontal scroll at 390');
    await researchView(page,'הציר').click();
    // A non-admin sees that the step is coming, not the button.
    await page.evaluate(()=>{const r=window.__readingFixture||null;window.__setMatrixReading({mode:'on',isAdmin:false,session:{busy:false,thread:[]}});});
    await page.waitForFunction(()=>[...document.querySelectorAll('[aria-label="שלב 2, המשך עם Fable"]')].some(n=>/בקרוב/.test(n.textContent)));
    assert.equal(await page.getByRole('region',{name:'שלב 2, המשך עם Fable',exact:true}).getByRole('button').count(),0);
  },{realHost:true});
});

test('saved matrix opening shows elapsed time and locates a verified distant parallel in both modes',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:150000},async()=>{
  await withNative({width:390,height:900},async page=>{
    const row={search_term:'התשפ״ז',skip_distance:16965,scope:'torah',direction:'fwd',start_index:83718,
      corpus_id:ELS_GOLDEN_CORPUS_ID,positions:{findings:[]}};
    for(const research of [false,true]){
      const id=research?'parallel-research':'parallel-classic';
      await page.evaluate(({research,row,id})=>{
        window.__fixtureResearchProfile=research;
        window.__fixtureHoldOps=['verify_batch'];
        window.__openSavedMatrix({...row,id});
      },{research,row,id});
      const meter=page.locator('[data-els-operation-meter]');
      await meter.getByText('מאמת את הציר השמור…').waitFor();
      await meter.getByText(/^[1-9]\d* שנ׳/).waitFor();
      assert.equal(await page.getByRole('region',{name:'טקסט התורה מבראשית, ללא צופן נבחר'}).count(),0);
      await page.waitForFunction(()=>window.__fixtureHeldOps?.length>0);
      await page.evaluate(()=>{window.__fixtureHoldOps=null;window.__fixtureReleaseHeld();});
      await page.waitForFunction(id=>window.__state?.provenance?.editId===id&&window.__operation?.kind==='load'&&window.__operation?.status==='done',id);
      await meter.waitFor({state:'hidden'});
      await openPanel(page);
      await page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).fill('ימין נג');
      await activate(page,'חפש במטריצה');
      const locate=page.getByRole('button',{name:'הצג את ימיננג במטריצה',exact:true});
      await locate.waitFor();
      const {axis,geometry,findings}=await page.evaluate(()=>window.__state);
      assert.equal(axis.hitId,'16965_1_83718');
      const word=findings.find(f=>f.t==='ימיננג');
      const hit=word.hits.find(h=>h.hitId==='16965_-1_109170');
      assert.equal(word.inWindow,0);
      assert.ok(hit?.verified&&hit.shown&&hit.outsideWindow);
      await locate.click();
      const projection=page.locator('.els29-fold[data-fold-width="16965"]');
      await projection.locator('.is-finding[data-focused-hit]').first().waitFor();
      assert.equal(await projection.locator('.is-finding[data-focused-hit]').count(),6);
      const band=await page.evaluate(()=>window.__lens.bands[0]);
      assert.ok(band.c0<=7380&&band.c1>=7380&&band.c1<geometry.c0);
      const returnToAxis=projection.getByRole('button',{name:'חזרה לציר הראשי',exact:true});
      assert.equal(await returnToAxis.isVisible(),false,'mobile keeps the return action inside the navigation disclosure');
      await projection.getByText('עוד',{exact:true}).click();
      await returnToAxis.click();
      await page.locator('.els29-native-stage .is-axis').first().waitFor();
      assert.deepEqual(await page.evaluate(()=>window.__state.axis),axis);
      if(research){
        await openDiscoveryTools(page,'מבנים');
        const structures=page.getByRole('region',{name:'קשרים בין מופעים',exact:true});
        await structures.getByRole('button',{name:/^קווים\s/}).click();
        const card=structures.locator('[data-structure-card]').filter({hasText:'8,478'});
        assert.match(await card.textContent(),/16,965.*כיוונים הפוכים.*8,478/);
        await card.getByRole('button',{name:'הצג את הקשר',exact:true}).click();
        const relation=page.getByRole('region',{name:'הקשר במטריצה',exact:true});
        await relation.locator('.els29-split-band').first().waitFor();
        assert.equal(await relation.locator('.els29-split-band').count(),2);
        const rows=await relation.locator('figcaption').allTextContents();
        assert.ok(rows.every(text=>text.includes('שורות 0–14')));
        assert.equal(await relation.locator('.els29-split-cell.is-axis').count(),5);
        assert.equal(await relation.locator('.els29-split-cell.is-finding').count(),6);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      }
    }
  },{realHost:true,loadGolden:false});
});

test('structure cards mark the actual shared letter and the original text between readings',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:90000},async()=>{
  await withNative({width:390,height:900},async page=>{
    const sharedIndex=golden.start+2*golden.skip, step=golden.skip+1;
    const crossingStart=sharedIndex-2*step;
    const crossing=Array.from({length:5},(_,i)=>letters[crossingStart+i*step]).join('');
    const firstSource=sharedIndex+2*golden.skip+5, secondSource=firstSource+5;
    const left=letters.slice(firstSource,firstSource+3),right=letters.slice(secondSource,secondSource+3);
    const crossingId=`${step}_1_${crossingStart}`,leftId=`1_1_${firstSource}`,rightId=`1_1_${secondSource}`;
    const row={id:'structure-markers',search_term:golden.term,skip_distance:golden.skip,direction:'fwd',start_index:golden.start,
      scope:'torah',corpus_id:ELS_GOLDEN_CORPUS_ID,positions:{findings:[
        {t:crossing,sh:[crossingId]},{t:left,sh:[],sourceShown:[leftId]},{t:right,sh:[],sourceShown:[rightId]},
      ]}};
    await page.evaluate(row=>window.__openSavedMatrix(row),row);
    await page.waitForFunction(()=>window.__state?.provenance?.editId==='structure-markers'&&window.__operation?.status==='done');
    await openDiscoveryTools(page,'מבנים');
    const cards=page.getByRole('region',{name:'קשרים בין מופעים',exact:true});
    await cards.getByRole('button',{name:/^חיתוכים\s/}).click();
    await cards.locator('[data-structure-card*="'+crossingId+'"]').getByRole('button',{name:'הצג את הקשר',exact:true}).click();
    const visual=page.getByRole('region',{name:'הקשר במטריצה',exact:true});
    const common=visual.locator('[data-relation-cell="shared"]');
    await common.waitFor();
    assert.equal(await common.textContent(),letters[sharedIndex]);
    await cards.getByRole('button',{name:/^קווים\s/}).click();
    await cards.locator('[data-structure-card*="'+leftId+'"][data-structure-card*="'+rightId+'"]').getByRole('button',{name:'הצג את הקשר',exact:true}).click();
    const between=visual.locator('[data-relation-cell="between"]');
    await between.first().waitFor();
    assert.equal((await between.allTextContents()).join(''),letters.slice(firstSource+3,secondSource));
  },{realHost:true,loadGolden:false});
});

test('Research row gaps scan the displayed geometry and verify a finding at its original corpus coordinates',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:390,height:900},async page=>{
    const original=await page.evaluate(()=>window.__state);
    const rail=page.getByRole('group',{name:'מסך מלא ופריסת שורות',exact:true});
    const rowSpacing=rail.getByRole('combobox',{name:'ריווח שורות',exact:true});
    assert.equal(await rowSpacing.getByRole('option',{name:'רווח של שורה אחת',exact:true}).isDisabled(),true,'no exact division of this axis into double rows');
    await rowSpacing.selectOption('4');
    const folded=page.locator('.els29-fold[data-fold-width="2013"]');
    await folded.locator('.els29-native-cell.is-axis').first().waitFor();
    const windowResponse=await page.evaluate(()=>window.__lens);
    assert.equal(windowResponse.width,2013);
    assert.equal(windowResponse.S,original.axis.skip);
    const rows=await folded.locator('.els29-native-matrix-row').evaluateAll(nodes=>nodes.flatMap((row,index)=>row.querySelector('.is-axis')?[index]:[]));
    assert.ok(rows.length>=2);
    assert.ok(rows.slice(1).every((row,i)=>row-rows[i]===5),'four real rows lie between consecutive axis letters');
    const toolbar=folded.locator('.els29-fold-toolbar');
    const more=toolbar.getByText('עוד',{exact:true});
    assert.ok((await toolbar.boundingBox()).height<=56,'navigation is one row when the disclosure is closed');
    if(process.env.ELS_SCREENSHOT_DIR){
      await page.locator('.els29-native-stage').screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,'els-compact-fold-mobile.png')});
    }
    await more.click();
    await toolbar.locator('.els29-fold-mobile-content').getByText(/שורות .*עמודות/).waitFor();
    await more.click();
    await openDiscoveryTools(page);
    const panel=page.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true});
    await panel.getByLabel('מסלול הגילוי').selectOption('both');
    await panel.getByRole('button',{name:'התחל גילוי',exact:true}).click();
    await page.waitForFunction(()=>window.__lensRuns?.length===2);
    const scans=await page.evaluate(()=>window.__lensRuns);
    const band=windowResponse.bands[0];
    for(const scan of scans){
      assert.equal(scan.target.foldWindowId,windowResponse.target.foldWindowId);
      assert.deepEqual(scan.box,{S:2013,r0:windowResponse.r0,r1:windowResponse.r1,c0:band.c0,c1:band.c1});
      assert.ok(scan.items.every(item=>[1,2012,2013,2014].includes(item.skip)));
      assert.equal(scan.origin.skip,original.axis.skip);
    }
    const activeHits=await panel.locator('[data-lexicon-hit]').evaluateAll(nodes=>nodes.map(node=>node.dataset.lexiconHit));
    const g=original.geometry;
    const outside=p=>Math.floor(p/g.S)<g.r0||Math.floor(p/g.S)>g.r1||p%g.S<g.c0||p%g.S>=g.c0+g.cw;
    const candidate=scans.flatMap(scan=>scan.items).find(item=>item.skip>=2&&activeHits.includes(item.hitId)&&item.positions.some(outside));
    assert.ok(candidate,'the folded scan can find an occurrence outside the regular window');
    await panel.locator('[data-lexicon-hit="'+candidate.hitId+'"]').getByRole('button',{name:/בדוק והוסף/}).first().click();
    await page.waitForFunction(item=>window.__state?.findings?.some(f=>f.t===item.term&&f.hits.some(hit=>hit.hitId===item.hitId&&hit.verified&&hit.selected)),candidate);
    await folded.locator('.els29-native-cell.is-finding').first().waitFor();
    await panel.locator('[data-lexicon-hit="'+candidate.hitId+'"]').getByRole('button',{name:/כבר במטריצה/}).first().waitFor();
    const refreshed=await page.evaluate(()=>window.__log.filter(entry=>entry.lens==='matrix-window'&&entry.ok).at(-1));
    assert.equal(refreshed.target.foldWindowId,windowResponse.target.foldWindowId,'adding a mark preserves the scan window');
    assert.deepEqual(await page.evaluate(()=>window.__state.axis),original.axis);
    await folded.getByText('עוד',{exact:true}).click();
    await folded.getByRole('button',{name:'חזרה לרוחב הרגיל',exact:true}).click();
    assert.equal(await panel.locator('[data-lexicon-hit]').count(),0,'folded candidates do not leak into the regular window');
    assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0);
  },{realHost:true,loadGolden:true});
});

test('Columbia keeps selected folded findings through display changes',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
  await withNative({width:1280,height:980},async page=>{
    await page.evaluate(row=>window.__openSavedMatrix(row),{id:'columbia-retention',search_term:'קולומביה',skip_distance:4545,direction:'fwd',start_index:248765,
      scope:'torah',corpus_id:ELS_GOLDEN_CORPUS_ID,positions:{findings:[]}});
    await page.waitForFunction(()=>window.__state?.provenance?.editId==='columbia-retention'&&window.__operation?.status==='done');
    await page.getByRole('button',{name:'רווח של שתי שורות',exact:true}).click();
    const fold=page.locator('.els29-fold[data-fold-width="1515"]');
    await fold.locator('.els29-native-cell.is-axis').first().waitFor();
    const selected=()=>page.evaluate(()=>window.__state.findings.map(w=>({term:w.t,hits:w.hits.filter(h=>h.verified&&h.selected).map(h=>h.hitId)})));
    for(const term of ['חלל נהל','להבה תמך']) {
      await page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).fill(term);
      await page.getByRole('button',{name:'חפש במטריצה',exact:true}).click();
      await page.waitForFunction(term=>window.__operation?.kind==='findings'&&window.__operation.status==='done'
        &&window.__state.findings.some(w=>w.t===term),term.replace(/ /g,'').replace(/ך/g,'כ'));
    }
    const before=await selected();
    assert.deepEqual(before,[{term:'חללנהל',hits:['1514_1_254827']},{term:'להבהתמכ',hits:['1514_-1_274518']}],
      'both exact verified occurrences remain selected after adding the second word');
    for(const action of ['הקטן מטריצה','הגדל מטריצה','small','large','medium','רגיל','רווח של שתי שורות']) {
      if(['small','large','medium'].includes(action))await page.getByLabel('גודל חלון החיפוש',{exact:true}).selectOption(action);
      else await page.getByRole('button',{name:action,exact:true}).first().click();
      await page.waitForTimeout(500);
      assert.deepEqual(await selected(),before,`selected identities survive ${action}`);
    }
  },{realHost:true,loadGolden:false});
});

test('Columbia folded window scrolls in both directions, expands in place and supports a secondary search',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:1280,height:980},async page=>{
    const row={id:'columbia-test',search_term:'קולומביה',skip_distance:4545,direction:'fwd',start_index:248765,
      scope:'torah',corpus_id:ELS_GOLDEN_CORPUS_ID,positions:{findings:[]}};
    await page.evaluate(row=>window.__openSavedMatrix(row),row);
    await page.waitForFunction(()=>window.__state?.provenance?.editId==='columbia-test'&&window.__operation?.status==='done');
    const axis=await page.evaluate(()=>window.__state.axis);
    await page.getByRole('button',{name:'רווח של שתי שורות',exact:true}).click();
    const fold=page.locator('.els29-fold[data-fold-width="1515"]');
    await fold.locator('.els29-native-cell.is-axis').first().waitFor();
    const response=()=>page.evaluate(()=>window.__log.filter(entry=>entry.lens==='matrix-window'&&entry.ok).at(-1));
    const initial=await response();
    const scroll=fold.locator('.els29-fold-scroll');
    await scroll.hover();
    await page.mouse.wheel(0,2400);
    await page.waitForFunction(r=>window.__lens?.lens==='matrix-window'&&window.__lens.ok&&window.__lens.r0>r,initial.r0);
    const down=await response();
    await scroll.hover();
    await page.mouse.wheel(0,-2400);
    await page.waitForFunction(r=>window.__lens?.lens==='matrix-window'&&window.__lens.ok&&window.__lens.r0<r,down.r0);
    const beforeLarge=await response();
    await page.getByLabel('גודל חלון החיפוש',{exact:true}).selectOption('large');
    await page.waitForFunction(rows=>window.__lens?.lens==='matrix-window'&&window.__lens.ok&&window.__lens.rowCount>rows,beforeLarge.rowCount);
    const large=await response();
    assert.ok(large.rowCount>initial.rowCount);
    assert.equal(large.width,1515);
    assert.deepEqual(await page.evaluate(()=>window.__state.axis),axis);
    assert.equal(await page.evaluate(()=>window.__hostLog.filter(entry=>entry.type==='native-search').length),0);

    const finding=page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true});
    await finding.fill('חלל נהל');
    await page.getByRole('button',{name:'חפש במטריצה',exact:true}).click();
    await page.waitForFunction(()=>window.__state?.findings?.some(word=>word.t==='חללנהל'&&word.hits.some(hit=>hit.hitId==='1514_1_254827'&&hit.verified&&hit.selected)));
    await fold.locator('.els29-native-cell.is-finding').first().waitFor();

    await openDiscoveryTools(page);
    const panel=page.getByRole('region',{name:'גילוי וקשרים במטריצה',exact:true});
    await panel.getByLabel('מסלול הגילוי').selectOption('both');
    await panel.getByRole('button',{name:'התחל גילוי',exact:true}).click();
    await page.waitForFunction(()=>window.__lensRuns?.length===2,null,{timeout:65000});
    const scans=await page.evaluate(()=>window.__lensRuns);
    for(const scan of scans){
      assert.deepEqual(scan.box,{S:1515,r0:large.r0,r1:large.r1,c0:large.bands[0].c0,c1:large.bands[0].c1});
    }
    assert.ok(scans.some(scan=>scan.items.some(item=>item.hitId==='1514_-1_282088')));
    const returnLoad=await page.evaluate(async()=>{
      const {captureElsResearchReturn,elsResearchReturnLoad}=await import('/src/lib/research/elsResearchReturnSnapshot.js');
      const state=window.__state;
      const response=window.__log.filter(entry=>entry.lens==='matrix-window'&&entry.ok).at(-1);
      const band=response.bands[0];
      const snapshot=captureElsResearchReturn(state,{kind:'row-spacing',width:response.width,rowGap:2,
        r0:response.r0,r1:response.r1,c0:band.c0,c1:band.c1});
      return elsResearchReturnLoad({origin:{term:state.term,corpus:state.scope,
        corpusId:state.verification.corpus_id,...state.axis,dir:1},returnSnapshot:snapshot});
    });
    await page.evaluate(item=>window.__loadResearch({...item,words:[],researchNonce:'fold-other'}),ELS_GOLDENS[2]);
    await page.waitForFunction(()=>window.__state?.term!=='קולומביה'&&window.__operation?.status==='done');
    await page.evaluate(item=>window.__loadResearch({...item,researchNonce:'fold-return'}),returnLoad);
    await page.waitForFunction(expected=>window.__lens?.lens==='matrix-window'&&window.__lens.ok
      && window.__lens.width===expected.width&&window.__lens.r0===expected.r0
      && window.__lens.bands[0].c0===expected.c0,returnLoad.matrixProjection);
    assert.equal(await page.evaluate(()=>window.__state.axis.skip),4545);
    await fold.locator('.els29-native-cell.is-finding').first().waitFor();

    await page.evaluate(saved=>{window.__loadResearch(null);window.__openSavedMatrix(saved);},{...row,id:'columbia-reopened'});
    await page.waitForFunction(()=>window.__state?.provenance?.editId==='columbia-reopened'&&window.__operation?.kind==='load'&&window.__operation?.status==='done');
    assert.deepEqual(await page.evaluate(()=>window.__state.axis),axis);
  },{realHost:true,loadGolden:false});
});

test('the verified axis opens local gematria in the same Research tools on page and fullscreen',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:390,height:900},async page=>{
    const before=await identity(page);
    const first=page.getByRole('button',{name:'פתח פעולות לציר',exact:true});
    await first.press('Enter');
    const panel=page.getByRole('region',{name:'פעולות לציר',exact:true});
    await panel.waitFor();
    assert.equal(await researchView(page,'הציר').getAttribute('aria-pressed'),'true');
    assert.equal(await panel.locator('dd').textContent(),'1020');
    assert.ok((await panel.getByRole('link',{name:'דף המספר 1020',exact:true}).getAttribute('href')).endsWith('/number/1020'));
    assert.equal(await panel.getByRole('link',{name:'חישוב הביטוי בשיטות נוספות',exact:true}).getAttribute('target'),'_blank');
    await page.getByRole('button',{name:'מסך מלא',exact:true}).first().click();
    await page.locator('.els29-native-classic.is-fullscreen').waitFor();
    assert.equal(await panel.isVisible(),true,'fullscreen preserves the open view');
    assert.equal(await page.locator('#els29-research-tools').count(),1);
    await page.locator('.els29-fs-exit').click();
    await page.evaluate(()=>{window.__fixtureResearchProfile=false;window.__forceParentRender();});
    assert.equal(await panel.isVisible(),false);
    assert.equal(await first.count(),0);
    assert.deepEqual(await identity(page),before);
    assert.equal(await page.evaluate(()=>(window.__matrixSubmits||[]).length),0);
  },{realHost:true,loadGolden:true});
});

test('owner 18.11: vowels among the display options under "עוד", in Classic, Research and fullscreen, in step with the status-row button',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:240000},async()=>{
  for(const research of [false,true])await withNative({width:390,height:900},async page=>{
    if(research)await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    const more=page.getByRole('button',{name:'עוד אפשרויות תצוגה',exact:true});
    const vowels=page.getByRole('button',{name:'ניקוד במטריצה',exact:true});
    const vowelCells=()=>page.locator('.els29-native-cell').evaluateAll(cells=>cells.some(cell=>/[֑-ׇ]/.test(cell.textContent)));
    await more.click();await vowels.waitFor();
    assert.equal(await vowels.getAttribute('aria-pressed'),'false');
    await vowels.click();
    await page.waitForFunction(()=>window.__state?.ui?.niqqud===true&&window.__state?.matrix?.niqqud?.cells?.length>0);
    assert.equal(await vowelCells(),true,`${research?'Research':'Classic'}: vowels on the matrix`);
    assert.equal(await vowels.getAttribute('aria-pressed'),'true');
    assert.equal(await page.getByRole('button',{name:'ניקוד',exact:true}).getAttribute('aria-pressed'),'true','the status-row button shows the same state');
    // Fullscreen hides the status row; the option stays reachable under "עוד".
    await page.locator('.els29-fs-toggle').first().dispatchEvent('click');await page.waitForSelector('.els29-native-classic.is-fullscreen');
    if(!await vowels.isVisible())await more.click();
    await vowels.click();
    await page.waitForFunction(()=>window.__state?.ui?.niqqud===false);
    assert.equal(await vowelCells(),false,'vowels off in fullscreen');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  });
});

test('Research surface sizing is responsive and independent of canonical data; Classic retains its height control',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:390,height:900},async page=>{
    await page.evaluate(()=>{window.__fixtureResearchProfile=true;window.__forceParentRender();});
    const before=await identity(page);
    await page.getByRole('button',{name:'גודל משטח המחקר',exact:true}).click();
    const settings=page.getByRole('group',{name:'הגדרות גודל משטח המחקר',exact:true});
    await settings.getByRole('button',{name:'לפי גובה המסך',exact:true}).click();
    assert.ok(Math.abs(await stageHeight(page)-760)<=1);
    const slider=settings.getByRole('slider',{name:'גובה משטח מותאם',exact:true});
    await slider.fill('120');assert.ok(Math.abs(await stageHeight(page)-940)<=1);
    await page.setViewportSize({width:1440,height:1000});assert.ok(Math.abs(await stageHeight(page)-1060)<=1);
    assert.deepEqual(await identity(page),before,'height never changes corpus, axis, window, findings or verification');
    await page.locator('.els29-fs-toggle').first().dispatchEvent('click');
    await page.locator('.els29-native-classic.is-fullscreen').waitFor();
    assert.equal(await settings.isVisible(),false,'fullscreen owns the available screen height');
    await page.locator('.els29-fs-exit').click();
    await settings.waitFor();assert.ok(Math.abs(await stageHeight(page)-1060)<=1);
    await slider.press('Escape');assert.equal(await settings.isVisible(),false);
    await page.evaluate(()=>{window.__fixtureResearchProfile=false;window.__forceParentRender();});
    await expectHeightControl(page);
  });
});

test('Fable reading uses the shared frame indicator across surfaces, themes, keyboard and principal reset',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:180000},async()=>{
 for(const width of [390,1440])await withNative({width,height:900},async page=>{
  const indicator=page.locator('.sod29-research-activity-wrap.is-bar button');
  assert.equal(await indicator.count(),0);
  assert.equal(await page.evaluate(()=>window.__readingCalls||0),0);
  await page.getByRole('button',{name:'התחל Fable מדומה',exact:true}).click();
  await indicator.waitFor();
  await page.waitForFunction(()=>document.querySelector('.sod29-research-activity-phase')?.textContent==='בעבודה אצל הספק');
  assert.match(await indicator.getAttribute('aria-label'),/קריאת המטריצה של Fable.*קולומביה/);
  assert.equal(await indicator.getByRole('progressbar').getAttribute('aria-valuenow'),null);
  // Main retains the local tool mode; its existing System action opens the new global bar.
  await page.getByRole('button',{name:'פעולות המערכת',exact:true}).click();
  await page.locator('[data-command-mode="global"]').waitFor();
  for(const label of ['כאן','שיתוף','עכשיו','עוד'])assert.ok((await page.locator('[data-command-mode="global"]').innerText()).includes(label));
  await page.evaluate(()=>{window.__readingLeft=true;window.__setNativeVisible(false)});
  const shot=async(state,theme)=>{if(process.env.ELS_ACTIVITY_SCREENSHOTS){mkdirSync(process.env.ELS_ACTIVITY_SCREENSHOTS,{recursive:true});await page.screenshot({path:join(process.env.ELS_ACTIVITY_SCREENSHOTS,`fable-${width}-${theme}-${state}.png`)});}};
  for(const theme of ['light','parchment','dark']){
   await page.evaluate(theme=>window.__setThemePreset(theme),theme);
   await page.evaluate(()=>window.__readingProgress(125000));
   await page.waitForFunction(()=>document.querySelector('.sod29-research-activity-estimate')?.textContent?.includes('הערכה בלבד'));
   const bounds=await indicator.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1&&bounds.y>=0&&bounds.y+bounds.height<=900);
   assert.ok(bounds.height>=44);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await shot('running',theme);
   await page.evaluate(()=>window.__readingProgress(840000));
   await indicator.getByText('לוקח יותר מהרגיל',{exact:true}).waitFor();
   assert.match(await indicator.locator('time').textContent(),/^14:/);
   await shot('overdue',theme);
  }
  // The native matrix unmounts, but the one global session and its original axis remain.
  await page.evaluate(()=>{window.__readingLeft=true;window.__setNativeVisible(false)});
  assert.equal(await indicator.isVisible(),true);assert.match(await indicator.getAttribute('aria-label'),/קולומביה/);
  await indicator.focus();await page.keyboard.press('Enter');
  await page.getByLabel('מעקב סריקת מטריצה',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.__readingCalls),1,'opening the activity never starts a paid reading');
  await page.getByRole('button',{name:'בקש ביטול סריקה',exact:true}).click();
  await page.waitForFunction(()=>window.__readingCancels===1);
  assert.equal(await page.getByRole('button',{name:'בקש ביטול סריקה',exact:true}).isDisabled(),true);
  assert.equal(await page.locator('.sod29-research-activity-phase').first().textContent(),'ביטול התבקש');
  await page.evaluate(()=>window.__readingFinish());
  await page.waitForFunction(()=>document.querySelector('[data-research-activity="COMPLETE"]'));
  // Close the Raziel surface through the existing frame dismiss action.
  await page.keyboard.press('Escape');
  for(const theme of ['light','parchment','dark']){
   await page.evaluate(theme=>window.__setThemePreset(theme),theme);await shot('complete',theme);
  }
  assert.equal(await page.evaluate(()=>window.__readingCalls),1);
  await page.evaluate(()=>window.__readingOwner('b'));
  await page.waitForFunction(()=>!document.querySelector('[data-research-activity]'));
  assert.equal(await page.evaluate(()=>window.__readingCalls),1,'principal replacement does not start or resume a reading');
  let expectedReadingCalls=1;
  for(const [state,reason,status] of [['INCOMPLETE',null,'PARTIAL'],['FAILED_WITH_REASON','batch_errored','FAILED'],['FAILED_WITH_REASON','batch_canceled','CANCELLED']]){
   await page.getByRole('button',{name:'התחל Fable מדומה',exact:true}).click();
   expectedReadingCalls+=1;
   // The reading code loads when a reading starts (S-60), so the session is busy a moment before the transport runs and installs this call's finish handle.
   await page.waitForFunction(n=>window.__readingSession?.busy&&window.__readingCalls===n,expectedReadingCalls);
   await page.evaluate(([state,reason])=>window.__readingFinish(state,reason),[state,reason]);
   await page.waitForFunction(status=>document.querySelector('[data-research-activity="'+status+'"]'),status);
   assert.equal(await indicator.getByRole('progressbar').count(),0,'terminal state never advertises continuing work');
  }
  await page.evaluate(()=>window.__readingOwner('c'));
  await page.waitForFunction(()=>!document.querySelector('[data-research-activity]'));
 },{fullFrame:true,readingIndicator:true,leavesMatrix:true,mobile:width<981});
});


// Static registrations let the CI manifest prove each viewport ran exactly once.
const telemetryBrowserOptions={skip:!canRun&&'Native browser tooling unavailable',timeout:120000};
async function telemetryBrowserCase(width){
 await withNative({width,height:900},async page=>{
   const rows=page.__elsTelemetry;
   await page.locator('.els29-native-toolstrip').getByRole('button',{name:'תוצאות',exact:true}).click();
   await page.getByRole('button',{name:'סגור כלי מטריצה',exact:true}).click();
   await page.locator('#els29-query').getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('תורה');
   await activate(page,'חפש');
   await page.waitForFunction(()=>window.__state?.term==='תורה'&&window.__state.status==='ok');
   await page.waitForTimeout(100);
   assert.equal(rows.filter(r=>r.p_event_type==='ui_action'&&r.p_props.region==='tools'&&r.p_props.control==='results').length,1);
   const start=rows.find(r=>r.p_event_type==='operation_started'&&r.p_props.operation==='search');
   assert.ok(start,'actual search records its lifecycle start');
   const end=rows.find(r=>r.p_event_type==='operation_finished'&&r.p_props.operation_id===start.p_props.operation_id);
   assert.equal(end?.p_props.outcome,'completed');
   assert.equal(rows.filter(r=>r.p_event_type==='operation_finished'&&r.p_props.operation_id===start.p_props.operation_id).length,1);
   assert.equal(JSON.stringify(rows).includes('תורה'),false,'no expression, label, href or letter text leaves the surface');
   assert.ok(rows.every(r=>r.p_path==='/code'&&r.p_surface==='els'));
 },{realHost:true,tier:'user',telemetry:true});
}
test('ELS telemetry covers real tool clicks and engine outcomes without typed content at 390',telemetryBrowserOptions,()=>telemetryBrowserCase(390));
test('ELS telemetry covers real tool clicks and engine outcomes without typed content at 1280',telemetryBrowserOptions,()=>telemetryBrowserCase(1280));

test('progressive saved opening paints the spaced verified axis before delayed findings', {skip:!canRun,timeout:90000},async()=>{
 for(const width of [390,1440])await withNative({width,height:900},async page=>{
  await page.evaluate(()=>{
   window.__holdSavedFinding=true;
   window.__fixtureMatrixFirst=true;
   window.__fixtureCompactWorkspace=true;
   window.__openReviewedCipher({id:'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9',visibility:'public',status:'published',
    title:'משיח טבת עשירי',search_term:'משיח טבת עשירי',scope:'torah',skip_distance:1820,
    corpus_id:'0b022e8eef6f9c16',start_index:15170,direction:'down',
    positions:{findings:[{t:'אליהו',sh:['1820_1_27914'],color:'#e0851b'}]}});
  });
  const phrase=page.getByRole('group',{name:'קריאת הציר הראשי'});
  await phrase.waitFor();
  assert.deepEqual(await phrase.getByRole('button').allTextContents(),['משיח','טבת','עשירי']);
  const stage=page.locator('.els29-native-stage');
  assert.equal(await stage.locator('.is-axis[data-axis-break]').count(),2);
  assert.deepEqual(await page.evaluate(()=>window.__savedAxisCandidates),[{skip:1820,dir:1,start:15170}]);
  await page.waitForFunction(()=>typeof window.__releaseSavedFinding==='function');
  assert.equal(await page.evaluate(()=>window.__log.some(x=>x.kind==='load'&&x.status==='done')),false);
  await stage.locator('.els29-compact-word').filter({hasText:'משיח טבת עשירי'}).waitFor();
  await phrase.getByRole('button',{name:'עשירי',exact:true}).click();
  assert.equal(await phrase.getByRole('button',{name:'עשירי',exact:true}).getAttribute('aria-pressed'),'true');
  if(process.env.ELS_COMPACT_AUTO_CAPTURE_DIR)await page.screenshot({path:join(process.env.ELS_COMPACT_AUTO_CAPTURE_DIR,`axis-reading-${width}.png`)});
  await page.evaluate(()=>window.__releaseSavedFinding());
  await page.waitForFunction(()=>window.__log.some(x=>x.kind==='load'&&x.status==='done'));
  assert.equal(await page.evaluate(()=>window.__state.axis.hitId),'1820_1_15170');
  assert.equal(await page.locator('iframe').count(),1);
 },{realHost:true,loadGolden:false,researchProfile:false,mobile:width===390});
});

test('the published back-reading cipher uses the spaced title without inventing boundaries', {skip:!canRun,timeout:60000},async()=>{
 await withNative({width:390,height:844},async page=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const archivedPoster = "data:image/webp;base64," + readFileSync(join(root,"src/components/experience2029/media/els-reviewed-7018.webp")).toString("base64");
  await page.evaluate(archivedPoster=>{
   window.__fixtureHoldVerification=true;
   window.__fixturePublicationEntry=true;
   window.__fixtureMatrixFirst=true;
   window.__fixtureCompactWorkspace=true;
   window.__openSavedMatrix({id:'9e193d77-6e62-465b-8a50-0d16fc0eba7f',title:'מי שחקר קודים זכה !!!',visibility:'public',status:'published',
    search_term:'מישחקרקודימזכה',scope:'torah',skip_distance:7018,corpus_id:'0b022e8eef6f9c16',start_index:204094,direction:'back',
    positions:{shapeUrl:archivedPoster}});
  },archivedPoster);
  const poster=page.getByAltText('תמונת המטריצה השמורה');
  await poster.waitFor();
  await page.waitForFunction(()=>document.querySelector('.els29-saved-poster')?.naturalWidth>0,null,{timeout:12000});
  if(process.env.ELS_COMPACT_AUTO_CAPTURE_DIR)await page.screenshot({path:join(process.env.ELS_COMPACT_AUTO_CAPTURE_DIR,'saved-poster-mobile.png')});
  await page.waitForFunction(()=>typeof window.__fixtureReleaseVerification==='function',null,{timeout:12000});
  await page.evaluate(()=>{window.__fixtureHoldVerification=false;window.__fixtureReleaseVerification();});
  const phrase=page.getByRole('group',{name:'קריאת הציר הראשי'});
  await phrase.waitFor();
  assert.deepEqual(await phrase.getByRole('button').allTextContents(),['מי','שחקר','קודים','זכה']);
  assert.equal(await poster.count(),0);
  const tones=await phrase.getByRole('button').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).color));
  assert.equal(new Set(tones).size,4);
  const breaks=await page.locator('.is-axis[data-axis-break=back]').evaluateAll(cells=>cells.map(cell=>Number(cell.dataset.elsIndex)).sort((a,b)=>b-a));
  assert.deepEqual(breaks,[190058,161986,126896]);
  await phrase.getByRole('button',{name:'שחקר',exact:true}).click();
  assert.equal(await page.locator('.is-axis[data-axis-current=true]').count(),4);
  assert.equal(await page.getByRole('button',{name:'חזרה לצופן',exact:true}).count(),0);
  if(process.env.ELS_COMPACT_AUTO_CAPTURE_DIR){
   await phrase.scrollIntoViewIfNeeded();
   await page.screenshot({path:join(process.env.ELS_COMPACT_AUTO_CAPTURE_DIR,'mi-shehakar-mobile.png')});
  }
 },{realHost:true,loadGolden:false,researchProfile:false,mobile:true});
});

test('a historical saved cipher gets the Royal matrix and disclosure without exact auto playback', { skip: !canRun, timeout: 90000 }, async () => {
  await withNative({ width: 390, height: 844 }, async page => {
    await page.evaluate(() => {
      window.__fixtureMatrixFirst = true;
      window.__fixtureCompactWorkspace = true;
      window.__fixtureUnifiedWorkspace = true;
      window.__openSavedMatrix({ id: 'historical-without-location', title: 'צופן ותיק לדוגמה', status: 'published', visibility: 'public',
        search_term: 'תורהקדשה', scope: 'torah', skip_distance: 10065, start_index: null, direction: null, positions: {} });
    });
    const stage = page.locator('.els29-native-stage');
    await stage.getByText(/המיקום המקורי חסר/).waitFor();
    await stage.locator('[data-els-index]').first().waitFor();
    await page.waitForFunction(() => document.querySelector('.els29-matrix-discover')?.disabled === false);
    assert.equal(await page.locator('.els29-royal-query').isVisible(), true);
    assert.equal(await stage.getByRole('heading', { name: 'צופן ותיק לדוגמה' }).count(), 1);
    assert.equal(await page.getByRole('button', { name: 'סיים הצגה', exact: true }).count(), 0);
    assert.equal(await page.getByRole('region', { name: 'שכבות הצופן השמור', exact: true }).count(), 0);
    assert.equal(await page.evaluate(() => window.__state.axis.skip), 10065);
    await page.getByRole('button', { name: 'צפה בצופן', exact: true }).click();
    await page.getByRole('button', { name: 'סיים הצגה', exact: true }).waitFor();
  }, { realHost: true, loadGolden: false, researchProfile: false, mobile: true });
});

test('unified saved cipher keeps its Royal search above the matrix and opens its tools alongside it', { skip: !canRun, timeout: 185000 }, async () => {
  for (const width of [320, 390, 1440]) await withNative({ width, height: 900 }, async page => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => {
      window.__fixtureMatrixFirst = true;
      window.__fixtureCompactWorkspace = true;
      window.__fixtureUnifiedWorkspace = true;
      window.__fixtureMatrixArrival = true;
      window.__openReviewedCipher({
        id: 'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9', visibility: 'public', status: 'published',
        title: 'משיח טבת עשירי', search_term: 'משיח טבת עשירי', scope: 'torah', skip_distance: 1820,
        corpus_id: '0b022e8eef6f9c16', start_index: 15170, direction: 'fwd',
        positions: { findings: [{ t: 'אליהו', sh: ['1820_1_27914'], color: '#e0851b' }] },
      });
    });
    const discover = page.getByRole('button', { name: 'גלה עוד ממצאים', exact: true });
    const viewport = page.locator('.els29-native-matrix-scroll');
    await page.waitForFunction(() => document.activeElement?.dataset.savedMatrixEntry === 'true');
    await viewport.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const button = document.querySelector('.els29-native-stage .els29-matrix-discover');
      return button && !button.disabled;
    });
    await page.evaluate(() => { window.__unifiedFrame = document.querySelector('iframe'); });
    assert.equal(await page.evaluate(() => (window.__lensRuns || []).length), 0);
    const search = page.locator('#els29-query');
    const draft = search.getByRole('textbox', { name: 'מילה או ביטוי' });
    const scopeOptions = search.getByLabel('אפשרויות חיפוש', { exact: true });
    const initialRequests = await page.evaluate(() => (window.__hostLog || []).filter(row => row.type === 'native-search').length);
    for (const theme of ['light', 'parchment', 'dark']) {
      await page.evaluate(preset => window.__setThemePreset(preset), theme);
      const [input, action, grid, options] = await Promise.all([draft.boundingBox(), search.getByRole('button', { name: 'חפש בתורה' }).boundingBox(), viewport.boundingBox(), scopeOptions.boundingBox()]);
      assert.ok(input.y + input.height < grid.y);
      assert.ok(input.height >= 44 && action.height >= 44);
      assert.ok(Math.abs(input.y - action.y) <= 2, 'the input and submit share a line');
      assert.ok(options.height >= 44 && options.width >= 44 && Math.abs(input.y - options.y) <= 4, 'search options share a compact row');
      assert.ok(await search.evaluate(node => getComputedStyle(node).backgroundImage.includes('radial-gradient')));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }
    if (process.env.ELS_PANEL_SCREENSHOTS) {
      await search.evaluate(node => node.scrollIntoView({ block: 'start' }));
      await page.screenshot({ path: join(process.env.ELS_PANEL_SCREENSHOTS, `royal-search-${width}.png`) });
    }
    await draft.fill('שלום');
    await scopeOptions.click();
    await search.getByRole('button', { name: 'כל התנ״ך', exact: true }).click();
    await scopeOptions.click();
    assert.equal(await page.evaluate(() => window.__state.axis.hitId), '1820_1_15170');
    assert.equal(await page.evaluate(() => (window.__hostLog || []).filter(row => row.type === 'native-search').length), initialRequests);
    await discover.click();
    const panel = page.getByRole('region', { name: 'גילוי וקשרים במטריצה' });
    const discoveryPanel = page.getByRole('complementary', { name: 'חלונית גילוי' });
    assert.equal(await discoveryPanel.isVisible(), false);
    assert.equal(await page.getByRole('button', { name: 'פתח למחקר', exact: true }).getAttribute('aria-pressed'), 'false');
    await page.waitForFunction(() => window.__lensRuns?.length === 1 && window.__lens?.ok && !window.__lens.pending);
    await page.locator('.els29-matrix-discovery').getByRole('status').getByText(/אומת.*במטריצה/).waitFor();
    await page.getByRole('button', { name: 'לכל הגילויים', exact: true }).click();
    await panel.waitFor();
    await page.waitForFunction(() => document.querySelector('select[aria-label="סוג התוצאות"]')?.value === 'all');
    assert.equal(await panel.getByLabel('מיון הרשימה המשותפת').inputValue(), 'language');
    const wrap = page.locator('.is-matrix-inspector .els29-native-panel-wrap');
    const [gridBounds, panelBounds] = await Promise.all([viewport.boundingBox(), wrap.boundingBox()]);
    if (width >= 981) assert.ok(panelBounds.x + panelBounds.width <= gridBounds.x && panelBounds.width >= 285);
    else {
      assert.equal(await wrap.evaluate(node => getComputedStyle(node).position), 'fixed');
      assert.ok(panelBounds.height <= 900 * .49 + 1);
      await discoveryPanel.getByRole('button', { name: 'הרחב', exact: true }).click();
      assert.ok((await wrap.boundingBox()).height > panelBounds.height);
      await discoveryPanel.getByRole('button', { name: 'צמצם', exact: true }).click();
    }
    await researchView(page, 'מבנים').click();
    await researchView(page, 'גילוי').click();
    // Verified occurrences need not be on the first page of the full candidate list.
    await panel.getByText('סינון ומיון', { exact: true }).click();
    await panel.getByLabel('מיון הרשימה המשותפת').selectOption('rare');
    assert.equal(await panel.getByLabel('מיון הרשימה המשותפת').inputValue(), 'rare');
    await panel.getByLabel('מצב אימות הממצאים').selectOption('verified');
    const verified = panel.getByRole('button', { name: /^הצג במטריצה:/ }).first();
    if (process.env.ELS_PANEL_SCREENSHOTS) {
      await page.screenshot({ path: join(process.env.ELS_PANEL_SCREENSHOTS, `matrix-discovery-panel-${width}.png`) });
    }
    await verified.click();
    assert.equal(await discoveryPanel.isVisible(), width >= 981);
    if (width >= 981) await discoveryPanel.getByRole('button', { name: 'סגור גילוי' }).click();
    assert.equal(await page.evaluate(() => window.__lensRuns.length), 1);
    const tools = page.getByRole('group', { name: 'כלים ליד המטריצה' });
    await tools.getByRole('button', { name: 'מופעי החיפוש', exact: true }).click();
    await page.getByRole('complementary', { name: 'כלי ELS והקשר המטריצה' }).getByText('מופעי החיפוש', { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => document.fullscreenElement), null);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'פתח למחקר', exact: true }).click();
    assert.equal(await discoveryPanel.isVisible(), false);
    await researchView(page, 'כלי מחקר').click();
    await researchView(page, 'מבנים').click();
    await researchView(page, 'גילוי').click();
    assert.equal(await page.evaluate(() => window.__lensRuns.length), 1);
    if (process.env.ELS_PANEL_SCREENSHOTS) {
      await panel.locator('.els29-research-views').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(process.env.ELS_PANEL_SCREENSHOTS, `unified-research-${width}.png`) });
    }
    await tools.getByRole('button', { name: 'ממצאים וחקירה', exact: true }).click();
    await page.getByRole('textbox', { name: 'חיפוש משני במטריצה', exact: true }).waitFor();
    assert.equal(await page.getByRole('complementary', { name: 'חלונית גילוי' }).isVisible(), false);
    await page.getByRole('button', { name: 'חזור לצפייה', exact: true }).click();
    await viewport.scrollIntoViewIfNeeded();
    const stableStage = () => viewport.evaluate(node => {
      const rect = node.getBoundingClientRect();
      return [rect.width, rect.height, Math.round(rect.top + scrollY)];
    });
    const normalStage = await stableStage();
    const axisStyles = cells => cells.evaluateAll(nodes => nodes.map(cell => {
      const style = getComputedStyle(cell);
      return [cell.dataset.elsIndex, [style.color, style.backgroundColor, style.fontWeight, style.borderTopWidth, style.borderBottomWidth, style.boxShadow]];
    }));
    const restingAxis = new Map(await axisStyles(viewport.locator('.is-axis')));
    await page.getByRole('button', { name: 'צפה בצופן', exact: true }).click();
    const player = page.locator('.els29-inline-player');
    await player.waitFor();
    assert.equal(await draft.isVisible(), true);
    assert.equal(await page.getByRole('button', {name:'שמירה',exact:true}).isVisible(),false);
    assert.deepEqual(await stableStage(),normalStage,'playback leaves the matrix in its existing layout');
    assert.equal(await page.evaluate(() => document.fullscreenElement), null);
    assert.equal(new Set([...restingAxis.values()].map(style => style[1])).size, 1);
    for (const [index, word] of ['משיח', 'טבת', 'עשירי'].entries()) {
      if (index) await player.getByRole('button', { name: 'הבא', exact: true }).click();
      await player.locator('[data-reading-accent]').getByText(word, { exact: true }).waitFor();
      const cells = viewport.locator('[data-axis-current=true]');
      assert.equal(await cells.count(), word.length);
      const [[coordinate, highlightedStyle]] = await axisStyles(cells.last());
      const normalStyle = restingAxis.get(coordinate);
      assert.deepEqual(highlightedStyle.slice(0, -1), normalStyle.slice(0, -1), 'highlight preserves colors and weight');
      assert.notEqual(highlightedStyle.at(-1), normalStyle.at(-1), 'highlight has a steady glow');
    }
    const full = player.getByRole('button', { name: 'מסך מלא', exact: true });
    if (width === 390) await page.evaluate(() => {
      document.querySelector('.els29-native-classic').requestFullscreen = undefined;
    });
    await full.click();
    const fullWorkspace = page.locator('.els29-native-classic.is-fullscreen');
    await fullWorkspace.waitFor();
    const exit = fullWorkspace.getByRole('button', { name: 'יציאה ממסך מלא', exact: true });
    await exit.waitFor();
    assert.equal(await exit.count(), 1, 'fullscreen has one exit in the main toolbar');
    assert.equal(await page.evaluate(() => !document.fullscreenElement || document.fullscreenElement.matches('.els29-native-classic')), true);
    await exit.click();
    await full.waitFor();
    assert.equal(await draft.isVisible(), true);
    await page.getByRole('button', { name: 'סיים הצגה', exact: true }).click();
    const researchButton = tools.getByRole('button', { name: 'פתח למחקר', exact: true });
    assert.equal(await researchButton.isVisible(), true);
    await researchButton.click();
    await page.getByRole('group', { name: 'שמירה ופרסום' }).getByRole('button', { name: 'שמירה', exact: true }).waitFor();
    await tools.getByRole('button', { name: 'חזור לצפייה', exact: true }).click();
    assert.equal(await page.evaluate(() => window.__unifiedFrame === document.querySelector('iframe')), true);
    assert.equal(await page.evaluate(() => window.__state.axis.hitId), '1820_1_15170');
    assert.equal(await page.evaluate(() => window.__lensRuns.length), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.equal(await draft.inputValue(), 'שלום');
    await page.evaluate(() => { window.__fixtureHoldOps = ['page']; });
    await search.getByRole('button', { name: 'חפש בתנ״ך', exact: true }).click();
    await page.waitForFunction(count => (window.__hostLog || []).filter(row => row.type === 'native-search').length === count + 1, initialRequests);
    const request = await page.evaluate(() => window.__hostLog.findLast(row => row.type === 'native-search').request);
    assert.equal(request.term, 'שלום');
    assert.equal(request.scope, 'tanakh');
  }, { realHost: true, loadGolden: false, researchProfile: false, mobile: width < 981, tier: 'anon' });
});

const opaqueSurface = node => {
  const style = getComputedStyle(node);
  const swatch = document.createElement('span');
  swatch.style.backgroundColor = 'var(--s29-panel)';
  node.append(swatch);
  const surface = getComputedStyle(swatch).backgroundColor;
  swatch.remove();
  return style.position === 'fixed' && style.opacity === '1' && /^rgb\(/.test(surface)
    && style.backgroundColor === surface && node.scrollWidth <= node.clientWidth + 1;
};

test('a small phone can swipe inside matrix tools and reach both ends of the findings strip',
  { skip: !canRun, timeout: 120000 }, async () => {
  await withNative({ width: 320, height: 640 }, async page => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => {
      window.__fixtureMatrixFirst = true;
      window.__fixtureCompactWorkspace = true;
      window.__fixtureUnifiedWorkspace = true;
      window.__fixtureMatrixArrival = true;
      window.__openReviewedCipher({
        id: 'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9', visibility: 'public', status: 'published',
        title: 'משיח טבת עשירי', search_term: 'משיח טבת עשירי', scope: 'torah', skip_distance: 1820,
        corpus_id: '0b022e8eef6f9c16', start_index: 15170, direction: 'fwd',
        positions: { findings: [{ t: 'אליהו', sh: ['1820_1_27914'], color: '#e0851b' }] },
      });
    });
    const swipe = async (cdp, x, y, dx, dy) => {
      const point = fraction => ({ x: Math.round(x + dx * fraction), y: Math.round(y + dy * fraction) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(0)] });
      for (let step = 1; step <= 8; step++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(step / 8)] });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const stage = page.locator('.els29-native-stage');
    const discover = stage.getByRole('button', { name: 'גלה עוד ממצאים', exact: true });
    await page.waitForFunction(() => document.querySelector('.els29-matrix-discover')?.disabled === false);
    await discover.scrollIntoViewIfNeeded();
    await discover.tap();
    await stage.getByRole('status').getByText(/אומת.*במטריצה/).waitFor();
    const cdp = await page.context().newCDPSession(page);
    const strip = page.getByRole('group', { name: 'ממצאי הצופן לפי סדר ההצגה', exact: true });
    await strip.evaluate(node => node.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
    const edge = () => strip.evaluate(node => {
      const box = node.getBoundingClientRect(), buttons = [...node.querySelectorAll('button')];
      const contains = button => {
        const child = button.getBoundingClientRect();
        return child.left >= box.left - 1 && child.right <= box.right + 1;
      };
      return { first: contains(buttons[0]), last: contains(buttons.at(-1)), left: node.scrollLeft };
    });
    const findingsBox = await strip.boundingBox();
    assert.ok(await strip.evaluate(node => {
      const box = node.getBoundingClientRect();
      return node.contains(document.elementFromPoint(box.x + 30, box.y + 20));
    }), 'the swipe starts on the findings strip');
    const firstAtStart = (await edge()).first;
    for (let i = 0; i < 3 && !(await edge()).last; i++) {
      await swipe(cdp, findingsBox.x + 30, findingsBox.y + 20, findingsBox.width - 60, 0);
    }
    const lastAfterSwipe = (await edge()).last;
    for (let i = 0; i < 3 && !(await edge()).first; i++) {
      await swipe(cdp, findingsBox.x + findingsBox.width - 30, findingsBox.y + 20, 60 - findingsBox.width, 0);
    }
    const firstAfterSwipe = (await edge()).first;
    const tools = page.getByRole('group', { name: 'כלים ליד המטריצה', exact: true });
    const drawer = page.locator('.is-matrix-inspector .els29-native-panel-wrap');
    await tools.getByRole('button', { name: 'ממצאים וחקירה', exact: true }).tap();
    await drawer.waitFor();
    const drawerBox = await drawer.boundingBox();
    const scroller = drawer.locator('.els29-native-unified-rail .els29-native-rail-scroll');
    const footer = drawer.locator('.els29-native-scan-action');
    const footerStart = await footer.boundingBox();
    const viewport = await scroller.boundingBox();
    const before = await scroller.evaluate(node => ({ top: node.scrollTop, height: node.scrollHeight, displayed: node.clientHeight, page: scrollY }));
    await swipe(cdp, viewport.x + viewport.width / 2, viewport.y + viewport.height - 14, 0, -Math.min(128, viewport.height - 24));
    const after = await scroller.evaluate(node => ({ top: node.scrollTop, page: scrollY }));
    assert.ok(firstAtStart && lastAfterSwipe && firstAfterSwipe && after.top > before.top && after.page === before.page,
      JSON.stringify({ firstAtStart, lastAfterSwipe, firstAfterSwipe, before, after }));
    assert.deepEqual(await footer.boundingBox(), footerStart, 'the scan and source buttons stay at the bottom during a swipe');
    assert.ok(footerStart.y + footerStart.height <= drawerBox.y + drawerBox.height + 1);
    const expand = drawer.getByRole('button', { name: 'הרחב', exact: true });
    await expand.press('Enter');
    await drawer.getByRole('button', { name: 'צמצם', exact: true }).waitFor();
    assert.ok((await drawer.boundingBox()).height > drawerBox.height);
    if (process.env.ELS_PANEL_SCREENSHOTS) {
      mkdirSync(process.env.ELS_PANEL_SCREENSHOTS, { recursive: true });
      await page.screenshot({ path: join(process.env.ELS_PANEL_SCREENSHOTS, 'matrix-scan-expanded-320.png') });
    }
    const scan = drawer.getByRole('textbox', { name: 'חיפוש משני במטריצה', exact: true });
    await scan.focus();
    await page.evaluate(() => {
      Object.defineProperty(visualViewport, 'height', { configurable: true, value: innerHeight - 245 });
      visualViewport.dispatchEvent(new Event('resize'));
    });
    assert.ok(await drawer.evaluate(node => node.getBoundingClientRect().bottom <= visualViewport.height + 1));
    await scan.blur();
    await page.evaluate(() => {
      delete visualViewport.height;
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await drawer.getByRole('button', { name: 'סגור כלי מטריצה', exact: true }).tap();
    // Reproduce the protected review cascade after the inline findings rail closes.
    await page.locator('.sod29-root').evaluate(el => { el.parentElement.dataset.royalReview = 'reading'; });
    await tools.getByRole('button', { name: /^מופעי החיפוש/ }).tap();
    await drawer.getByText('מופעי החיפוש', { exact: true }).waitFor();
    assert.ok(await drawer.evaluate(node => node.getBoundingClientRect().bottom < innerHeight));
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 640 });
      for (const preset of ['light', 'parchment', 'dark']) {
        await page.evaluate(preset => window.__setThemePreset(preset), preset);
        await drawer.evaluate((node, theme) => {
          node.closest('[data-royal-review]').dataset.royalReview = theme === 'dark' ? 'night' : 'reading';
        }, preset);
        assert.ok(await drawer.evaluate(opaqueSurface), `${width}/${preset}: Royal results must shield the entire drawer from underlying text`);
        assert.ok(await drawer.evaluate(node => {
          const rect = node.getBoundingClientRect();
          return rect.width >= 300 && rect.left >= 0 && rect.right <= innerWidth && rect.bottom < innerHeight
            && document.documentElement.scrollWidth <= innerWidth + 1;
        }), `${width}/${preset}: the results drawer stays inside the viewport`);
      }
    }
    await cdp.detach();
  }, { realHost: true, loadGolden: false, researchProfile: false, mobile: true, tier: 'anon' });
});

test('the cipher footer groups its actions and details, and the desktop inspector aligns with the matrix',
  { skip: !canRun, timeout: 120000 }, async () => {
  await withNative({ width: 1440, height: 900 }, async page => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => {
      window.__fixtureMatrixFirst = true;
      window.__fixtureCompactWorkspace = true;
      window.__fixtureUnifiedWorkspace = true;
      window.__openReviewedCipher({
        id: 'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9', visibility: 'public', status: 'published',
        slug: 'משיח-טבת-עשירי', title: 'משיח טבת עשירי', search_term: 'משיח טבת עשירי', scope: 'torah',
        skip_distance: 1820, corpus_id: '0b022e8eef6f9c16', start_index: 15170, direction: 'fwd', primary_number: 1820,
        positions: { findings: [{ t: 'תשעו', sh: ['1820_-1_27911'], color: 0 }], quality: { stars: 5, rarity: 50 } },
      });
    });
    const stage = page.locator('.els29-native-stage');
    const actions = page.getByRole('region', { name: 'פעולות הצופן', exact: true });
    const details = page.getByRole('region', { name: 'פרטי הצופן', exact: true });
    const tools = page.getByRole('group', { name: 'כלים ליד המטריצה', exact: true });
    const scan = tools.getByRole('button', { name: 'ממצאים וחקירה', exact: true });
    const panel = page.locator('#els29-context-panel');
    const watch = page.getByRole('group', { name: 'אפשרויות צפייה', exact: true }).getByRole('button', { name: 'צפה בצופן', exact: true });
    const research = tools.getByRole('button', { name: 'פתח למחקר', exact: true });
    await watch.waitFor();
    await research.waitFor();
    assert.equal(await actions.getByRole('button', { name: 'שמירה', exact: true }).count(), 0);
    await research.click();
    await actions.getByRole('button', { name: 'שמירה', exact: true }).waitFor();
    assert.equal(await actions.getByRole('button', { name: 'פרסם את הממצא', exact: true }).count(), 0);
    if (await panel.isVisible()) await panel.getByRole('button', { name: 'סגור כלי מטריצה', exact: true }).click();
    for (const width of [1440, 320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 900 });
      for (const theme of ['light', 'parchment', 'dark']) {
        await page.evaluate(theme => window.__setThemePreset(theme), theme);
        const [actionsBox, detailsBox, toolsBox] = await Promise.all([actions.boundingBox(), details.boundingBox(), tools.boundingBox()]);
        assert.ok(toolsBox.y <= actionsBox.y && actionsBox.y + actionsBox.height <= toolsBox.y + toolsBox.height + 1);
        assert.ok(toolsBox.y + toolsBox.height <= detailsBox.y);
        const tiles = actions.getByRole('button');
        assert.deepEqual(await tiles.allTextContents().then(labels => labels.map(label => label.replace(/\d+$/, ''))),
          ['ממצאים וחקירה', 'מופעי החיפוש', 'שמירה']);
        for(const tile of await tiles.all()) assert.ok(await tile.evaluate(button => {
          const rect=button.getBoundingClientRect();
          const icon=button.querySelector('svg').getBoundingClientRect();
          const label=button.querySelector('small').getBoundingClientRect();
          return rect.width>=44 && rect.height>=50 && icon.bottom<=label.top+1 &&
            label.left>=rect.left-1 && label.right<=rect.right+1 && button.scrollWidth<=button.clientWidth+1;
        }),width+'/'+theme);
        assert.ok(actionsBox.x >= 0 && actionsBox.x + actionsBox.width <= width + 1);
        assert.ok(await watch.evaluate(button => button.offsetHeight >= 44));
        if (process.env.ELS_PANEL_SCREENSHOTS && [320, 390, 1440].includes(width)) {
          await actions.evaluate(element => element.scrollIntoView({ block: 'center' }));
          await page.screenshot({ path: join(process.env.ELS_PANEL_SCREENSHOTS, `matrix-footer-${width}-${theme}.png`) });
        }
      }
    }
    await details.getByText('מספרי עוגן ומשמעות הצופן', { exact: true }).click();
    await details.getByRole('link', { name: '1820', exact: true }).waitFor();
    await details.getByText('משיח זה תדר', { exact: true }).click();
    assert.match(await details.getByText(/אזכורי הזמן במקור/).textContent(), /תשע/);
    await page.setViewportSize({ width: 1440, height: 900 });
    await scan.click();
    await panel.waitFor();
    await page.waitForFunction(() => document.querySelector('.is-matrix-inspector .els29-native-panel-wrap')
      ?.style.getPropertyValue('--els29-inspector-height'));
    const stageBox = await stage.boundingBox();
    const panelBox = await panel.boundingBox();
    const bottom = await panel.getByRole('button', { name: 'סרוק לאורך הציר הנבחר', exact: true }).boundingBox();
    assert.ok(panelBox.x + panelBox.width <= stageBox.x);
    assert.ok(Math.abs(panelBox.y - stageBox.y) <= 2);
    assert.ok(Math.abs(panelBox.y + panelBox.height - (stageBox.y + stageBox.height)) <= 2);
    assert.ok(bottom.y + bottom.height <= panelBox.y + panelBox.height);
    if (process.env.ELS_PANEL_SCREENSHOTS) {
      await page.screenshot({ path: join(process.env.ELS_PANEL_SCREENSHOTS, 'matrix-aligned-scan-desktop.png') });
    }
  }, { realHost: true, loadGolden: false, researchProfile: false, tier: 'anon' });
});

test('an empty two-word search offers an editable crossing and waits for the guest to submit it',
  { skip: !canRun, timeout: 120000 }, async () => {
  await withNative({ width: 360, height: 640 }, async page => {
    await page.evaluate(() => {
      window.__fixtureCompactWorkspace = true;
      window.__fixtureUnifiedWorkspace = true;
      window.__forceParentRender();
    });
    const search = page.locator('#els29-query');
    await search.getByRole('textbox', { name: 'מילה או ביטוי', exact: true }).fill('צוריאל קטגוריה');
    await search.getByRole('button', { name: 'חפש בתורה', exact: true }).tap();
    const proposal = page.getByRole('form', { name: 'הצעה לחיפוש מוצלב', exact: true });
    await proposal.waitFor({ timeout: 45000 });
    if (process.env.ELS_PANEL_SCREENSHOTS) {
      mkdirSync(process.env.ELS_PANEL_SCREENSHOTS, { recursive: true });
      await page.screenshot({ path: join(process.env.ELS_PANEL_SCREENSHOTS, 'empty-cross-search-360.png') });
    }
    assert.equal(await proposal.getByRole('textbox', { name: 'מונח ראשון', exact: true }).inputValue(), 'צוריאל');
    const second = proposal.getByRole('textbox', { name: 'מונח שני', exact: true });
    const submit = proposal.getByRole('button', { name: 'חפש הצלבה', exact: true });
    assert.ok(await submit.evaluate(node => node.getBoundingClientRect().bottom
      <= node.closest('.els29-native-panel-wrap').getBoundingClientRect().bottom + 1), 'the suggested action is visible without scrolling');
    assert.equal(await second.inputValue(), 'קטגוריה');
    const searches = () => page.evaluate(() => (window.__hostLog || []).filter(event => event.type === 'native-search').map(event => event.request));
    assert.equal((await searches()).length, 1);
    await second.fill('צוריאל');
    assert.ok(await submit.isDisabled());
    await second.fill('פולייס');
    await submit.tap();
    await page.waitForFunction(() => window.__state?.search?.crossB === 'פולייס' && window.__operation?.status === 'done', null, { timeout: 60000 });
    assert.deepEqual((await searches()).map(request => [request.kind, request.scope, request.axis, request.term]), [
      ['regular', 'torah', undefined, 'צוריאל קטגוריה'],
      ['cross', 'torah', 'צוריאל', 'פולייס'],
    ]);
    assert.equal(await proposal.count(), 0);
    assert.equal(await page.evaluate(() => window.__state.axis.hitId), '14870_-1_251278');
  }, { realHost: true, loadGolden: false, researchProfile: false, mobile: true, tier: 'anon' });
});

test('the gold in-matrix discovery shows verified local findings one at a time from fullscreen without research mode',
  { skip: !canRun, timeout: 90000 }, async () => {
  await withNative({ width: 390, height: 844 }, async page => {
    await page.evaluate(() => {
      window.__fixtureMatrixFirst = true;
      window.__fixtureCompactWorkspace = true;
      window.__fixtureUnifiedWorkspace = true;
      window.__fixtureMatrixArrival = true;
      window.__openReviewedCipher({
        id: 'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9', visibility: 'public', status: 'published',
        title: 'משיח טבת עשירי', search_term: 'משיח טבת עשירי', scope: 'torah', skip_distance: 1820,
        corpus_id: '0b022e8eef6f9c16', start_index: 15170, direction: 'fwd',
        positions: { findings: [{ t: 'אליהו', sh: ['1820_1_27914'], color: '#e0851b' }] },
      });
    });
    const stage = page.locator('.els29-native-stage');
    const discover = stage.getByRole('button', { name: 'גלה עוד ממצאים', exact: true });
    const viewport = stage.locator('.els29-native-matrix-scroll');
    await page.waitForFunction(() => document.querySelector('.els29-matrix-discover')?.disabled === false);
    await viewport.locator('.is-finding').first().waitFor();
    await page.locator('.els29-inline-player').waitFor({state:'hidden'});
    const original = await viewport.locator('.is-axis,.is-finding,.is-source-text').evaluateAll(cells => cells.map(cell => cell.dataset.elsIndex));
    assert.ok(original.length > 12);
    await stage.locator('.els29-matrix-discovery').getByRole('button', { name: 'מסך מלא', exact: true }).click();
    await page.locator('.els29-native-classic.is-fullscreen').waitFor();
    await page.getByRole('button', { name: 'גלה עוד ממצאים', exact: true }).waitFor();
    const fullscreenZoom = page.getByRole('group', { name: 'זום במטריצה', exact: true });
    assert.equal(await fullscreenZoom.count(), 1);
    assert.equal(await fullscreenZoom.getByRole('button', { name: 'הגדל מטריצה', exact: true }).isVisible(), true);
    const [grid, button] = await Promise.all([viewport.boundingBox(), discover.boundingBox()]);
    if (!(grid.height >= 300 && button.height >= 44 && button.y + button.height <= 844)) {
      const layout = await viewport.evaluate(view => {
        const measure = node => {
          const css = getComputedStyle(node), box = node.getBoundingClientRect();
          return { name: node.className, y: box.y, height: box.height, rows: css.gridTemplateRows, display: css.display, minHeight: css.minHeight, maxHeight: css.maxHeight };
        };
        return [measure(view), measure(view.parentElement), ...[...view.parentElement.children].map(measure),
          measure(view.closest('.els29-native-stage')), ...[...view.closest('.els29-native-stage').children].map(measure)];
      });
      assert.fail(JSON.stringify({ grid, button, layout }));
    }
    await viewport.evaluate(node => {
      window.__discoveryCameraFrames = [];
      const original = node.scrollTo.bind(node);
      node.scrollTo = options => {
        if (options?.behavior === 'smooth') window.__discoveryCameraFrames.push(
          Math.abs(options.left - node.scrollLeft) + Math.abs(options.top - node.scrollTop));
        return original(options);
      };
    });
    await discover.click();
    await page.waitForFunction(() => document.querySelector('.els29-matrix-discovery').textContent.includes('עצור תנועה'));
    const verifyOriginal = async () => {
      const marks = await viewport.locator('.is-axis,.is-finding,.is-source-text').evaluateAll(cells => cells.map(cell => cell.dataset.elsIndex));
      assert.ok(original.every(index => marks.includes(index)));
      return marks.length;
    };
    const firstFrame = await verifyOriginal();
    assert.ok(await viewport.locator('[data-present-concealed=true]').count() > 0);
    assert.equal(await page.getByRole('complementary', { name: 'חלונית גילוי' }).isVisible(), false);
    await stage.locator('.els29-matrix-discovery').getByRole('status').getByText(/אומת.*במטריצה/).waitFor();
    assert.ok(await verifyOriginal() > firstFrame);
    assert.equal(await viewport.locator('[data-present-concealed=true]').count(), 0);
    assert.ok(await page.evaluate(() => window.__discoveryCameraFrames.every(distance => distance >= 1)),
      'discovery moves only when the target needs revealing');
    assert.equal(await page.evaluate(() => window.__state.axis.hitId), '1820_1_15170');
    assert.equal(await page.evaluate(() => window.__lensRuns.length), 1);
    assert.deepEqual(await page.evaluate(() => [window.__lens.lens, window.__lens.plan.mode, window.__lens.modelCalls]), ['matrix-lexicon', 'language', 0]);
    assert.equal(await page.evaluate(() => window.__state.findings.some(word => word.t === 'אליהו' && word.hits.some(hit => hit.hitId === '1820_1_27914' && hit.verified))), true);
    if (process.env.ELS_PANEL_SCREENSHOTS) {
      await page.screenshot({ path: join(process.env.ELS_PANEL_SCREENSHOTS, 'matrix-discovery-fullscreen-390.png') });
    }
    await stage.getByRole('button', { name: 'סרט אות אחר אות', exact: true }).click();
    const player = stage.getByRole('group', { name: 'מצלמה והצגת המטריצה', exact: true });
    await player.getByLabel('שניות לכל אות').waitFor();
    await player.getByRole('button', { name: 'הבא', exact: true }).waitFor();
    const fullscreenTools = page.locator('.els29-native-classic.is-fullscreen').getByRole('group', { name: 'כלי המטריצה', exact: true });
    if (process.env.ELS_PANEL_SCREENSHOTS) {
      await page.screenshot({ path: join(process.env.ELS_PANEL_SCREENSHOTS, 'matrix-film-fullscreen-390.png') });
    }
    await fullscreenTools.getByRole('button', { name: 'ממצאים וחקירה', exact: true }).click();
    await page.getByRole('textbox', { name: 'חיפוש משני במטריצה', exact: true }).waitFor();
    assert.equal(await player.isVisible(), false);
    await fullscreenTools.getByRole('button', { name: 'פתח למחקר', exact: true }).click();
    await fullscreenTools.getByRole('button', { name: 'כלי מחקר', exact: true }).waitFor();
    assert.equal(await page.evaluate(() => window.__state.axis.hitId), '1820_1_15170');
    await fullscreenTools.getByRole('button', { name: 'חזור לצפייה', exact: true }).click();
    await fullscreenTools.getByRole('button', { name: 'יציאה ממסך מלא', exact: true }).click();
    await page.locator('.els29-native-classic.is-fullscreen').waitFor({ state: 'hidden' });
    assert.equal(await page.getByRole('button', { name: 'פתח למחקר', exact: true }).getAttribute('aria-pressed'), 'false');
  }, { realHost: true, loadGolden: false, researchProfile: false, mobile: true, tier: 'anon' });
});

test('unified saved cipher finishes the automatic introduction with findings visible and save in research', {skip:!canRun,timeout:75000}, async()=>{
  await withNative({width:390,height:900},async page=>{
    await page.evaluate(()=>{
      window.__fixtureMatrixFirst=true;window.__fixtureCompactWorkspace=true;window.__fixtureUnifiedWorkspace=true;
      window.__fixtureMatrixArrival=true;
      window.__openingWords=[];
      new MutationObserver(()=>{
        const label=document.querySelector('.els29-inline-player .els29-compact-word')?.textContent;
        if(label&&window.__openingWords.at(-1)!==label)window.__openingWords.push(label);
      }).observe(document.body,{childList:true,characterData:true,subtree:true});
      window.__openReviewedCipher({id:'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9',title:'משיח טבת עשירי',
        visibility:'public',status:'published',search_term:'משיח טבת עשירי',scope:'torah',skip_distance:1820,
        corpus_id:'0b022e8eef6f9c16',start_index:15170,direction:'fwd',
        positions:{findings:[{t:'אליהו',sh:['1820_1_27914'],color:'#e0851b'}]}});
    });
    const player=page.locator('.els29-inline-player');
    const grid=page.locator('.els29-native-matrix-scroll');
    const save=page.getByRole('button',{name:'שמירה',exact:true});
    await player.getByRole('button',{name:'עצור',exact:true}).waitFor();
    assert.equal(await page.locator('.is-cipher-presenting').count(),0);
    assert.equal(await save.isVisible(),false);
    await grid.locator('.is-finding').first().waitFor();
    await player.waitFor({state:'hidden',timeout:30000});
    assert.deepEqual(await page.evaluate(()=>window.__openingWords),['משיח','טבת','עשירי','אליהו']);
    assert.equal(await save.isVisible(),false);
    assert.equal(await grid.isVisible(),true);
    assert.equal(await page.evaluate(()=>window.__state.axis.hitId),'1820_1_15170');
    await page.getByRole('button',{name:'צפה בצופן',exact:true}).click();
    await player.getByRole('button',{name:'עצור',exact:true}).waitFor();
    const finding=page.getByRole('group',{name:'ממצאי הצופן לפי סדר ההצגה'}).getByRole('button',{name:'אליהו',exact:true});
    await finding.click();
    await player.waitFor({state:'hidden'});
    assert.equal(await finding.getAttribute('aria-pressed'),'true');
    assert.ok(await grid.locator('[data-finding-current=true]').count()>0);
    await page.getByRole('button',{name:'פתח למחקר',exact:true}).click();
    await save.waitFor();
  },{realHost:true,loadGolden:false,researchProfile:false,mobile:true});
});

test('research arranges findings with touch, keyboard and undo without altering the verified matrix', {skip:!canRun,timeout:90000},async()=>{
  await withNative({width:390,height:844},async page=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(()=>{
      window.__fixtureMatrixFirst=true;window.__fixtureCompactWorkspace=true;window.__fixtureUnifiedWorkspace=true;
      window.__openSavedMatrix({id:'research-layout-fixture',title:'תורה קדשה',search_term:'תורה קדשה',scope:'torah',
        status:'published',visibility:'public',skip_distance:10065,start_index:50890,direction:'fwd',corpus_id:'0b022e8eef6f9c16',
        positions:{findings:[
          {t:'התורה',sh:['20132_-1_131400'],color:'#2f9e5a'},
          {t:'אמיתית',sh:['10066_-1_111271'],color:'#3b82d6'},
          {t:'בריתאור',sh:['2_1_60935'],color:'#e0851b'},
        ]}});
    });
    const tools=page.getByRole('group',{name:'כלים ליד המטריצה'});
    const research=tools.getByRole('button',{name:'פתח למחקר',exact:true});
    const viewing=tools.getByRole('button',{name:'חזור לצפייה',exact:true});
    const strip=page.getByRole('group',{name:'ממצאי הצופן לפי סדר ההצגה'});
    const zoom=page.getByRole('group',{name:'זום במטריצה',exact:true});
    const terms=()=>strip.locator('[data-els-order-term]').evaluateAll(items=>items.map(item=>item.dataset.elsOrderTerm));
    const original=['התורה','אמיתית','בריתאור'];
    await research.waitFor();
    assert.match(await research.getAttribute('class'),/is-primary/);
    assert.equal(await strip.locator('.els29-order-handle').count(),0);
    assert.equal(await zoom.count(),1);
    assert.equal(await page.getByRole('button',{name:'שתף מטריצה',exact:true}).count(),1);
    if(process.env.ELS_PANEL_SCREENSHOTS) {
      await tools.evaluate(node=>node.scrollIntoView({block:'center'}));
      await page.screenshot({path:join(process.env.ELS_PANEL_SCREENSHOTS,'matrix-opening-research-390.png')});
    }
    await research.click();
    const handle=strip.getByRole('button',{name:'שנה את סדר התורה בהצגה'});
    await handle.waitFor();
    assert.match(await viewing.getAttribute('class'),/is-primary/);
    assert.equal(await zoom.count(),1);
    assert.equal(await page.getByRole('button',{name:'מסך מלא',exact:true}).count(),1);
    const initialZoom=await zoom.locator('span').textContent();
    await zoom.getByRole('button',{name:'הגדל מטריצה',exact:true}).click();
    await page.waitForFunction(value=>document.querySelector('.els29-unified-view-toolbar .els29-native-view-controls span')?.textContent!==value,initialZoom);
    await zoom.getByRole('button',{name:'הקטן מטריצה',exact:true}).click();
    for (const width of [320,360,390,430,1440]) {
      await page.setViewportSize({width,height:900});
      for(const theme of ['light','parchment','dark']){
        await page.evaluate(theme=>window.__setThemePreset(theme),theme);
        assert.ok(await tools.evaluate(node=>[...node.querySelectorAll('button'),...document.querySelectorAll('.els29-unified-view-toolbar:not([hidden]) button:not([hidden] *)')].every(button=>{
          const rect=button.getBoundingClientRect();
          return rect.height>=44&&rect.left>=0&&rect.right<=innerWidth+1;
        })),`${width}/${theme}`);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
        if(process.env.ELS_PANEL_SCREENSHOTS&&[320,390,1440].includes(width)){
          await strip.evaluate(node=>node.scrollIntoView({block:'center'}));
          await page.screenshot({path:join(process.env.ELS_PANEL_SCREENSHOTS,`matrix-order-${width}-${theme}.png`)});
        }
      }
    }
    await page.setViewportSize({width:390,height:844});
    await strip.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
    const target=strip.getByRole('button',{name:'בריתאור',exact:true});
    const [from,to]=await Promise.all([handle.boundingBox(),target.boundingBox()]);
    const cdp=await page.context().newCDPSession(page);
    const point=rect=>({x:rect.x+rect.width/2,y:rect.y+rect.height/2});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(from)]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(to)]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.deepEqual(await terms(),['אמיתית','בריתאור','התורה']);
    await handle.press('Delete');
    assert.deepEqual(await terms(),['אמיתית','בריתאור']);
    const undo=page.getByRole('button',{name:'בטל שינוי',exact:true});
    await undo.click();
    assert.deepEqual(await terms(),['אמיתית','בריתאור','התורה']);
    await strip.getByRole('button',{name:'הסר את בריתאור מההצגה'}).tap();
    assert.deepEqual(await terms(),['אמיתית','התורה']);
    await viewing.click();
    assert.equal(await strip.locator('.els29-order-handle').count(),0);
    await page.getByRole('button',{name:'צפה בצופן',exact:true}).click();
    const player=page.getByRole('group',{name:'מצלמה והצגת המטריצה',exact:true});
    for(const [index,term] of ['תורה','קדשה','אמיתית','התורה'].entries()){
      if(index)await player.getByRole('button',{name:'הבא',exact:true}).click();
      assert.equal(await player.getByRole('status').textContent(),term);
    }
    const chosen=strip.getByRole('button',{name:'אמיתית',exact:true});
    await chosen.click();
    assert.equal(await player.count(),0);
    assert.equal(await chosen.getAttribute('aria-pressed'),'true');
    assert.notEqual(await chosen.evaluate(node=>getComputedStyle(node).boxShadow),
      await strip.getByRole('button',{name:'התורה',exact:true}).evaluate(node=>getComputedStyle(node).boxShadow));
    assert.ok(await page.locator('.els29-native-matrix-scroll [data-finding-current=true]').count()>0);
    assert.deepEqual(await page.evaluate(()=>window.__state.findings.map(item=>item.t)),original);
    assert.equal(await page.evaluate(()=>window.__state.axis.hitId),'10065_1_50890');
    assert.equal(await page.evaluate(()=>window.__hostLog.filter(message=>message.type==='update-findings').length),0);
    await cdp.detach();
  },{realHost:true,loadGolden:false,researchProfile:false,mobile:true,tier:'admin'});
});

test('a fitted matrix stays still and a cropped matrix pans just enough to reveal a selected finding', {skip:!canRun,timeout:90000},async()=>{
  await withNative({width:1440,height:1050},async page=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(()=>{
      window.__fixtureMatrixFirst=true;window.__fixtureCompactWorkspace=true;window.__fixtureUnifiedWorkspace=true;
      window.__openSavedMatrix({id:'camera-size-fixture-small',status:'published',visibility:'public',
        title:'תורה',search_term:'תורה',scope:'torah',skip_distance:2,start_index:8468,direction:'fwd',corpus_id:'0b022e8eef6f9c16'});
    });
    const viewport=page.locator('.els29-native-stage .els29-native-matrix-scroll');
    const watch=page.getByRole('button',{name:'צפה בצופן',exact:true});
    await viewport.locator('.is-axis').first().waitFor();
    await viewport.evaluate(view=>{
      window.__cameraOffsets=[];
      const scroll=view.scrollTo.bind(view);
      view.scrollTo=position=>{
        window.__cameraOffsets.push([position.left-view.scrollLeft,position.top-view.scrollTop]);
        return scroll(position);
      };
    });
    assert.ok(await viewport.evaluate(view=>view.scrollWidth<=view.clientWidth+1&&view.scrollHeight<=view.clientHeight+1));
    await watch.click();
    await page.getByRole('group',{name:'מצלמה והצגת המטריצה',exact:true}).getByText('תורה',{exact:true}).waitFor();
    assert.deepEqual(await page.evaluate(()=>window.__cameraOffsets.filter(offset=>offset.some(value=>Math.abs(value)>1))),[]);
    await page.setViewportSize({width:320,height:684});
    await page.evaluate(()=>window.__openSavedMatrix({id:'camera-size-fixture-large',status:'published',visibility:'public',
      title:'משיח טבת עשירי',search_term:'משיח טבת עשירי',scope:'torah',skip_distance:1820,start_index:15170,direction:'fwd',corpus_id:'0b022e8eef6f9c16',
      positions:{findings:[{t:'אליהו',sh:['1820_1_27914'],color:'#e0851b'}]}}));
    const strip=page.getByRole('group',{name:'ממצאי הצופן לפי סדר ההצגה'});
    const finding=strip.getByRole('button',{name:'אליהו',exact:true});
    await finding.waitFor();
    await strip.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
    const clip=await viewport.evaluate(view=>{
      const cell=view.querySelector('[data-els-index="27914"]');
      const viewport=view.getBoundingClientRect();
      const left=viewport.left+view.clientLeft, right=left+view.clientWidth;
      for(const edge of [0,view.scrollWidth,-view.scrollWidth]){
        view.scrollLeft=edge;
        const bounds=cell.getBoundingClientRect();
        const horizontal=bounds.left<left?bounds.left-left:Math.max(0,bounds.right-right);
        if(Math.abs(horizontal)>1)return horizontal;
      }
      return 0;
    });
    assert.ok(Math.abs(clip)>1,'the large matrix has a finding outside the viewport');
    await finding.click();
    const revealed=await viewport.evaluate(view=>{
      const box=view.getBoundingClientRect(),cell=view.querySelector('[data-els-index="27914"]').getBoundingClientRect();
      const start=box.left+view.clientLeft,end=start+view.clientWidth;
      return Math.min(Math.abs(cell.left-start),Math.abs(cell.right-end));
    });
    assert.ok(revealed<=2,`the camera should bring the finding to the nearest edge (${revealed})`);
  },{realHost:true,loadGolden:false,researchProfile:false,tier:'anon'});
});

test('337 reliability: consent, guest return, member retry, reload and private receipt on mobile',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
 await withNative({width:390,height:844},async page=>{
   const consent=page.getByLabel('שמור טיוטה בכרטיסייה הזאת לשחזור אחרי רענון או התחברות');
   const saveAction=page.getByRole('button',{name:'שמור ופרסם את הצופן',exact:true});
   const restore=page.getByRole('button',{name:'שחזר טיוטה',exact:true});
   const note=page.getByRole('textbox',{name:'מה רואים בצופן?',exact:true});
   const shot=async name=>{
     if(process.env.ELS_SCREENSHOT_DIR)await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,name)});
   };
   await saveAction.waitFor();
   assert.equal(await page.evaluate(()=>Object.keys(sessionStorage).some(key=>key.startsWith('sod1820:els-recovery:'))),false);
   assert.equal(await consent.isVisible(),false);
   const axis=await page.evaluate(()=>window.__state.axis.hitId);
   await saveAction.scrollIntoViewIfNeeded();
   assert.ok((await saveAction.boundingBox()).height>=44);
   await shot('els-337-matrix-save-mobile.png');
   await saveAction.click();
   await consent.check();
   assert.equal(await page.locator('.els29-native-save').getByLabel('שמור טיוטה בכרטיסייה הזאת לשחזור אחרי רענון או התחברות').isChecked(),true);
   const login=page.getByRole('link',{name:'היכנסו לחשבון כדי לשמור'});
   assert.equal(new URL(await login.getAttribute('href'),page.url()).searchParams.get('returnTo'),'/code?mode=research');
   assert.equal(await note.count(),0);
   await page.evaluate(()=>sessionStorage.setItem('fixture-tier-after-login','registered'));
   await page.reload();
   await restore.waitFor();
   await restore.scrollIntoViewIfNeeded();
   await shot('els-337-recovery-mobile.png');
   await restore.click();
   await page.waitForFunction(id=>window.__state?.verification?.state==='MATCH'&&window.__state?.axis?.hitId===id,axis);
   await note.waitFor();
   assert.equal(await saveAction.getAttribute('aria-expanded'),'true','restoring opens the save sheet');
   const text='ממצא בדיקה מבודדת לשחזור לאחר רענון.';
   await note.fill(text);
   await page.evaluate(()=>window.__saveFails=true);
   await activate(page,'שמירת צופן');
   await page.locator('.els29-native-save-result [role=alert]').waitFor();
   assert.equal(await note.inputValue(),text);
   await page.reload();
   await restore.click();
   await page.waitForFunction(id=>window.__state?.axis?.hitId===id,axis);
   await note.waitFor();
   await page.waitForFunction(expected=>document.querySelector('.els29-native-save textarea')?.value===expected,text);
   await activate(page,'שמירת צופן');
   await page.locator('.els29-native-save-result [data-state=success]').waitFor();
   const reopen=page.getByRole('link',{name:'פתח את הצופן השמור',exact:true});
   assert.match(await reopen.getAttribute('href'),/^\/code\?/);
   await reopen.scrollIntoViewIfNeeded();
   await shot('els-337-receipt-mobile.png');
   assert.equal(await page.evaluate(()=>window.__savedRows[0].visibility),'private');
   assert.equal(await page.evaluate(()=>window.__publicUploads||0),0);
 },{realHost:true,mobile:true,tier:'anon'});
});

test('337 reliability: one action id correlates rate limit and terminal measurement and retains the prior matrix',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:90000},async()=>{
 await withNative({width:390,height:844},async page=>{
   const previous=await page.evaluate(()=>window.__state.axis.hitId);
   await page.evaluate(()=>{window.__bridgeCalls=[];window.__fixtureRateLimited=true;});
   await page.getByRole('textbox',{name:/^מונח(?: ראשון)?$/}).fill('יהוה');
   await activate(page,'חפש');
   await page.waitForFunction(()=>window.__operation?.status==='error');
   assert.equal(await page.evaluate(()=>window.__state.axis.hitId),previous);
   await page.locator('.els29-native-notice').filter({hasText:'הגעתם למגבלת הבקשות.'}).waitFor();
   const calls=await page.evaluate(()=>window.__bridgeCalls);
   assert.ok(calls.length>=1);
   assert.ok(calls.every(row=>row.interactionId===calls[0].interactionId));
   for(let i=0;i<20&&!page.__elsTelemetry.some(row=>row.p_event_type==='operation_finished'&&row.p_props.operation_id===calls[0].interactionId);i++)await page.waitForTimeout(50);
   const terminal=page.__elsTelemetry.find(row=>row.p_event_type==='operation_finished'&&row.p_props.operation_id===calls[0].interactionId);
   assert.ok(terminal,'a terminal measurement is sent with the same interaction id');
   assert.equal(terminal.p_props.outcome,'failed');
   assert.equal('reason' in terminal.p_props,false);
 },{realHost:true,mobile:true,telemetry:true,tier:'registered'});
});

test('337 mobile save keeps its actions reachable on a short screen',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:150000},async()=>{
  for(const unified of [false,true]) await withNative({width:320,height:568},async page=>{
    if(unified){
      await page.evaluate(()=>{
        window.__fixtureUnifiedWorkspace=true;
        window.__openSavedMatrix({id:'mobile-save-layout',title:'תורה קדשה',search_term:'תורה קדשה',scope:'torah',
          status:'published',visibility:'public',skip_distance:10065,start_index:50890,direction:'fwd',corpus_id:'0b022e8eef6f9c16',positions:{}});
      });
      await page.waitForFunction(()=>!!document.querySelector('.is-unified-workspace')&&window.__state?.verification?.state==='MATCH');
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    const dock=page.getByRole('toolbar',{name:'מסלול המחקר והפעולות הזמינות עכשיו',exact:true});
    const save=page.locator('#els29-context-panel .els29-native-save');
    const launch=unified
      ? page.getByRole('group',{name:'שמירה ופרסום',exact:true}).getByRole('button',{name:'שמירה',exact:true})
      : dock.getByRole('button',{name:'שמירה',exact:true});
    if (unified) await page.locator('.sod29-root').evaluate(el => { el.parentElement.dataset.royalReview = 'night'; });
    const submit=save.locator('button[type=submit]');
    const privacy=save.getByRole('checkbox',{name:'פרסם בספרייה המרכזית (פתוח לכולם)',exact:true});
    for(const width of [320,360,390,430]){
      await page.setViewportSize({width,height:568});
      await launch.tap();
      await save.waitFor();
      if (unified) assert.ok(await page.locator('.els29-native-panel-wrap.has-save-panel:visible').evaluate(opaqueSurface),
        `${width}: Royal save must shield its controls outside the results inspector`);
      await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='סגור כלי מטריצה');
      for(const control of [privacy,submit]){
        assert.ok(await control.evaluate(element=>{
          const b=element.getBoundingClientRect();
          const viewport=element.closest('.els29-native-save').getBoundingClientRect();
          return b.top>=viewport.top&&b.bottom<=viewport.bottom&&
            element.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
        }),`${width}: the control is visible and unobscured before scrolling`);
      }
      assert.equal(await privacy.isChecked(),false);
      if(width===320&&process.env.ELS_SCREENSHOT_DIR){
        await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,unified?'els-337-save-footer-mobile.png':'els-337-save-footer-mobile-dock.png')});
      }
      if(width!==430)await page.getByRole('button',{name:'סגור כלי מטריצה',exact:true}).tap();
    }
    const note=save.getByRole('textbox',{name:'מה רואים בצופן?',exact:true});
    await note.tap();
    await note.fill('שמירה פרטית לבדיקה במסך נמוך.');
    await page.evaluate(()=>{
      Object.defineProperty(visualViewport,'height',{configurable:true,value:innerHeight-240});
      visualViewport.dispatchEvent(new Event('resize'));
    });
    const keyboardLayout=await submit.evaluate(button=>{
      const panel=button.closest('.els29-native-panel-wrap');
      return {bottom:button.getBoundingClientRect().bottom, viewport:visualViewport.height,
        panelBottom:panel.getBoundingClientRect().bottom, inset:getComputedStyle(panel).bottom,
        insetProperty:getComputedStyle(panel).getPropertyValue('--els29-keyboard-inset'),
        focused:document.activeElement?.tagName};
    });
    assert.ok(keyboardLayout.bottom<=keyboardLayout.viewport,JSON.stringify(keyboardLayout));
    await page.evaluate(()=>{
      delete visualViewport.height;
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await submit.tap();
    await save.locator('[data-state=success]').waitFor();
    assert.equal(await page.evaluate(()=>window.__savedRows.at(-1).visibility),'private');
    await save.getByRole('link',{name:'צפנים שפורסמו',exact:true}).scrollIntoViewIfNeeded();
    assert.ok(await save.getByRole('link',{name:'צפנים שפורסמו',exact:true}).evaluate(element=>{
      const b=element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
    }),'links below the form are still reachable');
  },{realHost:true,mobile:true,tier:'registered',fullFrame:true});
});

test('337 fullscreen search stays reachable when switching to and from matrix tools',
 {skip:!canRun,timeout:120000},async()=>{
  await withNative({width:390,height:640},async page=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(()=>{
      window.__fixtureMatrixFirst=true;
      window.__fixtureCompactWorkspace=true;
      window.__fixtureUnifiedWorkspace=true;
      window.__fixtureMatrixArrival=true;
      window.__openReviewedCipher({
        id:'ed87c3f7-69a3-4ce9-9b93-a1f1985143a9',visibility:'public',status:'published',
        title:'משיח טבת עשירי',search_term:'משיח טבת עשירי',scope:'torah',skip_distance:1820,
        corpus_id:'0b022e8eef6f9c16',start_index:15170,direction:'fwd',positions:{},
      });
    });
    await page.waitForFunction(()=>document.querySelector('.els29-matrix-discover')?.disabled===false);
    await page.evaluate(()=>{document.querySelector('.els29-native-classic').requestFullscreen=undefined;});
    await page.locator('.els29-matrix-discovery').getByRole('button',{name:'מסך מלא',exact:true}).tap();
    const workspace=page.locator('.els29-native-classic.is-fullscreen');
    await workspace.waitFor();
    const strip=workspace.getByRole('group',{name:'כלי המטריצה',exact:true});
    await strip.getByRole('button',{name:'פתח למחקר',exact:true}).tap();
    await strip.getByRole('button',{name:'חזור לצפייה',exact:true}).waitFor();
    const search=strip.getByRole('button',{name:'חלון החיפוש',exact:true});
    const findings=strip.getByRole('button',{name:'ממצאים וחקירה',exact:true});
    const results=strip.getByRole('button',{name:'מופעי החיפוש',exact:true});
    const query=workspace.locator('#els29-query');
    const word=query.getByRole('textbox',{name:'מילה או ביטוי',exact:true});
    const inspector=workspace.locator('#els29-context-panel');
    const viewport=workspace.locator('.els29-native-matrix-scroll');
    const axis=await page.evaluate(()=>window.__state.axis.hitId);
    const inFront=control=>control.evaluate(node=>{
      const rect=node.getBoundingClientRect();
      return node.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
    });
    await results.tap();
    await inspector.waitFor();
    await search.tap();
    await word.waitFor();
    if(process.env.ELS_SCREENSHOT_DIR)await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,'els-337-fullscreen-search.png')});
    assert.ok(await inFront(word),'the results cannot cover the search input');
    assert.equal(await inspector.isVisible(),false);
    await query.getByLabel('אפשרויות חיפוש',{exact:true}).tap();
    await query.getByRole('button',{name:'חיפוש מתקדם',exact:true}).tap();
    const advanced=query.getByRole('textbox',{name:'מונח לחיפוש מתקדם',exact:true});
    await advanced.waitFor();
    assert.ok(await inFront(advanced),'advanced search is visible inside the search panel');
    assert.ok(await inFront(query.getByRole('heading',{name:'חיפוש מדויק, בקצב שלכם'})),
      'the start of the advanced form is not clipped by the search options');
    if(process.env.ELS_SCREENSHOT_DIR)await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,'els-337-fullscreen-advanced.png')});
    await query.getByRole('button',{name:'חיפוש רגיל',exact:true}).tap();
    await query.getByLabel('אפשרויות חיפוש',{exact:true}).tap();
    await findings.tap();
    await inspector.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).waitFor();
    assert.equal(await query.isVisible(),false);
    await search.tap();
    await word.fill('צוריאל קטגוריה');
    await page.evaluate(()=>{window.__fixtureHoldOps=['page'];});
    await query.getByRole('button',{name:'חפש בתורה',exact:true}).tap();
    await page.waitForFunction(()=>Boolean(window.__fixtureReleaseHeld)&&window.__operation?.status==='searching');
    assert.equal(await query.isVisible(),false);
    assert.equal(await viewport.isVisible(),true);
    assert.equal(await page.evaluate(()=>window.__state.axis.hitId),axis);
    await search.tap();
    await word.fill('שלום');
    await page.evaluate(()=>{window.__fixtureHoldOps=null;window.__fixtureReleaseHeld();});
    await page.waitForFunction(()=>window.__operation?.status==='empty');
    assert.ok(await inFront(word),'late results leave the next search draft visible');
    assert.equal(await word.inputValue(),'שלום');
    assert.equal(await inspector.isVisible(),false);
    assert.equal(await results.getAttribute('aria-expanded'),'false');
    await search.tap();
    assert.equal(await workspace.count(),1);
    await inspector.getByRole('form',{name:'הצעה לחיפוש מוצלב',exact:true}).waitFor();
    await inspector.getByRole('button',{name:'סגור כלי מטריצה',exact:true}).tap();
    await workspace.getByText('אין כרגע מופע מאומת להצגה',{exact:true}).waitFor();
    await search.tap();
    assert.ok(await inFront(search),'an empty-search notice cannot move the toolbar behind the search window');
    await word.fill('תורה');
    await query.getByRole('button',{name:'חפש בתורה',exact:true}).tap();
    await page.waitForFunction(()=>window.__operation?.status==='done'&&window.__state?.termRaw==='תורה');
    await inspector.getByRole('button',{name:'סגור כלי מטריצה',exact:true}).tap();
    assert.ok(await viewport.isVisible());
    assert.equal(await workspace.evaluate(node=>node.scrollTop),0);
  },{realHost:true,loadGolden:false,mobile:true,tier:'registered'});
});

test('automatic matrix image: mobile private poster gives way to verified grid, bad or absent images still load',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  await withNative({width:390,height:844},async page=>{
    const image = await page.evaluate(async()=>{
      const { createElsPublicationMedia } = await import('/src/components/experience2029/elsMatrixCard2029.js');
      const { matrixImageReceipt } = await import('/src/lib/elsMatrixImage.js');
      const media=await createElsPublicationMedia({...window.__state,displayTitle:'תורה קדשה',authorName:'חוקר לדוגמה'},{privateSave:true});
      return matrixImageReceipt(media);
    });
    assert.equal(image.status,'ready');
    const row=await privacyRecord(page,{title:'תורה קדשה',positions:{findings:[],matrixImage:image}});
    const stage=page.locator('.els29-native-stage');
    const poster=stage.getByAltText('תמונת המטריצה השמורה');
    const shots=process.env.ELS_COMPACT_AUTO_CAPTURE_DIR;
    for(const kind of ['ready','failed','not_created','broken']){
      await page.evaluate(({row,kind})=>{
        window.__fixtureHoldVerification=true;
        window.__fixtureReleaseVerification=null;
        window.__fixtureMatrixFirst=true;
        window.__fixtureCompactWorkspace=true;
        if(kind==='not_created')delete row.positions.matrixImage;
        if(kind==='failed')row.positions.matrixImage={status:'failed',version:1};
        if(kind==='broken')row.positions.matrixImage.inline='data:image/webp;base64,UklGRg==';
        window.__openSavedMatrix({...row,id:'private-'+kind});
      },{row,kind});
      await page.waitForFunction(()=>typeof window.__fixtureReleaseVerification==='function',null,{timeout:15000});
      const loading=stage.locator('.els29-matrix-entry-loading');
      await loading.waitFor();
      if(kind==='ready'){
        await poster.waitFor();
        await poster.evaluate(element=>element.decode());
        assert.equal(await poster.getAttribute('src'),image.inline);
      }else{
        await stage.locator('.els29-matrix-entry-loading:not([data-saved-poster])').waitFor();
        assert.equal(await poster.count(),0);
        assert.ok((await loading.textContent()).trim());
      }
      await stage.scrollIntoViewIfNeeded();
      if(shots)await page.screenshot({path:join(shots,'image-'+kind+'.png')});
      await page.evaluate(()=>{window.__fixtureHoldVerification=false;window.__fixtureReleaseVerification();});
      await stage.locator('.els29-native-cell.is-axis').first().waitFor();
      await stage.locator('.els29-saved-poster').waitFor({state:'detached'});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(shots&&kind==='ready')await page.screenshot({path:join(shots,'image-live.png')});
    }
    assert.equal(await page.evaluate(()=>window.__publicUploads||0),0);
  },{realHost:true,mobile:true,tier:'registered'});
 });

test('deferred matrix image: metadata only, visible cards, same saved asset on shelves and opening, scoped late replies',
 {skip:!canRun&&'Native browser tooling unavailable',timeout:120000},async()=>{
  const server=await vite.createServer({root,configFile:false,plugins:[libraryFixturePlugin(),react()],
    define:{'import.meta.env.VITE_ELS_UNIFIED_WORKSPACE':JSON.stringify('true')},server:{host:'127.0.0.1',port:0}});
  let browser;
  try {
    await server.listen();
    browser=await pw.chromium.launch({headless:true,executablePath});
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/fixture?library=mine`);
    await page.waitForFunction(()=>window.__libraryCalls?.length);
    const src=await page.evaluate(corpus=>{
      const canvas=document.createElement('canvas');
      canvas.width=200;canvas.height=120;canvas.getContext('2d').fillText('תורה',30,40);
      const inline=canvas.toDataURL('image/webp');
      const asset={version:1,status:'ready',generatedAt:'2026-11-10T21:30:00Z',inline};
      const row={owner_user_id:'owner-a',search_term:'תורהקדשה',title:'הצופן השמור',scope:'torah',
        skip_distance:10065,direction:'fwd',start_index:32836,corpus_id:corpus,created_at:asset.generatedAt,
        status:'published',visibility:'public',positions:{findings:[],matrixImage:asset}};
      window.__libraryRows=[...Array.from({length:24},(_,i)=>({...row,id:'open-'+i,slug:'matrix-'+i})),
        {...row,id:'private-row',status:'draft',visibility:'private'}];
      return inline;
    },ELS_GOLDEN_CORPUS_ID);
    await button(page,'צפנים שפורסמו').click();
    const cards=page.locator('.els29-library-card');
    await cards.nth(23).waitFor({state:'attached'});
    const check=async locator=>{
      await locator.scrollIntoViewIfNeeded();
      const img=locator.locator('.cipher-card-art img');
      await img.waitFor();
      assert.equal(await img.evaluate(async el=>{await el.decode();return el.currentSrc;}),src);
    };
    await check(cards.first());
    const calls=await page.evaluate(()=>window.__libraryCalls);
    for(const call of calls.filter(c=>c.range)){
      assert.match(call.columns,/saved_image_status:positions->matrixImage->>status/);
      assert.doesNotMatch(call.columns,/positions->matrixImage(?:,|$)|inline|(?:^|,)positions(?:,|$)/);
    }
    assert.equal(calls.some(c=>c.eq.some(([k,v])=>k==='id'&&v==='open-23')),false);
    await check(cards.nth(23));
    await page.evaluate(async()=>{
      const host=document.createElement('div');document.body.prepend(host);await window.__mountLatest(host);
    });
    await check(page.locator('.cipher-latest-card').first());
    assert.equal(await page.evaluate(async()=>{
      const {cipherMediaPreview}=await import('/src/components/experience2029/elsCipherMedia2029.js');
      return cipherMediaPreview(window.__libraryRows[0],960);
    }),src);
    await page.evaluate(()=>{
      window.__libraryRows=window.__libraryRows.filter(row=>row.visibility==='private');
      window.__holdAsset=true;
    });
    await button(page,'הצפנים שלי').click();
    const privateCard=cards.filter({has:page.locator('a[href*="record=private-row"]')});
    await privateCard.waitFor({state:'visible'});
    assert.equal(await cards.count(),1);
    await privateCard.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>typeof window.__releaseAsset==='function');
    assert.equal(await privateCard.locator('img').count(),0);
    await page.evaluate(()=>window.__switchLibraryUser('owner-b'));
    await page.waitForFunction(()=>!document.querySelector('.els29-library-card'));
    await page.evaluate(()=>window.__releaseAsset());
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    assert.equal(await cards.locator('img').count(),0);
    assert.ok(await page.evaluate(()=>window.__libraryCalls.some(c=>c.single&&c.eq.some(([k,v])=>k==='owner_user_id'&&v==='owner-a'))));
  }finally{await browser?.close();await server.close();}
 });

test('reliability 337: folded zoom and findings survive fullscreen', {timeout:240000}, async()=>{
 for(const width of [390,320,430])await withNative({width,height:844},async page=>{
  page.setDefaultTimeout(8000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{
    window.__fixtureMatrixFirst=true;window.__fixtureCompactWorkspace=true;window.__fixtureUnifiedWorkspace=true;
    window.__openSavedMatrix({id:'spacing-case',search_term:'קולומביה',skip_distance:4545,direction:'fwd',start_index:248765,
      scope:'torah',corpus_id:'0b022e8eef6f9c16',positions:{findings:[]}});
  });
  await page.waitForFunction(()=>window.__state?.axis?.hitId==='4545_1_248765');
  const btn=name=>page.getByRole('button',{name,exact:true}).first();
  await btn('פתח למחקר').click();
  const spacing=page.getByLabel('ריווח שורות',{exact:true});
  await spacing.selectOption('2');
  const grid=page.locator('.els29-fold-scroll');
  const cell=grid.locator('.is-axis').first();
  await cell.waitFor();
  const size=async()=>[await page.evaluate(()=>window.__state.ui.zoom),(await cell.boundingBox()).width];
  const original=await size();
  await btn('הקטן מטריצה').click();
  await page.waitForFunction(()=>window.__state.ui.zoom<1);
  assert.ok((await size())[1]<original[1]);
  await btn('הגדל מטריצה').click();
  await page.waitForFunction(()=>window.__state.ui.zoom===1);
  await grid.scrollIntoViewIfNeeded();
  const rect=await grid.boundingBox(),x=rect.x+rect.width/2,y=rect.y+Math.min(rect.height/2,120);
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  for(const [type,d] of [['touchStart',22],['touchMove',35],['touchEnd',0]]) {
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:x-d,y},{x:x+d,y}]:[]});
  }
  await page.waitForFunction(()=>window.__state.ui.zoom>1,null,{timeout:8000});
  await cdp.detach();
  assert.ok((await size())[1]>original[1]);
  await btn('ממצאים וחקירה').click();
  await page.getByRole('textbox',{name:'חיפוש משני במטריצה',exact:true}).fill('חלל נהל');
  await btn('חפש במטריצה').click();
  const strip=page.locator('[data-els-order-term="חללנהל"]');
  await strip.waitFor();
  const stable=()=>page.evaluate(()=>[window.__state.axis.hitId,window.__state.ui.zoom,
    ...window.__state.findings.flatMap(w=>[w.color,...w.hits.filter(h=>h.selected&&h.verified).map(h=>h.hitId)])]);
  const before=await stable();
  assert.equal(before[3],'1514_1_254827');
  await strip.getByRole('button',{name:'חללנהל',exact:true}).click();
  await btn('מסך מלא').click();
  await page.locator('.els29-native-classic.is-fullscreen').waitFor();
  await strip.waitFor();
  await page.setViewportSize({width:844,height:width});
  await strip.waitFor();
  await btn('יציאה ממסך מלא').click();
  await page.setViewportSize({width,height:844});
  for(const gap of ['4','0','2']){
    await spacing.selectOption(gap);
    if(gap==='0')await grid.waitFor({state:'detached'});
    else await page.locator('[data-fold-width="'+(4545/(+gap+1))+'"] .is-axis').first().waitFor();
    await strip.waitFor();
    assert.deepEqual(await stable(),before);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
 },{realHost:true,mobile:width<700,loadGolden:false});
});

test('reliability 337: a term without coordinates survives beside four source sequences', {timeout:120000},async()=>{
 await withNative({width:390,height:900},async page=>{
  const {words,row}=azankotFixture();
  await page.evaluate(row=>window.__openSavedMatrix(row),row);
  await page.waitForFunction(()=>window.__state?.axis?.hitId==='12369_-1_278555' && window.__operation?.status==='done');
  const restored=()=>page.evaluate(()=>window.__state.findings.map(w=>({t:w.t,sh:w.shown,
    sourceShown:w.sourceHits.filter(h=>h.selected).map(h=>h.hitId)})));
  assert.deepEqual(await restored(),words);
  await openPanel(page);
  await page.getByText('מונח חיפוש ללא מיקום שמור',{exact:true}).waitFor();
  await activate(page,'שמירה');
  await page.getByRole('textbox',{name:'שם הצופן',exact:true}).fill('בדיקת שחזור');
  await page.getByRole('textbox',{name:'מה רואים בצופן?',exact:true}).fill('ארבעה רצפי מקור ומונח ללא מיקום שמור. בדיקת שחזור מקומית.');
  await activate(page,'שמירת עותק');
  await page.waitForFunction(()=>window.__savedRows?.length,{},{timeout:18000});
  const saved=await page.evaluate(()=>window.__savedRows.at(-1));
  assert.deepEqual(saved.positions.findings.map(({t,sh,sourceShown})=>({t,sh,sourceShown})),words);
  assert.equal(saved.positions.matrixImage.status,'ready');
  await page.evaluate(saved=>window.__openSavedMatrix(saved),saved);
  await page.waitForFunction(id=>window.__state?.provenance?.editId===id&&window.__operation?.status==='done',saved.id);
  assert.deepEqual(await restored(),words);
  assert.equal(await page.evaluate(()=>window.__publicUploads?.length||0),0);
 },{realHost:true,mobile:true,loadGolden:false,tier:'registered'});
});

test('reliability 337: resume only the untested segments of the same matrix window', {timeout:180000},async()=>{
 await withNative({width:390,height:900},async page=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{
    window.__fixtureMatrixFirst=true;window.__fixtureCompactWorkspace=true;window.__fixtureUnifiedWorkspace=true;
    window.__openSavedMatrix({id:'segmented',search_term:'משיח טבת עשירי',scope:'torah',skip_distance:1820,
      corpus_id:'0b022e8eef6f9c16',start_index:15170,direction:'fwd',positions:{findings:[]}});
  });
  await page.getByRole('button',{name:'גלה עוד ממצאים',exact:true}).click();
  await page.waitForFunction(()=>window.__lensRuns?.length===1&&!window.__lens.pending);
  const finish=page.getByRole('button',{name:'השלם סריקת החלון',exact:true});
  await finish.click({timeout:40000});
  await page.waitForFunction(()=>window.__lensRuns.at(-1)?.coverage?.complete===true,null,{timeout:90000});
  const runs=await page.evaluate(()=>window.__lensRuns.map(r=>[r.target.scanId,r.target.resumeId,r.coverage.completedSegments,r.coverage.totalSegments]));
  assert.ok(runs.length>1);
  for(let i=1;i<runs.length;i++){
    assert.equal(runs[i][1],runs[i-1][0]);
    assert.ok(runs[i][2]>runs[i-1][2]);
  }
  assert.equal(runs.at(-1)[2],runs.at(-1)[3]);
  assert.equal(await page.evaluate(()=>window.__state.axis.hitId),'1820_1_15170');
 },{realHost:true,mobile:true,loadGolden:false});
});

test('reliability 337: desktop row gaps 0–4 preserve the axis and its selected evidence', {timeout:150000},async()=>{
  await withNative({width:1280,height:930},async page=>{
    const axis=Array.from({length:7},(_,i)=>letters[50890+i*10080]).join('');
    await page.evaluate(row=>window.__openSavedMatrix(row),{id:'all-gaps',search_term:axis,scope:'torah',
      corpus_id:ELS_GOLDEN_CORPUS_ID,skip_distance:10080,start_index:50890,direction:'fwd',
      positions:{findings:[{t:'אשר',sh:[],sourceShown:['1_1_266196']}]}});
    await page.waitForFunction(()=>window.__state?.axis?.hitId==='10080_1_50890'&&window.__operation?.status==='done');
    const labels=['רגיל','רווח של שורה אחת','רווח של שתי שורות','רווח של שלוש שורות','רווח של ארבע שורות'];
    const btn=name=>page.getByRole('button',{name,exact:true}).first();
    for(const gap of [1,2,3,4,0]){
      await btn(labels[gap]).click();
      if(gap===0)await page.locator('.els29-fold').waitFor({state:'detached'});
      else {
        const grid=page.locator('[data-fold-width="'+(10080/(gap+1))+'"]');
        await grid.locator('.is-axis').first().waitFor();
        const rows=await grid.locator('.els29-native-matrix-row').evaluateAll(nodes=>nodes.flatMap((r,i)=>r.querySelector('.is-axis')?[i]:[]));
        assert.ok(rows.length>=2&&rows.slice(1).every((r,i)=>r-rows[i]===gap+1));
      }
      await btn('הגדל מטריצה').click();
      await page.waitForFunction(()=>window.__state.ui.zoom>1);
      await btn('הקטן מטריצה').click();
      await page.waitForFunction(()=>window.__state.ui.zoom===1);
      assert.deepEqual(await page.evaluate(()=>[window.__state.axis.hitId,...window.__state.findings[0].sourceHits.filter(h=>h.selected).map(h=>h.hitId)]),['10080_1_50890','1_1_266196']);
    }
  },{realHost:true,loadGolden:false});
});

function azankotFixture(){
  const words=[['הערבימיעשואתו',204341],['רדמהרמזה',266180],['כישחתעמכ',266188],['אשר',266196],['פנדרוס',null]]
    .map(([t,i])=>({t,sh:[],sourceShown:i===null?[]:['1_1_'+i]}));
  const row={id:'no-coordinates',search_term:'אזנקוט',skip_distance:12369,direction:'back',start_index:278555,
    scope:'torah',corpus_id:ELS_GOLDEN_CORPUS_ID,positions:{findings:words}};
  return {words,row};
}

test('reliability 337: Azankot keeps the unlocated term visible on open, reopen and fullscreen', {timeout:120000},async()=>{
  await withNative({width:320,height:568},async page=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(row=>{
      window.__fixtureMatrixFirst=true;
      window.__fixtureCompactWorkspace=true;
      window.__fixtureUnifiedWorkspace=true;
      window.__openSavedMatrix(row);
    },azankotFixture().row);
    const btn=name=>page.getByRole('button',{name,exact:true});
    const rail=page.locator('#els29-context-panel .els29-native-unified-rail .els29-native-rail-scroll');
    const visibleTerm=async()=>{
      const group=rail.getByRole('region',{name:'מונחי חיפוש ללא מיקום'});
      await group.waitFor();
      assert.deepEqual(await rail.locator('.els29-evidence-counts bdi').allTextContents(),['4','1']);
      for(const node of [group.getByText('פנדרוס',{exact:true}),group.getByText('מונח חיפוש ללא מיקום שמור',{exact:true}),btn('גלה ממצאים נוספים')]){
        await node.waitFor();
        assert.ok(await node.evaluate(el=>{
          const r=el.getBoundingClientRect();
          return r.width>0 && r.height>0 && [r.top+2,r.bottom-2].every(y=>el.contains(document.elementFromPoint(r.left+r.width/2,y)));
        }),'label and action must be unobstructed without scrolling');
      }
      assert.equal(await btn('בחר ציר לסריקה: פנדרוס').count(),0);
      assert.equal(await page.evaluate(()=>window.__state.findings.find(w=>w.t==='פנדרוס').shown.length),0);
    };
    await btn('ממצאים וחקירה').tap();
    await visibleTerm();
    assert.equal(await rail.getByText(/^רצף מקור, ללא דילוג/).count(),4);
    await rail.evaluate(el=>{el.scrollTop=el.scrollHeight});
    assert.ok(await rail.evaluate(el=>el.scrollTop>0));
    await btn('סגור כלי מטריצה').tap();
    await btn('פתח למחקר').tap();
    await page.getByLabel('ריווח שורות',{exact:true}).selectOption('2');
    await page.locator('[data-fold-width="4123"] .is-axis').first().waitFor();
    await btn('ממצאים וחקירה').tap();
    await visibleTerm();
    await btn('סגור כלי מטריצה').tap();
    await btn('מסך מלא').tap();
    await page.locator('.els29-native-classic.is-fullscreen').waitFor();
    await btn('ממצאים וחקירה').tap();
    await visibleTerm();
    await btn('גלה ממצאים נוספים').tap();
    await page.waitForFunction(()=>window.__lensRuns?.length===1);
    assert.equal(await page.evaluate(()=>window.__state.axis.hitId),'12369_-1_278555');
  },{realHost:true,mobile:true,loadGolden:false,tier:'registered'});
});

test('reliability 337: a longer reading links both exact occurrences across pages on mobile', {timeout:180000},async()=>{
  await withNative({width:390,height:844},async page=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(()=>{
      window.__fixtureMatrixFirst=window.__fixtureCompactWorkspace=window.__fixtureUnifiedWorkspace=true;
      window.__fixtureReview={Timeline:()=>null,Inspector:()=>null,History:()=>null,occurrences:()=>[],record:()=>{},corpus:()=>'0b022e8eef6f9c16'};
      window.__openSavedMatrix({id:'aaron',search_term:'אהרן',scope:'torah',skip_distance:87,
        corpus_id:'0b022e8eef6f9c16',start_index:281491,direction:'back',positions:{findings:[]}});
    });
    const btn=name=>page.getByRole('button',{name,exact:true});
    await btn('גילוי מורחב · ניסיוני').click({timeout:30000});
    await page.waitForFunction(()=>window.__lensRuns?.length===1&&!window.__lens.pending,null,{timeout:60000});
    if(!await page.evaluate(()=>window.__lensRuns.at(-1).coverage.complete)){
      await btn('השלם סריקת החלון').click({timeout:40000});
      await page.waitForFunction(()=>window.__lensRuns.at(-1)?.coverage?.complete===true,null,{timeout:90000});
    }
    const evidence=await page.evaluate(()=>{
      const r=window.__lensRuns.at(-1);
      return [r.target.readingOptions,r.box,r.readingOptions?.links?.['אברהמ:88_1_281233'],r.readingOptions?.forms?.['בנאברהמ'],r.coverage.uniqueCandidates];
    });
    assert.ok(evidence[2]?.some(edge=>edge.key==='בנאברהמ:88_1_281057'),JSON.stringify(evidence));
    await btn('לכל הגילויים').click();
    const menu=page.getByRole('combobox',{name:'ביטויים מורחבים'});
    const filters=page.locator('.els29-joint-quick-filters');
    await filters.locator('summary').click();
    const sorting=page.getByRole('combobox',{name:'מיון הרשימה המשותפת'});
    const order=()=>page.locator('[data-joint-row]').evaluateAll(els=>els.map(el=>el.dataset.jointRow));
    const baseline=await order();
    await sorting.selectOption('phrases');
    assert.equal(await sorting.inputValue(),'phrases');
    await sorting.selectOption('language');
    assert.deepEqual(await order(),baseline);
    await filters.locator('summary').click();
    await menu.selectOption('בנאברהמ:88_1_281057');
    const result=page.locator('[data-joint-row]');
    await page.locator('[data-lexicon-hit="88_1_281057"]').first().waitFor();
    assert.equal(await result.count(),1);
    await result.getByRole('button',{name:/לממצא הקצר.*אברהם/}).click();
    await page.locator('[data-lexicon-hit="88_1_281233"]').first().waitFor();
    assert.equal(await result.locator('strong').first().innerText(),'אברהם');
    await result.locator('summary').filter({hasText:'קריאות נוספות'}).click();
    if(process.env.ELS_SCREENSHOT_DIR){
      await result.scrollIntoViewIfNeeded();
      await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,'readings.png')});
    }
    await result.getByRole('button',{name:'אבר הם',exact:true}).click();
    assert.equal(await result.locator('strong').first().innerText(),'אבר הם');
    assert.equal(await result.getAttribute('data-joint-row'),'els:0b022e8eef6f9c16:אברהמ:88:1:281233');
    await result.getByRole('button',{name:/לביטוי המורחב.*בן אברהם/}).click();
    assert.equal(await result.getAttribute('data-joint-row'),'els:0b022e8eef6f9c16:בנאברהמ:88:1:281057');
    if(process.env.ELS_SCREENSHOT_DIR){
      await result.scrollIntoViewIfNeeded();
      await page.screenshot({path:join(process.env.ELS_SCREENSHOT_DIR,'phrase.png')});
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await result.getByRole('button',{name:/בדוק והוסף/}).click();
    await page.waitForFunction(()=>window.__state.findings.some(f=>f.t==='בנאברהמ'&&f.hits.some(h=>h.selected&&h.verified&&h.hitId==='88_1_281057')));
  },{realHost:true,mobile:true,loadGolden:false});
});
