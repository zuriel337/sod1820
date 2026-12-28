import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire(import.meta.url);
let playwright, vite, reactPlugin;
try {
  playwright = require("playwright");
  vite = await import(pathToFileURL(require.resolve("vite")).href);
  reactPlugin = (await import(pathToFileURL(require.resolve("@vitejs/plugin-react")).href)).default;
} catch { /* Optional local browser tooling. */ }
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH
  || (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : playwright?.chromium.executablePath());
const available = Boolean(playwright && vite && reactPlugin && executablePath && existsSync(executablePath));

function fixturePlugin() {
  const modules = {
    // Keep the real search, routing, lazy reader, filters and source checks.
    // Only unrelated network reads are empty in this fixture.
    corpus: `export const WORLD_SOURCE_CORPORA=[{key:"sod-hashmal"}], searchCorpusContentPage=async()=>({items:[]});`,
    election: `export const fetchElectionWorldContentProjection=async()=>({});`,
    subjects: `export const fetchPublicSourceSubjectIndex=async()=>({cards:[],totals:{},available:{zvi:true}}),
      searchPublicGroupSourcePage=async()=>({rows:[]}), groupPublicSourceMessages=()=>[],
      canonicalSourceSubjectCards=()=>[],filterPublicSourceSubjects=rows=>rows,interleavePublicSubjectCards=rows=>rows;`,
    shell: `export const use2029Shell=()=>({openNumber:s=>{window.__opened=s;}});`,
    context: `export const useResearch=()=>({context:{journey:{id:'fixture-path'}},
      setResearchContext:patch=>{window.__selection=patch;},
      updateResearchContext:patch=>{window.__returnContext=patch;}});`,
    client: `
      export const isPersonOnly=()=>false;
      const source='10000000-0000-4000-8000-000000000101';
      const unavailable='10000000-0000-4000-8000-000000000102';
      function row(index,value=1118){return {id:'00000000-0000-4000-8000-'+String(index+1).padStart(12,'0'),
        created_at:'2026-10-29T10:00:00.000Z',kind:'observation',statement:'ממצא בדיקה '+index,
        contributor:index===8?'כותב נוסף':'צבי',source_ref:'channel_updates:'+source,source_contributor_id:index===8?'00000000-0000-4000-8000-000000000500':'c66f0464-0928-490e-be9b-66d8a87e7fc8',
        privacy_scope:'public',status:'approved',value,engine_verified:false,
        meta:{ext:{presentation:{statement_role:'research_statement'}}}};}
      function records(value,cursor){
        if(cursor)return [row(999,value),row(0,value)];
        if(value===0)return [{...row(100,0),statement:'אפס מפורש'}];
        if(value!==1118)return [row(value+200,value)];
        const rows=Array.from({length:26},(_,index)=>row(index));
        rows[1]={...rows[1],statement:'PRIVATE_MARKER',privacy_scope:'private'};
        rows[2]={...rows[2],statement:'UNAVAILABLE_SOURCE_MARKER',source_ref:'channel_updates:'+unavailable};
        rows[3]={...rows[3],statement:'UNREVIEWED_MARKER',meta:{}};
        rows[4]={...rows[4],statement:'WRONG_VALUE_MARKER',value:9};
        rows[5]={...rows[5],statement:'ABSENT_VALUE_MARKER',value:null};
        rows[6]={...rows[6],statement:'PERSON_ONLY_MARKER',meta:{...rows[6].meta,personal_scope:'person_only'}};
        if(window.__includeNew)rows.unshift({...row(999),statement:'ממצא חדש לאחר הבנייה'});
        return rows.slice(0,26);
      }
      const client={from(table){
        const filters=[];let limit=0;
        const query={select(){return this;},eq(k,v){filters.push([k,v]);return this;},
          in(k,v){filters.push([k,v]);return this;},ilike(k,v){filters.push(['ilike',v]);return this;},order(){return this;},or(v){filters.push(['or',v]);return this;},
          limit(v){limit=v;return this;},range(){return this;},abortSignal(){return this;},
          async then(resolve,reject){
            window.__reads.push({role:'anon',table,filters,limit});
            if(table==='gematria_words'){
              if(window.__missing)return resolve({error:{message:'offline'},data:null});
              const data=window.__zero?[]:['שמע ישראל','ביטוי נוסף'].map((phrase,i)=>({
                id:'word'+i,phrase,ragil:1118,is_verified:true,is_published:true,is_encrypted:false}));
              return resolve({count:data.length,error:null,data});
            }
            if(window.__fail&&table==='world_contributor_research_v1')return resolve({error:{message:'offline'},data:null});
            const value=filters.find(([key])=>key==='value')?.[1];
            const cursor=filters.some(([key,value])=>key==='or'&&value.startsWith('created_at.lt.'));
            if(value===1&&window.__hold)await new Promise(done=>{window.__release=done;});
            const textQuery=filters.find(([key])=>key==='ilike')?.[1]?.slice(1,-1);
            const candidates=value===undefined?[row(8),row(9)]:records(value,cursor);
            const data=table==='world_contributor_research_v1'?candidates.filter(row=>!textQuery||row.statement.includes(textQuery)):
              (filters.find(([key])=>key==='id')?.[1]||[]).filter(id=>id!==unavailable).map(id=>({id,status:'live',channel:'tzvi'}));
            return resolve({error:null,data});
          }};return query;}};
      export const getPublicResearchClient=()=>client;
      export const PROJECTOR_MODE={PUBLIC_VIEW:'public_view',ADMIN_ALL:'admin_all'};
      export const researchReaderForMode=()=>client;
      export const isPublishedScope=value=>value==='public';
    `,
    entry: `
      import React from 'react';import {createRoot} from 'react-dom/client';
      import {BrowserRouter,Routes,Route,Link,useParams,useLocation} from 'react-router-dom';
      import TopicResearch from '/src/components/research/TopicNumberResearch2029.jsx';
      import Subjects from '/src/components/research/WorldPublicSourceSubjects2029.jsx';
      import Findings from '/src/components/research/WorldZviApprovedFindings2029.jsx';
      import '/src/components/experience2029/sod2029.css';import '/src/pages/topic2029.css';
      window.__reads=[];window.__returnContext=null;
      function Topic(){const {slug}=useParams();return <main className="sod29-root surface-topic" style={{padding:12,maxWidth:1100,margin:'auto'}}>
        <h1>טופיק בדיקה</h1><TopicResearch key={slug} projection={{slug,title:'טופיק בדיקה',canonicalPath:'/topic/'+slug,
          sourceRef:'topic_cards:fixture',numbers:slug==='empty'?[]:[1118,0,1,2,3,4,5,6],highlightNumbers:slug==='empty'?[]:[1118],withheld:slug==='hidden',
          ...(['pool','hidden'].includes(slug)?{heroNumber:1118,phrases:[{}],numberCollection:{value:1118,basis:'explicit-auto',quotedPhraseCount:1}}:{})}}/>
        <Link to="/topic/second">טופיק אחר</Link></main>;}
      function World(){const location=useLocation();return new URLSearchParams(location.search).has('finding')?<h1>מקור או ממצא</h1>:
        <main className="sod29-root" style={{padding:12,maxWidth:1100,margin:'auto'}}>{location.search.includes("manual=1") ? <Findings scope="all" query="ממצא בדיקה 8" /> : <Subjects/>}</main>;}
      createRoot(document.getElementById('root')).render(<BrowserRouter><Routes>
        <Route path="/topic/:slug" element={<Topic/>}/><Route path="/world" element={<World/>}/>
      </Routes></BrowserRouter>);
    `,
  };
  return {
    name: "topic-public-findings-fixture", enforce: "pre",
    resolveId(source) {
      if (source === "/__topic-findings-entry.jsx") return "\0topic-findings:entry.jsx";
      if (source.endsWith("/worldPublicSourceSubjects2029.js")) return "\0topic-findings:subjects.jsx";
      if (source.endsWith("/worldSourceCorpus.js")) return "\0topic-findings:corpus.jsx";
      if (source.endsWith("/worldElectionContentProjection.js")) return "\0topic-findings:election.jsx";
      if (source.endsWith("/ResearchProvider.jsx")) return "\0topic-findings:context.jsx";
      if (source.endsWith("/Sod2029Shell.jsx")) return "\0topic-findings:shell.jsx";
      if (source.endsWith("/researchViewMode.js")) return "\0topic-findings:client.jsx";
      return null;
    },
    async load(id) {
      const prefix = "\0topic-findings:";
      if (!id.startsWith(prefix)) return null;
      const code = modules[id.slice(prefix.length).replace(/\.jsx$/, "")];
      return code == null ? null : vite.transformWithOxc(code, "fixture.jsx", { lang: "jsx", jsx: { runtime: "automatic" } });
    },
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (!request.url?.startsWith("/topic/") && !request.url?.startsWith("/world")) return next();
        response.setHeader("Content-Type", "text/html; charset=utf-8");
        response.end(await server.transformIndexHtml(request.url, '<!doctype html><html lang="he" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><div id="root"></div><script type="module" src="/__topic-findings-entry.jsx"></script></body></html>'));
      });
    },
  };
}

test("Topic mounts the same public number lens only in its public body", () => {
  const page = readFileSync(join(root, "src/pages/Topic2029Page.jsx"), "utf8");
  assert.match(page, /projection\.withheld \? <FrameState[\s\S]*<TopicNumberResearch2029/);
  assert.match(page, /<TopicNumberResearch2029 key=\{projection\.slug\} projection=\{projection\}/);
  assert.doesNotMatch(page, /fetchZviNumberFindingsPage|ZVI_REVIEWED_FINDINGS/);
});

test("Topic number lens preserves public gates, pagination, new findings and exact source return", { skip: !available, timeout: 120000 }, async () => {
  const cacheDir = mkdtempSync(join(tmpdir(), "topic-public-findings-"));
  const server = await vite.createServer({ root, configFile: false, cacheDir, plugins: [fixturePlugin(), reactPlugin()],
    server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  let browser;
  try {
    await server.listen();
    const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
    browser = await playwright.chromium.launch({ headless: true, executablePath, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    for (const width of [320, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      // Design Contract V2 §8.3 (12.11.2026): with IntersectionObserver the findings open by themselves (covered by the next test).
      // This test keeps checking, unchanged, the manual path that remains when the browser has no IntersectionObserver
      // (the "הצגת ממצאים למספר" button): gates, pagination, new findings, exact return.
      await context.addInitScript(() => { window.IntersectionObserver = undefined; });
      const page = await context.newPage(); page.setDefaultTimeout(10000);
      const errors = [], external = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.route("**/*", route => {
        if (route.request().url().startsWith(origin + "/")) return route.continue();
        external.push(route.request().url()); return route.abort();
      });
      await page.goto(origin + "/topic/pilot");
      const section = page.getByRole("region", { name: "ממצאים דרך המספר", exact: true });
      await section.waitFor();
      assert.equal(await page.evaluate(() => window.__reads.length), 0);
      await section.getByRole("button", { name: "עוד מספרים בטופיק (2)", exact: true }).click();
      assert.equal(await section.locator("details").count(), 8);
      const panel = page.locator("#topic-number-research-1118");
      await panel.locator("summary").click();
      const load = panel.getByRole("button", { name: "הצגת ממצאים למספר", exact: true });
      await load.waitFor(); assert.equal(await page.evaluate(() => window.__reads.length), 0);
      await load.click();
      await panel.getByRole("link", { name: "ממצא בדיקה 0", exact: true }).waitFor();
      await panel.getByRole("link", { name: "ממצא בדיקה 8", exact: true }).waitFor();
      assert.match(await panel.innerText(), /כותב נוסף/, "the Topic number lens includes admitted non-Zvi material");
      assert.equal(await section.locator("details.sod29-topic-depth-equations").count(), 8,
        "opening a number must preserve the visitor's expanded number list");
      const text = await panel.innerText();
      for (const marker of ["PRIVATE_MARKER", "UNAVAILABLE_SOURCE_MARKER", "UNREVIEWED_MARKER", "WRONG_VALUE_MARKER", "ABSENT_VALUE_MARKER", "PERSON_ONLY_MARKER"]) assert.equal(text.includes(marker), false, marker);
      assert.match(await section.innerText(), /ולא קשר ישיר מתועד/);
      await panel.getByRole("button", { name: "עוד ממצאים", exact: true }).click();
      await panel.getByRole("link", { name: "ממצא בדיקה 999", exact: true }).waitFor();
      const hrefs = await panel.locator('a[href^="/world?finding="]').evaluateAll(nodes => nodes.map(node => node.getAttribute("href")));
      assert.equal(hrefs.length, new Set(hrefs).size);
      const exactOrigin = "/topic/pilot#topic-number-research-1118";
      await panel.getByRole("link", { name: "ממצא בדיקה 0", exact: true }).click();
      await page.waitForURL("**/world?finding=*");
      assert.equal(await page.evaluate(() => history.state.usr.returnTo), exactOrigin);
      const back = await page.evaluate(() => window.__returnContext.returnTo);
      assert.equal(back.href, exactOrigin); assert.equal(back.selection.sourceRef, "topic_cards:fixture");
      assert.equal(back.dimensions.topicFindingPath, "shared-number-not-direct-topic-relation");
      await page.goBack(); await load.waitFor();
      await page.evaluate(() => { window.__includeNew = true; });
      await load.click();
      await panel.getByRole("link", { name: "ממצא חדש לאחר הבנייה", exact: true }).waitFor();
      await panel.getByRole("link", { name: "פתיחת המקור", exact: true }).first().click();
      await page.waitForURL("**/world?view=sources*");
      assert.match(new URL(page.url()).hash, /^#source-occurrence-/);
      await page.goBack(); await load.waitFor();
      const zero = page.locator("#topic-number-research-0");
      await zero.locator("summary").click();
      await zero.getByRole("button", { name: "הצגת ממצאים למספר", exact: true }).click();
      await zero.getByRole("link", { name: "אפס מפורש", exact: true }).waitFor();
      await page.goto(origin + "/topic/pilot#topic-number-research-6");
      const deep = page.locator("#topic-number-research-6");
      await deep.getByRole("button", { name: "הצגת ממצאים למספר", exact: true }).waitFor();
      await page.evaluate(() => { window.__fail = true; });
      await deep.getByRole("button", { name: "הצגת ממצאים למספר", exact: true }).click();
      await deep.getByRole("button", { name: "נסה שוב", exact: true }).waitFor();
      await page.evaluate(() => { window.__fail = false; });
      await deep.getByRole("button", { name: "נסה שוב", exact: true }).click();
      await deep.getByRole("link", { name: "ממצא בדיקה 206", exact: true }).waitFor();
      const reads = await page.evaluate(() => window.__reads);
      assert.ok(reads.length > 0 && reads.every(read => read.role === "anon"));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      await page.goto(origin + "/topic/pilot#topic-number-research-1");
      const slow = page.locator("#topic-number-research-1");
      await slow.getByRole("button", { name: "הצגת ממצאים למספר", exact: true }).waitFor();
      await page.evaluate(() => { window.__hold = true; });
      await slow.getByRole("button", { name: "הצגת ממצאים למספר", exact: true }).click();
      await page.waitForFunction(() => typeof window.__release === "function");
      await page.getByRole("link", { name: "טופיק אחר", exact: true }).click();
      await page.waitForURL("**/topic/second");
      await page.evaluate(() => { window.__hold = false; window.__release(); });
      await panel.locator("summary").click(); await load.click();
      await panel.getByRole("link", { name: "ממצא בדיקה 0", exact: true }).waitFor();
      assert.equal((await section.innerText()).includes("ממצא בדיקה 201"), false, "a previous-topic response stays discarded");
      await page.goto(origin + "/topic/empty");
      await page.getByRole("heading", { name: "טופיק בדיקה", exact: true }).waitFor();
      assert.equal(await page.getByRole("region", { name: "ממצאים דרך המספר", exact: true }).count(), 0);
      await page.goto(origin + "/topic/hidden");
      await page.getByRole("heading", { name: "טופיק בדיקה", exact: true }).waitFor();
      assert.equal(await page.getByRole("region", { name: "ממצאים דרך המספר", exact: true }).count(), 0);
      assert.equal(await page.evaluate(() => window.__reads.length), 0);
      await page.goto(origin + "/topic/pool?lens=source");
      await panel.locator("summary").waitFor();
      const dictionaryReads = () => page.evaluate(() => window.__reads.filter(r=>r.table==="gematria_words").length);
      assert.equal(await dictionaryReads(),0);
      await panel.locator("summary").click();
      const word = panel.getByRole("button", {name:"בדוק את הביטוי ביטוי נוסף",exact:true});
      await word.waitFor();
      assert.equal(await dictionaryReads(),1);
      assert.match(await panel.innerText(), /2 הופעות/);
      assert.match(await panel.innerText(), /ציטוט אחד/);
      await word.press("Enter");
      const address = "/topic/pool?lens=source#topic-number-research-1118-word-word1";
      await page.waitForURL(origin+address);
      const [opened,selection]=await page.evaluate(()=>[window.__opened,window.__selection]);
      assert.equal(opened.expression,"ביטוי נוסף");
      assert.equal(opened.method,"רגיל");
      assert.equal(opened.resultValue,1118);
      assert.equal(selection.returnTo.href,address);
      assert.equal(selection.selection.sourceRef,"gematria_words:word1");
      assert.equal(selection.returnTo.selection.sourceRef,"topic_cards:fixture");
      assert.equal(selection.journey.id,"fixture-path");
      assert.equal(selection.returnTo.journey.id,"fixture-path");
      await page.reload();
      await word.waitFor();
      await page.waitForFunction(()=>document.activeElement?.id.endsWith("-word-word1"));
      assert.equal(page.url(),origin+address);
      await panel.locator('[id$="word1-result"]').click();
      await page.waitForURL(origin+address+"-result");
      assert.equal(await page.evaluate(()=>window.__selection.selection.sourceRef),"gematria_words:word1");
      await panel.locator("summary").click();
      await page.waitForURL(origin + "/topic/pool?lens=source");
      await page.evaluate(()=>{window.__missing=true;});
      await panel.locator("summary").click();
      await panel.getByText(/לא התקבלה ספירה מלאה/).waitFor();
      assert.doesNotMatch(await panel.innerText(), /אין הופעות/);
      await page.evaluate(()=>{window.__missing=false;window.__zero=true;});
      await panel.locator("summary").click();
      await page.waitForURL(origin + "/topic/pool?lens=source");
      await panel.locator("summary").click();
      await panel.getByText(/אין הופעות/).waitFor();
      assert.equal(await word.count(),0);
      assert.deepEqual(external, []); assert.deepEqual(errors, []);
      await context.close();
    }
  } finally {
    await browser?.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("Topic number lens opens its findings by itself when the panel is read (content visible before entry), without a request before that", { skip: !available, timeout: 120000 }, async () => {
  const cacheDir = mkdtempSync(join(tmpdir(), "topic-public-findings-auto-"));
  const server = await vite.createServer({ root, configFile: false, cacheDir, plugins: [fixturePlugin(), reactPlugin()],
    server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  let browser;
  try {
    await server.listen();
    const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
    browser = await playwright.chromium.launch({ headless: true, executablePath, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    for (const width of [320, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      const page = await context.newPage(); page.setDefaultTimeout(10000);
      const errors = [], external = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.route("**/*", route => {
        if (route.request().url().startsWith(origin + "/")) return route.continue();
        external.push(route.request().url()); return route.abort();
      });
      await page.goto(origin + "/topic/pilot");
      const section = page.getByRole("region", { name: "ממצאים דרך המספר", exact: true });
      await section.waitFor();
      assert.equal(await page.evaluate(() => window.__reads.length), 0, "the first render makes no request");
      await section.getByRole("button", { name: "עוד מספרים בטופיק (2)", exact: true }).click();
      const panel = page.locator("#topic-number-research-1118");
      await panel.locator("summary").click();
      // No click on "הצגת ממצאים למספר": the findings are on the page because the panel is being read.
      await panel.getByRole("link", { name: "ממצא בדיקה 0", exact: true }).waitFor();
      const text = await panel.innerText();
      for (const marker of ["PRIVATE_MARKER", "UNAVAILABLE_SOURCE_MARKER", "UNREVIEWED_MARKER", "WRONG_VALUE_MARKER", "ABSENT_VALUE_MARKER", "PERSON_ONLY_MARKER"]) assert.equal(text.includes(marker), false, marker);
      const reads = await page.evaluate(() => window.__reads);
      assert.ok(reads.length > 0 && reads.every(read => read.role === "anon"), "public reads only");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      assert.deepEqual(external, []); assert.deepEqual(errors, []);
      await context.close();
    }
  } finally {
    await browser?.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("World all-source text discovery is explicit, public and preserves query on exact return", { skip: !available, timeout: 120000 }, async () => {
  const cacheDir = mkdtempSync(join(tmpdir(), "world-public-findings-"));
  const server = await vite.createServer({ root, configFile: false, cacheDir, plugins: [fixturePlugin(), reactPlugin()],
    server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  let browser;
  try {
    await server.listen();
    const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
    browser = await playwright.chromium.launch({ headless: true, executablePath, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    for (const width of [320, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      const page = await context.newPage(); page.setDefaultTimeout(15000);
      const errors = [], external = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.route("**/*", route => {
        if (route.request().url().startsWith(origin + "/")) return route.continue();
        external.push(route.request().url()); return route.abort();
      });
      await page.goto(origin + "/world?view=sources&manual=1");
      const section = page.getByRole("region", { name: "ממצאים בכל המקורות", exact: true });
      await section.waitFor();
      assert.equal(await page.evaluate(() => window.__reads.length), 0);
      const load = section.getByRole("button", { name: "פתיחת קטעים", exact: true });
      await load.click();
      const finding = section.getByRole("link", { name: "ממצא בדיקה 8", exact: true });
      await finding.waitFor();
      await page.goto(origin + "/world?view=sources");
      const search = page.getByPlaceholder("חיפוש לפי נושא, מקור או מספר", { exact: true });
      await search.waitFor();
      await search.fill("מ");
      await page.waitForTimeout(450);
      assert.equal(await page.evaluate(() => window.__reads.length), 0, "one letter never scans the corpus");
      await search.fill("ממצא בדיקה 8");
      await page.waitForFunction(() => new URLSearchParams(location.search).get('q') === 'ממצא בדיקה 8');

      // The canonical shared search opens the filtered reader after debounce.
      await finding.waitFor();
      assert.match(await section.innerText(), /כותב נוסף/);
      assert.equal(await section.getByRole("link", { name: "ממצא בדיקה 9", exact: true }).count(), 0);
      const returnTo = new URL(page.url()).pathname + new URL(page.url()).search;
      await finding.click(); await page.waitForURL("**/world?finding=*");
      assert.equal(await page.evaluate(() => history.state.usr.returnTo), returnTo);
      await page.goBack(); await search.waitFor();
      assert.equal(await search.inputValue(), "ממצא בדיקה 8");
      await finding.waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      assert.deepEqual(errors, []); assert.deepEqual(external, []);
      await context.close();
    }
  } finally {
    await browser?.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true });
  }
});
