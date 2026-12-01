import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CONTENT_SERIES_2029 } from "../../lib/research/contentSeries2029Identity.js";
import { GROUP_SOURCE_CHANNELS } from "../../lib/research/worldGroupSource.js";
import { NOW_PUBLIC_CHANNELS_2029 } from "../../lib/research/systemFeedPublicSources2029.js";
import { WORLD_SOURCE_CORPORA } from "../../lib/research/worldSourceCorpus.js";
import { fetchWorldPublicCategoryInventory } from "../../lib/research/worldSourceDepth.js";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { fetchWorldPublicPeopleIndex } from "../../lib/research/worldPublicPeopleIndex.js";
import { CONTRIBUTOR_RESEARCH_VIEW_FALLBACK } from "../../lib/research/contributorResearchView.js";
import { RESEARCH_VERIFIED_PUBLIC_STATUSES } from "../../lib/research/researchObjectPresentation.js";
import { publicPostOnlyFilter } from "../../lib/research/publicPostBoundary.js";
import "./worldPublicSourceSubjects2029.css";

const families = [
  ["מקורות ויוצרים", [
    ["sources", "ספריות ומקורות", "/world?view=sources#world-source-selection"],
    ["people", "חוקרים וכותבים", "/world?view=sources#world-public-writers", "דפי כתבים ציבוריים"],
    ["posts", "פוסטים וסדרות", "/2029/posts", "פרסומים בקורא"],
    ["media", "מדיה וגלריות", "/world?view=gallery", "תמונות ציבוריות במאגר הגלריה"],
  ]],
  ["נושאים ומחקר", [
    ["topics", "נושאים וחיבורים", "/world?view=connections", "כרטיסים שאושרו לפרסום"],
    ["findings", "ממצאים", "/world?view=findings", "רשומות מאושרות וקנוניות לפני אימות גישה למקור"],
    ["candidates", "ממצאים שטרם אומתו", "/world?view=findings&findingTier=candidate", "רשומות פומביות מועמדות לפני בדיקת הפצה ומקור"],
    ["journeys", "מסעות מחקר", "/world?view=journey"],
  ]],
  ["מספרים, זמן וספרים", [
    ["numbers", "מספרים ומילים", "/world?view=explore", "צומתי מספר פעילים"],
    ["events", "אירועים וזמן", "/world?view=explore&kind=time", "צומתי אירוע פעילים"],
    ["books", "ספרים", "/books", "צומתי ספר פעילים"],
    ["ciphers", "צפנים", "/codes", "צפנים שפורסמו"],
  ]],
];

async function countPublicFamilies(signal) {
  const client = getPublicResearchClient();
  const count = (name) => client.from(name).select("id", { head: true, count: "exact" }).abortSignal(signal);
  const nodes = (type) => count("nodes").eq("is_active", true).eq("type", type);
  const reads = {
    posts: count("posts").or(publicPostOnlyFilter()).not("slug", "is", null),
    media: count("gallery_images").eq("published", 1).eq("min_tier", 0)
      .or("curator_hidden.is.null,curator_hidden.eq.false").not("image_url", "is", null),
    topics: count("topic_cards_public"),
    findings: count(CONTRIBUTOR_RESEARCH_VIEW_FALLBACK).eq("privacy_scope", "public").in("status", RESEARCH_VERIFIED_PUBLIC_STATUSES),
    candidates: count("research_objects").eq("privacy_scope", "public").eq("status", "candidate")
      .or("meta->ext->personal_scope->>scope.is.null,meta->ext->personal_scope->>scope.neq.person_only"),
    numbers: nodes("number"), events: nodes("event"), books: nodes("book"),
    ciphers: count("els_records").eq("status", "published").eq("visibility", "public"),
  };
  return Object.fromEntries(await Promise.all(Object.entries(reads).map(async ([key, read]) => {
    try {
      const result = await read;
      return [key, !result.error && Number.isSafeInteger(result.count) ? result.count : null];
    } catch { return [key, null]; }
  })));
}

function ContentCategories() {
  const [state, setState] = useState(null);
  useEffect(() => {
    let active = true;
    fetchWorldPublicCategoryInventory().then((data) => { if (active) setState(data); })
      .catch(() => { if (active) setState({ error: true }); });
    return () => { active = false; };
  }, []);
  if (!state) return <p role="status">טוען קטגוריות של פרסומים ציבוריים…</p>;
  if (state.error) return <p role="status">קטגוריות הפרסומים אינן זמינות כרגע.</p>;
  return <>
    <p>{state.categories.length} קטגוריות{state.complete ? "" : " · הקריאה חלקית"}</p>
    <ul>{state.categories.map(({ category, count }) => <li key={category}>
      <Link to={`/2029/posts?category=${encodeURIComponent(category)}`}>{category}</Link> · {count}
    </li>)}</ul>
  </>;
}

const axes = [
  ["דרך עיון", "נושאים וחיבורים, חוקרים ומקורות, מספרים ומילים, ממצאים, מדיה, עדכונים ומסעות. בחתך חוקר זמינים גם רצף מקורות ופרסומים."],
  ["חוקר", "בחירת מקור החומר, יוצר נושא או דף כתב. קבוצת הנושאים הנבחרים של צבי היא בחירה מערכתית קיימת. יוצר נושא ומחבר מקור הם שיוכים נפרדים."],
  ["עולם תוכן", "ערוץ או ספריית מקור, סדרת פרסומים וקטגוריית פרסום. שם משותף עשוי להופיע בכמה תפקידים."],
  ["סוג ידע", "מספרים, מילים, שפות וגשרים, צפנים, אירועים וזמן, ספרים ומקורות, מבנים מרחביים ומדיה."],
  ["סוג מדיה", "מדיה בחתך החוקר, וחיפוש בגלריות לפי שם או כיתוב, זמן, סוג תמונה, מספרים וטקסט שזוהה. בדף כתב קיימת גם הבחנה לפי פורמט המקור."],
  ["מצב עיבוד", "נקלט בלבד, נבדק ונשמר כמקור, עובד חלקית, עובד והפיק תוצר, או חסר תיעוד מספק."],
  ["אימות ופרסום", "דגל אימות מנוע מול מצב הפרסום השמור: טרם אומת, מאושר או קנוני."],
  ["שיוך לנושא", "ממצאים עם קשר נושא מתועד וממצאים ללא שיוך לנושא."],
];
const publicChannels = Object.values({ ...GROUP_SOURCE_CHANNELS, ...NOW_PUBLIC_CHANNELS_2029 });
const worldLinks = [
  ["אור הגאולה", "/or-geula", "ערוץ"],
  ["מפת המציאות", "/world?view=reality-map", "מפת ידע"],
  ...WORLD_SOURCE_CORPORA.map((source) => [source.label, `/world?view=sources&source=${encodeURIComponent(source.key)}`, "ספריית מקור"]),
];
const readingSections = [
  ["פתיחה", "סיפור המטוס, נושאים נבחרים, ממצאים מן המקורות וחדש בעולם."],
  ["נושאים וחיבורים", "קטלוג לפי נושא ויוצר, דירוגי תצוגה, סיפורי מקור וכניסות גילוי. קישור ממוקד פותח את הסיפור או המקור שלו."],
  ["חוקרים ומקורות", "דפי כתבים, ספריות, חומר החוקר, נושאים ומקורות ציבוריים וחתך הבחירות. בקורא החומר נשארים קישורים לפוסט, לתוצרי מקור ולעץ."],
  ["חתך חוקר", "נושאים, ממצאים, מספרים, מדיה, רצף מקורות ופרסומים. בכרטיסים נשמרים מצב העיבוד, האימות, הייחוס והקישור להופעה המדויקת."],
  ["ממצאים", "חיפוש בטקסט או במספר שמור. תצוגת ממצא מדויקת כוללת ראיות, מקור ודרך חזרה."],
  ["סוגי ידע", "מדפים של מספרים, מילים, שפות, צפנים, זמן, ספרים, מדיה ומבנים מרחביים. חיפוש הגלריות פותח את קורא המדיה הייעודי."],
  ["עדכונים ומסעות", "עדכונים לפי סוג, רצף הודעות צבי, מסלולי 878 וכניסה למספר או ביטוי דרך החיפוש העליון."],
  ["קריאה סביב ישות", "דף ממוקד שומר לוחות מקומיים של חישובים, מקורות, קשרים, מחקר, מדיה וזמן. בקרת ממצאים זמינה לבעלי הרשאה."],
];

export default function WorldNavigationInventory2029({ index, mapAvailable }) {
  const [showCategories, setShowCategories] = useState(false);
  const [peopleIndex, setPeopleIndex] = useState(null);
  const [counts, setCounts] = useState(null);
  const [countAttempt, setCountAttempt] = useState(0);
  const people = index || peopleIndex;
  useEffect(() => {
    if (index) return undefined;
    const controller = new AbortController();
    fetchWorldPublicPeopleIndex({ signal: controller.signal })
      .then((value) => { if (!controller.signal.aborted) setPeopleIndex(value); }).catch(() => {});
    return () => controller.abort();
  }, [index]);
  useEffect(() => {
    const controller = new AbortController();
    countPublicFamilies(controller.signal).then((value) => {
      if (!controller.signal.aborted) setCounts(value);
    });
    return () => controller.abort();
  }, [countAttempt]);
  return <div className="sod29-world-inventory">
    {families.map(([heading, rows]) => <section key={heading}>
      <h3>{heading}</h3>
      <div className="sod29-world-source-subject-list">
        {rows.map(([key, label, href, unit]) => {
          const count = key === "people" ? people?.total : counts?.[key];
          return <Link className="sod29-world-source-subject-item" key={key} to={href} data-world-index-family={key}>
            <strong>{label}</strong>
            {unit ? <small>{Number.isSafeInteger(count) ? `${count.toLocaleString("he-IL")} ${unit}` : count === null ? "המונה אינו זמין" : unit}</small> : null}
          </Link>;
        })}
      </div>
    </section>)}
    {counts && Object.values(counts).includes(null) ? <button type="button" className="sod29-action"
      onClick={() => setCountAttempt((value) => value + 1)}>נסה שוב לטעון את המונים</button> : null}
    <details><summary>דרכי העיון והסיווגים</summary>
      <dl>{axes.map(([label, description]) => <React.Fragment key={label}><dt>{label}</dt><dd>{description}</dd></React.Fragment>)}</dl>
    </details>
    <details><summary>עולמות תוכן, ספריות וערוצים</summary>
      <ul>{worldLinks.map(([label, href, role]) => <li key={href}>
        {role === "מפת ידע" && !mapAvailable ? <span>{label} · תצוגת הציר אינה זמינה כאן</span> : <Link to={href}>{label}</Link>} · {role}
      </li>)}</ul>
      <p>ערוצי מקור ועדכונים ציבוריים: {publicChannels.join(" · ")}</p>
    </details>
    <details><summary>סדרות פרסומים ({CONTENT_SERIES_2029.length})</summary>
      <ul>{CONTENT_SERIES_2029.map((series) => <li key={series.key}>
        <Link to={`/2029/posts?series=${encodeURIComponent(series.key)}`}>{series.label}</Link>
        {series.families?.length ? <ul>{series.families.map((family) => <li key={family.key}>{family.category
          ? <Link to={`/2029/posts?category=${encodeURIComponent(family.category)}`}>{family.label}</Link>
          : <span>{family.label} · {family.note}</span>}</li>)}</ul> : null}
      </li>)}</ul>
    </details>
    <details onToggle={(event) => { if (event.currentTarget.open) setShowCategories(true); }}>
      <summary>קטגוריות פרסומים</summary>
      {showCategories ? <ContentCategories /> : null}
    </details>
    <details><summary>חוקרים וכותבים ציבוריים{people?.total != null ? ` (${people.total})` : ""}</summary>
      {people ? <ul>{people.people.map((person) => <li key={person.slug}>
        <Link to={person.sourceHref}>{person.displayName}</Link> · <Link to={person.href}>דף הכתב</Link>
      </li>)}</ul> : <p>אינדקס החוקרים עדיין אינו זמין.</p>}
    </details>
    <details><summary>מסננים שנשארו ליד התוכן</summary>
      <ul><li>עדכונים: הכול, מקורות, מקורות שעודכנו, דפי כתבים, נושאים וממצאים.</li>
        <li>גלריות: חיפוש בכיתוב, סדר, תאריך ושנה, סוג תמונה, התאמה למספר אחד או לכולם, מספר מוביל, תצוגה וטקסט שזוהה.</li>
        <li>דף כתב: מדור, פורמט מקור, מיון ומיקוד בפריט. מספר ממצא ומספר שסומן בגלריה משתמשים בשדות המקור שלהם.</li>
        <li>מחקר סביב ישות: סוג חומר, גישה, ממשל, אימות, שיטה, פעולה, מכפיל, מבנה, סט ומיון קשרים לפי הנתונים הזמינים.</li></ul>
    </details>
    <details><summary>מה מוצג בכל דרך עיון</summary>
      <dl>{readingSections.map(([label, description]) => <React.Fragment key={label}><dt>{label}</dt><dd>{description}</dd></React.Fragment>)}</dl>
    </details>
  </div>;
}
