// The wing of the sources is the way into the books themselves (ZURIEL 25.12.2026). At its head stands the walk of the Hall of Books, the same one that
// the library has: from the Hall to the gate, the shelf, Ahavat Torah and its rooms. Under it stand the books. Their names, order, signs, percentages and
// open / closed state are read from the records of the library, so the Hall and the library can never say two different things about one book.
import React,{useEffect,useState} from "react"
import {Link,useNavigate} from "react-router-dom"
import {getAllBookReaderManifests} from "../../../data/bookReader2029.js"
import {ALL_PRODUCT_REGISTRATIONS,bookProductId} from "../../../data/bookRegistrations2029.js"
import {characterOf,loadRoyalLibrary,shelvesFor} from "../../../data/royalLibrary2029.js"
import {useAuth} from "../../../lib/AuthContext.jsx"
import {royalRoomVars,use2029Palette} from "../../../lib/palette2029.js"
import {useProducts2029} from "../../../lib/useProducts2029.js"
import {progressWords} from "../../products2029/ProductProgress2029.jsx"
import RoyalBookSign2029 from "../../books2029/royal/library/RoyalBookSign2029.jsx"
import RoyalGate2029 from "../../books2029/royal/walk/RoyalGate2029.jsx"
import {Arrow} from "../Steps2029.jsx"
import HallRow2029 from "../HallRow2029.jsx"
import "../../books2029/royal/royalMuseum2029.css"
import "../../books2029/royal/library/royalLibrary2029.css"
import binding from "./art/binding.webp"
import "./sources.css"

const BOOKS=getAllBookReaderManifests(),SHELF=shelvesFor(BOOKS.map(b=>b.slug)).flatMap(s=>s.books).map(slug=>BOOKS.find(b=>b.slug===slug))
/** An open book opens. A book in preparation opens at its place in the library, where what is ready and what is not is written. */
export const bookDoor=(slug,open)=>open?`/book/${slug}`:`/books?shelf=${slug}`
export default function Sources({title,up,state}){
 const go=useNavigate(),{isAdmin}=useAuth(),{products,loading}=useProducts2029(ALL_PRODUCT_REGISTRATIONS,{books:true}),[library,setLibrary]=useState(null)
 useEffect(()=>{let on=true;loadRoyalLibrary().then(x=>on&&setLibrary(x),()=>{});return ()=>{on=false}},[])
 const of=slug=>products.find(p=>p.id===bookProductId(slug)),readable=slug=>isAdmin||Boolean(of(slug)?.open)
 return <div className="arb29 src337" dir="rtl" style={royalRoomVars(use2029Palette())}>
  {up}
  <RoyalGate2029 picture="shelf" at={0} enter="להיכנס למסע הספרים" bookOpen={readable("ahavat-torah")} alt="שמונה ספרים על מדפי אבן, ואהבת תורה עומד לפניהם על כן מואר" onBook={slug=>go(bookDoor(slug,readable(slug)),{state})} beside={<HallRow2029 title={title+" · היכל המחקר"}/>}>
   <h1 className="arb29-title">{title}</h1>
   <p>כאן נכנסים אל הספרים עצמם. הולכים מן ההיכל אל המדף, עוצרים ליד ספר ונכנסים אליו.</p>
  </RoyalGate2029>
  <section className="src-shelf" aria-labelledby="src-books"><h2 id="src-books" className="arb29-display">הספרים על המדף</h2>
   <ul>{SHELF.map(book=>{const p=of(book.slug),nature=characterOf(book),name=nature.short||book.title,done=p?.work.percent??0
    return <li key={book.slug} data-open={p?.open||undefined} style={{"--done":done/100}}><Link data-action-id="hall.book" to={bookDoor(book.slug,readable(book.slug))} state={state}>
     <span className="src-cover" style={{"--coat":`rgb(${nature.coat})`,"--binding":`url("${binding}")`}}><b>{name}</b><span aria-hidden="true">{library&&<RoyalBookSign2029 sign={nature.sign} signs={library.signs} chapters={book.chapters} label=""/>}</span></span>
     <span className="src-say">{progressWords(p,loading)}</span></Link></li>})}</ul>
   <p className="src-more"><Link data-action-id="hall.library" to="/books" state={state}>לכל היכל הספרים, עם מה שכבר מוכן בכל ספר<Arrow/></Link></p>
  </section>
 </div>
}
