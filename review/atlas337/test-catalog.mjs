import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import handler from './server/catalog.bundle.mjs';
import navigation from './server/navigation.mjs';
import {atlasCatalogContext,atlasHeichalContext,atlasExactReturn} from './context.js';
const source1='e209d074-9876-4567-8910-000000000001',source2='e209d074-9876-4567-8910-000000000002',person='e209d074-9876-4567-8910-000000000003';
const original='א, ב. ג׳ — (1237)!\nפיסוק מדויק: ״כן?״';
const mkid=n=>'b0000000-0000-4000-8000-'+String(n).padStart(12,'0');
function response(){return{statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.statusCode=n;return this;},json(value){this.body=value;return this;}};}
function backend({admin=true,broken=false,historyMismatch=false}={}){
 const calls=[],roles={allowed:admin};
 const research=Array.from({length:1003},(_,i)=>({id:mkid(i),created_at:'2026-11-20T10:00:00Z',kind:'observation',statement:'ממצא '+i,value:1237,status:i===0?'candidate':'approved',privacy_scope:i===0?'private':'public',source_ref:i<3?'channel_updates:'+source1:'book:fixture#p1',extra_refs:i===2?['channel_updates:'+source1]:[],promoted_node_id:i===2?mkid(9999):null,analysis_state:i===1?'extracted':'source_preserved_needs_text_review',tree_matches:i===0?[{type:'topic',key:'fixture-topic'}]:[],meta:{ext:{wa_channel_intake:{tree_matches:i===0?[{type:'topic',key:'fixture-topic'}]:[]}}}}));
 const tables={research_objects:research,channel_updates:[{id:source1,text:original,created_at:'2026-11-29T10:00:00Z',status:'private',enrichment_status:'pending',contributor_id:person},{id:source2,text:'מקור ממתין, ללא מחקר.',created_at:'2026-10-20T10:00:00Z',status:'live',enrichment_status:'pending',contributor_id:person}],contributors:[{id:person,display_name:'חוקר בדיקה',slug:'fixture',kind:'external',active:true,created_at:'2026-08-01T00:00:00Z'}],nodes:[{id:mkid(9999),type:'number',label:'1237',created_at:'2026-08-01T00:00:00Z',is_active:true}],edges:[],posts:[{id:1,title:'פוסט בדיקה',content:original,date:'2026-11-01',created_at:'2026-11-20T00:00:00Z',source:'fixture',tags:[]}],topic_cards:[{id:mkid(8888),slug:'fixture-topic',node_id:mkid(8889),title:'נושא קיים',status:'draft',created_at:'2026-08-02T00:00:00Z'}]};
 const fetcher=async(raw,opts={})=>{
  const url=new URL(String(raw)),method=opts.method||'GET';calls.push({path:url.pathname,method,token:opts.headers?.Authorization,query:url.search,body:opts.body});
  if(url.pathname==='/auth/v1/user')return new Response(JSON.stringify({id:'fixture-user',user_metadata:{role:'admin'}}),{status:opts.headers?.Authorization?.includes('invalid')?401:200});
  if(url.pathname.endsWith('/rpc/rd_is_admin'))return new Response(JSON.stringify(roles.allowed));
  if(url.pathname.endsWith('/rpc/admin_convergence_candidates'))return new Response(JSON.stringify({candidates:[{id:mkid(5555),subject_ref:'number:1237',recommendation:'needs_check',why:original,created_at:'2026-11-01T00:00:00Z'}]}));
  if(url.pathname.endsWith('/rpc/admin_convergence_detail')){const {p_value}=JSON.parse(opts.body);return new Response(JSON.stringify({value:p_value,methods:navigation.historical.filter(r=>r.value===p_value).map(r=>({kind:r.kind,method:r.method,group_size:r.group_size+(historyMismatch?1:0),phrases:[original]}))}));}
  assert.ok(['GET','HEAD'].includes(method),'No write or engine operation is admitted');
  const name=url.pathname.split('/').at(-1),base=name==='admin_topic_cards_full'?'topic_cards':name;
  if(broken&&base==='channel_updates')return new Response('{}',{status:403});
  let rows=[...(tables[base]||[])];
  for(const [key,value] of url.searchParams){if(['select','order'].includes(key))continue;if(value.startsWith('eq.'))rows=rows.filter(r=>String(r[key])===value.slice(3));else if(value.startsWith('neq.'))rows=rows.filter(r=>String(r[key])!==value.slice(4));}
  rows.sort((a,b)=>String(a.id).localeCompare(String(b.id)));const total=rows.length;
  const range=String(opts.headers?.Range||'0-499').split('-').map(Number);rows=rows.slice(range[0],range[1]+1);
  return new Response(method==='HEAD'?null:JSON.stringify(rows),{headers:{'Content-Type':'application/json','Content-Range':`${range[0]}-${Math.max(range[0],range[0]+rows.length-1)}/${total}`}});
 };
 return{fetcher,calls,tables,roles};
}
let sequence=0;
async function invoke(query,fixture,token='fixture-'+sequence++,method='GET'){
 const previous=globalThis.fetch;globalThis.fetch=fixture.fetcher;
 try{const res=response();await handler({method,url:'/api/atlas-catalog?'+query,headers:token?{authorization:'Bearer '+token,host:'test.invalid'}:{}},res);return res;}finally{globalThis.fetch=previous;}
}
test('שער שרת: ללא זהות, זהות רגילה ואסימון שלא אומת אינם מקבלים חומר',async()=>{
 const b=backend({admin:false});const guest=await invoke('action=counts',b,null);assert.equal(guest.statusCode,401);assert.equal(b.calls.length,0);
 const regular=await invoke('family=sources',b);assert.equal(regular.statusCode,403);assert.equal(regular.body.rows,undefined);
 const invalid=await invoke('family=sources',b,'invalid');assert.equal(invalid.statusCode,403);assert.equal(b.calls.filter(c=>c.path.includes('/channel_updates')).length,0);
 const write=await invoke('family=sources',b,'fixture','POST');assert.equal(write.statusCode,405);
});
test('דפדוף מנהלי אינו נעצר ב־500: מונים מדויקים, עמוד אחרון ומסננים מצטמצמים',async()=>{
 const b=backend();let r=await invoke('family=findings&subtype=research&page=41',b);assert.equal(r.statusCode,200);assert.equal(r.body.familyTotal,1002);assert.equal(r.body.total,1002);assert.equal(r.body.rows.length,2);assert.equal(r.body.page,41);
 r=await invoke('family=findings&subtype=research&f_processing=extracted',b);assert.equal(r.body.total,1);assert.equal(r.body.rows[0].id,mkid(1));assert.equal(r.body.facets.status.find(r=>r.value==='approved').count,1);
 r=await invoke('family=candidates&subtype=research&f_link=without_topic',b);assert.equal(r.body.total,0);assert.equal(r.body.familyTotal,1);
 assert.ok(b.calls.filter(c=>c.path.endsWith('/research_objects')).length>=3);
});
test('מצבי קליטה והפניות מקור מדויקים: אין ספירה כפולה של אותו מקור באותו אובייקט',async()=>{
 const b=backend();const r=await invoke('family=sources&subtype=messages',b);assert.equal(r.statusCode,200);const linked=r.body.rows.find(r=>r.id===source1);assert.equal(linked.researchCount,3);assert.equal(linked.contributor,'חוקר בדיקה');assert.equal(r.body.rows.find(r=>r.id===source2).link,'without_research');
 const without=await invoke('family=sources&subtype=messages&f_link=without_research',b);assert.equal(without.body.total,1);assert.equal(without.body.rows[0].id,source2);
});
test('פתיחת מקור משמרת את הטקסט והפיסוק המקוריים ואינה מפעילה עיבוד',async()=>{
 const b=backend();const r=await invoke('action=detail&family=sources&subtype=messages&id='+source1,b);assert.equal(r.statusCode,200);assert.equal(r.body.record.text,original);assert.equal(r.body.readOnly,true);
 assert.ok(b.calls.every(c=>['GET','HEAD'].includes(c.method)||c.path.endsWith('/rpc/rd_is_admin')));
});
test('כל 8917 זהויות מטטרון ניתנות לדפדוף; הגוף נקרא בקורא הקיים בלבד והקפאה נשמרת',async()=>{
 const b=backend();const list=await invoke('family=historical&subtype=metatron&page=357',b);assert.equal(list.body.total,8917);assert.equal(list.body.rows.length,17);assert.equal(list.body.frozen,true);
 const first=navigation.historical[0];const detail=await invoke('action=detail&family=historical&subtype=metatron&id='+first.id,b);assert.equal(detail.statusCode,200);assert.equal(detail.body.record._frozen,true);assert.deepEqual(detail.body.record.phrases,[original]);assert.ok(b.calls.some(c=>c.path.endsWith('/rpc/admin_convergence_detail')));assert.ok(!b.calls.some(c=>c.path.includes('scan')||c.path.endsWith('/convergences')));
 const drift=await invoke('action=detail&family=historical&subtype=metatron&id='+first.id,backend({historyMismatch:true}));assert.equal(drift.statusCode,409);
});
test('29 ממתינים נקראים בקורא החי; 22 זהויות היסטוריות אינן מוצגות כאילו גופן נפתח',async()=>{
 const b=backend();const pending=await invoke('family=candidates&subtype=queue',b);assert.equal(pending.body.total,1);assert.equal(pending.body.rows[0].readerAvailable,true);
 const past=await invoke('family=candidates&subtype=queue_history',b);assert.equal(past.body.total,22);assert.equal(past.body.blocked,22);assert.ok(past.body.rows.every(r=>!r.readerAvailable));
});
test('שגיאת הרשאה או מונה חסר אינם הופכים לתצוגת אפס; קלט משפחה אינו שם טבלה',async()=>{
 const denied=await invoke('family=sources&subtype=messages',backend({broken:true}));assert.equal(denied.statusCode,403);assert.equal(denied.body.total,undefined);
 const invalid=await invoke('family=users',backend());assert.equal(invalid.statusCode,400);assert.equal(invalid.body.rows,undefined);
 const page=await invoke('family=posts&page=NaN',backend());assert.equal(page.statusCode,400);
});
test('המטמון הפרטי אינו מחליף בדיקת תפקיד חוזרת',async()=>{
 const b=backend(),token='role-revocation';assert.equal((await invoke('family=posts',b,token)).statusCode,200);b.roles.allowed=false;assert.equal((await invoke('family=posts',b,token)).statusCode,403);
});
test('אסמכתת ההתחברות אינה כוללת אסימון, אימייל או מזהה חשבון גלוי',async()=>{
 const b=backend(),previous=console.info,logs=[];console.info=(...v)=>logs.push(v.join(' '));try{const r=await invoke('action=verify',b,'private-token');assert.equal(r.statusCode,200);assert.equal(r.body.verifiedAdmin,true);assert.equal(r.body.readOnly,true);assert.ok(r.body.proofId);assert.ok(!JSON.stringify(r.body).includes('private-token'));assert.ok(!JSON.stringify(r.body).includes('fixture-user'));assert.equal(logs.length,1);}finally{console.info=previous;}
});
test('היכל וחזרה מדויקת משתמשים בהקשר הקנוני; מזהה, מקור, סינון ועמוד נשמרים',()=>{
 const data={family:'candidates',subtype:'research',id:mkid(0),record:{id:mkid(0),source_ref:'channel_updates:'+source1,engine_detail:{}},summary:{title:original,nodeId:null,value:1237}};
 const href='/2029/control/material?family=candidates&c_type=research&c_page=12&c_processing=extracted&c_id='+mkid(0),context=atlasCatalogContext(data,href,920);
 const restored=atlasExactReturn(atlasHeichalContext(context,href));assert.equal(restored.href,href);assert.equal(restored.patch.selection.sourceRef,'channel_updates:'+source1);assert.equal(restored.patch.selection.method,null);assert.equal(restored.patch.dimensions.atlasScrollY,920);assert.equal(restored.patch.dimensions.atlasRecordId,mkid(0));assert.equal(context.access.scope,'private');
});
test('מפת הניווט הפרטית אינה קיימת בגרף הקבצים הסטטיים',async()=>{
 const id=navigation.historical[0].id,root=new URL('./dist/assets/',import.meta.url);for(const name of await readdir(root))if(name.endsWith('.js'))assert.equal((await readFile(new URL(name,root),'utf8')).includes(id),false,name);
});
