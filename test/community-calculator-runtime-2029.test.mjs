import test, { after } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { rm } from "node:fs/promises";
import React from "react";
import Renderer, { act } from "react-test-renderer";

// Real controller, date engine, form and 2029 composition; only external read,
// write, frame and navigation boundaries are fixtures. No browser/server build.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const outfile = resolve(`.test-community-calculator-${process.pid}.mjs`);
const fixtures = {
  // Keep the real method symbols. The optional seal and account storage are separate boundaries.
  "RoyalMotion2029.jsx": "export const RazielSeal=()=>null;",
  "PersonalSaveButton2029.jsx": "import React from 'react'; export default ({entity})=>React.createElement('save-finding',{entity});",
  "palette.js": "export const usePalette=()=>({});",
  "themeMode.js": "export const setForcedMode=(...args)=>globalThis.__communityCalc.effects.push(['theme',...args]);",
  "engine.js": "import {METHODS} from './src/lib/gematria.js';export const resolve=name=>({value:METHODS[0].fn(name)});",
  "supabase.js": `export const getAllValuePhrases=async value=>{globalThis.__communityCalc.reads.push(value);return [{phrase:'רז',is_verified:true}];};
    export const supabase={rpc:async(name,args)=>{if(name!=='research_pulse_2029'||args.p_hours!==24)throw Error('unexpected pulse read');globalThis.__communityCalc.pulseReads.push(name);return {data:{version:1,state:'empty',numbers:[],phrases:[],activity:[]},error:null};}};
    // The words bar above the input reads the one public activity reader (research_pulse_2029, 168 h) through getWallRecent.
    export const getWallRecent=async limit=>{globalThis.__communityCalc.pulseReads.push(['getWallRecent',limit]);return [{phrase:'שלום',ragil:376}];};
    export const addWallWord=(...args)=>globalThis.__communityCalc.effects.push(['wall',...args]);
    export const getAiAnalysis=async(...args)=>{globalThis.__communityCalc.effects.push(['ai',...args]);return 'AI';};`,
  "gematriaMethodRegistry.js": "export const fetchGematriaMethodStates=async()=>null;export const indexGematriaMethodStates=()=>null;",
  "siteActivity2029.js": "export const recordSiteActivity=(...args)=>globalThis.__communityCalc.activity.push(args);",
  "tracking.js": "export const track=(...args)=>globalThis.__communityCalc.effects.push(['track',...args]);",
  "numberMessage.js": "export const buildMessages=()=>[];",
  "seo.js": "export const SITE_URL='https://sod1820.co.il',SITE_NAME='סוד 1820',SITE_BRAND='סוד 1820 כי לה׳ המלוכה';export const applySeo=options=>globalThis.__communityCalc.seo.push(options);",
  "AuthContext.jsx": "export const useAuth=()=>({isAdmin:false});",
  "ResearchProvider.jsx": "export const useResearch=()=>({context:{},setResearchContext:context=>globalThis.__communityCalc.contexts.push(context)});",
  "Sod2029Shell.jsx": "import React from 'react';export default ({children})=>React.createElement('section',{},children);export const use2029Shell=()=>({openNumber:()=>{}});",
  "NavigationIcon2029.jsx": "export default ()=>null;",
  "ShareActions.jsx": "import React from 'react';export default props=>React.createElement('share-actions',props);",
  // The "למי אתם שווים?" card loads on its own (lazy) and has its own test; here it is a boundary like the share actions.
  "CommunityEqualsCard2029.jsx": "import React from 'react';export default props=>React.createElement('equals-card',{name:props.name,method:props.row.key,value:props.row.value});",
  // "מה השם אומר?" loads on its own (lazy, click-only AI) and has its own test (calculator-name-analysis-2029); here it is a boundary like the equals card.
  "CalculatorNameAnalysis2029.jsx": "import React from 'react';export default props=>React.createElement('name-analysis',{expression:props.expression,variant:props.variant});",
  "VisitorSearchesBox.jsx": "export default ()=>{globalThis.__communityCalc.effects.push(['visitor-search']);return null;};",
  "NameMultiSearch.jsx": "export default ()=>{globalThis.__communityCalc.effects.push(['deep-name-search']);return null;};",
  "router": "import React from 'react';export const useLocation=()=>globalThis.__communityCalc.location;export const Link=({to,children,...props})=>React.createElement('a',{...props,href:to},children);",
};
await build({ entryPoints: ["src/pages/CommunityCalculator2029Page.jsx"], bundle: true, platform: "node", format: "esm", outfile,
  external: ["react"], define: { __SOD_2029_BUILD__: "true", "import.meta.env": JSON.stringify({ VITE_PUBLIC_READING_RELEASE: "public-reading-20261101" }) },
  plugins: [{ name: "community-calculator-boundaries", setup(builder) {
    builder.onResolve({ filter: /^react-router-dom$/ }, () => ({ path: "router", namespace: "fixture" }));
    builder.onResolve({ filter: /\/(PersonalSaveButton2029\.jsx|RoyalMotion2029\.jsx|palette\.js|themeMode\.js|engine\.js|siteActivity2029\.js|supabase\.js|supabaseApi2029\.js|gematriaMethodRegistry\.js|tracking\.js|numberMessage\.js|seo\.js|AuthContext\.jsx|ResearchProvider\.jsx|Sod2029Shell\.jsx|NavigationIcon2029\.jsx|ShareActions\.jsx|CommunityEqualsCard2029\.jsx|CalculatorNameAnalysis2029\.jsx|VisitorSearchesBox\.jsx|NameMultiSearch\.jsx)$/ }, // the database boundary is one fixture whether the page reads the shared core or the API file (shell weight 1/8)
    args => ({ path: args.path.split("/").at(-1).replace("supabaseApi2029.js", "supabase.js"), namespace: "fixture" }));
    builder.onResolve({ filter: /\.css$/ }, args => ({ path: args.path, namespace: "css-fixture" }));
    builder.onLoad({ filter: /.*/, namespace: "fixture" }, args => ({ contents: fixtures[args.path], loader: "js", resolveDir: process.cwd() }));
    builder.onLoad({ filter: /.*/, namespace: "css-fixture" }, () => ({ contents: "", loader: "js" }));
  } }],
});
const Page = (await import(pathToFileURL(outfile))).default;
after(async () => { await rm(outfile, { force: true }); delete globalThis.__communityCalc; delete globalThis.window; });

function fixture(search) {
  const browserSearch = new URL(`https://preview.example/community/calculator${search}`).search;
  const value = { location: { pathname: "/community/calculator", search: browserSearch, hash: "#result", key: "arrival" }, effects: [], activity: [], reads: [], pulseReads: [], contexts: [], replacements: [], seo: [] };
  globalThis.__communityCalc = value;
  globalThis.window = { location: { origin: "https://preview.example" }, history: { state: { key: "arrival" }, replaceState: (_state, _title, url) => value.replacements.push(url) } };
  return value;
}
const output = root => JSON.stringify(root.toJSON());

test("public calculator mount and typing calculate immediately without wall, AI, telemetry or deep search", async context => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const state = fixture("?w=אור&w2=רז&compare=1&method=מילוי&result=643&source=one&source=two");
  let root;
  await act(async () => { root = Renderer.create(React.createElement(Page)); });
  assert.match(output(root), /643/);
  assert.deepEqual(state.replacements, [], "arrival URL is not rewritten on mount");
  await act(async () => { context.mock.timers.tick(2000); });
  assert.ok(state.reads.length > 0);
  assert.ok(state.pulseReads.length > 0, "the words bar only reads the approved aggregate reader");
  assert.deepEqual(state.effects, []);
  assert.deepEqual(state.activity, [], "a shared-link arrival is not a new computation");
  assert.match(output(root), /ניתוח AI כללי ושמירה אינם זמינים/);
  const numberLink = root.root.findAllByType("a").find(link => link.props.href.includes("/number/643?") && new URL(link.props.href, "https://sod1820.co.il").searchParams.get("focus") === "אור");
  await act(async () => { numberLink.props.onClick({ button: 0 }); });
  assert.equal(state.contexts[0].returnTo.href, state.location.pathname + state.location.search + state.location.hash);
  assert.equal(state.contexts[0].selection.method, "מילוי");
  await act(async () => { root.root.findByProps({ id: "community-calculator-name" }).props.onChange({ target: { value: "שלום" } }); });
  await act(async () => { context.mock.timers.tick(2000); });
  const updated = new URL(state.replacements.at(-1), "https://sod1820.co.il");
  assert.equal(updated.searchParams.get("w"), "שלום");
  assert.equal(updated.searchParams.get("w2"), "רז");
  assert.equal(updated.searchParams.get("method"), "מילוי");
  assert.deepEqual(updated.searchParams.getAll("source"), ["one", "two"]);
  assert.deepEqual(state.effects, []);
  assert.deepEqual(state.activity, [["typing", { section: "calculator_community" }], ["compute", { section: "calculator_community" }]],
    "one typing burst and one content-free compute per settled typed expression; no per-keystroke events");
  await act(async () => { root.unmount(); });
});

test("baby inputs retain family, three names and sunset conversion while editing", async () => {
  const state = fixture("?mode=baby&babyName=אור&babyName=רז&babyName=שלום&family=לוי&birthDate=2024-04-22&babyAfterSunset=1");
  let root;
  await act(async () => { root = Renderer.create(React.createElement(Page)); });
  assert.equal(root.root.findAllByProps({ placeholder: "שם בעברית" }).length, 3);
  assert.match(output(root), /ט״ו/);
  assert.deepEqual(state.replacements, [], "hydrating baby state preserves arrival URL");
  await act(async () => { root.root.findAllByProps({ placeholder: "שם בעברית" })[1].props.onChange({ target: { value: "אהבה" } }); });
  const shared = new URL(root.root.findByType("share-actions").props.url);
  assert.deepEqual(shared.searchParams.getAll("babyName"), ["אור", "אהבה", "שלום"]);
  assert.equal(shared.searchParams.get("family"), "לוי");
  assert.equal(shared.searchParams.get("birthDate"), "2024-04-22");
  assert.equal(shared.searchParams.get("babyAfterSunset"), "1");
  assert.deepEqual(state.effects, []);
  await act(async () => { root.unmount(); });
});

test("date tool applies sunset exactly once and continues to all methods with date state retained", async () => {
  const state = fixture("?mode=date&date=2024-04-22&afterSunset=1");
  let root;
  await act(async () => { root = Renderer.create(React.createElement(Page)); });
  assert.match(output(root), /ט״ו/);
  await act(async () => { root.root.findByProps({ type: "checkbox" }).props.onChange({ target: { checked: false } }); });
  assert.match(output(root), /י״ד/);
  const expandDate = root.root.findAllByType("button").find(button => button.children.includes("חישוב התאריך בכל השיטות"));
  await act(async () => { expandDate.props.onClick(); });
  const updated = new URL(state.replacements.at(-1), "https://sod1820.co.il");
  assert.equal(updated.searchParams.get("date"), "2024-04-22");
  assert.equal(updated.searchParams.get("dateMode"), "0");
  assert.ok(updated.searchParams.get("w").length > 0);
  assert.equal(updated.searchParams.get("afterSunset"), null);
  assert.deepEqual(state.effects, []);
  await act(async () => { root.unmount(); });
});

// Server metadata treats the bare address as indexable and every query variant
// as noindex, follow. Typing updates native history without a Router transition.
test("calculator SEO follows the effective edited address without indexing inputs or changing its canonical", async () => {
  const state = fixture("");
  let root;
  await act(async () => { root = Renderer.create(React.createElement(Page)); });
  assert.equal(state.seo.at(-1).noindex, false);
  await act(async () => { root.root.findByProps({ id: "community-calculator-name" }).props.onChange({ target: { value: "אור" } }); });
  assert.ok(state.replacements.at(-1).includes("?"));
  assert.equal(state.seo.at(-1).noindex, true, "typing creates a query URL and must update robots immediately");
  assert.equal(state.seo.at(-1).follow, true, "public calculator links remain crawlable as on the server");
  assert.equal(state.seo.at(-1).path, "/community/calculator");
  assert.ok(!state.seo.at(-1).title.includes("אור"));
  await act(async () => { root.unmount(); });
  const direct = fixture("?w=אור");
  await act(async () => { root = Renderer.create(React.createElement(Page)); });
  assert.equal(direct.seo.at(-1).noindex, true);
  assert.equal(direct.seo.at(-1).follow, true);
  await act(async () => { root.unmount(); });
});
