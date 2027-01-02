// The entrance of a book, one page for every book that has no rooms of its own yet. Everything it says comes from the record of the book: its name, its
// author, its binding, its parts, its edition and what is still missing. A new book gets this page by itself when it opens.
import React, { lazy, Suspense, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import EditionLine from "../components/books2029/EditionLine.jsx";
import BookGate2029 from "../components/books2029/royal/BookGate2029.jsx";
import BookCover from "../components/books2029/royal/library/BookCover.jsx";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import HallRow2029 from "../components/heichal/HallRow2029.jsx";
import Steps2029 from "../components/heichal/Steps2029.jsx";
import ProductProgress2029 from "../components/products2029/ProductProgress2029.jsx";
import { bookDoor, bookEntranceMetadata, bookPlace, intakeGaps, pageDoor } from "../data/bookIntake.js";
import { getBookReaderManifest } from "../data/bookReader2029.js";
import { ALL_PRODUCT_REGISTRATIONS, bookProductId } from "../data/bookRegistrations2029.js";
import { characterOf, loadRoyalLibrary } from "../data/royalLibrary2029.js";
import { readBookPage, readBookSpot, useContentsPlace } from "../lib/bookReadingPlace2029.js";
import { royalRoomVars, use2029Palette } from "../lib/palette2029.js";
import { applySeo } from "../lib/seo.js";
import { SHARE_SITE } from "../lib/share.js";
import { useProducts2029 } from "../lib/useProducts2029.js";
import "../components/books2029/royal/royalMuseum2029.css";
import "../components/books2029/royal/royalReading2029.css";
import "../components/books2029/royal/walk/royalGate2029.css";
import "../components/books2029/royal/bookEntrance.css";

const RoyalSource2029 = lazy(() => import("../components/books2029/royal/RoyalSource2029.jsx"));
const span = part => (part.from === part.to ? `עמוד ${part.from}` : `עמודים ${part.from}–${part.to}`);

const PublicSources = lazy(() => import("./BookReader2029Page.jsx"));

// A book that has no record here is asked from the public sources, which say so when there is nothing.
export default function BookEntrancePage() {
  const { slug } = useParams();
  return getBookReaderManifest(slug) ? <BookGate2029 slug={slug}><BookEntrance key={slug} slug={slug} /></BookGate2029> : <PublicSources />;
}
export function BookEntrance({ slug }) {
  const go = useNavigate(), book = getBookReaderManifest(slug), { chapters, intake } = book, nature = characterOf(book), name = nature.short || book.title, meta = bookEntranceMetadata(book), shelf = bookDoor(slug, false);
  const product = useProducts2029(ALL_PRODUCT_REGISTRATIONS, { books: true }).products.find(item => item.id === bookProductId(slug)), [last] = useState(() => readBookPage(slug, book.pdfPages)), [signs, setSigns] = useState(null), [leaf, setLeaf] = useState(null);
  useContentsPlace();
  useEffect(() => { applySeo({ ...meta, type: "book" }); }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { let on = true; loadRoyalLibrary().then(library => on && setSigns(library.signs), () => {}); return () => { on = false; }; }, []);
  const at = page => bookPlace(book, page), first = chapters[0], spot = last ? readBookSpot(slug) : {}, begin = chapters.some(part => part.id === spot.part) ? { href: `/book/${slug}/${spot.part}${spot.at ? `#${spot.at}` : ""}` } : at(last || first.from), waits = intakeGaps(book).open;
  return <Sod2029Shell wide surface="books" introVariant="none" title={name}><div className="arb29 arr29" dir="rtl" style={royalRoomVars(use2029Palette())}>
    <section className="arg29 bke">
      <div className="bke-stand"><BookCover {...{ name, nature, chapters, signs }} /></div>
      <div className="arg29-say">
        <Steps2029 label="לפני הספר ואחרי השער" back={{ title: "היכל הספרים", go: () => go(shelf) }} next={{ title: first.title, go: () => go(at(first.from).href) }} />
        <h1 className="arb29-title">{name}</h1><p className="arr29-soft">{book.author}</p>
        <p>{nature.line}</p>
        <div className="arb29-actions"><Link data-action-id="book.read" className="r29-btn is-primary arg29-main" to={begin.href}>{last ? `להמשיך בעמוד ${last}` : "להתחיל לקרוא"}</Link>{intake.rooms && <Link data-action-id="book.rooms" className="arg29-quiet" to={intake.rooms}>לחדרי המחקר</Link>}{intake.journey && <Link data-action-id="book.journey" className="arg29-quiet" to={intake.journey}>למסע שיוצא מן הספר</Link>}</div>
        <div className="arg29-open"><button data-action-id="book.scan" type="button" onClick={() => setLeaf(intake.edition.page || nature.page || 1)}>{pageDoor(book)}</button><HallRow2029 url={`${SHARE_SITE}${meta.path}`} title={meta.title} entityId={intake.identity} surface="book-entrance" shareLabel="הספר" /></div>
      </div>
    </section>

    <section className="arr29-contents" id="contents" aria-labelledby="bke-contents"><h2 id="bke-contents" className="arb29-display">תוכן הספר</h2>
      <div className="arr29-parts bke-parts"><ul>{chapters.map(part => <li key={part.id}><Link data-action-id="book.part" to={at(part.from).href}><b>{part.title}</b><span>{part.points.join(", ")}</span><small>{span(part)}</small></Link></li>)}</ul></div></section>

    <section className="arr29-contents" aria-labelledby="bke-keys"><h2 id="bke-keys" className="arb29-display">איך לקרוא בו</h2>
      <div className="arr29-two"><p>{book.introduction}</p><ul className="bke-keys">{book.readingKeys.map(key => <li key={key}>{key}</li>)}</ul></div></section>

    <section className="arr29-about" aria-labelledby="bke-about"><h2 id="bke-about" className="arb29-display">הספר שלפנינו</h2>
      <div><p><EditionLine edition={intake.edition} /></p>{waits.length > 0 && <><h3>מה עוד לא סגור</h3><ul className="bke-keys">{waits.map(line => <li key={line}>{line}</li>)}</ul></>}</div>
      {product && <ProductProgress2029 state={product} title={name} size="stage" />}</section>
    <p className="arr29-back"><Link data-action-id="book.back" to={shelf}>להיכל הספרים</Link></p>
    {leaf && <Suspense fallback={null}><RoyalSource2029 slug={slug} page={leaf} onClose={() => setLeaf(null)} /></Suspense>}
  </div></Sod2029Shell>;
}
