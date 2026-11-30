// Isolated React DOM acceptance. Intercept only the RPC transport. Use the real trace adapter and axis component.
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { setTimeout as delay } from "node:timers/promises";
import { build } from "esbuild";


const bundle = await build({
  stdin: { resolveDir: process.cwd(), loader: "jsx", contents: `
    import React from "react";
    import { createRoot } from "react-dom/client";
    import Axis from "./src/components/experience2029/ElsAxisResearch2029.jsx";
    const root = createRoot(document.getElementById("axis"));
    window.show = (term, match=true, pending=false) => root.render(
      <Axis state={{ verification:{state:match?"MATCH":"UNKNOWN"}, axis:{skip:3}, term, termRaw:term }}
        pending={pending} onSource={()=>{}} />);
  ` },
  loader: { ".css": "empty" }, // Layout is covered by the native Chromium suite.
  format: "iife", bundle: true, write: false, define: { "import.meta.env": "{}" },
  plugins: [{ name: "isolated-rpc", setup(builder) {
    builder.onResolve({ filter: /^\.\.\/supabase\.js$/ }, () => ({ path: "transport", namespace: "fixture" }));
    builder.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({ contents: `
      window.requests=[];
      export const supabase={rpc:(name,args)=>new Promise(resolve=>window.requests.push({name,args,resolve}))};
    ` }));
  } }],
});
const dom = new JSDOM('<main id="axis"></main>',{runScripts:"outside-only",pretendToBeVisual:true,url:"https://fixture.invalid"});
try {
  const win = dom.window;
  win.eval(bundle.outputFiles[0].text);
  const doc = win.document;
  const link = () => [...doc.querySelectorAll("a")].find(a=>a.textContent.startsWith("דף המספר "));
  async function wait(check) {
    for (let i=0;i<150;i++) {
      if(check()) return;
      await delay(10);
    }
    assert.ok(check(),"component did not reach the expected state");
  }
  function respond(i,value,options={}) {
    const {args,resolve}=win.requests[i];
    resolve(options.error ? {error:"offline"} : {data:{
      input:args.p_phrase, method_key:options.method || args.p_method_key, result:value,
      verification:{parity:options.parity ?? true,trace_value:value,canonical_value:value}
    }});
  }
  win.show("אור",false);
  await wait(()=>doc.body.textContent.includes("בחרו מופע מאומת"));
  win.show("אור",true,true);
  await wait(()=>doc.body.textContent.includes("ממתינים לאימות"));
  assert.equal(win.requests.length,0);
  win.show("אור");
  await wait(()=>win.requests.length===1);
  win.show("שלום");
  await wait(()=>win.requests.length===2);
  assert.deepEqual(Array.from(win.requests,r=>[r.name,r.args.p_method_key,r.args.p_phrase]),[
    ["gematria_method_trace","רגיל","אור"],["gematria_method_trace","רגיל","שלום"]
  ]);
  // A sentinel different from the local arithmetic proves the displayed value comes from the RPC.
  respond(1,731);
  await wait(()=>link());
  assert.equal(doc.querySelector("dd").textContent,"731");
  assert.match(doc.querySelector("dt").textContent,/רגיל/);
  assert.match(link().getAttribute("href"),/\/number\/731$/);
  respond(0,207);
  await new Promise(resolve=>win.requestAnimationFrame(()=>win.requestAnimationFrame(resolve)));
  assert.equal(doc.querySelector("dd").textContent,"731");
  for(const [i,options] of [{parity:false},{method:"מילוי"},{error:true}].entries()){
    win.show("בדיקה"+i);
    await wait(()=>win.requests.length===3+i);
    assert.equal(link(),undefined);
    respond(2+i,9,options);
    await wait(()=>doc.body.textContent.includes("אינה זמינה"));
    assert.equal(link(),undefined);
    assert.equal(doc.querySelector("dd"),null);
  }
  console.log("PASS axis: confirmed method/value/link, stale reply, parity, wrong method, network failure, pending/unverified axis");
} finally {
  dom.window.close();
}
