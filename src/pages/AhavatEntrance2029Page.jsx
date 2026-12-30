import React, { useEffect, useState } from "react";
import BookGate2029 from "../components/books2029/royal/BookGate2029.jsx";
import { Link, useNavigate } from "react-router-dom";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import Steps2029 from "../components/heichal/Steps2029.jsx";
import HallRow2029 from "../components/heichal/HallRow2029.jsx";
import { AHAVAT_BOOK_METADATA, AHAVAT_BOOK_PATH, AHAVAT_MUSEUM_PATH, AHAVAT_PART_GROUPS, AHAVAT_PARTS, ahavatPart, ahavatPartHref, ahavatPartTitle } from "../data/ahavatParts2029.js";
import { ALL_PRODUCT_REGISTRATIONS, bookProductId } from "../data/bookRegistrations2029.js";
import { useContentsPlace } from "../lib/bookContents.js";
import { readBookPlace, splitPlace } from "../lib/bookReadingPlace2029.js";
import { royalRoomVars, use2029Palette } from "../lib/palette2029.js";
import { applySeo } from "../lib/seo.js";
import { SHARE_SITE } from "../lib/share.js";
import { useProducts2029 } from "../lib/useProducts2029.js";
import ProductProgress2029 from "../components/products2029/ProductProgress2029.jsx";
import RoyalEmblem2029 from "../components/books2029/royal/RoyalEmblem2029.jsx";
import { LENSES } from "../components/books2029/royal/museumModel2029.js";
import RoyalGate2029 from "../components/books2029/royal/walk/RoyalGate2029.jsx";
import "../components/books2029/royal/royalMuseum2029.css";
import "../components/books2029/royal/royalReading2029.css";

const inGroup = id => AHAVAT_PARTS.filter(part => part.group === id), WIDE = AHAVAT_PART_GROUPS.filter(group => ["gate", "counts", "end"].includes(group.id)), CHUMASH = AHAVAT_PART_GROUPS.filter(group => !WIDE.includes(group));
const span = part => (part.from === part.to ? `עמוד ${part.from}` : `עמודים ${part.from}–${part.to}`);
const Row = part => <li key={part.id}><Link to={ahavatPartHref(part.id)}><b>{part.title}</b><span>{part.line}</span><small>{span(part)}</small></Link></li>;

export default function AhavatEntrance2029Page() { return <BookGate2029 slug="ahavat-torah"><Entrance /></BookGate2029>; }
function Entrance() {
  const go = useNavigate(), product = useProducts2029(ALL_PRODUCT_REGISTRATIONS, { books: true }).products.find(item => item.id === bookProductId("ahavat-torah")), [place] = useState(() => splitPlace(readBookPlace("ahavat-torah"))), last = ahavatPart(place.part);
  useContentsPlace();
  useEffect(() => { applySeo({ ...AHAVAT_BOOK_METADATA, type: "book" }); }, []);
  return <Sod2029Shell wide surface="books" introVariant="none" title="אהבת תורה"><div className="arb29 arr29" dir="rtl" style={royalRoomVars(use2029Palette())}>
    <RoyalGate2029 picture="book" at={4} alt="ספר אהבת תורה בכריכת ספיר וזהב, על כן אבן" beside={<HallRow2029 url={`${SHARE_SITE}${AHAVAT_BOOK_PATH}`} title={AHAVAT_BOOK_METADATA.title} image={AHAVAT_BOOK_METADATA.image} entityId="book:ahavat-torah" surface="book-entrance" shareLabel="הספר" />}>
      <Steps2029 label="לפני הספר ואחרי השער" back={{ title: "היכל הספרים", go: () => go("/books?shelf=ahavat-torah") }} next={{ title: ahavatPartTitle(AHAVAT_PARTS[0]), go: () => go(ahavatPartHref(AHAVAT_PARTS[0].id)) }} />
      <h1 className="arb29-title">אהבת תורה</h1>
      <p>ר׳ פנחס זלמן הורוויץ מקרקוב ספר את התורה ביד: כל אות, כל תיבה וכל שם. 99 עמודים מתרס״ה, עם הסבר לכל עמוד וצילום הדפוס.</p>
      <div className="arb29-actions"><Link className="r29-btn is-primary arg29-main" to={`${ahavatPartHref((last || AHAVAT_PARTS[0]).id)}${last && place.at ? `#${place.at}` : ""}`}>{last && (place.at || last !== AHAVAT_PARTS[0]) ? `להמשיך ב${ahavatPartTitle(last)}` : "להתחיל לקרוא"}</Link><Link className="arg29-quiet" to={AHAVAT_MUSEUM_PATH}>לחדרי המחקר</Link></div>
    </RoyalGate2029>

    <section className="arr29-contents" id="contents" aria-labelledby="arr29-contents-title"><h2 id="arr29-contents-title" className="arb29-display">תוכן הספר</h2>
      <div className="arr29-two">
        <div className="arr29-parts">{WIDE.slice(0, 2).map(group => <section key={group.id}><h3>{group.title}</h3><ul>{inGroup(group.id).map(Row)}</ul></section>)}</div>
        <div className="arr29-parts"><section><h3>חלק ב׳: חידושים על הסדר</h3><dl className="arr29-chumash">{CHUMASH.map(group => <div key={group.id}><dt className="arb29-display">{group.title}</dt><dd>{inGroup(group.id).map(part => <Link key={part.id} to={ahavatPartHref(part.id)} title={span(part)}>{part.title}</Link>)}</dd></div>)}</dl>
          <p className="arr29-soft">מופיעות כאן הפרשות שהמחבר הדפיס להן כותרת.</p></section>
          <section><h3>{WIDE[2].title}</h3><ul>{inGroup("end").map(Row)}</ul></section></div>
      </div></section>

    <section className="arr29-rooms" aria-labelledby="arr29-rooms-title"><h2 id="arr29-rooms-title" className="arb29-display">לספור איתו מחדש</h2><p className="arr29-soft">שנים עשר חדרי מחקר על אותן 304,805 אותיות.</p>
      <ul>{LENSES.map(lens => <li key={lens.id}><Link to={`${AHAVAT_MUSEUM_PATH}?lens=${lens.id}`}><RoyalEmblem2029 id={lens.id} /><b>{lens.title}</b><span>{lens.line}</span></Link></li>)}</ul></section>

    <section className="arr29-about" aria-labelledby="arr29-about-title"><h2 id="arr29-about-title" className="arb29-display">מה בדקנו בספר</h2>
      <div><p>כל 99 העמודים נקראו שוב מול צילום הדפוס, וכל מניין שאפשר לספור נספר מחדש. כשהמספר בספר והמספר בתורה אינם שווים, ההבדל כתוב ליד הקטע.</p>
        <p className="arr29-soft">קרקוב תרס״ה, 1905. הצילום מ־HebrewBooks, ספר 5635. <Link to={`${AHAVAT_BOOK_PATH}?page=1`}>לקריאה בצילום הדפוס</Link></p></div>
      {product && <ProductProgress2029 state={product} title="אהבת תורה" size="stage" />}</section>
    <p className="arr29-back"><Link to="/books?shelf=ahavat-torah">להיכל הספרים</Link></p>
  </div></Sod2029Shell>;
}
