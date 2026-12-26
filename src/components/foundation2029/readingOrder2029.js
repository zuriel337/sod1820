// Presentation helpers only. Only the site's validated public reader may supply records.
const ORDER=["verse","gem","verse","insight","verse","gem","guide","verse","insight","gem"]
const names={added:"נוסף",verified:"אומת",published:"פורסם",approved:"אושר"}
const localDate = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Jerusalem",day:"2-digit",month:"2-digit",year:"numeric"})
const clean = x=>typeof x==="string"&&x.trim().length>0
export function sourceTimestamp(item,now=Date.now()){
 if(item.type==="verse"||item.type==="guide"||!Object.hasOwn(names,item.event)||!clean(item.at)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}T.*(Z|[+-]\d\d:\d\d)$/.test(item.at))return 0
 const ts=Date.parse(item.at)
 return Number.isFinite(ts)&&ts>0&&ts<=now?ts:0
}
export function sourceStamp(item,now=Date.now()){
 const ts=sourceTimestamp(item,now)
 return ts?names[item.event]+" ב־"+localDate.format(ts).replaceAll("/","."):""
}
export function readingOrder(records,topic,now=Date.now()){
 const seen=new Set(),bins=new Map(),deck=[]
 const safe=(Array.isArray(records)?records:[]).filter(x=>{
  if(!x||x.public!==true||x.approved!==true||x.removed||x.draft||x.private||!ORDER.includes(x.type)||![x.key,x.text,x.source,x.credit].every(clean)||x.text.length>88||x.source.length>38||x.credit.length>32||seen.has(x.key))return false
  if(x.at&&(!sourceTimestamp(x,now)))return false
  seen.add(x.key);return true
 })
 const score=x=>{
  const match=topic&&Array.isArray(x.tags)&&x.tags.includes(topic)?1:0
  const q=Number.isInteger(x.quality)?Math.min(2,Math.max(0,x.quality)):0
  const t=sourceTimestamp(x,now)
  return 100*match+q*3+(t?4/(1+(now-t)/86400000/30):0)
 }
 const sorted=safe.sort((a,b)=>score(b)-score(a)||sourceTimestamp(b,now)-sourceTimestamp(a,now))
 if(!sorted.length)return deck
 for(const item of sorted){if(!bins.has(item.type))bins.set(item.type,[]);bins.get(item.type).push(item)}
 const start=ORDER.indexOf(sorted[0].type)
 const slots=[...ORDER.slice(start),...ORDER.slice(0,start)].filter(t=>bins.has(t))
 // Keep the editorial split for complete ten-slot cycles. Exhaust a category before reusing an item.
 const index={},runs=Math.min(12,Math.max(...[...bins.keys()].map(t=>Math.ceil(bins.get(t).length/slots.filter(s=>s===t).length))))
 for(let k=0;k<runs;k++)for(const type of slots){
  const bucket=bins.get(type),i=index[type]||0,entry=bucket[i%bucket.length]
  if(deck.at(-1)?.key!==entry.key)deck.push(entry)
  index[type]=i+1
 }
 return deck
}
