import { getPublicResearchClient } from '../../src/lib/research/researchViewMode.js';
import { publicPostHref } from '../../src/lib/publicPostUrls.js';
import { numberPageHref } from '../../src/lib/research/numberPageAddress.js';

export const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const shelfHref = (shelf, fields = {}) => `/world?${new URLSearchParams({ atlas: shelf, ...fields })}`;
const limit = 12;
const result = (rows, cursor = null, total = null) => ({ rows: rows.filter(row => row?.title), cursor, total });
const next = (more, page) => more ? page + 1 : null;
const nodeHref = row => row.type === 'number' ? numberPageHref(row.label)
  : shelfHref('entity', { node: row.id });
const findingHref = id => `/world?${new URLSearchParams({ finding: id })}`;
const refs = row => row.sourceRefs || (row.sourceRef ? [row.sourceRef] : []);
const unique = (rows) => [...new Map(rows.map(row => [row.id, row])).values()];
const assetHref = value => typeof value === 'string' && (/^https:\/\//i.test(value) || /^\/(?!\/)/.test(value)) ? value : null;
function findingRow(row) {
  const id = String(row.sourceId || row.id || '').replace(/^research:/, '');
  return { id, title: row.statement || row.title, summary: row.secondary || row.description,
    credit: row.attributionLabel || row.contributor, status: row.statusLabel, at: row.createdAt,
    dateRole: 'נוסף למחקר', href: UUID.test(id) ? findingHref(id) : null, number: row.value ?? row.claimedNumber };
}
const recentCorpusQueries = new Map();
async function readContributorCorpus(person, section, message = '') {
  if (message) {
    const {readWorldCorpusReview} = await import('../../src/lib/research/worldCorpusReview2029.js');
    return readWorldCorpusReview(person,section,message);
  }
  const key = `${person.slug}:${section}`;
  const existing=recentCorpusQueries.get(key);
  if(existing?.expires > Date.now()) return existing.request;
  const request=import('../../src/lib/research/worldCorpusReview2029.js').then(({readWorldCorpusReview})=>readWorldCorpusReview(person,section));
  if(recentCorpusQueries.size>=8)recentCorpusQueries.delete(recentCorpusQueries.keys().next().value);
  recentCorpusQueries.set(key,{request,expires:Date.now()+15000});
  request.catch(()=>{if(recentCorpusQueries.get(key)?.request===request)recentCorpusQueries.delete(key);});
  return request;
}
function normalizeCorpusSource(source) {
  const title=source.body?.slice(0,145).trim() || {image:'תמונת מקור',video:'סרטון מקור',audio:'הקלטת מקור'}[source.media?.kind];
  return {id:source.id,title,body:source.body,media:source.media,at:source.at,dateRole:'נקלט',sourceRefs:[source.ref],family:'sources',subtype:'messages'};
}
function activityRow(row) {
  const id = String(row.id || '');
  const groupSource = row.sourceKind === 'group_message' && /^channel_updates:[a-f0-9-]{36}$/i.test(row.sourceRef || '');
  const updated = row.sourceUpdatedAt && Date.parse(row.sourceUpdatedAt) > Date.parse(row.sourcePublishedAt || row.arrivalAt || '');
  return { id, title: row.label, credit: row.creator, summary: row.summary, body: row.fullText,
    at: row.kind === 'source' && updated ? row.sourceUpdatedAt : row.approvedAt || row.at,
    dateRole: row.kind === 'convergence' ? 'אושר לפרסום' : row.kind === 'finding' ? 'נוסף למחקר' : updated ? 'עודכן' : row.arrivalAt ? 'נקלט' : 'פורסם',
    status: row.statusLabel || row.stateLabel, media: row.media, image: row.thumbUrl,
    href: groupSource ? shelfHref('sources', {sourceRef:row.sourceRef, sourceAt:row.arrivalAt || row.at || ''})
      : id.startsWith('research:') && UUID.test(id.slice(9)) ? findingHref(id.slice(9)) : row.kind === 'convergence' && row.slug ? `/topic/${encodeURIComponent(row.slug)}` : assetHref(row.href),
    sourceRefs: refs(row), family: row.sourceKind === 'group_message' ? 'sources' : null,
    subtype: row.sourceKind === 'group_message' ? 'messages' : null,
  };
}

async function nodes(type, options, custom = false) {
  const { q, page, signal } = options;
  const client = getPublicResearchClient();
  if (!custom) {
    const { fetchEntityListByType } = await import('../../src/lib/research/entityHubProjection.js');
    const data = await fetchEntityListByType({ client, type, q, limit, offset: (page - 1) * limit, signal });
    return result(data.rows.map(row => ({ id: row.id, title: row.label, summary: row.description, at: row.created_at,
      dateRole: 'נוסף לעץ', href: nodeHref(row), number: type === 'number' ? row.label : null })), next(data.hasMore, page));
  }
  let request = client.from('nodes').select('id,type,label,description,created_at', {count:'exact'})
    .eq('is_active', true).eq('type', type).order('created_at', {ascending:false}).order('id')
    .range((page - 1) * limit, page * limit - 1).abortSignal(signal);
  if (q) request = request.ilike('label', `%${q.replace(/[\\%_*]/g, '\\$&')}%`);
  const { data, count, error } = await request;
  if (error) throw error;
  return result((data || []).map(row => ({ id: row.id, title: row.label, summary: row.description, at: row.created_at,
    dateRole: 'נוסף לעץ', href: nodeHref(row) })), next(count > page * limit, page), count);
}

export async function readAtlasShelf(shelf, options) {
  const {q, page, cursor, signal, params} = options;
  if (shelf === 'live') {
    const { fetchWorldDiscoveryStream } = await import('../../src/lib/research/worldDiscoveryStream.js');
    const data = await fetchWorldDiscoveryStream({limit:32, includeResearch:true});
    const kinds = {arrival:'source', discovery:'finding', connection:'convergence'};
    const selected = options.filter || 'arrival';
    const rows = selected === 'arrival' ? data.arrivals : (data.items || []).filter(row => row.kind === kinds[selected]);
    const visible = unique(rows || []).map(activityRow);
    return { ...result(visible.slice(0, 12)), panelHref: selected === 'arrival' ? shelfHref('sources') : selected === 'discovery' ? shelfHref('findings') : shelfHref('topics') };
  }
  if (['numbers','events','years','words','phrases','languages'].includes(shelf)) {
    return nodes({numbers:'number',events:'event',years:'year',words:'word',phrases:'phrase',languages:'language_bridge'}[shelf], options);
  }
  if (['convergences','themes','concepts'].includes(shelf)) return nodes({convergences:'convergence',themes:'theme',concepts:'concept'}[shelf],options,true);
  if (shelf === 'topics') {
    const { fetchTopicCardList } = await import('../../src/lib/research/topicConvergence.js');
    const data = await fetchTopicCardList({client:getPublicResearchClient(),q,creator:params.get('topicCreator') || null,
      sort:params.get('topicSort') || null,limit,offset:(page-1)*limit,includeTotal:true,signal});
    return result(data.rows.map(row => ({id:row.id,title:row.title,summary:row.subtitle,at:row.approved_at,dateRole:'אושר לפרסום',href:`/topic/${encodeURIComponent(row.slug)}`})), next(data.hasMore,page),data.total);
  }
  if (['findings','candidates','reviewed'].includes(shelf)) {
    const client = getPublicResearchClient();
    if (shelf === 'reviewed') {
      const { fetchZviReviewedFindingsPage } = await import('../../src/lib/research/worldZviApprovedFindings2029.js');
      const data = await fetchZviReviewedFindingsPage({client,cursor,pageSize:limit});
      return result((data.rows || []).map(findingRow), data.nextCursor || null);
    }
    const { fetchWorldPublicFindingsPage } = await import('../../src/lib/research/worldPublicFindingReader.js');
    const number = /^\d+$/.test(q) && Number.isSafeInteger(Number(q)) ? Number(q) : null;
    const query = number == null ? q.replace(/\s+/g, ' ') : '';
    const contributorId = UUID.test(params.get('contributor') || '') ? params.get('contributor') : null;
    const sourceRef = /^channel_updates:[a-f0-9-]{36}$/i.test(params.get('sourceRef') || '') ? params.get('sourceRef') : null;
    const start = shelf === 'candidates' ? {phase:'candidate',start:true,scope:JSON.stringify([number,query,sourceRef,contributorId])} : null;
    const data = await fetchWorldPublicFindingsPage({client,query,value:number,contributorId,sourceRef,cursor:cursor || start,pageSize:limit});
    return result(data.rows.map(findingRow),data.nextCursor);
  }
  if (shelf === 'sources') {
    const { fetchGroupSourceArrivals } = await import('../../src/lib/research/worldGroupSource.js');
    if (q.length >= 2) {
      const { searchPublicGroupSourcePage } = await import('../../src/lib/research/worldPublicSourceSubjects2029.js');
      const data = await searchPublicGroupSourcePage(q,{before:cursor});
      return result(data.rows.map(activityRow),data.nextBefore || null);
    }
    const rows = await fetchGroupSourceArrivals({limit:limit+1,before:cursor});
    return result(rows.slice(0,limit).map(activityRow),rows.length > limit ? rows[limit-1].at : null);
  }
  if (shelf === 'people') {
    const {fetchWorldPublicPeopleIndex} = await import('../../src/lib/research/worldPublicPeopleIndex.js');
    const data = await fetchWorldPublicPeopleIndex({signal});
    const list = data.people.filter(row=>!q || row.displayName.includes(q));
    return result(list.slice((page-1)*limit,page*limit).map(row=>({id:row.id,title:row.displayName,summary:row.role,image:row.avatar,
      href:shelfHref('contributor',{source:row.slug})})),next(page*limit<list.length,page),list.length);
  }
  if (shelf === 'contributor') {
    const {fetchWorldPublicPeopleIndex} = await import('../../src/lib/research/worldPublicPeopleIndex.js');
    const { fetchWorldContributorPublicMaterial } = await import('../../src/lib/research/worldPeopleSourcesProjection.js');
    const index = await fetchWorldPublicPeopleIndex({signal});
    const person = index.bySlug[params.get('source')];
    if (!person) return result([]);
    const data = await fetchWorldContributorPublicMaterial(person);
    const rows = data.items.filter(row => (!options.filter || row.type===options.filter) && (!q || `${row.title} ${row.summary||''}`.includes(q)));
    return {...result(rows.slice((page-1)*limit,page*limit).map(row=>({id:row.id,title:row.title,summary:row.summary,at:row.date,
      dateRole:row.dateKind==='tree'?'נוסף לעץ':row.dateKind==='approved'?'אושר':'תועד',href:assetHref(row.href),sourceRefs:[row.sourceRef]})),next(page*limit<rows.length,page)),
      panelHref:person.href, panelLabel:'פתיחת דף הכותב', contributor:person.displayName };
  }
  if (shelf === 'corpus-review') {
    const {fetchWorldPublicPeopleIndex}=await import('../../src/lib/research/worldPublicPeopleIndex.js');
    const {default:intakeStates}=await import('../../src/lib/research/worldIntakeReviewStates.json');
    const index=await fetchWorldPublicPeopleIndex({signal});
    const person=index.bySlug[params.get('source')||'tzvi-opoc'];
    if(!person)return result([]);
    const lane=options.filter||params.get('browse')||'topics';
    const sourceLane=['sources','media'].includes(lane);
    const message=UUID.test(params.get('message')||'')?params.get('message'):null;
    const group=params.get('group'), stage=params.get('stage'), status=params.get('status');
    const engineOnly=params.get('engine')==='1'||status==='engine';
    const type=params.get('mediaKind');
    const data=await readContributorCorpus(person,sourceLane?(message?'message':'sources'):lane==='publications'?'publications':'findings',message);
    const stages=['נקלט בלבד','נבדק ונשמר כמקור','עובד חלקית','עובד והפיק תוצר','אין די תיעוד'];
    const stageOf=source=>intakeStates[source?.id]??4;
    const filterStage=source=>!stage||String(stageOf(source))===stage;
    const matches=text=>String(text||'').toLocaleLowerCase('he').includes(q.toLocaleLowerCase('he'));
    const findings=data.findings.filter(row=>filterStage(row.source)&&(!status||status==='engine'||row.status===status)&&(!engineOnly||row.engine));
    let rows;
    if(sourceLane) rows=data.sources.filter(row=>filterStage(row)&&matches(row.body)&&(!message||row.id===message)
      &&(lane!=='media'||(row.media&&(!type||row.media.kind===type)))).map(row=>({...normalizeCorpusSource(row),status:stages[stageOf(row)]}));
    else if(lane==='publications') rows=data.publications.filter(row=>matches(row.title)).map(row=>({id:row.id,title:row.title,summary:row.summary,at:row.date,href:row.href}));
    else if(['topics','numbers'].includes(lane)&&!group){
      const groups=new Map();
      for(const row of findings)for(const key of lane==='topics'?row.topicSlugs:row.numbers.map(String))groups.set(key,(groups.get(key)||0)+1);
      rows=[...groups].sort((a,b)=>b[1]-a[1]).map(([key,count])=>({id:key,title:lane==='topics'?(data.topics.get(key)?.title||key):key,summary:`${count} ממצאים`,href:shelfHref('corpus-review',{source:person.slug,filter:lane,group:key})})).filter(row=>matches(row.title));
    }else rows=findings.filter(row=>matches([row.title,row.statement,...row.numbers].join(' '))&&(!group||(group==='unassigned'?!row.topicSlugs.length:(lane==='topics'?row.topicSlugs:row.numbers.map(String)).includes(group))))
      .map(row=>({...findingRow(row),links:row.source?.ref?[{title:'הודעת המקור',href:shelfHref('sources',{source:person.slug,sourceRef:row.source.ref})}]:[]}));
    return {...result(rows.slice((page-1)*limit,page*limit),next(rows.length>page*limit,page),data.partial?null:rows.length),panelHref:person.href,panelLabel:'דף הכותב',contributor:person.displayName,partial:data.partial};
  }
  if (shelf === 'posts') {
    const { fetchPostsCatalog2029 } = await import('../../src/lib/research/postsCatalog2029Projection.js');
    const data = await fetchPostsCatalog2029({page,search:q,signal});
    return result(data.posts.map(row=>({id:row.id,title:row.title,credit:row.author,at:row.date,dateRole:'פורסם',href:publicPostHref(row)})),next(data.total>page*24,page),data.total);
  }
  if (shelf === 'media') {
    const {fetchPublicWorldMediaPage} = await import('../../src/lib/research/entityHubProjection.js');
    const data = await fetchPublicWorldMediaPage({limit,offset:(page-1)*limit});
    if (data.access?.available === false) throw new Error('media_unavailable');
    return result(data.items.map(row=>({id:row.mediaId,title:row.title||row.label||'תמונה',summary:row.description,at:row.occurredAt||row.createdAt,
      image:assetHref(row.thumbUrl||row.imageUrl),href:row.sourceHref||row.href||'/gallery',
      links:assetHref(row.imageUrl)?[{title:'פתיחת התמונה המלאה',href:row.imageUrl}]:[]})),next(data.hasMore,page));
  }
  if (shelf === 'books' || shelf === 'ciphers') {
    const {fetchPublicLibrary2029} = await import('../../src/lib/research/publicLibraryContinuity2029.js');
    const data = await fetchPublicLibrary2029({kind:shelf==='books'?'books':'codes',q,limit,offset:(page-1)*limit,signal});
    return result(data.items.map(item=>({id:item.id,title:item.title,summary:item.description,at:item.createdAt,
      credit:item.author,image:item.image,href:item.href})),next(data.more,page));
  }
  if (shelf === 'spatial') {
    const {fetchZviSpatialWorldProjection} = await import('../../src/lib/research/zviSpatialWorldProjection.js');
    const data = await fetchZviSpatialWorldProjection();
    return result(data.cards.map(row=>({id:row.id,title:row.title,summary:row.subtitle||row.form,image:row.image,href:row.source.href,
      number:row.value,links:row.source.locators.map(item=>({title:'הופעת מקור',href:item.href})), details:row.operations?.map(operation=>operation.expression)})));
  }
  if (shelf === 'map') {
    const {readMapTimeline}=await import('../../src/lib/research/mapUnitCatalog2029.js');
    const rows=await readMapTimeline(signal,{all:true});
    const byId=new Map(rows.map(row=>[row.key,row]));
    return result(rows.map(row=>({id:row.key,title:row.label,summary:row.essence,credit:row.postTitle,at:row.updatedAt,dateRole:'נוסף לפוסט',href:row.href,
      links:byId.has(row.relatedKey)?[{title:byId.get(row.relatedKey).label,href:byId.get(row.relatedKey).href}]:[],
      details:[row.reason,row.eventDate&&`מועד האירוע ${row.eventDate}`,row.connectionDocumentedOn&&`מועד תיעוד החיבור ${row.connectionDocumentedOn}`].filter(Boolean)})));
  }
  if (shelf === 'categories') {
    const {fetchWorldPublicCategoryInventory}=await import('../../src/lib/research/worldSourceDepth.js');
    const data=await fetchWorldPublicCategoryInventory();
    return result(data.categories.map(row=>({id:row.category,title:row.category,summary:`${row.count} פרסומים`,href:`/category/${encodeURIComponent(row.category)}`})),null,data.complete?data.categories.length:null);
  }
  if (shelf === 'corpus') {
    const {WORLD_SOURCE_CORPORA,fetchCorpusPage,searchCorpusContentPage}=await import('../../src/lib/research/worldSourceCorpus.js');
    const spec=WORLD_SOURCE_CORPORA.find(row=>row.key===params.get('corpus')) || WORLD_SOURCE_CORPORA[0];
    const data=q.length>=2?await searchCorpusContentPage(spec,q,page-1):await fetchCorpusPage(spec,page-1);
    return result(data.items.map(row=>({id:row.id,title:row.title,summary:row.matchedExcerpt||row.excerpt,at:row.date,dateRole:'פורסם',href:row.href})),next(data.hasMore,page),data.total);
  }
  if (shelf === 'language-links') {
    const {fetchWorldLanguageTriageProjection}=await import('../../src/lib/research/worldLanguageTriageProjection.js');
    const client=getPublicResearchClient();
    const data=await fetchWorldLanguageTriageProjection({reader:async limit=>{
      const {data,error}=await client.rpc('lang_links_list',{p_visitor:null});
      if(error)throw error;
      return (data||[]).slice(0,limit);
    }});
    return result(data.rows.filter(row=>row.approved).map(row=>({id:row.id,title:`${row.hebrew} · ${row.foreignWord}`,summary:row.note,
      status:row.humanVerified?'אומת אנושית':null,credit:row.language,at:row.reviewedAt,number:row.gematriaHebrew,
      details:[row.relationshipType,row.translationSource].filter(Boolean)})));
  }
  if (shelf === 'curated') {
    const {fetchCurationCatalog2029}=await import('../../src/lib/research/curationProjection2029.js');
    const data=await fetchCurationCatalog2029();
    return result((data?.anchors||[]).map(row=>({id:row.id,title:row.label,summary:row.reason,href:numberPageHref(row.value??row.label)})));
  }
  if (shelf === 'entity') {
    const id = params.get('node');
    if (!UUID.test(id || '')) return result([]);
    const {fetchEntityHubProjection} = await import('../../src/lib/research/entityHubProjection.js');
    const data = await fetchEntityHubProjection({nodeId:id,relationLimit:20,researchLimit:20,includeScriptureDiscovery:false,includeScriptureTermDiscovery:false});
    if (!data) return result([]);
    const title=data.identity?.label;
    return result([{id,title,href:data.identity?.type==='number'?numberPageHref(title):null,links:[...(data.graph?.relations || data.relations || []).flatMap(finding=>
      (finding.projection?.relations || []).flatMap(relation=> {
        const other=relation.from?.id===id?relation.to:relation.from;
        return other?.label ? [{title:other.label,href:other.href || (other.type==='number'?numberPageHref(other.label):shelfHref('entity',{node:other.id}))}] : [];
      })), ...data.topics?.rows?.filter(row=>row.slug).map(row=>({title:row.title,href:`/topic/${encodeURIComponent(row.slug)}`}))||[],
      ...data.sources?.filter(source=>/^channel_updates:[a-f0-9-]{36}$/i.test(source.ref||'')).map(source=>({title:'קריאת מקור',href:shelfHref('sources',{sourceRef:source.ref})}))||[]],
      summary:data.identity?.finding?.evidence?.facts?.[0]?.value }]);
  }
  return result([]);
}

export async function readExactGroupSource(ref, signal, slug = null, sourceAt = null) {
  const id=String(ref).replace(/^channel_updates:/,'');
  if (!UUID.test(id)) return null;
  const client=getPublicResearchClient();
  const {data,error}=await client.from('channel_updates').select('created_at,contributor_id,page_only')
    .eq('id',id).eq('status','live').maybeSingle().abortSignal(signal);
  if(error) throw error;
  if(data && (slug || data.contributor_id)) {
    const {fetchWorldPublicPeopleIndex}=await import('../../src/lib/research/worldPublicPeopleIndex.js');
    const index=await fetchWorldPublicPeopleIndex({signal});
    const person=index.bySlug[slug] || index.people.find(person=>person.id===data.contributor_id);
    if(person && (!data.page_only || person.slug === slug)){
      const corpus=await readContributorCorpus(person,'message',id);
      const source=corpus.sources.find(source=>source.id===id);
      if(source)return normalizeCorpusSource(source);
    }
  }
  const { fetchGroupSourceArrivals, indexGroupMessagesByRef }=await import('../../src/lib/research/worldGroupSource.js');
  // A group message may be readable through the public proof view while the
  // announcement table does not expose that occurrence to an anonymous reader.
  // Re-admit it through the same public RPC and require the exact occurrence.
  const time=Date.parse(sourceAt || data?.created_at);
  const before=Number.isFinite(time) && Math.abs(time)<8.64e15-1 ? new Date(time+1).toISOString() : null;
  const rows=await fetchGroupSourceArrivals({limit:40,before,rpc:client.rpc.bind(client)});
  const row=indexGroupMessagesByRef(rows)[`channel_updates:${id}`];
  return row ? activityRow(row) : null;
}
