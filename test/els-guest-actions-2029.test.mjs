import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { JSDOM } from "jsdom";

test("ELS gates the workspace before mounting it and resumes the requested operation", async () => {
  const mocks = {
    "AuthContext.jsx": "export const useAuth=()=>window.session",
    "featureState.js": "export const useFeatureState=()=>window.feature, useSiteFlag=null, resolveFeatureState=null",
    "publicReadingRelease2029.js": "export const PUBLIC_READING_RELEASE=true",
    "brandAssets2029.js": "export const BRAND_APP_ICON_2029={}",
    "Sod2029Shell.jsx": "export default ({children})=>children",
    "AccountEntry2029.jsx": "export default ({returnHref})=>'ACCOUNT '+returnHref"
  };
  const result = await build({bundle:true, write:false, define:{"process.env.NODE_ENV":'"production"'},
    stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
      import React from 'react';
      import {createRoot} from 'react-dom/client';
      import {BrowserRouter,useLocation} from 'react-router-dom';
      import Locked from './src/components/MaintenanceLock.jsx';
      const root=createRoot(document.querySelector('main'));
      function Workspace(){window.mounts++;return 'WORKSPACE '+useLocation().search}
      window.render=()=>root.render(<BrowserRouter><Locked flag="lock_els" renderBlocked={()=> 'CLOSED'}><Workspace/></Locked></BrowserRouter>);
    `},plugins:[{name:"boundaries",setup(b){
      b.onResolve({filter:/./},({path})=>{
        const name=path.split("/").pop();
        if(Object.hasOwn(mocks,name)) return {path:name,namespace:"fixture"};
      });
      b.onLoad({filter:/./,namespace:"fixture"},({path})=>({contents:mocks[path]}));
    }}]});
  for (const path of ["/code", "/code?record=123&mode=classic", "/code?cipher=first", "/code#matrix"]) {
    const {window:w}=new JSDOM("<main></main>",{url:"https://example.org"+path,runScripts:"outside-only"});
    try {
      w.feature={}; w.session={}; w.mounts=0;
      w.eval(result.outputFiles[0].text);
      const wait=async check=>{
        for(let n=0;n<150&&!check();n++) await new Promise(resolve=>setTimeout(resolve,10));
        assert.ok(check(), w.document.body.textContent);
      };
      w.render();
      if(path==="/code"){
        await wait(()=>w.document.querySelector("input"));
        w.document.querySelector("input").value=" אור ";
        w.document.querySelector("button").click();
      }
      const target=path==="/code"?"/code?term="+encodeURIComponent("אור"):path;
      await wait(()=>w.document.body.textContent.includes("ACCOUNT "+target));
      assert.equal(w.mounts,0);
      w.session={verified:true,user:{id:"registered"}};
      w.render();
      await wait(()=>w.document.body.textContent==="WORKSPACE "+w.location.search);
      w.session={verified:true,user:{id:"guest",is_anonymous:true}};
      w.render();
      await wait(()=>w.document.body.textContent.includes("ACCOUNT "));
      w.feature={blocked:true}; w.render();
      await wait(()=>w.document.body.textContent==="CLOSED");
    } finally {w.close();}
  }
});
