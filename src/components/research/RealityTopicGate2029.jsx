// 337 · צירוף כטופיק: אותה בחירה של תיעודים, מסודרת כשער של נושא. נגזר מהכתובת בלבד: לא נשמר נושא, ולא נוצר עותק של תמונה.
// טופיק קיים (ציר הבבואה הוא הדוגמה הראשונה) נקרא כאן מהרישום הציבורי שלו, ומתחבר לצירופים, לנהרות ולתמונות שכבר נושאות את המספרים שלו.
import React, { useEffect, useMemo, useState } from "react";
import { numberWorldHref } from "../../lib/research/numberWorldMaterial2029.js";
import { Link } from "react-router-dom";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { carries2029, latestFirst2029, topicHref2029, topicShortName2029, treasuryChosen2029, treasuryCompanions2029, treasuryPairs2029 } from "../../lib/research/realityTreasury2029.js";
import { sharedExpressions2029 } from "../../lib/research/treasuryRecord2029.js";
import { Door } from "./RealityHallParts2029.jsx";
import { RecordPicture } from "./RealityRecord2029.jsx";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { NumberLink2029, NumberOrigin2029, ResearchText2029 } from "./ResearchNumbers2029.jsx";

const PICTURES = 6;
const line = (value) => (typeof value === "string" ? value.trim() : "");

export default function RealityTopicGate2029({ items, nums, sets, state, slug, title, hrefFor, stage }) {
  const card = slug ? state.cards.find((one) => one.slug === slug) : null;
  const numbers = card ? (card.numbers || []) : nums;
  const [findings, setFindings] = useState(null);
  useEffect(() => {
    if (!slug) return undefined;
    let alive = true;
    getPublicResearchClient().from("topic_cards_public").select("findings").eq("slug", slug).maybeSingle()
      .then(({ data, error }) => { if (alive) setFindings(error ? { failed: true } : data?.findings || {}); }, () => { if (alive) setFindings({ failed: true }); });
    return () => { alive = false; };
  }, [slug]);
  // תמונה שנבחרה ביד קודמת, אחריה החדשות. אותן תמונות, באותה זהות.
  const pictures = useMemo(() => [...items].sort((a, b) => Number(treasuryChosen2029(b)) - Number(treasuryChosen2029(a)) || latestFirst2029(a, b)).slice(0, PICTURES), [items]);
  const said = useMemo(() => sharedExpressions2029(items, numbers), [items, numbers]);
  const near = useMemo(() => (card ? [] : treasuryCompanions2029(items, numbers, 8)), [items, numbers, card]);
  const pairs = useMemo(() => (card ? treasuryPairs2029(state.docs, numbers).slice(0, 8) : []), [card, state.docs, numbers]);
  const each = useMemo(() => numbers.map((n) => ({ n, count: state.docs.filter((doc) => carries2029(doc, n)).length })), [numbers, state.docs]);
  const kin = useMemo(() => state.cards.filter((one) => one.slug !== slug).map((one) => ({ ...one, shared: (one.numbers || []).filter((n) => numbers.includes(n)) }))
    .filter((one) => one.shared.length).sort((a, b) => b.shared.length - a.shared.length || a.title.localeCompare(b.title, "he")).slice(0, 5), [state.cards, slug, numbers]);
  const river = card ? { card: slug, view: "river" } : { view: "river" };
  const bullets = Array.isArray(findings?.bullets) ? findings.bullets.map(line).filter(Boolean) : [];
  return (
    <div className="tt29">
      <div className="tt29-crown">
        <i className="tr29-crown" aria-hidden="true" />
        <div>{numbers.slice(0, 4).map((n) => <NumberLink2029 key={n} value={n} className="r29-medal" data-long={n > 999 || undefined} />)}</div>
        <h3>{card ? topicShortName2029(card.title) : title}</h3>
        <p>{card ? "טופיק קיים, כפי שהוא מתחבר לאוצר" : "טיוטה לעיון. שום דבר לא נשמר, והתמונות נשארות במקומן בגלריות."}</p>
      </div>

      {card && (findings === null ? <p className="r29-status" role="status">קורא את הממצאים של הטופיק…</p> : findings.failed ? <p className="r29-status">הממצאים לא נטענו. אפשר לקרוא אותם <Link to={`/topic/${slug}`}>בדף הטופיק</Link>.</p> : (
        <section className="tt29-findings" aria-label="הממצאים שנרשמו בטופיק">
          {line(findings.hint) && <p className="is-lead"><ResearchText2029 text={findings.hint} numbers={numbers} /></p>}
          {bullets.length > 0 && <ul>{bullets.map((one) => <li key={one}><ResearchText2029 text={one} numbers={numbers} /></li>)}</ul>}
          {line(findings.caveat) && <p className="tp29-seen"><ResearchText2029 text={findings.caveat} numbers={numbers} /></p>}
        </section>
      ))}
      {said.length > 0 && (
        <section className="tt29-said" aria-label="מה נכתב בתיאורים על המספרים האלה"><h4>נכתב בתיאורים</h4>
          <ul>{said.map((one) => <li key={`${one.value}${one.expression}`}><GemExpression2029 phrase={one.expression} value={one.value} /><GemValue2029 value={one.value} phrase={one.expression} /><Link to={hrefFor({ doc: one.docs[0] })} aria-label={`לתיעוד שבו נכתב ${one.expression}`}>{one.docs.length > 1 ? `ב־${one.docs.length} תיעודים` : "לתיעוד"}</Link></li>)}</ul>
        </section>
      )}

      <section className="tt29-pictures" aria-label="תיעודים">
        {pictures.map((doc) => { const full = formatFullContentCardDate(doc.date.iso);
          return <figure key={doc.id}><RecordPicture doc={doc} family={numbers} stage={stage} width={640} />
            <figcaption>{numbers.filter((n) => carries2029(doc, n)).slice(0, 4).map((n) => <NumberOrigin2029.Provider key={n} value={stage.origin(doc)}><NumberLink2029 value={n}><b dir="ltr">{n}</b></NumberLink2029></NumberOrigin2029.Provider>)}{full && <time dateTime={doc.date.iso}>{full.hebrew} <bdi>{full.gregorian}</bdi></time>}</figcaption></figure>; })}
      </section>
      {items.length > pictures.length && <p className="tp29-end"><Link className="r29-btn" to={hrefFor({ view: "years" })}>כל {items.length} התיעודים באוצר</Link></p>}

      {pairs.length > 0 && (
        <section className="tt29-ways" aria-label="צירופים מתוך מספרי הטופיק"><h4>מספרי הטופיק שנפגשים באותה תמונה</h4>
          <div>{pairs.map(({ nums: [a, b], count }) => <Link key={`${a}-${b}`} to={hrefFor({ nums: `${a},${b}`, mode: "and", view: "years" }, true)}><span><bdi>{a}</bdi> ו־<bdi>{b}</bdi></span><small>{count === 1 ? "תמונה אחת" : `${count} תמונות`}</small></Link>)}</div>
        </section>
      )}
      {near.length > 0 && (
        <section className="tt29-ways" aria-label="מספרים שמופיעים איתם"><h4>מופיעים באותן תמונות</h4>
          <div>{near.map(({ value, count }) => <Link key={value} to={hrefFor({ nums: [...numbers, value].join(), mode: "and", view: "years" }, true)}><bdi>{value}</bdi><small>{count} תמונות</small></Link>)}</div>
        </section>
      )}
      <nav className="th29-doors" aria-label="לאן ממשיכים">
        <Door to={hrefFor(river)} label={sets.length > 1 ? sets.map(([n]) => n).slice(0, 2).join(" ") : numbers[0] ?? "נהר"} name="הנהר של הנושא" />
        {each.slice(0, 5).map(({ n, count }) => <Door key={n} to={hrefFor({ nums: n, view: "years" }, true)} label={n} name={count === 1 ? "תיעוד אחד באוצר" : `${count} תיעודים באוצר`} />)}
        {numbers.slice(0, sets.length > 1 ? 2 : 1).map((n) => <Door key={`tree-${n}`} to={numberWorldHref({ value: n, kind: "findings" })} label={n} name="בעץ האחד" />)}
        {card && <Door to={topicHref2029(slug)} label={numbers[0] ?? "דף"} name="דף הטופיק המלא" />}
      </nav>
      {kin.length > 0 && (
        <section className="tt29-ways" aria-label="טופיקים קיימים עם אותם מספרים"><h4>{card ? "טופיקים שכנים" : "טופיקים קיימים שכבר נושאים את המספרים האלה"}</h4>
          <div>{kin.map((one) => <Link key={one.slug} to={hrefFor({ card: one.slug, view: "topic" }, true)}>{topicShortName2029(one.title)}<small><bdi>{one.shared.slice(0, 4).join(", ")}</bdi></small></Link>)}</div>
        </section>
      )}
    </div>
  );
}
