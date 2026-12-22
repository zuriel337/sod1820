import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
// Existing optional tree exhibit, scoped to the owner review. Normal World paths remain canonical.
import R from 'react';
import {use2029Shell as useShell} from './Sod2029Shell.jsx';
import {getRealityHints as getHints} from '../../lib/supabase.js';
import {loadPublicRealityStream2029 as getStream} from '../../lib/research/topicSourceContext.js';
import {fetchGallerySourceContext} from '../../lib/research/entityHubProjection.js';
import './royalTree337.css';
const h=R.createElement;
let source;
async function loadFeed(){
 const data=await getHints(12);
 const feed=await getStream({listHints:async()=>data,fetchSourceContext:fetchGallerySourceContext});
 return feed.items.map(it=>({...data.find(r=>r.id===it.galleryImageId),href:it.streamHref}));
}
const el=(c,...x)=>h('div',{className:c},...x),btn=(label,f,c='',props={})=>h('button',{className:c,onClick:f,type:'button',...props},label),title=x=>h('h2',null,x),p=x=>h('p',null,x),b=x=>h('bdi',{dir:'ltr'},x),
ext=(label,url)=>h('a',{className:'external',target:'_blank',rel:'noopener noreferrer',href:url},label,' ↗'),
site='https://sod1820.co.il/',pages={home:'הבית',stream:'זרם המציאות',river:'נהר הרמזים',tree:'העץ האחד',gallery:'גלריה',world:'העולם'},
lime='e53bc18b-d457-463f-8c9d-92d8bf297fe5',
families={
 112:['איחוד השמות','ihud-hashemot-112','אותו מספר מחבר בין שני חישובים. בתאריך 21.12 הוא מופיע כרצף של שלוש הספרות האחרונות.',[['יהוה אלהים',112],['משיח',358],['משיח',112,'אתבש'],['משיח',1331,'קדמי']],[1120,2112,1331,11,111,2212,1234]],
 2112:['מראה בתאריך',null,'יום וחודש ללא הנקודה. אפשר לקרוא 2112 משני הכיוונים. 112 שבתוכו הוא רצף, ואינו פלינדרום בעצמו.',[['אהיה',21],['זה',12],['יהוה',26]],[112,11,2212,14,16,750]],
 2212:['ציר המצור','ציר-המצור-2212','22.12 הוא היום הבא אחרי 21.12. בשנת 2015 חל בו י׳ בטבת. בשנת 2026 חל בו י״ב בטבת. החיבור לעשירי בטבת תלוי בשנה.',[['זמן גאולתנו',593],['משיח טבת עשירי',1359],['שמחת תורה',1359],['זמן גאולתנו',2212,'קדמי']],[2112,112,222,1359]],
 1359:['משיח טבת עשירי','tevet-asiri-hitgalut','בצופן המתועד הדילוג של ״משיח טבת עשירי״ הוא 1820. בפוסט מתואר גם דילוג 2212 למילה ״גאולה״. כל דילוג נשמר עם הביטוי שלו.',[['משיח טבת עשירי',1359],['שמחת תורה',1359],['גאולה',45]],[2212,45,112]],
 11:['ספרה חוזרת',null,'שתי ספרות זהות הן גם מראה וגם חזרה. אותו רצף מופיע באמצע 2112.',[['חג',11]],[111,2112,112]],
 111:['פלא',null,'בשעה 11:10 בתיעוד ההגרלה נראים 111 ו־110 בחפיפה. שניהם שייכים לשעה אחת.',[['פלא',111],['אלף',111],['הפוך',111],['נס',110]],[11,16,222,333]],
 222:['דיבור','gapfill-222','שלוש פעמים אותה ספרה. החיבור לפלא הוא פעולת חיבור בין ערכי המילים.',[['דיבור',222],['פלא',111],['פלא דיבור',333]],[111,333,2212]],
 333:['פלא ודיבור','gapfill-333','פלא ועוד דיבור. ערך שתי המילים ביחד הוא סכום הערכים שלהן.',[['פלא דיבור',333],['פלא',111],['דיבור',222]],[111,222]],
 1234:['סדר עולה','gapfill-1234','בכל צעד הספרה גדלה באחת. זו דרך לחפש רצפים בכל משפחות העץ.',[['קבלת שבת',1234],['ממשלת משיח בן דוד',1234],['התגלות השכינה',1234]],[11,112,2112]],
 45:['אדם וגאולה','45-frequency','בתיעוד מאילת עוצמה של 4.5 נקראת 45 בהסרת הנקודה. המילה גאולה מובילה גם לצופן.',[['אדם',45],['גאולה',45],['לב אחד',45]],[1359,2212]],
 16:['משפחת הבבואה','tzir-bavua','16, 160 ו־1600 הם הרחבות בעשרות. בתיעוד ההגרלה מופיע גם המספר 16 מיליון.',[['בבואה',16]],[111,2112,14]],
 14:['משפחת דוד',null,'הרחבות עשרוניות מחברות 14, 140 ו־1400. סכום ספרות התאריך בכתיב הקצר נותן 14.',[['דוד',14]],[16,2112]],
 750:['מלימון ללימונדה',null,'גיל הפרי המשוער הוא העוגן. הפסוק מתהלים ל״ג, י״ח שווה לו בגימטריה רגילה.',[['הנה עין יהוה אל יראיו למיחלים לחסדו',750],['ריבונו של עולם',750],['שבת הגדול',750]],[75,83,145,2112]],
 75:['בטחון','gapfill-75','הכתיב משנה את החישוב. בלי יו״ד מתקבל 75 ועם יו״ד מתקבל 85.',[['בטחון',75],['ביטחון',85],['צמח',138],['צמח',75,'אתבש']],[750,38,83]],
 83:['השעה בכתבה',null,'08:03 נותנת 803 לפי חוק השעון. השמטת האפס הנוסף נותנת 83. בהיפוך מתקבל 38.',[['סוחט',83],['חמלה',83],['סוחט',38,'סידורי']],[38,75,750]],
 38:['מן השעה לממשלה',null,'היפוך 83 נותן 38. צמח שווה 138, ובסופו מופיע הרצף 38.',[['אגדל',38],['צמח',138],['חמלה',38,'סידורי']],[83,75,750]],
 145:['מלימון ללימונדה',null,'היפוך סדר הספרות מוביל מ־145 ל־541.',[['לימונדה',145],['ישראל',541]],[541,750]],
 541:['ישראל','541-israel','היפוך הספרות מוביל בחזרה ללימונדה.',[['ישראל',541],['לימונדה',145]],[145,750]],
 1331:['מראה במשולש',null,'המספר 1331 נקרא משני הכיוונים. אותו ביטוי מוביל ל־112 באתב״ש.',[['משיח',358],['משיח',1331,'קדמי'],['משיח',112,'אתבש']],[112,2112]],
 1120:['הרחבה בעשר','ihud-hashemot-112','112 ו־1120 שייכים לאותו נושא. הקשר ביניהם הוא כפל בעשר.',[],[112]]
};
const kinds={'הכול':()=>true,'מראה':s=>s===[...s].reverse().join(''),'חזרה':s=>new Set(s).size===1,'רצף עולה':s=>[...s].every((x,i)=>!i||+x===+s[i-1]+1),'תאריך':s=>['2112','2212','14','16','112'].includes(s),'הרחבה בעשר':s=>[14,16,75,750,112,1120].includes(+s)};
const date=d=>formatFullContentCardDate(d)?.gregorian || '';
const values=i=>[...new Set([i.primary_value,...(i.all_values||[])].filter(Boolean).map(Number))], rows=i=>i?.ocr_meta?.gematria_rows||[], anchor=i=>+i.primary_value||values(i)[0], image=i=>i.thumb_url||i.image_url;
function init(){
 let u=new URL(location.href),q=u.searchParams;
 return {page:Object.hasOwn(pages,q.get('tree'))?q.get('tree'):'home',id:q.get('event')||lime,f:+q.get('family')||112,filter:'הכול',order:'חדש',lens:'הכול',details:{},scroll:0};
}
function Ledger({s,change}){
 return h('details',{open:!!s.details.rank,onToggle:e=>change('rank',e.currentTarget.open)},h('summary',null,'איך נקבע הסדר כאן?'),p('קודם בודקים הרשאה ומקור. בכיוון ״חוזק הקשר״ מופיע תחילה עוגן עם שוויון רגיל מפורט, אחריו מספר ראשי ואז אזכור משני. התאמה דרך התאריך מופיעה אחריהם ולפני תיעודים אחרים. בתוך כל קבוצה החדש קודם. ״חדש״ מסדר לפי מועד הכניסה לזרם.'),p('הצעה לדירוג הכללי בעץ · כל אירוע נספר פעם אחת. מסמכים עצמאיים, התאמה מדויקת, מגוון תחומים וחזרה לאורך זמן מחזקים את הקשר. מקור החישוב, עריכה אנושית וערך למסע יוצגו בנפרד. יום, שעה והיפוכים מאותו מקור מוסיפים הקשר אחד בלבד.'),p('״עכשיו״ מציג עד שלושה תיעודים עם כמה מספרים בשבעת הימים עד 21.12.2026. סדר הניסוי פרטי.'))
}
export default function Tree(){
 const shell=useShell(),[items,set]=R.useState(null),[s,S]=R.useState(()=>history.state?.royal337||init()),[photo,show]=R.useState(null),root=R.useRef(),ref=R.useRef(),pending=R.useRef(null);
 R.useEffect(()=>{(source??=loadFeed()).then(set).catch(()=>{source=null;set([])})},[]);
 const url=x=>'/world?tree='+x.page+'&family='+x.f+'&event='+encodeURIComponent(x.id)+'&step='+(x.depth||0);
 const patch=o=>S(v=>({...v,...o})),change=(key,v)=>S(x=>!!x.details[key]===v?x:{...x,details:{...x.details,[key]:v}});
 const stack=R.useRef(new Map());
 function back(){
 const prior=stack.current.get(s.depth-1);
 if(prior){pending.current=prior;S(prior);show(null)}
 history.back()
 }
 function go(page,o={}){
 const y=window.scrollY,scrolls=[];for(let a=root.current?.parentElement;a;a=a.parentElement)scrolls.push(a.scrollTop);
 const previous={...s,scroll:y,scrolls};
 stack.current.set(s.depth||0,previous);
 history.replaceState({...history.state,royal337:previous},'',url(previous));
 const next={...s,page,...o,details:{},scroll:0,scrolls:[],depth:(s.depth||0)+1};
 stack.current.set(next.depth,next);history.pushState({...history.state,royal337:next},'',url(next));pending.current=next;S(next);
 }
 R.useLayoutEffect(()=>{if(!items||!pending.current)return;const v=pending.current;pending.current=null;
 const restore=()=>{let j=0;for(let a=root.current?.parentElement;a;a=a.parentElement)a.scrollTop=v.scrolls?.[j++]||0;window.scrollTo({top:v.scroll||0,behavior:'instant'})};restore();let r=requestAnimationFrame(restore);return()=>cancelAnimationFrame(r)},[items,s.page,s.depth,s.id,s.f]);
 R.useEffect(()=>{let pop=e=>{let q=new URL(location.href).searchParams;if(!q.has('tree'))return;
 const v=stack.current.get(Number(q.get('step')))||e.state?.royal337||init();
 pending.current=v;S({...v});show(null)};
 const nav=e=>{const a=e.target.closest?.('a');if(!a||a.closest('#rt337')||e.metaKey||e.ctrlKey||a.target==='_blank')return;const u=new URL(a.href);if(u.origin!==location.origin||!['/','/world','/2029'].includes(u.pathname)||u.search)return;e.preventDefault();e.stopPropagation();shell.closeTransient();go(u.pathname==='/world'?'world':'home')};
 window.addEventListener('popstate',pop,true);document.addEventListener('click',nav,true);
 window.RoyalTreeNow337=()=>el('rtNow',h('strong',null,'מן הזרם · השבוע'),...(recent||[]).map(i=>btn(i.name,()=>{shell.closeTransient();select(i)})),btn('לכל המשפחות בעץ',()=>{shell.closeTransient();go('world')}));
 return()=>{window.removeEventListener('popstate',pop,true);document.removeEventListener('click',nav,true);delete window.RoyalTreeNow337}},[s,items,shell]);
 R.useEffect(()=>{if(photo)ref.current?.showModal()},[photo]);
 const css=null;
 if(!items?.length)return el('rtLoading',css,items?'אין כרגע תיעודים זמינים':'אוסף את התיעודים מהזרם…',items&&btn('טעינה מחדש',()=>location.reload()));
 const i=items.find(x=>x.id===s.id)||items[0],lemon=i.id===lime,n=anchor(i),f=s.f,F=families[f]||[i.name,null,'מספר שנמצא בתיעוד הנבחר.',[],[]],page=s.page;
 const select=(a,to='stream')=>go(to,{id:a.id,f:anchor(a)}),world=v=>go('world',{f:v,lens:'הכול'}),chip=v=>btn(b(v),()=>world(v),'chip'+(v===f?' on':'')),row=(exp,num,m='רגיל')=>h('a',{className:'eq',href:'/number/'+num+'?focus='+encodeURIComponent(exp)+'&method='+encodeURIComponent(m),onClick:e=>{e.preventDefault();shell.openNumber({type:'number',id:String(num),label:String(num),expression:exp,method:m,resultValue:num})}},h('span',null,exp),h('span',null,'=',b(num)),m!=='רגיל'&&h('small',null,({קדמי:'משולש',אתבש:'אתב״ש'})[m]||m),h('i',null,'‹')),
 number=v=>btn(b(v),()=>shell.openNumber({type:'number',id:String(v),label:String(v),resultValue:v}),'chip'),fold=(k,t,...children)=>h('details',{open:!!s.details[k],onToggle:e=>change(k,e.currentTarget.open)},h('summary',null,t),...children),
 pic=(a,kind='thumb')=>image(a)&&h('img',{className:kind,src:kind==='original'?a.image_url||image(a):image(a),loading:'lazy',alt:a.name}),
 list=(a,why)=>btn([pic(a),h('span',null,h('small',null,why||date(a.stream_at)),h('strong',null,a.name)),b(anchor(a))],()=>select(a),'entry'),
 tag=t=>el('tag',t),jump=(t,fn)=>btn(t+'  ‹',fn,'action'),links=(...x)=>el('links',...x),
 storyRows=rows(i).slice().sort((a,b)=>Number(a.method!=='רגיל')-Number(b.method!=='רגיל')),reg=storyRows.filter(x=>x.method==='רגיל'),rr=x=>row(x.expression,x.result,x.method),
 week=items.filter(a=>{let d=new Date(a.stream_at);return d>=new Date('2026-12-15T00:00:00+02:00')&&d<new Date('2026-12-22T00:00:00+02:00')&&values(a).length>1}),recent=week.slice(0,3);
 const clock=()=>el('clock',tag('זמן הפרסום · 21.12.26'),title('יום שנקרא משני הכיוונים'),el('digits',b('21'),h('em',null,'✦'),b('12')),p('ללא הנקודה מתקבל 2112. שלוש הספרות האחרונות פותחות את משפחת 112.'),links(chip(2112),chip(112),chip(11)),fold('time','מה עוד מתחבר לתאריך?',row('אהיה',21),row('זה',12),row('יהוה',26),p('בחיבור היום והחודש מתקבל 33, מספר הפרק של הפסוק שערכו 750. זו קריאה פרשנית.'),el('line',b('2 + 1 + 1 + 2 + 2 + 6 = 14'),chip(14)),el('line',b('2 + 1 + 1 + 2 + 2 + 0 + 2 + 6 = 16'),chip(16)),p('הכתיב הקצר והמלא נותנים תוצאות שונות. שתיהן שייכות לאותו תאריך.')),jump('22.12 · מה הקשר לעשירי בטבת?',()=>world(2212)));
 const art=(name,t,sub,buttons)=>el('scene '+name,h('img',{src:'/tree337/'+name+'.webp',alt:''}),el('over',tag(sub),h('h1',null,t)),...buttons);
 const hero=()=>el('story',lemon?btn([h('img',{src:'/tree337/cover.webp',alt:''}),h('small',null,'המחשה  ·  לצילום הכתבה ↗')],()=>show(i),'cover'):btn(pic(i,'wide'),()=>show(i),'openpic'),el('copy',tag((lemon?'ynet  ·  21.12.2026  ·  08:03':'בזרם  ·  '+date(i.stream_at))),h('h1',null,i.name),lemon&&p('במערה בנחל חבר נמצאה לימה מיובשת בת כ־750 שנה. המסע מתחיל בגיל הפרי ומגיע לפסוק מתהלים ל״ג, י״ח.'),!lemon&&i.description&&p(i.description.slice(0,310)),...reg.filter(x=>x.result===n).slice(0,3).map(rr),!reg.length&&links(...values(i).map(number)),links(jump('לנהר הרמזים',()=>go('river',{f:n})),btn('צילום המקור',()=>show(i)),lemon&&ext('לכתבה','https://www.ynet.co.il/environment-science/article/bj3hreiw7l'))));
 const menu=(key,opts)=>el('options',...opts.map(v=>btn(v,()=>patch({[key]:v}),s[key]===v?'on':'',{'aria-pressed':s[key]===v})));
 const dateLink=a=>a.id===lime&&[11,112,2112,2212,14,16].includes(f);
 const weight=a=>anchor(a)===f?(rows(a).some(r=>r.result===f&&r.method==='רגיל')?5:4):values(a).includes(f)?3:dateLink(a)?2:1;
 const reason=a=>({5:'עוגן ושוויון רגיל',4:'עוגן בתיעוד',3:'אזכור משני',2:'דרך התאריך · פרשנות',1:'תיעוד אחר'})[weight(a)]+' · '+f;
 const filtered=items.filter(a=>s.filter==='הכול'||(s.filter==='חישוב מפורט'?rows(a).length:s.filter==='משפחת 16'?values(a).includes(16):s.filter==='השבוע'?week.includes(a):values(a).some(v=>kinds['חזרה'](String(v))||kinds['מראה'](String(v)))));
 if(s.order==='חוזק הקשר')filtered.sort((a,b)=>weight(b)-weight(a));
 const index=gallery=>el('block',title(gallery?'הגלריה':'בזרם המציאות'),menu('filter',['הכול','השבוע','חישוב מפורט','משפחת 16','מראה']),menu('order',['חדש','חוזק הקשר']),s.order==='חוזק הקשר'&&el('branch',tag('חוזק הקשר למספר '+f),links(...[750,112,16,14,45].map(v=>btn(b(v),()=>patch({f:v}),f===v?'chip on':'chip')))),h(Ledger,{s,change}),tag(filtered.length+' תיעודים בתצוגה'),el(gallery?'grid':'entries',...filtered.map(a=>gallery?el('tile',btn(pic(a,'photo'),()=>show(a),'openpic'),btn([b(anchor(a)),'  '+a.name,s.order==='חוזק הקשר'&&h('small',null,reason(a))],()=>select(a),'caption')):list(a,s.order==='חדש'?null:reason(a)))));
 const map=(tree)=>{
 const path=lemon?(tree?[750,75,145,38,112,16,...([83,85,138,541].includes(f)?[f]:[])]:[750,75,83,38,145]):values(i).slice(0,6);
 const pos=tree?[[50,47],[22,35],[78,35],[18,67],[52,75],[82,65],[50,25]]:[[51,26],[35,40],[68,52],[32,67],[56,84],[84,79]];
 const desc={750:'גיל הפרי',75:'בטחון',145:'לימונדה',38:'סידורי',112:'בתאריך',16:'סכום ספרות',83:'מהשעה'};
 const chosen=path.includes(f)?f:path[0];
 return el('map',art(tree?'tree':'river',tree?'העץ האחד':'נהר הרמזים',i.name,path.map((v,j)=>btn([b(v),h('small',null,lemon?desc[v]:j?'קשר':'עוגן')],()=>patch({f:v}),'node'+(chosen===v?' active':''),{style:{left:pos[j][0]+'%',top:pos[j][1]+'%'}}))),
 el('block',tag(tree?'ענף נבחר':'תחנה נבחרת'),title(chosen+'  ·  '+(families[chosen]?.[0]||i.name)),p(families[chosen]?.[2]||String(i.ocr_meta?.number_reasons?.[chosen]||'')||'המספר מופיע בתיעוד המקור.'),...storyRows.filter(r=>r.result===chosen).map(rr),links(number(chosen),tree?jump('לעולם',()=>world(chosen)):jump('לעץ האחד',()=>go('tree',{f:chosen})),btn('לתיעוד',()=>go('stream'))),
 tree&&el('branch',title('לאן הענף ממשיך?'),links(...(families[chosen]?.[4]||values(i)).map(chip)),...items.filter(a=>a.id!==i.id&&values(a).includes(chosen)).map(a=>list(a)),lemon&&[38,83,75,750].includes(chosen)&&ext('הממשלה ה־38',site+'post/government-38-sworn-in-hints-20261210')),!tree&&el('branch',title('קשרים נוספים במקור'),links(...values(i).map(chip))),lemon&&clock()));
 };
 const globe=()=>{
 const match=items.filter(a=>values(a).includes(f)),connections=f===2112||f===112||f===11||f===2212?[items.find(a=>a.id===lime)].filter(Boolean):[];
 return el('globe',el('sky',tag('העולם   /   משפחות מספרים'),h('h1',null,F[0]),el('medal',b(f)),el('kind',Object.keys(kinds).slice(1).filter(k=>kinds[k](String(f))).join('   ·   ')||'קשר בין ביטויים')),
 el('block',p(F[2]),...F[3].map(a=>row(...a)),[111,222,333].includes(f)&&el('line',chip(111),'+',chip(222),'=',chip(333)),f===112&&el('branch',el('line',number(26),'+',number(86),'=',number(112)),fold('pattern112','איך 112 מתחבר לחזרות ולרצפים?',p('הכתיב 112 מתחיל ב־11 ומסתיים ב־12. דרך 11 מגיעים לחזרות 111 ו־222. דרך 12 מגיעים לרצף העולה 1234. אלה קשרי ספרות.'),links(chip(11),chip(111),chip(222),chip(1234)),row('פלא',111),row('דיבור',222),row('פלא דיבור',333),el('line',chip(111),'+',chip(222),'=',chip(333)))),f===2112&&el('line',b('21 + 12 = 33'),'תהלים ל״ג, י״ח',chip(750)),
 links(F[1]?ext('פתיחת הטופיק הקיים',site+'topic/'+F[1]):tag('תצוגת נושא בפריוויו'),btn('חלונית המספר',()=>shell.openNumber({type:'number',id:String(f),label:String(f),resultValue:f}))),
 [2212,1359].includes(f)&&el('branch',p('הקשר בצופן עובר דרך המילה ״גאולה״ בדילוג 2212. את הציר ״משיח טבת עשירי״ קוראים בדילוג 1820.'),links(ext('הצופן',site+'codes/משיח-טבת-עשירי-1820'),ext('הפוסט המלא',site+'post/משיח-טבת-עשירי-שמחת-תורה-1359'))),
 f===38&&ext('הממשלה ה־38',site+'post/government-38-sworn-in-hints-20261210'),
 title('ענפים קרובים'),links(...(F[4].length?F[4]:values(i).filter(v=>v!==f)).map(chip)),...match.map(a=>list(a,f===16?'תיעוד במשפחה · ייתכן אירוע חופף':'מופיע בנתוני הזרם')),...connections.map(a=>list(a,f===2212?'היום שאחרי התיעוד · חיבור מוצע':'דרך תאריך התיעוד · חיבור מוצע')),jump('חזרה לעץ של התיעוד',()=>go('tree')),
 title('חיפוש לפי מבנה'),menu('lens',Object.keys(kinds)),el('directory',...Object.keys(families).filter(k=>kinds[s.lens](k)).map(k=>btn([b(k),families[k][0]],()=>go('world',{f:+k}),+k===f?'on':''))),
 fold('design','איך בנוי העולם העתידי?',p('הטופיק אוסף הופעות של הנושא לפי סוג הקשר. כל הופעה נשארת מחוברת לתיעוד, לצילום המקור, לשיטת החישוב ולמסע שממנו הגיעה. מראה, רצף, חזרה ותאריך הם מסננים משותפים. כל מספר יכול להשתייך לכמה מהם.'),p('בשלב הבא נחבר תוצאות מחקר ומסעות מאושרים, עם קרדיט לחוקר. אפשר יהיה לסנן גם לפי תקופה, שיטה, מקור ומידת אימות. הוספת קשר חדש לעץ הציבורי תעבור אישור.')),h(Ledger,{s,change})));
 };
 const views={
 stream:()=>el('panes',el('main',hero(),el('block',...reg.filter(x=>x.result!==n).slice(0,3).map(rr),storyRows.length>6&&fold('extra','עוד חישובים ונספחים · '+(storyRows.length-6),...reg.slice(6).map(rr),tag('שיטות נוספות'),...storyRows.filter(r=>r.method!=='רגיל').map(rr)),lemon&&fold('clock','מהשעה 08:03 עד הממשלה ה־38',p(families[83][2]),links(number(803),chip(83),chip(38)),row('צמח',138),row('צמח',75,'אתבש'),row('סוחט',38,'סידורי'),ext('הממשלה ה־38',site+'post/government-38-sworn-in-hints-20261210'))),lemon&&clock()),index(false)),
 home:()=>el('panes',el('main',hero(),lemon&&clock(),el('block',title('משפחות שאפשר לגלות'),links(...[112,2112,2212,111,222,1234].map(chip)),jump('לכל המשפחות',()=>world(112)))),el('block',title('השבוע בזרם'),...recent.map(a=>list(a)),jump('לגלריה',()=>go('gallery')),btn([h('img',{src:'/tree337/river.webp',alt:''}),'פתיחת הנהר  ‹'],()=>go('river'),'promo'),h(Ledger,{s,change}))),
 world:globe,gallery:()=>index(true),tree:()=>map(true),river:()=>map(false)};
 return h('section',{id:'rt337',dir:'rtl',ref:root},css,el('nav',...Object.entries(pages).map(([k,t])=>btn(t,()=>{if(k!==page)go(k)},page===k?'on':'',{'aria-current':page===k?'page':undefined}))),
 el('trail',s.depth?btn('→ חזרה',back,'back'):tag('פריוויו'),btn([b(n),'  ·  '+i.name],()=>go('stream'),'crumb'),btn('✦ עכשיו',()=>shell.openAttention(),'now')),
 views[page](),photo&&h('dialog',{className:'source',ref,onClose:()=>show(null)},el('line',btn('× סגירה',()=>show(null)),btn('פתיחת התיעוד',()=>{show(null);select(photo)})),pic(photo,'original'),p(photo.name)));
}
