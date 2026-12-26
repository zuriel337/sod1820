import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase.js";
import { readKnownSources, readPulseConvergence, readPulseFindings, readPulseSources, verifyClaims } from "../lib/palacePulse337/pulseRead337.js";
import { PULSE_LAYERS, splitVerified } from "../lib/palacePulse337/pulseExtract337.js";
import "./palacePulsePreview337.css";

// PREVIEW ONLY (337, 26.12.2026): the palace pulse from every public source, on live data. It changes no page and writes nothing.
const day = at => new Date(at).toLocaleDateString("he-IL", { day: "numeric", month: "numeric", timeZone: "Asia/Jerusalem" });
const NumberLink = ({ n }) => <Link className="pp337-number" to={"/number/" + n} aria-label={"דף המספר " + n}>{n}</Link>;
const Source = ({ from }) => <span className="pp337-from">{[...new Set([from.label, from.writer, day(from.at)].filter(Boolean))].join(" · ")}</span>;
const Door = ({ from }) => from.href ? <Link className="pp337-door" to={from.href} aria-label={"לדיון ולמקור: " + from.label}>לדיון</Link> : null;

function Finding({ claim }) {
  const from = claim.occurrences[0];
  return <li className="pp337-row">
    <NumberLink n={claim.value} />
    <span className="pp337-text"><b>{claim.phrase}</b><small>{claim.stated ? claim.method : "המקור לא ציין שיטה · מתאים ברגיל"}{claim.occurrences.length > 1 ? " · " + claim.occurrences.length + " הופעות" : ""}{from.verses?.[0] ? " · " + from.verses[0] : ""}</small><Source from={from} /></span>
    <Door from={from} />
  </li>;
}

export default function PalacePulsePreview337() {
  const [pulse, setPulse] = useState(null), [engine, setEngine] = useState(null), [more, setMore] = useState({ findings: {}, meter: {} });
  const [known, setKnown] = useState(() => new Set()), [failed, setFailed] = useState(false), [shown, setShown] = useState(8), [seconds, setSeconds] = useState(0);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const read = await readPulseSources(supabase);
        if (!alive) return; setPulse(read);
        const checked = await verifyClaims(supabase, read.claims, { onProgress: verified => { if (alive) setEngine({ verified, several: [], partial: true }); } });
        const already = await readKnownSources(supabase, checked.verified).catch(() => new Set());
        if (!alive) return; setKnown(already); setEngine(checked);
        const numbers = checked.several.slice(0, 12).map(e => e.number);
        const [findings, meter] = await Promise.all([readPulseFindings(supabase, numbers).catch(() => ({})), readPulseConvergence(supabase, numbers.slice(0, 5))]);
        if (alive) setMore({ findings, meter });
      } catch { if (alive) setFailed(true); }
    })();
    return () => { alive = false; };
  }, []);
  useEffect(() => { if ((engine && !engine.partial) || failed) return; const t = setInterval(() => setSeconds(s => s + 1), 1000); return () => clearInterval(t); }, [engine, failed]);
  const reading = !failed && (!engine || engine.partial);

  if (failed) return <main className="pp337" dir="rtl"><p role="alert">הדופק לא נקרא כרגע. אפשר לרענן.</p></main>;
  const verified = engine?.verified || [], done = engine && !engine.partial;
  const { approved, novel } = splitVerified(verified, known);
  const mentions = done ? pulse.mentions.filter(m => m.messages > 1).sort((a, b) => b.messages - a.messages).slice(0, 10) : [];
  return <main className="pp337" dir="rtl">
    <header><h1>דופק הארמון</h1><p>{pulse ? pulse.messages + " הודעות, תגובות ופוסטים ציבוריים · " + verified.length + " גימטריות שהמנוע אישר" : "קורא את המקורות"}</p></header>
    <p className="pp337-meter" role="status">{reading ? <><i aria-hidden="true" />{pulse ? "המנוע מאמת את הגימטריות" : "קורא קבוצות, ערוצים, קהילה ופוסטים"} · {seconds} שנ׳</>
      : done ? <small>{engine.unconfirmed} שוויונות שלא אושרו במנוע אינם מוצגים{engine.waiting ? " · " + engine.waiting + " ותיקים לא נבדקו כאן" : ""}</small> : null}</p>
    {pulse?.failed.length ? <p className="pp337-note">חלק מהמקורות לא נקראו כרגע.</p> : null}

    <section aria-labelledby="pp337-new"><h2 id="pp337-new">חידושים מספריים מאומתים</h2>
      <p className="pp337-sub">המנוע אישר את החישוב. זה אינו אישור מחקרי.</p>
      <ul className="pp337-list">{novel.slice(0, shown).map(claim => <Finding key={claim.key} claim={claim} />)}</ul>
      {novel.length > shown && <button type="button" className="pp337-more" onClick={() => setShown(s => s + 8)}>עוד {Math.min(8, novel.length - shown)}</button>}
    </section>

    {done && approved.length ? <section aria-labelledby="pp337-approved"><h2 id="pp337-approved">ממצאים מאושרים</h2>
      <ul>{approved.slice(0, 5).map(claim => <Finding key={claim.key} claim={claim} />)}</ul>
    </section> : null}

    {engine?.several.length ? <section aria-labelledby="pp337-several"><h2 id="pp337-several">מספרים שעלו מכמה כותבים</h2>
      <ul>{engine.several.slice(0, 8).map(e => <li key={e.number} className="pp337-row">
        <NumberLink n={e.number} />
        <span className="pp337-text"><b>{e.phrases.slice(0, 3).join(" · ")}</b><small>{e.voices} כותבים ומקורות{more.findings[e.number] ? " · " + more.findings[e.number] + " ממצאים מאושרים" : ""}{more.meter[e.number]?.score != null ? " · מד ההתכנסות " + more.meter[e.number].score : ""}</small></span>
      </li>)}</ul>
    </section> : null}

    {mentions.length ? <section aria-labelledby="pp337-said"><h2 id="pp337-said">מספרים שהוזכרו, בלי גימטריה</h2>
      <p className="pp337-inline">{mentions.map(m => <Link key={m.number} to={"/number/" + m.number}><bdi>{m.number}</bdi><small> {m.messages}</small></Link>)}</p>
    </section> : null}

    {done && <p className="pp337-note">{Object.values(PULSE_LAYERS).join(" · ")}. אזכור, חידוש מאומת וממצא מאושר נשמרים בנפרד. שום דבר כאן אינו נשמר או מאושר.</p>}
  </main>;
}
