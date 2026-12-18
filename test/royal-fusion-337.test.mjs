import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildMethodProduct, productToInput } from "../src/lib/research/methodProductExpansion2029.js";
import { buildNumberCoreProjection, deriveCrossings } from "../src/lib/research/numberCoreProjection.js";
import { matchingPanel, numberOrPhrase, panelAt, panelLocation, royalView } from "../src/lib/research/royalSelection2029.js";
import { buildCalculatorNumberNavigation } from "../src/lib/research/calculator2029Model.js";

test("a pane is scoped to the exact settled selection and carries no input in its fragment", () => {
  const selection = { expression: "משיח", methodKey: "מילוי", resultValue: 878 };
  const panel = { ...selection, tab: "learn" };
  assert.equal(matchingPanel(selection, panel), true);
  for (const patch of [{ expression:"אור" }, { methodKey:"רגיל" }, { resultValue:123 }, { previewOnly:true }]) {
    assert.equal(matchingPanel({ ...selection, ...patch }, panel), false);
  }
  const here = { pathname:"/gematria", search:"?q=one&m=two&access_token=private" };
  const nav = buildCalculatorNumberNavigation(selection, panelLocation(here, panel.tab));
  const target = new URL(nav.context.returnTo.href, "https://sod1820.co.il");
  assert.equal(target.searchParams.has("access_token"), false);
  assert.equal(panelAt(target.hash), panel.tab);
  assert.equal(panelAt("#method-panel-unknown"), null);
  assert.equal(panelLocation({ ...here, hash:"#old" }, panel.tab).hash, "#old");
  assert.equal(panelLocation(here, "private").hash, undefined);
});

test("classic and existing ledger deep links remain addressable", () => {
  assert.deepEqual(["classic","space","balance","revelation","ledger","tiles","x"].map(royalView),
    ["classic","space","tiles","revelation","ledger","tiles","classic"]);
});

test("the public input keeps number and expression separate without a fixture list", () => {
  assert.deepEqual(numberOrPhrase("אור 519  חדש"), {number:"519", phrase:"אור חדש"});
  for (const text of ["משיח","1017","א 123 ב 12","א 9007199254740993"]) assert.equal(numberOrPhrase(text), null);
});

function proof(method_key, input, result, steps) {
  return { input, method_key, result, steps, verification:{parity:true,canonical_value:result,trace_value:result} };
}

test("verified per-word square resets; stale/corrupt traces and numerical triangles cannot transfer prefixes", () => {
  const trace = proof("ריבוע","אב גד",14,[
    { steps:[{token:"א",prefix_subtotal:1},{token:"ב",prefix_subtotal:3}] },
    { steps:[{token:"ג",prefix_subtotal:3},{token:"ד",prefix_subtotal:7}] },
  ]);
  trace.semantics={per_word_reset:true};
  const input = { methodKey:"ריבוע",expression:trace.input,value:14,trace };
  assert.equal(productToInput(buildMethodProduct(input), {rowId:"row-2"}).text,"ג");
  for(const delta of [{input:"גד אב"},{verification:null},{semantics:null},{steps:trace.steps.slice(1)}]) {
    assert.equal(productToInput(buildMethodProduct({...input,trace:{...trace,...delta}})),null);
  }
  assert.equal(productToInput(buildMethodProduct({methodKey:"קדמי",expression:"משיח",value:1331})),null);
});

test("a substituted word follows the verified trace and a failed identity is not offered", () => {
  const trace = proof("אטבח","משיח",202,Array.from("סןצב", (transformed_token,i)=>({token:"משיח"[i],transformed_token})));
  const input={methodKey:trace.method_key, expression:trace.input,value:trace.result,trace};
  assert.equal(productToInput(buildMethodProduct(input)).text,"סןצב");
  assert.equal(productToInput(buildMethodProduct({...input,trace:null})),null);
});

test("the number page can expand meetings without changing the default or counting them as hidden crossings", () => {
  const families = [{ method_key:"רגיל", phrases:["שלום על ישראל"] },
    { method_key:"מילוי", phrases:Array.from({length:51},(_,i)=>"בדיקה"+i) }];
  const args = { expression:"שלום על ישראל", root:1017, families };
  assert.equal(buildNumberCoreProjection(args).crossings.length,12);
  // 337 decision 5 (17.12.2026): numberCoreProjection.js is unchanged. The wider list comes from the same exported deriveCrossings with a larger limit.
  const rows = deriveCrossings({ ...args, methodProfile: [], limit: 40 });
  assert.equal(rows.length,40);
  assert.ok(rows.every(r=>r.kind==="cross_method_intersection"));
});

test("the frozen artwork is not a method list and the app imports no review snapshots", () => {
  const file = name => readFileSync(new URL("../src/"+name,import.meta.url),"utf8");
  const marks=file("components/number2029/RoyalMethods2029.jsx");
  assert.equal(new Set([...marks.matchAll(/": "(M[^"]+)"/g)].map(m=>m[1])).size,41);
  for(const module of ["pages/Number2029Page.jsx","pages/CalculatorPro2029Page.jsx","pages/CommunityCalculator2029Page.jsx",
    "components/number2029/NumberDrawer2029.jsx","components/number2029/NumberCore2029.jsx"]) {
    assert.doesNotMatch(file(module),/bioRaw\.json|savedPages|registry846|window\.Shared|calc666/);
  }
});

test("release 1: the hero art is decoration only, the royal CSS owns no literal colour, and AI labels stay canonical", () => {
  const art = readFileSync(new URL("../src/components/number2029/RoyalHeroArt2029.jsx", import.meta.url), "utf8");
  // 337 (18.12.2026): the central front is now the approved Codex original, transferred as it is: the sapphire sky is aria-hidden decoration, and the numeral is the original
  // canvas engine. Its illustration materials keep their original colours inside this one file; the royal CSS below still owns no literal colour. No raster image, no external
  // reference; the engine pauses off-screen and under reduced motion; the real numeral control stays in the page (NumberCore2029).
  assert.match(art, /aria-hidden="true"/);
  assert.doesNotMatch(art, /<image|href="(?!#)|src=|fetch\(|XMLHttpRequest/);
  assert.match(art, /IntersectionObserver/);
  assert.match(art, /prefers-reduced-motion/);
  const css = readFileSync(new URL("../src/components/number2029/royalMethods2029.css", import.meta.url), "utf8");
  assert.deepEqual(css.match(/#[0-9a-fA-F]{3,8}\b/g) || [], [], "no literal hex in the Royal number/calculator stylesheet");
  const core = readFileSync(new URL("../src/components/number2029/NumberCore2029.jsx", import.meta.url), "utf8");
  assert.match(core, /\{!compact \? <RoyalHeroStage root=\{root\} look=\{look\}/, "page mode only; the drawer is unchanged");
  assert.match(core, /onOpenPhrase=\{onExpressionSelect\}/, "a phrase opens through the existing select action");
  assert.match(core, /onOpenRoot=\{onOpenResult && rootOpeningState === "ready"/, "the numeral keeps the existing open-root action");
  assert.match(core, /className="rf-world" onClick=\{\(\) => onOpenWorld\(\)\}/, "the world entrance keeps the existing action");
  const calcAi = readFileSync(new URL("../src/components/gematria2029/CalculatorAiAnalysis2029.jsx", import.meta.url), "utf8");
  const numAi = readFileSync(new URL("../src/components/number2029/NumberAiAnalysis2029.jsx", import.meta.url), "utf8");
  assert.match(calcAi, /ניתוח AI של השיטה · רזיאל/);
  assert.match(numAi, /ניתוח AI · פרשנות חד־פעמית/);
  assert.doesNotMatch(calcAi + numAi, /בינה מלכותית/, "the Royal Intelligence / Raziel naming is deferred by ZURIEL, 17.12.2026");
  const admission = readFileSync(new URL("../public-reading-deploy/review-admission.js", import.meta.url), "utf8");
  assert.doesNotMatch(admission, /codex\/337-fusion-review/, "no permanent Preview allowlist entry ships in the candidate");
});
