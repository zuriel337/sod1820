import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { personalActionsLocked } from "../../lib/publicLaunch2029.js";
import { isPersonalResearchCloudRoute2029 } from "../../lib/research/researchContext.js";
import { SYNC_FAILURE_STATUSES } from "../../lib/research/personalSaveDecision.js";
import { canonicalEntityPublicLabel } from "../../lib/presentation/canonicalPresentation.js";
import { measureSoftOffer } from "../../lib/research/softOffer2029.js";
import "./guestKeepOffer2029.css";

const MY_RESEARCH = "/2029/me/research";
// A finding is named with its method and value, so two methods of one word are two different things to agree to.
const nameOf = entity => {
  const title = entity?.title || String(entity?.ref ?? ""), m = entity?.metadata || {}, said = String(m.methodLabel || m.method || ""), method = said.replace(/_/g, " ");
  return m.findingId && method && m.value != null ? `${title.includes(said) ? title.replace(said, method) : `${title} · ${method}`} = ${m.value}` : title;
};

// Every kept item is named, however many there are: a yes is only to what can be read here. Items with one name also say what each of them is.
const linesOf = rows => {
  const names = rows.map(row => nameOf(row.entity));
  return names.map((name, index) => {
    const { type, ref } = rows[index].entity;
    return names.indexOf(name) === names.lastIndexOf(name) ? name : [name, canonicalEntityPublicLabel(type), String(ref).length < 12 && String(ref) !== name ? ref : ""].filter(Boolean).join(" · ");
  });
};

// ONE question after a sign-in (package 8): the items this browser kept while its visitor was a guest. Nothing moves without "כן, לצרף", and
// "נוספו" appears only on the server's receipt. The same recovery record and journal as every other device-only item (researchLocalOnly.js).
// `inline`: the same question inside "המחקר שלי", where a declined item is still waiting for its account.
export default function GuestKeepOffer2029({ inline = false }) {
  const auth = useAuth(), research = useResearch(), { pathname } = useLocation();
  const [rows, setRows] = useState([]), [step, setStep] = useState("ask");   // ask | sending | done | failed | answered
  const [changed, setChanged] = useState(false);
  const [scrolls, setScrolls] = useState(false), list = useRef(null);   // the list is longer than its place, and the question says so
  const ids = useRef(null), latest = useRef(research); latest.current = research;
  const ready = !personalActionsLocked(auth) && (inline || !isPersonalResearchCloudRoute2029(pathname));

  useEffect(() => {
    if (!ready || step !== "ask") return undefined;
    let alive = true;
    Promise.resolve(research.localOnlyResearch?.("offer", { declined: inline })).then(found => { if (alive) setRows(found || []); }, () => { if (alive) setRows([]); });
    return () => { alive = false; };
  }, [ready, inline, auth.user?.id]);

  // The receipt: a synced runtime with an empty queue. Only then do the rows leave the device's recovery record.
  useEffect(() => {
    if (step !== "sending" || ids.current?.sent !== true) return;
    if (research.syncStatus === "synced" && research.syncPending === 0) {
      setStep("done");
      Promise.resolve(research.localOnlyResearch?.("settle", { ids: ids.current.list })).catch(() => {});
    } else if (SYNC_FAILURE_STATUSES.includes(research.syncStatus)) setStep("failed");
  }, [step, research.syncStatus, research.syncPending]);

  useEffect(() => { if (step === "done") measureSoftOffer("kept_items_attached", { kind: inline ? "personal" : "return" }); }, [step, inline]);

  useEffect(() => { const el = list.current; setScrolls(Boolean(el) && el.scrollHeight > el.clientHeight + 2); }, [rows, step]);

  if (!ready || (!rows.length && step !== "answered")) return null;

  const attach = async () => {
    setStep("sending");
    try {
      // First the choice itself is made durable on this device, then the account is read, then only what it does not hold is sent.
      if (!ids.current) ids.current = { list: await research.localOnlyResearch("adopt", { confirm: true, ids: rows.map(row => row.id) }), sent: false };
      if (!ids.current.list.length) {   // answered in another tab, or no longer the rows that were shown: nothing moved, and only what is there now is asked about
        ids.current = null;
        const now = await research.localOnlyResearch("offer", { declined: inline }) || [];
        if (now.length) { setChanged(true); setRows(now); setStep("ask"); return; }
        setRows(inline ? [] : await research.localOnlyResearch("offer", { declined: true }) || []); setStep("answered"); return;   // what was declined waits for its account in the personal area
      }
      if (!(await latest.current.retryResearchSync?.())) { setStep("failed"); return; }
      await latest.current.localOnlyResearch("confirm", { confirm: true, ids: ids.current.list });
      ids.current.sent = true;
      const now = latest.current;
      if (now.syncStatus === "synced" && now.syncPending === 0) { setStep("done"); now.localOnlyResearch("settle", { ids: ids.current.list }).catch(() => {}); }
      else if (SYNC_FAILURE_STATUSES.includes(now.syncStatus)) setStep("failed");
    } catch { setStep("failed"); }
  };
  const close = () => { setRows([]); setStep("ask"); };
  // The answer is written on this device first, and only then does the question leave the screen: whoever closes the page once it is gone has been heard.
  const later = async () => {
    try { await research.localOnlyResearch?.("decline", { ids: rows.map(row => row.id) }); } catch { /* a blocked storage cannot remember; the question still goes */ }
    setRows(now => now === rows ? [] : now);
  };
  const one = rows.length === 1;

  return <section className={`r29 guest-keep29${inline ? " is-inline" : ""}`} dir="rtl" role="region" aria-label="פריטים ששמרת לפני הכניסה" data-guest-keep-offer={step}>
    {step === "done" || step === "answered" ? <>
      <p role="status"><strong>{step === "done" ? one ? "הפריט נוסף לאזור האישי ✓" : `${rows.length} פריטים נוספו לאזור האישי ✓`
        : rows.length ? "כבר נבחר ״לא עכשיו״ בחלון אחר, ושום דבר לא צורף." : "הפריטים האלה כבר לא מחכים במכשיר הזה, ושום דבר לא צורף עכשיו."}</strong></p>
      {step === "answered" && rows.length ? <p>{one ? "הפריט מחכה לך באזור האישי." : "הפריטים מחכים לך באזור האישי."}</p> : null}
      <div className="r29-btn-group">
        {inline || !rows.length ? null : <Link className="r29-btn is-primary" to={MY_RESEARCH} onClick={close}>{step === "done" ? "לשמורים שלי" : "לאזור האישי"}</Link>}
        <button type="button" className="r29-btn is-quiet" onClick={() => close()}>סגירה</button>
      </div>
    </> : <>
      <p><strong>{one ? "לפני הכניסה שמרת פריט במכשיר הזה. לצרף אותו לחשבון שלך?" : `לפני הכניסה שמרת ${rows.length} פריטים במכשיר הזה. לצרף אותם לחשבון שלך?`}</strong></p>
      <ul ref={list} aria-label="הפריטים שיצורפו" tabIndex={scrolls ? 0 : undefined}>{linesOf(rows).map((line, index) => <li key={rows[index].id}><bdi>{line}</bdi></li>)}</ul>
      {scrolls ? <p className="guest-keep29-more">גוללים ברשימה כדי לראות את כל {rows.length} הפריטים.</p> : null}
      {changed && step === "ask" ? <p role="status">הרשימה השתנתה בינתיים, ושום דבר לא צורף. אלה הפריטים שמחכים עכשיו.</p> : null}
      {step === "failed" ? <p role="alert">השרת לא אישר עדיין. שום דבר לא נמחק, והפריטים נשארו במכשיר הזה.</p> : null}
      <div className="r29-btn-group">
        <button type="button" className="r29-btn is-primary" data-guest-keep="attach" disabled={step === "sending"} aria-busy={step === "sending"} onClick={attach}>{step === "sending" ? "מצרף לחשבון…" : step === "failed" ? "לנסות שוב" : "כן, לצרף"}</button>
        {step === "ask" && !inline ? <button type="button" className="r29-btn is-quiet" data-guest-keep="later" onClick={later}>לא עכשיו</button> : null}
        {step === "failed" && !inline ? <button type="button" className="r29-btn is-quiet" onClick={() => setRows([])}>סגירה</button> : null}
      </div>
    </>}
  </section>;
}
