// 337 · החלקים המשותפים לשלוש החלופות של דף טופיק חי. כל חלופה מסדרת אותם אחרת; המידע, המספרים והקישורים זהים.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { numberWorldHref } from "../../lib/research/numberWorldMaterial2029.js";
import { topicHref2029, treasuryChosen2029 } from "../../lib/research/realityTreasury2029.js";
import { METHODS, methodLabel } from "../../lib/gematria.js";
import { publicAuthorName } from "../../lib/publicIdentity.js";
import { topicLetters2029, topicPhraseGroups2029, topicRecordTitle2029, topicUploaded2029 } from "../../lib/research/topicLive2029.js";
import { GemExpression2029 } from "../experience2029/GemOperand2029.jsx";
import { Door, ordinaryClick, picture } from "../research/RealityHallParts2029.jsx";
import { RecordPicture, RecordText, circlesOf2029 } from "../research/RealityRecord2029.jsx";
import GematriaYears2029, { YearMark2029 } from "./GematriaYears2029.jsx";
import { NumberLink2029, NumberOrigin2029, NumberPlace2029, ResearchText2029 } from "../research/ResearchNumbers2029.jsx";

export const Day = ({ iso }) => { const full = formatFullContentCardDate(iso); return full ? <time dateTime={iso}>{full.hebrew} <bdi>{full.gregorian}</bdi></time> : null; };

/** הביטוי הפותח, אות אות. בשיטת המסתתר הערכים עומדים בין האותיות, כי שם הם נמצאים. */
export function Letters({ opening }) {
  const spelled = opening?.phrase && topicLetters2029(opening);
  if (!opening?.phrase) return null;
  const sum = spelled ? spelled.words.flatMap(({ values }) => values).join(" ועוד ") : "";
  return (
    <div className="tl29-opening">
      <p className="tl29-letters" data-between={spelled?.between || undefined} data-size={opening.phrase.length > 9 ? "long" : undefined}>
        <GemExpression2029 phrase={opening.phrase} value={opening.value} method={opening.method}>
          {spelled ? spelled.words.map(({ word, letters, values }) => <span key={word} className="tl29-word">{letters.map((letter, i) => <span key={i} aria-hidden="true" data-value={values[i] ?? undefined} style={{ "--i": i }}>{letter}</span>)}</span>) : opening.phrase}
        </GemExpression2029>
      </p>
      <p className="tl29-sum">{spelled?.between ? "ההפרשים בין האותיות: " : `${opening.method}: `}{sum && <><bdi>{sum}</bdi> = </>}<NumberLink2029 className="tl29-value" value={opening.value} phrase={opening.phrase} method={opening.method} /></p>
    </div>
  );
}

export function Crown({ view, medal = true, quiet = false }) {
  const { card, root } = view;
  return (
    <header className="tl29-crown">
      {medal && root != null && <NumberLink2029 value={root} className="r29-medal" data-long={root > 999 || undefined} />}
      <h2 className={quiet ? "tp29-name" : undefined}>{view.name}</h2>
      {card.subtitle && <p>{card.subtitle}</p>}
    </header>
  );
}

export function Findings({ view }) {
  const { hint, caveat } = view.card.findings, known = view.card.numbers || [], { main, other } = view.written;
  if (!main.length && !other.length && !hint) return null;
  return (
    <section className="tl29-findings" aria-label="הממצאים שנרשמו בטופיק">
      {hint && <p className="is-lead"><ResearchText2029 text={hint} numbers={known} /></p>}
      <ul>{main.map(({ text }) => <li key={text}><ResearchText2029 text={text} numbers={known} sum /></li>)}</ul>
      <OlderFindings view={view} />
      {caveat && <p className="tl29-note"><ResearchText2029 text={caveat} numbers={[]} /></p>}
    </section>
  );
}

/** הממצאים הכתובים של הכרטיס שתלויים בשנה אחרת */
export const OlderFindings = ({ view }) => view.written.other.length > 0 && <ul className="is-older" aria-label="ממצאים כתובים משנים אחרות">{view.written.other.map(({ text, time }) => <li key={text}><ResearchText2029 text={text} numbers={view.card.numbers || []} sum /> <YearMark2029 time={time} /></li>)}</ul>;

const HOW = (method) => METHODS.find(({ key }) => methodLabel(key) === method)?.sub; // הגדרת החישוב, מהמנוע הקיים
/** משמעות השיטות: חישוב מאומת, ומתחתיו המשמעות, שהיא פרשנות וחתומה בשם */
export function Methods({ view }) {
  const { methods } = view.card.findings;
  if (!methods?.rows?.length) return null;
  return (
    <section className="tl29-ways" aria-label="משמעות השיטות">
      <ul>{methods.rows.map(([method, value, means]) => <li key={method}><span>{method}</span><NumberLink2029 className="tl29-value" value={value} phrase={methods.phrase} method={method} /><b>{means}</b><small>{HOW(method)}</small></li>)}</ul>
      {methods.meet?.length > 0 && <dl className="tl29-meet">{methods.meet.map((one) => <div key={one.phrase}><dt><GemExpression2029 phrase={one.phrase} value={one.value} method={one.method} /> = <NumberLink2029 className="tl29-value" value={one.value} phrase={one.phrase} method={one.method} /> <small>{one.method}, שורש {one.root}</small></dt><dd>{one.says}</dd></div>)}</dl>}
      <p className="tl29-note">המספרים חושבו במנוע. משמעות השיטות היא תיאוריה מחקרית של {publicAuthorName(methods.by)}, ולא חוק מתמטי מוכח.</p>
    </section>
  );
}

// הקרדיט והמצב נקראים מהמאגר: ביטוי שהתפרסם מאבד את הסימון "ממתין" בלי עריכה
const Sum = ({ one, view }) => {
  const known = view.all.find(({ phrase, method }) => phrase === one.phrase && methodLabel(method) === one.method);
  const small = [one.method, one.credit || known?.credit, !known && "ממתין לפרסום", one.note].filter(Boolean).join(", ");
  return <li><GemExpression2029 phrase={one.phrase} value={one.value} method={one.method} /> = <NumberLink2029 className="tl29-value" value={one.value} phrase={one.phrase} method={one.method} /> <small>{small}</small>
    {one.idea && <small className="tl29-idea">קריאה רעיונית: <GemExpression2029 phrase={one.idea.phrase} value={one.value} method={one.method} />. {one.idea.note}</small>}</li>;
};
/** הקשר היסטורי: הביטוי, האירוע ומועדו, והתיעוד ותאריכו. שלושה נתונים נפרדים, ואף אחד מהם אינו הופך את הביטוי לתלוי שנה. */
export const Events = ({ view, stage, hrefFor }) => <ul className="tl29-events">{view.events.map(({ phrase, value, method, about, doc }) => <li key={phrase}>
  <span><GemExpression2029 phrase={phrase} value={value} method={method} /> = <NumberLink2029 className="tl29-value" value={value} phrase={phrase} method={method} /> <small>{methodLabel(method)}</small></span>
  <span><small>האירוע</small> {about.event}, <bdi>{about.when}</bdi></span>
  {doc && <span><small>התיעוד</small> <Link data-world-return-control={`event-${doc.id}`} to={hrefFor({ doc: doc.id })} onClick={(event) => { if (ordinaryClick(event)) { event.preventDefault(); stage.open(doc.id); } }}><bdi>{doc.date.iso.split("-").reverse().map(Number).join(".")}</bdi></Link></span>}
</li>)}</ul>;
/** פרק באסנס: החישוב, הקריאה והתיעודים, כל אחד בנפרד ובשמו */
export const Chapter = ({ chapter, view, stage, eager }) => (
  <Part name={chapter.key} title={chapter.title} className="tl29-chapter">
    {chapter.verse && <p className="tl29-verse">{chapter.verse.text}<small>{chapter.verse.ref}</small></p>}
    <div className="tl29-said">
      {chapter.calcs?.length > 0 && <div><h4>החישוב</h4><ul className="tl29-sums">{chapter.calcs.map((one) => <Sum key={one.phrase} one={one} view={view} />)}</ul></div>}
      {chapter.reading && <div><h4>הקריאה</h4><p>{chapter.reading}</p></div>}
    </div>
    {chapter.docs.length > 0 && <><h4>{chapter.docs.length === 1 ? "התיעוד" : "התיעודים"}</h4>{chapter.docs.map((doc, i) => <Chosen key={doc.id} doc={doc} view={view} stage={stage} eager={eager && i === 0} />)}</>}
    {chapter.next && <p className="tl29-next">שער המשך: <GemExpression2029 phrase={chapter.next.phrase} value={chapter.next.value} method={chapter.next.method} /> = <NumberLink2029 className="tl29-value" value={chapter.next.value} phrase={chapter.next.phrase} method={chapter.next.method} /> <small>{chapter.next.method}</small></p>}
  </Part>
);

/** תיעוד נבחר, שלם: התמונה והרישום המלא שלו, עם כל המספרים שרשומים בו */
export const Chosen = ({ doc, view, stage, eager }) => (
  <article className="tl29-chosen"><RecordPicture doc={doc} family={[view.root]} stage={stage} eager={eager} /><RecordText doc={doc} family={[view.root]} sets={null} chosen={treasuryChosen2029(doc)} origin={stage.origin} />
    {topicUploaded2029(doc) && <p className="tl29-uploaded">הועלה לאתר בחודש <bdi>{topicUploaded2029(doc).reverse().join(".")}</bdi></p>}</article>
);

// מתחת לכל תמונה: המספרים המרכזיים שלה ומספר הטופיק, כל אחד לחיץ
function Numbers({ doc, view, stage }) {
  const { central, chosen } = circlesOf2029(doc, { family: [view.root] });
  return <NumberOrigin2029.Provider value={stage.origin(doc)}><NumberPlace2029.Provider value={`w-${doc.id}`}>{[...central, ...chosen].slice(0, 4).map(({ value }) => <NumberLink2029 key={value} value={value}><b dir="ltr">{value}</b></NumberLink2029>)}</NumberPlace2029.Provider></NumberOrigin2029.Provider>;
}

export function Records({ view, stage, skip = [], hrefFor, step = 9 }) {
  const [take, setTake] = useState(step);
  const rest = view.records.filter((doc) => !skip.includes(doc)), kept = rest.findIndex((doc) => stage.keeps(doc)), shown = rest.slice(0, Math.max(take, kept + 1));
  if (!rest.length) return <p className="tl29-none">עדיין אין תיעודים נוספים עם המספר הזה.</p>;
  return (
    <>
      <div className="tl29-wall">{shown.map((doc) => (
        <figure key={doc.id}><RecordPicture doc={doc} family={[view.root]} stage={stage} width={640} />
          <figcaption><span><Numbers doc={doc} view={view} stage={stage} /></span>{doc.date.iso ? <Day iso={doc.date.iso} /> : <small>לא נרשם תאריך</small>}</figcaption></figure>
      ))}</div>
      <p className="tl29-more">
        {shown.length < rest.length && <button type="button" className="r29-btn" onClick={() => setTake(shown.length + step * 2)}>עוד {rest.length - shown.length} תיעודים</button>}
        <Link className="r29-btn is-quiet" to={hrefFor({ nums: view.root, view: "years" }, true)} state={{ treasury: "top" }}>לחיפוש באוצר הגלריות</Link>
      </p>
    </>
  );
}

const KIND = { record: "תיעוד", phrase: "גימטריה", post: "פוסט", hint: "רמז מהקהילה", cipher: "צופן", finding: "ממצא מחקר" };
const cipherHref = (cipher) => `/codes/${encodeURIComponent(cipher.slug)}`;
/** החדש ביותר, מכל הסוגים. נכנס לבד לפי התאריך שלו; אין כאן בחירה ידנית. */
export function Newest({ view, stage, limit = 7, anchor = () => false, items = view.newest }) {
  return (
    <ol className="tl29-new">{items.slice(0, limit).map(({ kind, key, date, item }) => (
      <li key={`${kind}${key}`} data-kind={kind}>
        {kind === "record" ? <Link id={anchor(item) ? `treasury-open-${item.id}` : undefined} data-world-return-control={`new-${item.id}`} to={item.href} onClick={(event) => { if (ordinaryClick(event)) { event.preventDefault(); stage.open(item.id); } }}>{item.url && <img src={picture(item, 200)} alt="" loading="lazy" decoding="async" />}<span>{topicRecordTitle2029(item)}</span></Link>
          : kind === "phrase" ? <p><GemExpression2029 phrase={item.phrase} value={item.value} method={item.method} /> = <NumberLink2029 className="tl29-value" value={item.value} phrase={item.phrase} method={item.method} />{item.credit && <small>{item.credit}</small>}</p>
            : kind === "finding" ? <Link data-world-return-control={`new-${item.id}`} to={item.href}><span>{item.title}</span></Link>
            : kind === "cipher" ? <Link data-world-return-control={`new-${item.id}`} to={cipherHref(item)}><span>צופן {item.title}</span></Link>
              : kind === "post" ? <Link data-world-return-control={`new-${item.wp_id}`} to={item.href}><span>{item.title}</span></Link> : <p>{item.title || item.text}</p>}
        <small><b>{KIND[kind]}</b> <Day iso={date} /></small>
      </li>
    ))}</ol>
  );
}

/** הגימטריות לפי שיטה, כל אחת עם הקרדיט שלה. ביטוי וערך נפתחים בחלונית המספר. */
const PhraseRow = ({ one, method = false }) => {
  const small = [method && one.method !== "רגיל" && methodLabel(one.method), one.credit].filter(Boolean).join(", "), marked = one.time && one.time.kind !== "timeless";
  return <li><GemExpression2029 phrase={one.phrase} value={one.value} method={one.method} /><NumberLink2029 className="tl29-value" value={one.value} phrase={one.phrase} method={one.method} />{(small || marked) && <small>{small}{small && marked && " "}<YearMark2029 time={one.time} /></small>}</li>;
};

/** גימטריות משנים אחרות. open = הרשימה פתוחה גם לפני שבחרו שנה (בחלק של השנים האחרות); במקום אחר היא נפתחת בבחירה. */
export function YearPhrases({ view, year, change, open = false, step = 8 }) {
  const [all, setAll] = useState(false), group = view.years.find((one) => one.key === year), items = group ? group.items : open ? view.years.flatMap((one) => one.items) : [];
  if (!view.years.length) return null;
  const shown = all || group ? items : items.slice(0, step);
  return (
    <div className="tl29-phrases tl29-years">
      <GematriaYears2029 years={view.years} year={group?.key || null} onYear={(key) => change({ gem: key })} />
      {shown.length > 0 && <ul>{shown.map((one) => <PhraseRow key={one.id + one.method} one={one} method />)}</ul>}
      {shown.length < items.length && <p className="tl29-more"><button type="button" className="r29-btn is-quiet" onClick={() => setAll(true)}>עוד {items.length - shown.length} משנים אחרות</button></p>}
    </div>
  );
}

export function Phrases({ view, step = 8, year, change }) {
  const groups = topicPhraseGroups2029(view.phrases), [method, setMethod] = useState(null), [all, setAll] = useState(false);
  const group = groups.find((one) => one.method === method) || groups[0];
  if (!group) return <p className="tl29-none">עדיין אין ביטויים ציבוריים למספר הזה.</p>;
  const shown = all ? group.items : group.items.slice(0, step);
  return (
    <div className="tl29-phrases">
      <div className="tr29-views" role="group" aria-label="שיטת הגימטריה">{groups.slice(0, 7).map((one) => <button key={one.method} type="button" aria-pressed={one === group} onClick={() => { setMethod(one.method); setAll(false); }}>{methodLabel(one.method)}</button>)}</div>
      <ul>{shown.map((one) => <PhraseRow key={one.id + one.method} one={one} />)}</ul>
      {shown.length < group.items.length && <p className="tl29-more"><button type="button" className="r29-btn is-quiet" onClick={() => setAll(true)}>עוד {group.items.length - shown.length} ב{methodLabel(group.method)}</button></p>}
      {change && <YearPhrases view={view} year={year} change={change} />}
    </div>
  );
}

export function People({ view }) {
  if (!view.people.length) return <p className="tl29-none">לממצאים כאן עדיין לא נרשם שם של חוקר.</p>;
  return (
    <ul className="tl29-people">{view.people.map(({ name, href, says }) => (
      <li key={name}>{href ? <Link to={href}>{name}</Link> : <b>{name}</b>}
        <small>{says.phrase ? <GemExpression2029 phrase={says.phrase} value={says.value} method={says.method} /> : <Link data-world-return-control={`by-${says.doc.id}`} to={says.doc.href}>רשום בתיעוד{says.doc.date.iso && ` מ־${says.doc.date.iso.slice(0, 4)}`}</Link>}</small></li>
    ))}</ul>
  );
}

export function Ciphers({ view }) {
  const own = view.ciphers.filter((one) => !one.near), near = view.ciphers.filter((one) => one.near);
  return (
    <div className="tl29-ciphers">
      {!own.length && <p className="tl29-none">עדיין אין צופן ציבורי שרשום על <bdi>{view.root}</bdi>. צופן שיפורסם עם המספר יופיע כאן לבד.</p>}
      {[...own, ...near].map((one) => <Link key={one.id} to={cipherHref(one)}><b>{one.title}</b><small>{[one.author_name, one.near && "מתוך פוסט שעוסק במספר"].filter(Boolean).join(", ")}</small><Day iso={one.created_at.slice(0, 10)} /></Link>)}
    </div>
  );
}

/** הקשרים שכבר רשומים בעץ האחד: מספרים שקושרו, טופיקים שנושאים את אותו מספר, והמקום של המספר בעולם */
export const topicLinks2029 = (live) => [
  ...live.tree.filter((node) => node.type === "number").map((node) => ({ key: `n${node.label}`, value: Number(node.label), name: node.relation === "scale_x10" ? "פי עשרה" : null })),
  ...live.topics.map((one) => ({ key: `t${one.slug}`, slug: one.slug, name: one.title, value: one.numbers.find((n) => n !== live.root) ?? one.numbers[0] })),
];
export function Tree({ view, hrefFor }) {
  const why = view.card.findings.links || [], links = topicLinks2029(view).filter((one) => !view.card.hidden.includes(one.key)), own = links.filter((one) => !one.slug && !why.some(({ value }) => value === one.value));
  // קשר משני שהוסבר עומד עם ההסבר שלו; מספר שהעורך הסתיר נשאר מוסתר
  const numbers = own, second = why.filter(({ value }) => !view.card.hidden.includes(`n${value}`));
  return (
    <div className="tl29-tree">
      {second.length > 0 && <ul className="tl29-second" aria-label="קשרים משניים">{second.map((one) => <li key={one.value}><NumberLink2029 value={one.value} phrase={one.phrase} method={one.method} className="r29-medal" data-long={one.value > 999 || undefined} /><small>{one.why}</small></li>)}</ul>}
      <ul className="tl29-roots" aria-label="מספרים שקשורים בעץ האחד">{[...numbers, ...view.card.added.map((value) => ({ key: `a${value}`, value, name: "נוסף בטיוטה" }))].map((one) => <li key={one.key}><NumberLink2029 value={one.value} className="r29-medal" data-long={one.value > 999 || undefined} data-huge={one.value > 9999 || undefined} />{one.name && <small>{one.name}</small>}</li>)}</ul>
      <nav className="th29-doors" aria-label="לאן ממשיכים מהטופיק">
        <Door to={numberWorldHref({ value: view.root, kind: "findings" })} label={view.root} name="בעץ האחד" />
        <Door to={hrefFor({ card: view.card.slug, view: "river" }, true)} state={{ treasury: "top" }} label="נהר" name="הנהר של הטופיק" />
        {links.filter((one) => one.slug).map((one) => <Door key={one.key} to={topicHref2029(one.slug)} label={one.value ?? "✦"} name={one.name} />)}
      </nav>
    </div>
  );
}

export function Journey({ view, stage, hrefFor }) {
  if (!view.journey?.length) return <p className="tl29-none">עדיין אין מסע שעובר בטופיק הזה.</p>;
  return (
    <div className="tl29-journey">
      <p className="tl29-note">הצעה למסע, עוד לא פורסם. הסדר ממתין לאישור.</p>
      <ol>{view.journey.map((one) => {
        const post = one.wp && view.posts.find((row) => row.wp_id === one.wp), doc = one.doc && view.records.find((row) => row.ids.includes(one.doc));
        const inside = <><b>{one.title}</b><small>{one.what}</small></>;
        return <li key={one.title}>{doc ? <Link data-world-return-control={`way-${doc.id}`} to={hrefFor({ doc: doc.id })} onClick={(event) => { if (ordinaryClick(event)) { event.preventDefault(); stage.open(doc.id); } }}>{inside}</Link>
          : post ? <Link data-world-return-control={`way-${post.wp_id}`} to={post.href}>{inside}</Link> : one.number ? <NumberLink2029 value={one.number.value} phrase={one.number.phrase} method={one.number.method}>{inside}</NumberLink2029> : <span>{inside}</span>}</li>;
      })}</ol>
    </div>
  );
}

export const Part = ({ name, title, children, className = "" }) => <section className={`tl29-part ${className}`} aria-label={title} data-part={name}><h3>{title}</h3>{children}</section>;
