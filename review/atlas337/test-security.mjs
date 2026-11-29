import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import handler from './server/inventory.mjs';
import {atlasItemContext,atlasHeichalContext,atlasExactReturn} from './context.js';

function response(){return{statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.statusCode=n;return this;},json(value){this.body=value;return this;}};}
test('המלאי אינו מחזיר צילום ללא אסימון וללא שער המנהל הקנוני',async()=>{
  const original=globalThis.fetch;let calls=[];
  try{
    globalThis.fetch=async(url,opts)=>{calls.push({url,opts});if(url.endsWith('/user'))return new Response(JSON.stringify({id:'ordinary-user'}));return new Response(JSON.stringify({error:'not_authorized'}),{status:403});};
    let res=response();await handler({method:'GET',headers:{}},res);assert.equal(res.statusCode,401);assert.equal(calls.length,0);assert.equal(res.body.census,undefined);
    res=response();await handler({method:'GET',headers:{authorization:'Bearer forged-admin-claim'}},res);assert.equal(res.statusCode,403);assert.equal(res.body.census,undefined);assert.equal(calls.length,2);assert.ok(calls[1].url.endsWith('/admin_canonical_data_inventory_v1'));assert.equal(calls[1].opts.headers.Authorization,'Bearer forged-admin-claim');
    calls=[];res=response();await handler({method:'POST',headers:{authorization:'Bearer admin'}},res);assert.equal(res.statusCode,405);assert.equal(calls.length,0);
  }finally{globalThis.fetch=original;}
});
test('צילום מוגש רק כאשר המשתמש וההיטל הקנוני מאשרים את האסימון',async()=>{
  const original=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(JSON.stringify(url.endsWith('/user')?{id:'verified-admin'}:{summary:{objects:1},contract:'G3_CANONICAL_DATA_INVENTORY_PROJECTION_V1'}));
    const res=response();await handler({method:'GET',headers:{authorization:'Bearer verified'}},res);assert.equal(res.statusCode,200);assert.ok(Number.isSafeInteger(res.body.census.research));assert.equal(res.headers['Cache-Control'],'private, no-store');
  }finally{globalThis.fetch=original;}
});
test('החזרה שומרת מקור, בחירה, משפחה וגלילה באותו הקשר קנוני',()=>{
  const item={id:'candidate-1237',title:'מועמד',sourceRef:'channel_updates:exact',numbers:['1237'],category:'candidate'};
  const source=atlasItemContext(item,'/world?family=candidates&item=candidate-1237',842,'candidates');
  const current=atlasHeichalContext(source,source.subject.href);const restored=atlasExactReturn(current);
  assert.equal(restored.href,source.subject.href);assert.deepEqual(restored.patch.selection,source.selection);assert.equal(restored.patch.dimensions.atlasScrollY,842);assert.equal(restored.patch.dimensions.atlasFamily,'candidates');assert.equal(restored.patch.returnTo,null);assert.equal(source.selection.method,null);
});
test('תעבורת הפריוויו מתירה קוראים ומונעת כתיבה והרצת מנוע ענן',async()=>{
  const source=await readFile(new URL('./bootstrap.js',import.meta.url),'utf8');
  const code=source.slice(source.indexOf('export function previewRequestAllowed'),source.indexOf('globalThis.fetch =')).replace('export function','function');
  const check=vm.runInNewContext(code+'\npreviewRequestAllowed',{URL,globalThis:{location:{origin:'http://localhost',pathname:'/world'}},numberReads:new Set(['fn_zero_scale']),publicReaderRoute:path=>path==='/world',databaseOrigin:'https://linswmnnkjxvweumprav.supabase.co',reads:new Set(['world_group_source_arrivals_v2','rd_is_admin'])});
  const base='https://linswmnnkjxvweumprav.supabase.co';
  assert.equal(check(base+'/rest/v1/channel_updates','GET'),true);assert.equal(check(base+'/rest/v1/rpc/gematria_api','POST'),false);assert.equal(check(base+'/rest/v1/rpc/fn_zero_scale','POST'),true);
  for(const [path,method] of [['/rest/v1/research_objects','PATCH'],['/rest/v1/edges','POST'],['/rest/v1/rpc/admin_research_review','POST'],['/rest/v1/rpc/log_activity','POST'],['/functions/v1/research-run','POST'],['/auth/v1/signup','POST'],['/storage/v1/object/media/test','POST']])assert.equal(check(base+path,method),false,path);
  assert.equal(check(base+'/auth/v1/token','POST'),true);assert.equal(check('/api/atlas-inventory','GET'),true);assert.equal(check('/api/world-finding-review','POST'),false);
});
