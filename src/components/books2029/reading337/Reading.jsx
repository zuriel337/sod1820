import React,{useEffect,useState,useRef} from "react";
import {Link,useLocation,useNavigate} from "react-router-dom";
import {RoomTitle} from "../../experience2029/Sod2029Shell.jsx";
import "./reading.css";
import tree from "./tree.svg";
const root="/assets/reading337/";
const methods=["רגיל","מילוי","מסתתר","משולש","ריבוע","גדול","סידורי","אתב״ש"];
const range=a=>{const [start,end=start]=a.split("–").map(Number);return [start,end]};
const bound=(v,max,fallback=1)=>+v>=1&&+v<=max&&Number.isInteger(+v)?+v:fallback;
const views=["book","page","walk","tree","trial"];
const tabs=["הספר","קריאה","המסע","העץ האחד","רזיאל"];
const labels=["פתיחה","שער ראשון","שער שני","שער שלישי","שער רביעי","שער חמישי","שער שישי","שער שביעי","שער שמיני","נספח וסיום"];
let cache;
const getBook=()=>cache||(cache=fetch(root+"book.json",{cache:"no-store",credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(x=>{if(x.stations?.length!==7||x.sections?.length!==57)throw Error();return x}).catch(e=>{cache=null;throw e}));
function LinkNumber({n}){return <Link className="rr-link" to={"/number/"+n}>דף המספר {n} ←</Link>}
function Word({data,eq}) {
 const [word,m="0"]=eq.split("/"),[k,set]=useState(+m),modal=useRef(null);
 return <><button type="button" className="rr-word" onClick={()=>{set(+m);modal.current.showModal()}}>{word}<small>{methods[m]}</small></button>
 <dialog ref={modal} className="rr-dialog" aria-label={word}>
 <button className="rr-close" onClick={()=>modal.current.close()} aria-label="סגירה">×</button>
 <h3>{word}</h3><strong>{data.values[word][k]}</strong><p>{methods[k]}</p>
 <div className="rr-grid">{methods.map((x,j)=><button key={x} aria-pressed={k===j} onClick={()=>set(j)}>{x}<br/>{data.values[word][j]}</button>)}</div>
 <p><LinkNumber n={data.values[word][k]}/></p></dialog></>
}
export default function Reading(){
 const loc=useLocation(),nav=useNavigate(),q=new URLSearchParams(loc.search);
 const [data,D]=useState(null),[error,E]=useState(false),[attempt,A]=useState(0),[zoom,Z]=useState(false),[fail,F]=useState(false),[imageRev,I]=useState(0);
 const [query,Q]=useState(""),[num,N]=useState("");
 const top=useRef(null),pane=useRef(null);
 useEffect(()=>{let live=true;getBook().then(x=>live&&D(x),()=>live&&E(true));return()=>{live=false}},[attempt]);
 const mode=views.includes(q.get("reading"))?q.get("reading"):"book",page=bound(q.get("leaf"),128),i=bound(q.get("stop"),7)-1;
 const href=(view,leaf=page,stop=i)=>{const a=new URLSearchParams(loc.search);a.set("reading",view);a.set("leaf",leaf);a.set("stop",stop+1);return "/books?"+a};
 const go=(view,leaf=page,stop=i)=>nav(href(view,leaf,stop),{state:{readingBack:true}});
 const jump=(leaf)=>go("page",bound(leaf,128,page));
 useEffect(()=>{F(false);Z(false);N(String(page));if(pane.current)pane.current.scrollTo(0,0)},[page,mode]);
 useEffect(()=>{if(data&&top.current&&top.current.getBoundingClientRect().top<0)top.current.scrollIntoView({block:"start"})},[data,mode,i,page]);
 if(!data)return <div role="status" className="rr">{error?<><p>הספר לא נטען. אפשר לנסות שוב או לחזור למדף.</p><button onClick={()=>{E(false);A(x=>x+1)}}>טעינה מחדש</button>　<Link to="/books">להיכל הספרים</Link></>:"פותח את הספר…"}</div>;
 const {title,author,subtitle,edition,sections,stations}=data,s=stations[i],here=sections.filter(a=>{let [l,r]=range(a[1]);return page>=l&&page<=r});
 const near=stations.map((st,j)=>st.pp.includes(page)?j:-1).filter(j=>j>=0);
 const lib=new URLSearchParams(loc.search);["reading","leaf","stop"].forEach(k=>lib.delete(k));
 const shelf="/books"+(lib.size?"?"+lib:"");
 const rail=<div className="rr-stops" aria-label="שבע התחנות">{stations.map((v,j)=><button aria-label={v.name+" "+v.n} aria-pressed={j===i} key={v.n} onClick={()=>go(mode,page,j)}>{v.n}</button>)}</div>;
 const map=<div className="rr-tree"><img alt="" src={tree}/>{[[50,81],[78,59],[22,59],[50,45],[76,29],[24,29],[50,11]].map(([x,y],j)=><button key={j} style={{left:x+"%",top:y+"%"}} aria-pressed={i===j} onClick={()=>go("tree",page,j)}><b>{stations[j].n}</b><small>{stations[j].tag}</small></button>)}</div>;
 return <div dir="rtl" className="rr" ref={top}>
 <div className="rr-over"><Link to={shelf}>→ היכל הספרים</Link><span>תצוגה פרטית</span>{loc.state?.readingBack&&<button onClick={()=>nav(-1)}>חזרה ↩</button>}</div>
 <RoomTitle help="books"><h1 className="arb29-title">{title}</h1></RoomTitle>
 <div className="rr-by">{author} · {edition}</div>
 <nav className="rr-tabs" aria-label="בתוך הספר">{views.map((v,j)=><button key={v} aria-current={mode===v?"page":undefined} onClick={()=>mode!==v&&go(v)}>{tabs[j]}</button>)}</nav>
 {mode==="book"&&<>
 <div className="rr-hero"><button className="rr-cover" onClick={()=>jump(1)} aria-label="פתיחת הכריכה"><img alt="" src={root+"1.webp"}/></button>
 <div><small>שמונה שערים　·　128 עמודים</small><h2>{subtitle}</h2>
 <p>איך הופכים הבנה למעשה? מתחילים במים שנעלמו עם מות מרים, פוגשים את יוסף המפענח חלום ומגיעים אל הערבות של יהודה לאחיו.</p>
 <div className="rr-actions"><button className="r29-btn is-primary" onClick={()=>jump(page)}>{page===1?"לקריאה מההתחלה":"המשך בעמ׳ "+page}</button>
 <button className="r29-btn" onClick={()=>go("walk",page,0)}>לשבע התחנות ←</button></div>
 <button className="rr-link" onClick={()=>jump(63)}>לפרק בארה של מרים · עמ׳ 63</button></div></div>
 <div className="rr-over"><h2>תוכן הספר</h2><input type="search" value={query} onChange={e=>Q(e.target.value)} placeholder="חיפוש במפת הספר" aria-label="חיפוש במפת הספר"/></div>
 {labels.map((t,j)=>{const list=sections.filter(a=>+a[0]===j&&a.slice(1).join(" ").includes(query.trim()));return !list.length?null:<details key={j+":"+query} open={!!query.trim()||+here[0]?.[0]===j}><summary>{t}<small>עמ׳ {range(list[0][1])[0]}–{range(list.at(-1)[1])[1]}</small></summary>{list.map(a=><button key={a[2]} className="rr-chapter" onClick={()=>jump(range(a[1])[0])}><b>{a[3]}</b>　עמ׳ {a[1]}<small>{a[4]}</small></button>)}</details>})}
 {!sections.some(a=>a.slice(1).join(" ").includes(query.trim()))&&<p>אין התאמה במפתח. <button onClick={()=>Q("")}>הצגת כל השערים</button></p>}</>}
 {mode==="page"&&<div className="rr-reader">
 <div><div className="rr-over"><button disabled={page===1} onClick={()=>jump(page-1)}>→ הקודם</button>
 <form onSubmit={e=>{e.preventDefault();jump(num);N(String(bound(num,128,page)))}}><label>עמ׳ <input aria-label="מספר עמוד" type="number" inputMode="numeric" min="1" max="128" required value={num} onFocus={e=>e.target.select()} onChange={e=>N(e.target.value)}/></label> <button type="submit">עבור</button></form>
 <button disabled={page===128} onClick={()=>jump(page+1)}>הבא ←</button></div>
 <div ref={pane} className={"rr-pane"+(zoom?" rr-zoom":"")}>{!fail?<button onClick={()=>Z(!zoom)} aria-label={zoom?"הקטנה":"הגדלה"}><img key={page+"-"+imageRev} src={root+page+".webp"} onError={()=>F(true)} alt={title+" · עמוד "+page+" · "+here.map(a=>a[3]).join(", ")}/></button>:<button onClick={()=>{F(false);I(x=>x+1)}}>העמוד לא נטען · טעינה חוזרת</button>}</div></div>
 <div className="rr-notes"><small>{labels[+here[0]?.[0]]} · עמוד {page} מתוך 128</small>
 {here.map(a=><div key={a[2]}><h3>{a[3]}</h3><p>{a[4]}</p></div>)}
 {page===3&&<small>פרטי הקשר הוסתרו בעותק התצוגה.</small>}
 <div className="rr-actions">{near.map(j=><button key={j} className="r29-btn" onClick={()=>go("walk",page,j)}>{stations[j].name} · {stations[j].n} ←</button>)}</div>
 <button className="rr-link" onClick={()=>go("walk")}>למסע · תחנה {i+1}</button>　<button className="rr-link" onClick={()=>Z(!zoom)}>{zoom?"הקטנה":"הגדלת העמוד"}</button>
 </div></div>}
 {(mode==="walk"||mode==="tree")&&<>{rail}
 <div className={"rr-station "+(mode==="tree"?"rr-expanded":"")}>
 <div className="rr-info" key={mode+i}><small>מבארה של מרים אל שער החמשים · תחנה {i+1} מתוך 7</small>
 <h2><strong>{s.n}</strong> {s.name}</h2>
 {mode==="walk"?<><p>{s.lead}</p>
 <div className="rr-terms">{s.eq.map(e=><Word key={e} data={data} eq={e}/>)}</div>
 <div className="rr-actions"><button className="rr-link" onClick={()=>go("tree")}>ענפים בעץ האחד</button><LinkNumber n={s.n}/><button className="rr-link" onClick={()=>jump(s.pp[0])}>מקור · עמ׳ {s.pp[0]}</button></div>
 <p>{s.next}</p>
 <div className="rr-over">{i>0&&<button onClick={()=>go("walk",page,i-1)}>→ הקודמת</button>}<button className="r29-btn is-primary" onClick={()=>go("walk",page,(i+1)%7)}>{i===6?"בחזרה לבאר":"לתחנה הבאה ←"}</button></div>
 <details><summary>איך חושב הערך?</summary><p>{s.maths}</p></details>
 <details><summary>מה כתב ציון ומה הוספנו?</summary><p>{s.why}</p></details></>:<>
 <p>הענפים מסומנים לפי מצבם בעת העיון. בחרו קשר כדי לקרוא מה מחבר אותו לתחנה.</p>
 {s.edges.map(([state,t,body,j],k)=><details key={k} open={k===0}><summary>{t}<small>{state}</small></summary><p>{body}</p><button className="rr-link" onClick={()=>go("tree",page,j)}>לענף {stations[j].tag} · {stations[j].n} ←</button></details>)}
 <div className="rr-over"><button onClick={()=>go("walk")}>לחזור למסע</button><LinkNumber n={s.n}/></div></>}
 <details><summary>מקורות ועמודים בספר</summary><p>{s.src}</p><div className="rr-actions">{s.pp.map(n=><button className="r29-btn" key={n} onClick={()=>jump(n)}>עמ׳ {n}</button>)}</div></details>
 <button className="rr-link" onClick={()=>jump(page)}>↪ חזרה לעמוד {page}</button>
 </div>{map}</div></>}
 {mode==="trial"&&<><h2>מה גילה רזיאל בעצמו?</h2><p>תיעוד הבדיקה מ־29.12.2026. השאלה הפותחת הייתה ״חקור את בארה של מרים״. רזיאל העלה את זכות מרים והמים. בבקשת גימטריה מפורשת הגיע ל־828, ובהרחבה ל־1045. לא נמסרו לו מראש תחנות או מספרים.</p>
 <h3>בעקבות הצעה של רזיאל</h3><p>״ראשון ואחרון״ שווה לבארה של מרים ברגיל ובסידורי. בבדיקה שלנו באתב״ש הוא נותן 1126, כמו ״שער התעלומה״ ברגיל. זהו רמז לעיון נוסף.</p><button className="rr-link" onClick={()=>jump(44)}>לעמוד 44 ←</button>
 {stations.map((v,j)=><details key={j} open={i===j}><summary>{v.name}<small>{v.n}</small></summary><p>{v.trial}</p><button className="rr-link" onClick={()=>go("walk",page,j)}>לתחנה ←</button></details>)}
 <p>הבדיקה הנפרדת של המנוע העלתה גם 208 ו־878. במסלול פנימי אחד נשמטה ״של״ והתקבל 498. השיחה באתר שמרה על הנוסח. כאן מוצגות תוצאות שמורות בלבד.</p></>}
 </div>
}
