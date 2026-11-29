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
