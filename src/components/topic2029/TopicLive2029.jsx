// 337 · דף טופיק חי. קורא את הכרטיס ואת מה שכבר קשור אליו, ומגיש אותו לאחת משלוש החלופות שבקבלה.
// ממצא חדש שאושר מופיע כאן בטעינה הבאה, בלי עריכה: הדף אינו שומר דבר, הוא קורא את הקשרים הקנוניים.
import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getPublicResearchClient } from "../../lib/research/researchViewMode.js";
import { topicShortName2029 } from "../../lib/research/realityTreasury2029.js";
import { currentYears2029, dateIsNow2029, shownByTime2029 } from "../../lib/research/gematriaTime2029.js";
import { loadTopicLive2029, topicChosen2029, topicEvents2029, topicNewest2029, topicPlaces2029, topicResearchers2029 } from "../../lib/research/topicLive2029.js";
import { TOPIC_PROPOSALS_2029, applyTopicDraft2029, readTopicDraft2029, writeTopicDraft2029 } from "../../lib/research/topicDraft2029.js";
import { useRecords2029 } from "../research/RealityRecord2029.jsx";
import { TopicClock2029, TopicDawn2029, TopicVeil2029 } from "./TopicLooks2029.jsx";
import "./topicLive2029.css";
import WaitingLine from "../WaitingLine.jsx";

const Manage = lazy(() => import("./TopicManage2029.jsx"));
const LOOKS = [["dawn", "עלות השחר", TopicDawn2029], ["clock", "השעון", TopicClock2029], ["veil", "הפרגוד", TopicVeil2029]];
const NONE = [];
const kept = new Map(); // חזרה לדף באותו ביקור נפתחת מיד. רענון קורא מחדש.
const read = (slug) => {
  const proposal = TOPIC_PROPOSALS_2029[slug];
  if (!kept.has(slug)) kept.set(slug, loadTopicLive2029({ client: getPublicResearchClient(), slug, extraIds: [...(proposal?.image_ids || []), ...(proposal?.journey || []).map((one) => one.doc).filter(Boolean)], extraCiphers: proposal?.ciphers || [] })
    .catch((error) => { kept.delete(slug); throw error; }));
  return kept.get(slug);
};

export default function TopicLive2029({ slug, filters, at, hrefFor, change, stage }) {
  const [live, setLive] = useState(null), [draft, setDraft] = useState(() => readTopicDraft2029(slug)), [again, setAgain] = useState(0);
  const proposal = TOPIC_PROPOSALS_2029[slug] || null;
  useEffect(() => { let alive = true; setLive(null); read(slug).then((data) => { if (alive) setLive(data || { missing: true }); }, () => { if (alive) setLive({ failed: true }); }); return () => { alive = false; }; }, [slug, again]);
  const records = live?.records || NONE;
  const rows = useRecords2029(records); // הרישום המלא של כל התיעודים בקריאה אחת, כדי שהמספרים המרכזיים יוצגו גם בקיר
  const card = useMemo(() => (live?.card ? applyTopicDraft2029(live.card, filters.asis ? null : draft || proposal) : null), [live, draft, proposal, filters.asis]);
  const view = useMemo(() => {
    if (!card) return null;
    // נצחי והעת הזאת בתצוגה המרכזית, שנים אחרות בנפרד. אותה חלוקה לביטויים ולממצאים הכתובים של הכרטיס.
    const now = currentYears2029(), { mode } = card.findings.years || {}, options = { mode, now };
    const phrases = shownByTime2029(live.phrases, options), written = shownByTime2029((card.findings.bullets || []).map((text) => ({ text, phrase: text.split(" = ")[0] })), options);
    const chosen = topicChosen2029(records, card.image_ids), newest = topicNewest2029({ ...live, phrases: phrases.main });
    return { ...live, card, name: topicShortName2029(card.title), opening: card.findings.opening || null, journey: proposal?.journey, chosen, newest, now, all: live.phrases,
      phrases: phrases.main, years: phrases.years, held: phrases.held, written: { main: written.main, other: written.years.flatMap((one) => one.items) },
      events: topicEvents2029({ phrases: live.phrases, bullets: card.findings.bullets, records }),
      thisYear: phrases.main.filter((one, i, list) => one.time.kind === "now" && list.findIndex(({ phrase }) => phrase === one.phrase) === i), // ביטוי פעם אחת, בשיטה הראשונה שלו
      thisTime: newest.filter(({ kind, date }) => kind !== "phrase" && dateIsNow2029(date, now)) /* ביטוי שייך לעת הזאת לפי השנה שלו, ולא לפי יום הרישום */, places: topicPlaces2029(chosen, card.findings.chapters, (iso) => dateIsNow2029(iso, now)),
      people: topicResearchers2029({ phrases: live.phrases, profiles: live.profiles, records }) };
  }, [live, card, records, rows, proposal]);
  if (!live) return <WaitingLine className="r29-status tr29-status" data-world-return-pending>קורא את הטופיק ואת כל מה שקשור אליו…</WaitingLine>;
  if (live.failed || live.missing) return <p className="r29-status tr29-status" role="alert">{live.missing ? "הטופיק הזה אינו ציבורי." : "הטופיק לא נטען."} <button type="button" className="r29-btn" onClick={() => setAgain((n) => n + 1)}>נסו שוב</button></p>;
  const [, , Look] = LOOKS.find(([key]) => key === filters.page) || LOOKS[0];
  const save = (next) => { setDraft(next); writeTopicDraft2029(slug, next); };
  return (
    <div className="tl29" data-page={filters.page}>
      <div className="tl29-bar">
        <nav className="tr29-views" aria-label="שלוש החלופות לדף">{LOOKS.map(([key, name]) => <Link key={key} to={hrefFor({ page: key, part: null, at: null })} replace preventScrollReset aria-current={key === filters.page ? "page" : undefined}>{name}</Link>)}</nav>
        <div className="tr29-views" role="group" aria-label="מה מוצג">
          <button type="button" aria-pressed={!filters.asis} onClick={() => change({ asis: null })}>{draft ? "הטיוטה שלי" : proposal ? "ההצעה" : "הטיוטה"}</button>
          <button type="button" aria-pressed={filters.asis} onClick={() => change({ asis: true })}>כמו היום</button>
          <button type="button" aria-expanded={filters.manage} onClick={() => change({ manage: filters.manage ? null : true, asis: null })}>ניהול</button>
        </div>
      </div>
      {filters.manage && <Suspense fallback={<WaitingLine className="r29-status tr29-status">פותח את מסך הניהול…</WaitingLine>}><Manage live={live} view={view} draft={draft} proposal={proposal} save={save} close={() => change({ manage: null })} /></Suspense>}
      {live.unread.length > 0 && <p className="tl29-note" role="status">חלק מהמקורות לא נטענו כרגע. <button type="button" className="r29-btn is-quiet" onClick={() => { kept.delete(slug); setAgain((n) => n + 1); }}>לקרוא שוב</button></p>}
      <Look view={view} stage={stage} hrefFor={hrefFor} change={change} part={filters.part} at={at} year={filters.gem} />
    </div>
  );
}
