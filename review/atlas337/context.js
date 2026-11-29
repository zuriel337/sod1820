import { normalizeResearchContext, buildExactReturnPatch } from '../../src/lib/research/researchContext.js';

export function atlasItemContext(item, href, viewport = 0, family = 'all') {
  const value = Number(item.numbers?.[0]);
  const findingId = item.id === 'candidate-1237' ? '2823f306-bd36-4a16-940e-57318d8ae7c4' : item.id === 'finding-787' ? 'c1850408-0b29-416e-aa10-2142c94d7c11' : null;
  const source = normalizeResearchContext({
    subject:{ type:findingId ? 'research_object':'source', id:findingId || item.sourceRef, label:item.title, href },
    selection:{ findingId, sourceRef:item.sourceRef, locator:item.id, expression:item.category === 'candidate' ? 'מחץ ראש על ארץ רבה':item.category === 'discovery' ? 'כל יצא צבא בישראל':null, resultValue:Number.isFinite(value)?value:null, method:null },
    lens:'world', dimensions:{ atlasItem:item.id, atlasFamily:family, atlasScrollY:viewport }, locale:'he'
  });
  return source;
}
export function atlasHeichalContext(source, href) {
  return normalizeResearchContext({...source,lens:'research',returnTo:{...source,href,label:'חזרה מדויקת לאטלס החיבורים'}});
}
export function atlasExactReturn(current) {
  const target=current?.returnTo;
  return target?.href ? {href:target.href,patch:buildExactReturnPatch(current,target)} : null;
}

export function atlasCatalogContext(data,href,viewport=0,current=null){
  const row=data.record,summary=data.summary,detail=row.engine_detail||{};
  const sourceRef=row.source_ref||row.ref||(data.family==='historical'?`convergences:${data.id}`:data.family==='sources'&&data.subtype==='messages'?`channel_updates:${data.id}`:`${data.family}:${data.id}`);
  const findingId=['findings','candidates'].includes(data.family)&&data.subtype==='research'?String(row.id):null;
  return normalizeResearchContext({
    subject:{type:row.type|| (findingId?'research_object':data.family==='historical'?'historical_convergence':'source'),id:String(row.id??data.id),label:summary.title.slice(0,220),href},
    selection:{entityId:summary.nodeId,entityType:row.type||null,findingId,sourceRef,locator:String(data.id),expression:detail.claimed_expression??null,method:detail.claimed_method??(data.family==='historical'?row.method:null),resultValue:summary.value},
    lens:'world',locale:'he',journey:current?.journey||null,access:{scope:'private',tier:'private'},dimensions:{...Object.fromEntries(Object.entries(current?.dimensions||{}).filter(([key])=>key.startsWith('journey'))),atlasCatalog:true,atlasFamily:data.family,atlasSubtype:data.subtype,atlasRecordId:String(data.id),atlasScrollY:viewport,atlasFrozen:summary.frozen===true}
  });
}
