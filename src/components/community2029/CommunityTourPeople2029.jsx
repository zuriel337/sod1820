// Chapter 2 (the researchers' square) and chapter 5 (the researcher page) of the acceptance tour. PREVIEW ONLY.
// People are the canonical identities in `contributors` (slug → display name); every count is what a guest's public reader returned on 24.12.2026.
// No researcher system of its own: the existing page `/community/researcher/:slug` stays the owner, and each card links to it.
import React, { useMemo, useState } from "react";
import { researcherCards, RESEARCH_MEASURES, familyOf, tourProvenance } from "../../lib/community/communityTour2029.js";
import { timeLabel } from "../../lib/community/communityRoyal2029.js";
import { WeekClock, ConversationSpiral } from "./CommunityRoyalFigures2029.jsx";
import { Chip, Coins, ExactLink, Medal, dateText, nf } from "./CommunityTourParts2029.jsx";

const KIND = Object.freeze({ author: "כותב", contributor: "תורם", vip: "חבר מכובד", community: "חבר קהילה" });
const HUE = Object.freeze(Object.fromEntries(RESEARCH_MEASURES.map(m => [m.id, m.hue])));
const LABEL = Object.freeze(Object.fromEntries(RESEARCH_MEASURES.map(m => [m.id, m.label])));

// The make-up of a researcher's public contribution: shares of their own total, not a comparison of volume between people.
function Composition({ counts, total }) {
  const parts = RESEARCH_MEASURES.filter(m => counts[m.id] > 0);
  if (!parts.length) return <p className="ct-quiet">אין עדיין חומר ציבורי בשמו.</p>;
  return <div className="ct-comp">
    <div className="ct-comp-bar" role="img" aria-label={parts.map(m => `${LABEL[m.id]}: ${nf(counts[m.id])}`).join(", ")}>
      {parts.map(m => <i key={m.id} data-r29-kind={m.hue} style={{ flexGrow: counts[m.id] }} />)}
    </div>
    <ul className="ct-comp-key">{parts.map(m => <li key={m.id} data-r29-kind={m.hue}><b>{nf(counts[m.id])}</b><span>{LABEL[m.id]}</span></li>)}</ul>
    <small className="ct-quiet">סך הכול {nf(total)} · ההרכב הוא חלקו של כל סוג בתרומה של החוקר עצמו</small>
  </div>;
}

function Latest({ card }) {
  if (!card.latest.length) return null;
  return <ol className="ct-latest" aria-label="הממצאים האחרונים שלו">{card.latest.map(i => <li key={i.id} data-r29-kind={familyOf(i.family).hue}>
    <b>{i.title}</b><time dateTime={i.stages.intake.at}>{dateText(i.stages.intake.at)} · {timeLabel(i.stages.intake.at)}</time>
  </li>)}</ol>;
}

function Dais({ card }) {
  return <section className="ct-dais" aria-live="polite">
    <header>
      <Medal name={card.name} hue="channel" size={64} glow />
      <div><h3>{card.name}</h3><p>{KIND[card.kind] || "חבר קהילה"}{card.firstAt ? ` · בפרסום ציבורי מאז ${dateText(card.firstAt + "T12:00:00Z")}` : ""}</p></div>
    </header>
    <Composition counts={card.counts} total={card.total} />
    <Coins numbers={card.numbers} label="מספרים בממצאים שלו · לחיצה פותחת את חלונית המספר" />
    <Latest card={card} />
    {card.queued > 0 && <p className="ct-queue" role="note"><b>תצוגת מנהל:</b> {card.queued} ביטויים שלו ממתינים בתור הקליטה המוגן (573 ו־1237). הם אינם מוצגים לאחרים עד אישור נפרד.</p>}
    <ExactLink href={card.href}>הדף הקיים של {card.name}</ExactLink>
  </section>;
}

function Pulse() {
  return <div className="ct-figs">
    <ConversationSpiral />
    <WeekClock />
  </div>;
}

// 2A — the arc: the researchers on a gentle curve, one at the dais.
function ArcView({ cards }) {
  const [slug, setSlug] = useState(cards[0]?.slug);
  const card = cards.find(c => c.slug === slug) || cards[0];
  const mid = (cards.length - 1) / 2;
  return <div className="ct-square">
    <ul className="ct-arc" aria-label="החוקרים בכיכר">{cards.map((c, i) => <li key={c.slug} style={{ "--arc": `${((i - mid) ** 2 * 3).toFixed(1)}px` }}>
      <button type="button" className="ct-seat" aria-pressed={c.slug === card.slug} onClick={() => setSlug(c.slug)}>
        <Medal name={c.name} hue="channel" size={52} glow={c.slug === card.slug} /><span>{c.name}</span><small>{nf(c.total)}</small>
      </button>
    </li>)}</ul>
    {card && <Dais card={card} key={card.slug} />}
    <Pulse />
  </div>;
}

// 2B — the ledger: everyone in one row of the same measure.
function LedgerView({ cards }) {
  const [sort, setSort] = useState("volume");
  const [open, setOpen] = useState(null);
  const rows = useMemo(() => cards.slice().sort((a, b) => (sort === "volume" ? b.total - a.total : String(b.lastAt || "").localeCompare(String(a.lastAt || "")) || b.total - a.total)), [cards, sort]);
  return <div className="ct-ledger">
    <div className="ct-filter" role="group" aria-label="מיון">
      <Chip pressed={sort === "volume"} onClick={() => setSort("volume")}>לפי היקף</Chip>
      <Chip pressed={sort === "recent"} onClick={() => setSort("recent")}>לפי פעילות אחרונה</Chip>
    </div>
    <ol className="ct-rows">{rows.map(c => <li key={c.slug} className="ct-row" data-open={open === c.slug || undefined}>
      <button type="button" className="ct-row-head" aria-expanded={open === c.slug} onClick={() => setOpen(open === c.slug ? null : c.slug)}>
        <Medal name={c.name} hue="channel" size={40} /><span className="ct-row-name">{c.name}</span><b>{nf(c.total)}</b>
      </button>
      <Composition counts={c.counts} total={c.total} />
      {open === c.slug && <Dais card={c} />}
    </li>)}</ol>
    <Pulse />
  </div>;
}

export function ChapterSquare({ items, alt, viewer }) {
  const cards = useMemo(() => researcherCards(items, viewer), [items, viewer]);
  return <>
    {alt === "arc" && <ArcView cards={cards} />}
    {alt === "ledger" && <LedgerView cards={cards} />}
    <p className="ct-fine">{tourProvenance.counts}</p>
  </>;
}

// ── Chapter 5 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// What the existing page already has, read from its own code (PublicContributor2029Page and its parts) — not a wish list.
export const EXISTING_WRITER_PAGE = Object.freeze([
  ["כתובת", "/community/researcher/:slug · רשימת הכתבים ב־/community/researchers"],
  ["מקטעים", "הכול · כתבים ומאמרים · מקורות ועדכונים · ממצאים · התכנסויות ונושאים · מדיה וגלריות · הודעות, לייקים ותגובות"],
  ["זהות", "דיוקן וחותם דרגה, ומי שמחובר יכול לעדכן את הדיוקן שלו"],
  ["קריאה", "בקרת קריאה, מיון ומקום חוזר, ומוקד גילוי לכותב"],
  ["מקורות", "קטלוג מקורות לכותבים שמקורם בקובץ, ופעילות בקהילה"],
  ["שמירה", "חותם היסטוריה וקישור חזרה למקום שממנו הגעת"],
]);

function Facts({ card }) {
  const facts = RESEARCH_MEASURES.filter(m => card.counts[m.id] > 0);
  return facts.length ? <dl className="ct-facts">{facts.map(m => <div key={m.id} data-r29-kind={m.hue}><dt>{LABEL[m.id]}</dt><dd>{nf(card.counts[m.id])}</dd></div>)}</dl> : <p className="ct-quiet">אין עדיין חומר ציבורי בשמו.</p>;
}

function HallView({ card }) {
  return <article className="ct-hall">
    <header className="ct-hall-head">
      <Medal name={card.name} hue="channel" size={96} glow />
      <h3>{card.name}</h3>
      <p>{KIND[card.kind] || "חבר קהילה"}{card.firstAt && card.lastAt ? ` · בפרסום ציבורי ${dateText(card.firstAt + "T12:00:00Z")} עד ${dateText(card.lastAt + "T12:00:00Z")}` : ""}</p>
    </header>
    <Facts card={card} />
    {card.numbers.length > 0 && <section className="ct-sky" aria-label="המספרים שלו"><h4>המספרים שלו</h4><Coins numbers={card.numbers} /></section>}
    {card.book && <section className="ct-book"><div className="ct-spine" aria-hidden="true"><span>{card.book.title.split("—")[0].trim()}</span></div><div><h4>הספר</h4><p><b>{card.book.title}</b></p><p>{card.book.note}</p></div></section>}
    {card.counts.ciphers > 0 && <section className="ct-book"><div className="ct-spine is-cipher" aria-hidden="true"><span>{nf(card.counts.ciphers)}</span></div><div><h4>צפנים</h4><p><b>{nf(card.counts.ciphers)} צפנים ציבוריים בשמו</b></p><ExactLink href="/codes">צפני הקהילה</ExactLink></div></section>}
    <Latest card={card} />
    <ExactLink href={card.href}>הדף הקיים של {card.name}</ExactLink>
  </article>;
}

function ScrollView({ card }) {
  const stops = useMemo(() => {
    const s = card.latest.map(i => ({ key: i.id, at: i.stages.intake.at, title: i.title, label: familyOf(i.family).label, numbers: i.numbers }));
    if (card.firstAt) s.push({ key: "first", at: card.firstAt + "T12:00:00Z", title: "הגימטריה הראשונה שפורסמה בשמו", label: "תחילת הפרסום", numbers: [] });
    if (card.book) { s.push({ key: "book-a", at: "2026-11-23T07:19:00Z", title: "הספר הוכרז בספרייה", label: card.book.title, numbers: [] }); s.push({ key: "book-b", at: "2026-12-23T20:34:13Z", title: "הספר הודפס ומופץ", label: "מייל לקהילה", numbers: [] }); }
    return s.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  }, [card]);
  return <article className="ct-scroll">
    <header><Medal name={card.name} hue="channel" size={52} glow /><h3>{card.name}</h3><p>{KIND[card.kind] || "חבר קהילה"}</p></header>
    {stops.length ? <ol>{stops.map(s => <li key={s.key}><time dateTime={s.at}>{dateText(s.at)}</time><b>{s.title}</b><small>{s.label}</small><Coins numbers={s.numbers} /></li>)}</ol> : <p className="ct-quiet">אין עדיין תחנות ציבוריות.</p>}
    <Facts card={card} />
    <ExactLink href={card.href}>הדף הקיים של {card.name}</ExactLink>
  </article>;
}

export function ChapterResearcher({ items, alt, viewer }) {
  const cards = useMemo(() => researcherCards(items, viewer).filter(c => c.total > 0), [items, viewer]);
  const [slug, setSlug] = useState("zion-siboni");
  const card = cards.find(c => c.slug === slug) || cards[0];
  return <>
    <details className="ct-audit" open>
      <summary>מה קיים היום בדף הכותב</summary>
      <dl>{EXISTING_WRITER_PAGE.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <p className="ct-fine">השדרוג נשען על הדף הזה ולא מחליף אותו. בדוגמאות מוצג רק מה שיש עליו נתון ציבורי; מה שאין עליו נתון (תחומי התמחות, מסעות) אינו מוצג.</p>
    </details>
    <div className="ct-filter" role="group" aria-label="בחירת חוקר">
      {cards.map(c => <Chip key={c.slug} pressed={c.slug === card?.slug} onClick={() => setSlug(c.slug)}>{c.name}</Chip>)}
    </div>
    {card && alt === "hall" && <HallView card={card} key={card.slug} />}
    {card && alt === "scroll" && <ScrollView card={card} key={card.slug} />}
  </>;
}
