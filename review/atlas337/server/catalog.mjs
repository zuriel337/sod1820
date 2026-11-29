import {createHash,randomUUID} from 'node:crypto';
import navigation from './navigation.mjs';
import {SUPABASE_URL} from './project.mjs';
import {verifiedAdmin,authHeaders,catalogResponseHeaders} from './catalogAuth.mjs';
import {CATALOG_FAMILIES,catalogSpec,catalogRecordId,catalogTitle,catalogState,catalogPrivacy,catalogPublication,catalogProcessing,catalogValue,CATALOG_PAGE_SIZE} from '../catalogSchema.mjs';
import {channelUpdateOccurrenceId} from '../../../src/lib/research/worldContributorSourceLocator.js';

const PAGE=500,MAX=50000,cache=new Map(),inflight=new Map();
const clean=v=>String(v??'');
const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'});
const dayOf=value=>value&&Number.isFinite(Date.parse(value))?dayFormat.format(new Date(value)):'';
class ReadError extends Error{constructor(code,status=503){super(code);this.status=status;}}
function totalOf(response){const value=response.headers.get('content-range')?.match(/\/(\d+)$/)?.[1];if(value===undefined)throw new ReadError('exact_count_unavailable');return Number(value);}
async function rest(token,path,{select='id',filters=[],offset=0,limit=PAGE,count=false,head=false,order='id.asc'}={}){
 const url=new URL(SUPABASE_URL+'/rest/v1/'+path);url.searchParams.set('select',select);if(order)url.searchParams.set('order',order);for(const [k,v] of filters)url.searchParams.append(k,v);
 const response=await fetch(url,{method:head?'HEAD':'GET',headers:{...authHeaders(token),Range:`${offset}-${offset+limit-1}`,'Range-Unit':'items',...(count?{Prefer:'count=exact'}:{})},signal:AbortSignal.timeout(25000)});
 if(!response.ok)throw new ReadError(response.status===401||response.status===403?'reader_permission_denied':'canonical_reader_failed',response.status===401||response.status===403?403:503);
 return {rows:head?[]:await response.json(),total:count?totalOf(response):null};
}
async function rpc(token,name,args={}){
 if(!['admin_convergence_candidates','admin_convergence_detail'].includes(name))throw new ReadError('rpc_not_admitted',400);
 const r=await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`,{method:'POST',headers:{...authHeaders(token),'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(25000)});
 if(!r.ok)throw new ReadError(r.status===401||r.status===403?'reader_permission_denied':'canonical_reader_failed',r.status===401||r.status===403?403:503);const data=await r.json();if(data?.error)throw new ReadError('reader_permission_denied',403);return data;
}
async function readAll(token,spec){
 const key=createHash('sha256').update(token+'|'+spec.table+'|'+spec.key+'|'+JSON.stringify(spec.fixed||[])).digest('hex'),existing=cache.get(key);
 if(existing&&existing.expires>Date.now())return existing.value;
 if(inflight.has(key))return inflight.get(key);
 const pending=(async()=>{
 let rows;
 if(spec.adapter==='frozen_metatron')rows=navigation.historical.map(r=>({...r,_navigationSnapshot:true}));
 else if(spec.adapter==='candidate_queue'){
   const result=await rpc(token,'admin_convergence_candidates',{p_limit:MAX});
   rows=(result.candidates||[]).map(r=>({...r,status:'pending',_readerAvailable:true}));
 }else if(spec.adapter==='candidate_history'){
   rows=navigation.candidates.filter(r=>r.status!=='pending').map(r=>({...r,_readerAvailable:false}));
 }else{
   const first=await rest(token,spec.table,{select:spec.index,filters:spec.fixed||[],count:true,order:spec.composite?'source_type.asc,source_id.asc,asset_key.asc':spec.id+'.asc'});
   if(first.total>MAX)throw new ReadError('reader_window_requires_further_pagination');rows=[...first.rows];
   for(let start=PAGE;start<first.total;start+=PAGE*4){const batch=await Promise.all(Array.from({length:Math.min(4,Math.ceil((first.total-start)/PAGE))},(_,i)=>rest(token,spec.table,{select:spec.index,filters:spec.fixed||[],offset:start+i*PAGE,order:spec.composite?'source_type.asc,source_id.asc,asset_key.asc':spec.id+'.asc'})));for(const p of batch)rows.push(...p.rows);}
   if(rows.length!==first.total||new Set(rows.map(r=>catalogRecordId(r,spec))).size!==first.total)throw new ReadError('corpus_changed_reload',409);
 }
 const value={rows,capturedAt:new Date().toISOString(),complete:true};
 if(cache.size>40)cache.clear();cache.set(key,{expires:Date.now()+10000,value});return value;
 })();inflight.set(key,pending);try{return await pending;}finally{inflight.delete(key);}
}
// Same source-native keys as worldAllResearchProjection.attachLinkedTopicRatings.
// Intake hints remain hints; this lookup creates no graph attachment.
function topicIndex(topics){const lookup=new Map();for(const t of topics)for(const key of [t.slug?'topic:'+t.slug:null,'topic_id:'+t.id,t.node_id?'node:'+t.node_id:null].filter(Boolean))if(!lookup.has(key))lookup.set(key,t);return lookup;}
function topicKeys(row,topics){const lookup=topics instanceof Map?topics:topicIndex(topics),refs=[];if(row.promoted_node_id)refs.push('node:'+row.promoted_node_id);for(const match of Array.isArray(row.tree_matches)?row.tree_matches:[]){if(!match?.key)continue;if(match.type==='topic')refs.push('topic:'+match.key,'topic_id:'+match.key);else if(['entity','number'].includes(match.type))refs.push('node:'+match.key);}return [...new Map(refs.filter(key=>lookup.has(key)).map(key=>{const t=lookup.get(key);return[String(t.id),t];})).values()];}

async function enrichIndexes(token,family,spec,snapshot){
 let rows=snapshot.rows;
 if(spec.table==='research_objects'){
  const topics=await readAll(token,catalogSpec('topics','cards'));
  const lookup=topicIndex(topics.rows);rows=rows.map(row=>{const attached=topicKeys(row,lookup);return {...row,_topics:attached,_link:attached.length?'topic':row.promoted_node_id?'tree_only':'unassigned'};});
 }
 if(family==='sources'&&spec.key==='messages'){
  const [findings,candidates]=await Promise.all([readAll(token,catalogSpec('findings','research')),readAll(token,catalogSpec('candidates','research'))]);
  const links=new Map();for(const r of [...findings.rows,...candidates.rows]){const ids=new Set([r.source_ref,...(Array.isArray(r.extra_refs)?r.extra_refs:[])].map(ref=>channelUpdateOccurrenceId(typeof ref==='string'?ref:ref?.ref||ref?.source_ref)).filter(Boolean));for(const id of ids)links.set(id,(links.get(id)||0)+1);}
  rows=rows.map(row=>({...row,_researchCount:links.get(String(row.id))||0,_link:links.has(String(row.id))?'with_research':'without_research'}));
 }
 if(rows.some(r=>r.contributor_id||r.author_contributor_id)){
  const identities=await readAll(token,catalogSpec('researchers','contributors')),names=new Map(identities.rows.map(r=>[String(r.id),r.display_name]));
  rows=rows.map(r=>({...r,_contributorLabel:names.get(String(r.contributor_id||r.author_contributor_id))||null}));
 }
 return {...snapshot,rows};
}
function fieldValue(row,field,spec){switch(field){case'status':return catalogState(row);case'privacy':return catalogPrivacy(row);case'publication':return catalogPublication(row);case'processing':return catalogProcessing(row);case'kind':return clean(row.kind??row.candidate_type??row.type??row.category??row.video_kind??row.source_type??'not_recorded');case'contributor':return clean(row.contributor_id??row.author_contributor_id??row.contributor??row.author_name??row.author??'not_recorded');case'source':return clean(row.channel??row.source??row.source_type??row.primary_source_type??'not_recorded');case'method':return clean(row.method??'not_recorded');case'link':return clean(row._link??(row.node_id||row.promoted_node_id?'tree':'not_recorded'));case'year':{const date=row[spec.date];return dayOf(date)?.slice(0,4)||'not_recorded';}default:return'';}}
const filterFields=['status','privacy','publication','processing','kind','contributor','source','method','link','year'];
function matches(row,query,spec,skip=null){
 for(const field of filterFields){const selected=query.get('f_'+field);if(field===skip||!selected||selected==='all')continue;if(field==='link'&&selected==='without_topic'){if((row._topics||[]).length) return false;}else if(fieldValue(row,field,spec)!==selected)return false;}
 const reference=query.get('reference');if(reference&&![row.source_ref,...(Array.isArray(row.extra_refs)?row.extra_refs:[])].some(ref=>{const raw=typeof ref==='string'?ref:ref?.ref||ref?.source_ref;return raw===reference||channelUpdateOccurrenceId(raw)&&channelUpdateOccurrenceId(raw)===channelUpdateOccurrenceId(reference);}))return false;
 const q=query.get('q')?.trim().toLocaleLowerCase('he');if(q&&!JSON.stringify([catalogTitle(row),row.source_ref,row.id,row.value,row.ragil,row.subject_ref,row.slug,row.text]).toLocaleLowerCase('he').includes(q))return false;
 const numeric=query.get('value');if(numeric&&catalogValue(row)!==Number(numeric)&&!(row.numbers||row.related_numbers||[]).includes(Number(numeric)))return false;
 if(query.get('from')||query.get('to')){const day=dayOf(row[spec.date]);if(query.get('from')&&(!day||day<query.get('from')))return false;if(query.get('to')&&(!day||day>query.get('to')))return false;}
 return true;
}
function facets(rows,query,spec){return Object.fromEntries(filterFields.map(field=>{const groups=new Map(),labels=new Map();for(const row of rows)if(matches(row,query,spec,field)){const value=fieldValue(row,field,spec);groups.set(value,(groups.get(value)||0)+1);if(field==='contributor'&&row._contributorLabel)labels.set(value,row._contributorLabel);}const options=[...groups].map(([value,count])=>({value,count,...(labels.has(value)?{label:labels.get(value)}:{})}));if(field==='link'&&spec.table==='research_objects')options.push({value:'without_topic',count:rows.filter(r=>matches(r,query,spec,'link')&&!(r._topics||[]).length).length});return[field,options.sort((a,b)=>b.count-a.count||a.value.localeCompare(b.value,'he'))];}));}
function recordSummary(row,spec){return{id:catalogRecordId(row,spec),title:catalogTitle(row).slice(0,220),at:row[spec.date]||null,status:catalogState(row),privacy:catalogPrivacy(row),publication:catalogPublication(row),processing:catalogProcessing(row),kind:fieldValue(row,'kind',spec),source:fieldValue(row,'source',spec),contributor:row._contributorLabel||fieldValue(row,'contributor',spec),value:catalogValue(row),method:row.method||null,sourceRef:row.source_ref||row.ref||null,nodeId:row.node_id||row.promoted_node_id||(spec.table==='nodes'?row.id:null),topics:row._topics||[],researchCount:row._researchCount??null,link:fieldValue(row,'link',spec),readerAvailable:row._readerAvailable!==false,frozen:spec.adapter==='frozen_metatron'};}
async function selectedRow(token,spec,id){
 if(spec.adapter){const snapshot=await readAll(token,spec);return snapshot.rows.find(r=>catalogRecordId(r,spec)===id)||null;}
 if(spec.composite){const snapshot=await readAll(token,spec);const identity=snapshot.rows.find(r=>catalogRecordId(r,spec)===id);if(!identity)return null;const result=await rest(token,spec.table,{select:spec.detail,filters:[['source_type','eq.'+identity.source_type],['source_id','eq.'+identity.source_id],['asset_key','eq.'+identity.asset_key]],limit:2,order:null});return result.rows[0]||null;}
 const result=await rest(token,spec.table,{select:spec.detail,filters:[...(spec.fixed||[]),[spec.id,'eq.'+id]],limit:2,order:null});return result.rows[0]||null;
}
async function details(token,family,spec,id){
 let row=await selectedRow(token,spec,id);if(!row)throw new ReadError('record_not_available',404);
 const relations=[],sources=[],warnings=[];
 if(spec.adapter==='frozen_metatron'){
  const data=await rpc(token,'admin_convergence_detail',{p_value:row.value});const match=(data.methods||[]).filter(x=>x.method===row.method&&x.kind===row.kind);
  if(match.length!==1||match[0].group_size!==row.group_size)throw new ReadError('historical_locator_changed',409);
  row={...row,...match[0],_reader:'admin_convergence_detail',_frozen:true};
  warnings.push('תוצאה היסטורית מוקפאת. הקריאה אינה סריקה, אימות חדש, אישור או קידום לעץ. השדה details החופשי אינו נחשף בידי הקורא הקיים.');
 }
 if(spec.adapter==='candidate_history')warnings.push('זהות מועמד קיימת במפת הניווט ההיסטורית; הקורא הקנוני חושף מועמדים במצב ממתין בלבד. אין גישה לגוף ההיסטורי דרך הקורא הזה ואין שינוי הרשאות.');
 const nodeId=row.node_id||row.promoted_node_id||(spec.table==='nodes'?row.id:null);
 if(nodeId){
  const edges=await rest(token,'edges',{select:'id,from_node,to_node,relation_type,metadata,created_at',filters:[['or',`(from_node.eq.${nodeId},to_node.eq.${nodeId})`]],limit:100,count:true,order:'created_at.desc,id.asc'});
  for(const edge of edges.rows)relations.push({kind:'graph',label:edge.relation_type,at:edge.created_at,nodeId:edge.from_node===nodeId?edge.to_node:edge.from_node,edgeId:edge.id,metadata:edge.metadata});
  if(edges.total>edges.rows.length)warnings.push(`מוצגות ${edges.rows.length} מתוך ${edges.total} קשתות. פתח את רשימת החיבורים המדופדפת להמשך.`);
 }
 const primary=row.source_ref||row.ref||null;const refs=[...new Set([primary,...(Array.isArray(row.meta?.source_refs)?row.meta.source_refs:[]),...(Array.isArray(row.meta?.ext?.source_refs)?row.meta.ext.source_refs:[])].filter(x=>typeof x==='string'&&x))];
 for(const ref of refs.slice(0,12)){
  const sourceId=channelUpdateOccurrenceId(ref);
  if(sourceId){const source=await selectedRow(token,catalogSpec('sources','messages'),sourceId);sources.push({ref,row:source,family:'sources',subtype:'messages',id:sourceId});}
  else if(/^posts?:\d+(?:#|$)/.test(ref)){const postId=ref.match(/^posts?:(\d+)/)[1];const source=await selectedRow(token,catalogSpec('posts','posts'),postId);sources.push({ref,row:source,family:'posts',subtype:'posts',id:postId});}
  else sources.push({ref,row:null,unresolved:true});
 }
 if(refs.length>12)warnings.push('מוצגים 12 עוגני מקור; הרשומה הגולמית מכילה את כל הציטוטים שנשמרו.');
 if(spec.table==='channel_updates'){
  const linked=await rest(token,'research_objects',{select:'id,statement,status,privacy_scope,created_at,source_ref',filters:[['source_ref','eq.channel_updates:'+row.id]],limit:100,count:true,order:'created_at.desc,id.asc'});
  for(const finding of linked.rows)relations.push({kind:'source_research',label:finding.statement,id:String(finding.id),family:finding.status==='candidate'?'candidates':'findings',subtype:'research',at:finding.created_at,status:finding.status});
  if(linked.total>linked.rows.length)warnings.push(`מוצגים ${linked.rows.length} מתוך ${linked.total} ממצאים מקושרים. אפשר לפתוח את כולם ברשימה מסוננת.`);
 }
 if(spec.table==='research_objects'){
  const topics=await readAll(token,catalogSpec('topics','cards'));for(const topic of topicKeys({...row,tree_matches:row.meta?.ext?.wa_channel_intake?.tree_matches||[]},topics.rows))relations.push({kind:'intake_topic',label:topic.title,id:String(topic.id),family:'topics',subtype:'cards'});
  for(const match of (Array.isArray(row.meta?.ext?.wa_channel_intake?.tree_matches)?row.meta.ext.wa_channel_intake.tree_matches:[]))if(match&&match.type!=='topic')relations.push({kind:'intake_reference',label:match.label||match.key,reference:match});
 }
 return{family,subtype:spec.key,id,record:row,summary:recordSummary(row,spec),relations,sources,sourceRefs:refs,warnings,hasGraphLinks:Boolean(nodeId),hasSourceResearch:spec.table==='channel_updates',reader:spec.adapter==='frozen_metatron'?'admin_convergence_detail':spec.adapter==='candidate_queue'?'admin_convergence_candidates':spec.adapter==='candidate_history'?'navigation_metadata_only':spec.table,readOnly:true};
}
async function linksPage(token,family,spec,id,query){
 const row=await selectedRow(token,spec,id);if(!row)throw new ReadError('record_not_available',404);
 const page=Number(query.get('page')||1);if(!Number.isInteger(page)||page<1||page>2000)throw new ReadError('invalid_page',400);
 if(query.get('relation')==='source'&&spec.table==='channel_updates'){
  const [a,b]=await Promise.all([readAll(token,catalogSpec('findings','research')),readAll(token,catalogSpec('candidates','research'))]);
  const ids=[...a.rows,...b.rows].filter(r=>[r.source_ref,...(Array.isArray(r.extra_refs)?r.extra_refs:[])].some(ref=>channelUpdateOccurrenceId(typeof ref==='string'?ref:ref?.ref||ref?.source_ref)===String(row.id)));
  ids.sort((a,b)=>clean(b.created_at).localeCompare(clean(a.created_at))||String(a.id).localeCompare(String(b.id)));
  return{rows:ids.slice((page-1)*CATALOG_PAGE_SIZE,page*CATALOG_PAGE_SIZE).map(r=>({id:String(r.id),label:r.statement,family:r.status==='candidate'?'candidates':'findings',subtype:'research',at:r.created_at,relation:'source_reference',status:r.status})),page,pageSize:CATALOG_PAGE_SIZE,total:ids.length,kind:'source'};
 }
 const nodeId=row.node_id||row.promoted_node_id||(spec.table==='nodes'?row.id:null);if(!nodeId)return{rows:[],total:0,page,pageSize:CATALOG_PAGE_SIZE};
 const edges=await rest(token,'edges',{select:'id,from_node,to_node,relation_type,metadata,created_at',filters:[['or',`(from_node.eq.${nodeId},to_node.eq.${nodeId})`]],count:true,limit:CATALOG_PAGE_SIZE,offset:(page-1)*CATALOG_PAGE_SIZE,order:'created_at.desc,id.asc'});
 const peerIds=[...new Set(edges.rows.map(e=>e.from_node===nodeId?e.to_node:e.from_node))];
 const peers=peerIds.length?(await rest(token,'nodes',{select:'id,type,label',filters:[['id',`in.(${peerIds.join(',')})`]],limit:CATALOG_PAGE_SIZE,order:null})).rows:[];
 const byId=new Map(peers.map(r=>[String(r.id),r]));
 return{rows:edges.rows.map(e=>{const id=String(e.from_node===nodeId?e.to_node:e.from_node),peer=byId.get(id);return{edgeId:e.id,id,label:peer?.label||id,kind:peer?.type||null,family:'sources',subtype:'tree_records',relation:e.relation_type,at:e.created_at,metadata:e.metadata,readable:Boolean(peer)};}),page,pageSize:CATALOG_PAGE_SIZE,total:edges.total,kind:'graph'};
}
async function counts(token){
 const result=[];for(const [family,group] of Object.entries(CATALOG_FAMILIES))for(const spec of group.types){try{let count,blocked=0;if(spec.adapter){const all=await readAll(token,spec);count=all.rows.length;blocked=all.rows.filter(x=>x._readerAvailable===false).length;}else count=(await rest(token,spec.table,{select:spec.id,filters:spec.fixed||[],head:true,count:true,limit:1,order:null})).total;result.push({family,subtype:spec.key,label:spec.label,count,blocked,available:true,frozen:spec.adapter==='frozen_metatron'});}catch(error){result.push({family,subtype:spec.key,label:spec.label,count:null,available:false,error:error.message});}}
 return{counts:result,capturedAt:new Date().toISOString(),unitsNotAdditive:true};
}
export default async function handler(req,res){
 catalogResponseHeaders(res);if(req.method!=='GET')return res.status(405).json({error:'read_only'});
 const token=/^Bearer ([^\s]+)$/.exec(String(req.headers.authorization||''))?.[1];if(!token)return res.status(401).json({error:'admin_required'});
 try{
  const principal=await verifiedAdmin(token);if(!principal)return res.status(403).json({error:'admin_required'});
  const query=new URL(req.url,'http://preview.local').searchParams,action=query.get('action')||'list';
  if(action==='verify'){
   const proof={proofId:randomUUID(),verifiedAdmin:true,verifiedAt:principal.verifiedAt,subjectHash:principal.subjectHash,source:typeof __ATLAS_REVIEW_SHA__==='undefined'?'local-review':__ATLAS_REVIEW_SHA__,host:String(req.headers.host||''),mechanism:'Supabase Auth.getUser + rd_is_admin',readOnly:true};
   console.info('ATLAS337_REAL_ADMIN_VERIFIED '+JSON.stringify(proof));return res.status(200).json(proof);
  }
  if(action==='counts')return res.status(200).json(await counts(token));
  const family=query.get('family')||'sources',spec=catalogSpec(family,query.get('subtype'));
  if(action==='detail')return res.status(200).json(await details(token,family,spec,clean(query.get('id'))));
  if(action==='links')return res.status(200).json(await linksPage(token,family,spec,clean(query.get('id')),query));
  if(action!=='list')throw new ReadError('invalid_action',400);
  const snapshot=await enrichIndexes(token,family,spec,await readAll(token,spec));
  const filtered=snapshot.rows.filter(row=>matches(row,query,spec));const sort=query.get('sort')||'newest';filtered.sort((a,b)=>sort==='title'?catalogTitle(a).localeCompare(catalogTitle(b),'he'):(sort==='oldest'?1:-1)*(clean(a[spec.date]).localeCompare(clean(b[spec.date])))||catalogRecordId(a,spec).localeCompare(catalogRecordId(b,spec)));
  const page=Number(query.get('page')||1);if(!Number.isInteger(page)||page<1||page>2000)throw new ReadError('invalid_page',400);const offset=(page-1)*CATALOG_PAGE_SIZE;
  return res.status(200).json({family,subtype:spec.key,rows:filtered.slice(offset,offset+CATALOG_PAGE_SIZE).map(r=>recordSummary(r,spec)),page,pageSize:CATALOG_PAGE_SIZE,total:filtered.length,familyTotal:snapshot.rows.length,facets:facets(snapshot.rows,query,spec),capturedAt:snapshot.capturedAt,complete:true,blocked:snapshot.rows.filter(r=>r._readerAvailable===false).length,frozen:spec.adapter==='frozen_metatron',navigationCapturedAt:spec.adapter?navigation.capturedAt:null,reader:spec.adapter==='frozen_metatron'?'admin_convergence_detail (frozen identity navigation)':spec.adapter==='candidate_queue'?'admin_convergence_candidates':spec.table});
 }catch(error){const status=error instanceof ReadError?error.status:/invalid_(family|subtype)/.test(error.message)?400:503;console.error('atlas_catalog_read_failed',error?.message||'unavailable');return res.status(status).json({error:error.message||'reader_unavailable',readOnly:true});}
}
