// Real page/library/query adapter; only auth, database transport and unrelated shell/engine are fixtures.
export const libraryAuth = `import {useSyncExternalStore} from 'react';
let state={user:{id:'owner-a'},loading:false};
window.__setLibraryUser=id=>{state={user:id?{id}:null,loading:false,isAdmin:id==='fixture-admin'};dispatchEvent(new Event('fixture-auth'));};
const subscribe=fn=>{addEventListener('fixture-auth',fn);return()=>removeEventListener('fixture-auth',fn);};
export const useAuth=()=>useSyncExternalStore(subscribe,()=>state);`;

export const libraryDatabase = `
export const SUPABASE_URL=location.origin;export const SUPABASE_ANON='fixture';
window.__libraryRows=[];window.__libraryCalls=[];window.__libraryViewer='owner-a';
window.__advancedCalls=[];
export const supabase={functions:{async invoke(name,{body,signal}){
 window.__advancedCalls.push({name,body});
 if(signal)signal.addEventListener('abort',()=>{window.__advancedAborted=(window.__advancedAborted||0)+1;},{once:true});
 if(body.op==='page'&&window.__advancedHoldTerm===body.term)await new Promise(resolve=>{window.__releaseAdvanced=resolve;});
 if(body.op==='page'&&window.__advancedFailTerm===body.term)return {data:{error:'backend_error'},error:{message:'Edge Function returned a non-2xx status code',context:{status:503}}};
 if(body.op==='page'&&window.__advancedEmptyTerm===body.term)return {data:{result:{contract:'els_search_page_v1',status:'EXECUTED_EMPTY',corpus_id:'fixture-torah',input:{normalized:body.term},hits:[],completion:{executed:true,returned_hits:0,has_more:false,truncated:false}}}};
 if(body.op==='page'&&body.term==='דפדוף'){
  const index=body.after_skip==null?0:body.after_skip-85;
  const skip=86+index,more=index<2;
  return {data:{result:{contract:'els_search_page_v1',status:'OK',corpus_id:'fixture-torah',input:{normalized:body.term},
   hits:[{occurrence_id:'els:fixture-torah:'+body.term+':'+skip+':1:'+(1200+index),skip,dir:1,start:1200+index,end:1600+index,positions:[1200+index,1286+index]}],
   completion:{executed:true,returned_hits:1,has_more:more,truncated:more,continuation:more?{after:{skip,start:1200+index,dir:1}}:null}}}};
 }
 if(body.op==='page')return {data:{result:{contract:'els_search_page_v1',status:'OK',corpus_id:'fixture-torah',input:{normalized:body.term},hits:[{occurrence_id:'els:fixture-torah:'+body.term+':86:1:1200',skip:86,dir:1,start:1200,end:1802,positions:[1200,1286,1372]}],completion:{executed:true,returned_hits:1,truncated:false}}}};
 if(body.op==='verify')return {data:{result:{contract:'els_occurrence_replay_v1',status:'OK',verification_state:'MATCH'}}};
 return {error:{message:'unsupported operation'}};
 }},async rpc(name,body){
 (window.__libraryRpc||=[]).push({name,body});
 if(name==='moderate_els_matrix' && body.p_status==='hidden' && window.__libraryViewer==='fixture-admin'){
  const row=window.__libraryRows.find(item=>item.id===body.p_id);
  Object.assign(row,{status:'hidden',visibility:'private',self_published:false});
  return {error:null};
 }
 return {error:new Error('unsupported operation')};
},from(table){
 const filters=[],call={table,eq:[],ors:[],orders:[]};
 const query={
  abortSignal(signal){signal.throwIfAborted();return query;},
  select(columns){call.columns=columns;return query;},
  eq(key,value){call.eq.push([key,value]);filters.push(row=>row[key]===value);return query;},
  not(key,op,value){if(op!=='is')throw new Error('unsupported filter');filters.push(row=>row[key]!==value);return query;},
  or(expression){call.ors.push(expression);if(expression.startsWith('search_term.ilike.')){
   const term=expression.split('%')[1];filters.push(row=>[row.search_term,row.title].some(value=>value.includes(term)));
  }else filters.push(row=>row.source!=='research');return query;},
  order(key,options){call.orders.push([key,options]);return query;},
  range(start,end){call.range=[start,end];return query;},maybeSingle(){call.single=true;return query;},
  async then(resolve){
   window.__libraryCalls.push(call);
   // Model RLS at request time, so a delayed response can contain the old account's data.
   let rows=window.__libraryRows.filter(row=>row.owner_user_id===window.__libraryViewer||(row.status==='published'&&row.visibility==='public'));
   rows=rows.filter(row=>filters.every(filter=>filter(row)));
   if(call.range)rows=rows.slice(call.range[0],call.range[1]+1);
   if(call.columns?.includes('saved_image_version:'))rows=rows.map(({positions,...row})=>{
     const asset=positions?.matrixImage;
     return {...row,saved_image_version:asset?.version,saved_image_status:asset?.status,saved_image_at:asset?.generatedAt};
   });
   if(call.columns==='created_at,saved_matrix_image:positions->matrixImage')rows=rows.map(row=>({
     created_at:row.created_at,saved_matrix_image:row.positions?.matrixImage,
   }));
   if(window.__holdAsset&&call.columns?.includes('saved_matrix_image:')){
    window.__holdAsset=false;await new Promise(done=>window.__releaseAsset=done);
   }
   if(window.__libraryHold){window.__libraryHold=false;await new Promise(done=>window.__releaseLibrary=done);}
   resolve(window.__libraryFailure?{data:null,error:new Error('fixture unavailable')}:{data:call.single?rows[0]||null:rows,error:null});
  }
 };return query;
}};`;

export const libraryEntry = `import React from 'react';import {createRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';import Page from '/src/pages/Els2029Page.jsx';
import '/src/components/experience2029/sod2029.css';
window.__mountLatest=async node=>{
  const {default:Latest}=await import('/src/components/experience2029/LatestCipherRow2029.jsx');
  createRoot(node).render(React.createElement(BrowserRouter,null,React.createElement(Latest,{})));
};
window.__switchLibraryUser=id=>{window.__libraryViewer=id;window.__setLibraryUser(id);};
createRoot(document.getElementById('root')).render(React.createElement(BrowserRouter,null,React.createElement(Page,{previewAdvanced:new URLSearchParams(location.search).has('testAdvanced')})));`;

export function libraryFixturePlugin() {
  const modules = {
    'library-entry': libraryEntry,
    'AuthContext.jsx': libraryAuth,
    'supabase.js': libraryDatabase,
    'researchViewMode.js': `import {supabase} from '/src/lib/supabase.js'; export const getPublicResearchClient=()=>supabase;`,
    'ResearchProvider.jsx': `const research={context:null,updateResearchContext:()=>{}};export const useResearch=()=>research;`,
    'RazielSessionMount2029.jsx': `import {normalizeElsRazielPlanningAction,deriveLockedElsSearchPlan} from '/src/lib/research/elsRazielPlanning.js';
      window.__razielPlannerCalls=[];
      const session={submitElsGuidedPlan:async({story,scope})=>{window.__razielPlannerCalls.push({story,scope});
        const action=normalizeElsRazielPlanningAction({id:'els_guided_planning_v1',surface:'els',story,scope});
        const plan=deriveLockedElsSearchPlan(action);return plan?{ok:true,response:{elsSearchPlan:plan}}:{ok:false,error:'invalid_plan'};}};
      export const useOptionalRazielSession2029=()=>session;export default function Mount({children}){return children;}`,
    'Sod2029Shell.jsx': `import React from 'react';export default function Shell({children}){return React.createElement('main',{className:'sod29-root',style:{padding:16}},children);}
      export const FrameState=({title,children})=>React.createElement('section',null,React.createElement('h2',null,title),children);export const use2029Shell=()=>({});`,
    'ElsNativeClassic2029.jsx': `import React,{useState,useEffect} from 'react';export default function Engine({matrix,matrixFirst,unifiedWorkspace,researchLoad,researchProbe,onResearchProbeResult,formsPreviewRequest,onFormsPreviewResult,onSearchStart,onSaved,advancedSearch,researchProfile,guidedProfile}){
      window.__libraryMatrix=matrix;window.__advancedLoad=researchLoad;const [query,setQuery]=useState(''),[advanced,setAdvanced]=useState(false);
      useEffect(()=>{window.__libraryEngineMounts=(window.__libraryEngineMounts||0)+1;},[]);
      useEffect(()=>{if(researchProbe)onResearchProbeResult?.({requestId:researchProbe.requestId,ok:true,term:researchProbe.term,scope:researchProbe.scope,skip:researchProbe.skip,dir:1,start:50890,hitId:researchProbe.skip+'_1_50890',corpusId:'fixture-torah'});},[researchProbe?.requestId]);
      useEffect(()=>{if(formsPreviewRequest)onFormsPreviewResult?.({requestId:formsPreviewRequest.requestId,rows:formsPreviewRequest.expressions.filter(source=>source.includes(' ')).map(source=>({source,term:source.replace(/\\s/g,''),derivation:'A + B'}))});},[formsPreviewRequest?.requestId]);
      return React.createElement('div',{'data-fixture-matrix':matrix?.id||'new','data-fixture-royal':unifiedWorkspace,'data-fixture-matrix-first':matrixFirst},
        researchProfile&&!guidedProfile?React.createElement('button',{onClick:()=>setAdvanced(true)},'חיפוש מתקדם'):null,
        React.createElement('div',{hidden:!researchProfile||guidedProfile||!advanced},advancedSearch?React.cloneElement(advancedSearch,{active:researchProfile&&!guidedProfile&&advanced}):null),
        React.createElement('input',{'aria-label':'טיוטת חיפוש',value:query,onChange:e=>setQuery(e.target.value)}),
        React.createElement('button',{onClick:()=>onSearchStart?.('regular',{term:query},'user')},'חיפוש לדוגמה'),
        React.createElement('button',{onClick:onSaved},'שמירה לדוגמה'));}`,
    'MaintenanceLock.jsx': `export const useFeatureState=()=>({loading:false,blocked:false});`,
    'seo.js': `export const applySeo=()=>{},SITE_NAME='סוד 1820',SITE_BRAND='סוד 1820 כי לה׳ המלוכה';`,
  };
  return {
    name: 'els-library-browser-fixture', enforce: 'pre',
    resolveId(id) {
      const name = id.split('/').at(-1);
      if (Object.hasOwn(modules, name)) return '\0els-library:' + name;
    },
    load(id) { if (id.startsWith('\0els-library:')) return modules[id.slice('\0els-library:'.length)]; },
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (!request.url.startsWith('/fixture')) return next();
        response.setHeader('content-type', 'text/html; charset=utf-8');
        response.end(await server.transformIndexHtml('/fixture', '<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}</style><div id="root"></div><script type="module" src="/@id/library-entry"></script></html>'));
      });
    },
  };
}
