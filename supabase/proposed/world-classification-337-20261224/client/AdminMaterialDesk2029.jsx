// PROPOSAL, not wired. Target: src/components/admin2029/AdminMaterialDesk2029.jsx, one lazy section of the existing "ניהול תוכן" gate.
// The command room: all research material in one place. See, filter, process, approve, attach to a number or a topic, open or mark private,
// one row or up to 500 at a time. Every decision is first shown (what will happen and what will be refused) and can be undone.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ACCESS, ACTIONS, CHANNELS, REASONS, REFUSALS, STATES, TYPES, UNDECIDED_GROUPS, decide, readIds, readQueue } from "./materialDeskClient2029.js";
import "./adminMaterialDesk2029.css";

const fmt = value => Number(value || 0).toLocaleString("he-IL");
const day = value => new Date(value).toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "short", year: "2-digit" });
const VIEWS = [
  { id: "waiting", label: "ממתין לעיבוד", filter: { type: "message", state: "waiting" } },
  { id: "candidate", label: "ממתין לאישור", filter: { type: "finding", state: "candidate" } },
  { id: "closed", label: "מאושר וטרם נפתח", filter: { type: "finding", state: "approved", access: "closed" } },
  { id: "groups", label: "קבוצות להחלטה", filter: { undecided: "true" } },
  { id: "private", label: "פרטי", filter: { access: "private" } },
  { id: "all", label: "הכול", filter: {} },
];

// Operation Visibility Law: the real stage and the seconds that passed.
function Working({ label }) {
  const [s, setS] = useState(0);
  useEffect(() => { const id = setInterval(() => setS(v => v + 1), 1000); return () => clearInterval(id); }, []);
  return <div className="adm29-reading" role="status" aria-live="polite"><span className="adm29-reading-bar" aria-hidden="true" /><span>{label} · {s} שניות</span></div>;
}
const Pick = ({ label, value, options, onChange }) => <label className="mdesk-field"><span>{label}</span>
  <select className="r29-input" value={value || ""} onChange={e => onChange(e.target.value || undefined)}><option value="">הכול</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;

export default function AdminMaterialDesk2029({ supabase, topics = [] }) {
  const [view, setView] = useState("waiting");
  const [filter, setFilter] = useState(VIEWS[0].filter);
  const [data, setData] = useState(null);
  const [items, setItems] = useState([]);
  const [picked, setPicked] = useState(() => new Set());
  const [open, setOpen] = useState(() => new Set());
  const [busy, setBusy] = useState(null);
  const [failed, setFailed] = useState(null);
  const [plan, setPlan] = useState(null);      // the preview the server returned, waiting for confirmation
  const [asking, setAsking] = useState(null);  // an action that needs a topic or a reason
  const [receipt, setReceipt] = useState(null);
  const version = useRef(0);

  const load = useCallback(async (after = null) => {
    const mine = ++version.current;
    setBusy(after ? "קורא את ההמשך" : "קורא את החומר"); setFailed(null);
    try {
      const next = await readQueue(supabase, filter, after);
      if (version.current !== mine) return;
      setData(next); setItems(current => after ? [...current, ...next.items] : next.items);
    } catch { if (version.current === mine) setFailed("הקריאה נכשלה. מה שמוצג אינו מעודכן."); }
    finally { if (version.current === mine) setBusy(null); }
  }, [supabase, filter]);
  useEffect(() => { setPicked(new Set()); setPlan(null); const id = setTimeout(load, filter.q ? 350 : 0); return () => clearTimeout(id); }, [load, filter.q]);

  const change = patch => setFilter(current => Object.fromEntries(Object.entries({ ...current, ...patch }).filter(([, v]) => v != null && v !== "")));
  const toggle = id => setPicked(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const pickAll = async () => {
    setBusy("בוחר את כל המתאימים");
    try { setPicked(new Set((await readIds(supabase, filter)).ids)); } catch { setFailed("הבחירה נכשלה."); } finally { setBusy(null); }
  };
  const ask = async (action, args = {}) => {
    const ids = [...picked]; setAsking(null); setBusy(`בודק ${fmt(ids.length)} פריטים. עדיין לא משתנה דבר`); setFailed(null);
    try { const result = await decide(supabase, action.id, ids, args); if (!result.ok) throw new Error(result.error); setPlan({ action, args, ids, result }); }
    catch { setFailed("הבדיקה נכשלה ודבר לא השתנה."); } finally { setBusy(null); }
  };
  const confirm = async () => {
    setBusy(`מבצע: ${plan.action.label}`);
    try {
      const result = await decide(supabase, plan.action.id, plan.ids, plan.args, plan.result.code);
      if (!result.ok) throw new Error(result.error);
      setReceipt({ id: result.receipt, done: result.done, label: plan.action.label }); setPlan(null); setPicked(new Set()); await load();
    } catch { setFailed("הפעולה נכשלה ולא בוצעה."); } finally { setBusy(null); }
  };
  const undo = async () => {
    setBusy("מבטל את הפעולה האחרונה");
    try { const args = { receipt: receipt.id }, shown = await decide(supabase, "undo", [receipt.id], args); const result = await decide(supabase, "undo", [receipt.id], args, shown.code); if (!result.ok) throw new Error(result.error);
      setReceipt({ undone: true, done: result.done, left: result.refused?.changed_later || 0 }); await load(); }
    catch { setFailed("הביטול נכשל."); } finally { setBusy(null); }
  };

  const chosen = items.filter(row => picked.has(row.id)), types = new Set(chosen.map(row => row.type));
  const actions = ACTIONS.filter(a => !types.size || a.on === "both" ? [...types].every(t => t === "message" || t === "finding") : types.has(a.on));
  const channels = Object.entries(data?.counts?.channel || {});
  const refused = Object.entries(plan?.result?.refused || {});
  return <section className="adm29-panel mdesk" aria-label="חומר המחקר" data-material-desk="true">
    <div className="adm29-panel-head"><h3>חומר המחקר</h3>{data ? <span className="adm29-note">{fmt(data.total)} פריטים בתצוגה הזו</span> : null}</div>
    {busy ? <Working label={busy} /> : null}
    {failed ? <p className="adm29-warn" role="alert">{failed} <button type="button" className="adm29-inline" onClick={() => load()}>לנסות שוב</button></p> : null}

    <nav className="mdesk-views" aria-label="תצוגות">{VIEWS.map(v => <button key={v.id} type="button" className="r29-chip" aria-pressed={view === v.id} onClick={() => { setView(v.id); setFilter(v.filter); }}>{v.label}</button>)}</nav>

    <div className="mdesk-filters">
      <label className="mdesk-field mdesk-search"><span>טקסט</span><input className="r29-input" type="search" value={filter.q || ""} onChange={e => change({ q: e.target.value })} placeholder="מילה או ביטוי" /></label>
      <label className="mdesk-field mdesk-number"><span>מספר</span><input className="r29-input" inputMode="numeric" value={filter.number || ""} onChange={e => change({ number: e.target.value.replace(/\D/g, "").slice(0, 9) })} placeholder="1237" dir="ltr" /></label>
      <details className="mdesk-more"><summary className="r29-btn is-quiet">סינון נוסף</summary><div className="mdesk-more-body">
        <Pick label="סוג" value={filter.type} options={Object.entries(TYPES)} onChange={type => change({ type })} />
        <Pick label="מקור" value={filter.channel} options={(channels.length ? channels.map(([c, n]) => [c, `${CHANNELS[c] || c} (${fmt(n)})`]) : Object.entries(CHANNELS))} onChange={channel => change({ channel })} />
        <Pick label="חוקר" value={filter.who} options={Object.entries(data?.counts?.who || {}).filter(([w]) => w !== "-").map(([w, n]) => [w, `${w} (${fmt(n)})`])} onChange={who => change({ who })} />
        <Pick label="שלב" value={filter.state} options={Object.entries(STATES)} onChange={state => change({ state })} />
        <Pick label="גישה" value={filter.access} options={Object.entries(ACCESS)} onChange={access => change({ access })} />
        <Pick label="חישוב" value={filter.calc} options={[["true", "עבר חישוב"], ["false", "ללא חישוב"]]} onChange={calc => change({ calc })} />
      </div></details>
    </div>

    {receipt ? <p className="mdesk-receipt" role="status">{receipt.undone ? <>הפעולה בוטלה. {fmt(receipt.done)} פריטים חזרו למצבם{receipt.left ? `, ו־${fmt(receipt.left)} לא שונו כי טופלו אחר כך` : ""}.</> : <>{receipt.label}: בוצע על {fmt(receipt.done)} פריטים. <button type="button" className="adm29-inline" onClick={undo}>לבטל את הפעולה</button></>}</p> : null}

    <ul className="mdesk-list">{items.map(row => {
      const long = row.text?.length > 180, full = open.has(row.id);
      return <li key={row.id} data-picked={picked.has(row.id)} data-access={row.access}>
        <label className="mdesk-check"><input type="checkbox" checked={picked.has(row.id)} onChange={() => toggle(row.id)} aria-label={`בחירה: ${(row.text || "פריט").slice(0, 60)}`} /></label>
        <div className="mdesk-body">
          <p className="mdesk-text">{long && !full ? `${row.text.slice(0, 180)}…` : row.text || "ללא טקסט"}{long ? <> <button type="button" className="adm29-inline" onClick={() => setOpen(c => { const n = new Set(c); if (full) n.delete(row.id); else n.add(row.id); return n; })}>{full ? "לקצר" : "להמשך"}</button></> : null}</p>
          <p className="mdesk-meta"><b data-state={row.state}>{STATES[row.state] || row.state}</b><span data-access={row.access}>{row.access === "private" ? `פרטי: ${REASONS[row.reason] || "ללא סיבה"}` : ACCESS[row.access]}</span>
            {row.type === "finding" ? <span>{row.calc ? "עבר חישוב" : "ללא חישוב"}</span> : null}{row.tree ? <span>בעץ</span> : null}{row.media && row.type === "message" ? <span>עם תמונה</span> : null}
            <span>{CHANNELS[row.channel] || row.channel}{UNDECIDED_GROUPS.has(row.channel) ? ", טרם הוחלט" : ""}</span>{row.who ? <span>{row.who}</span> : null}<span>{day(row.at)}</span>{(row.topics || []).map(t => <span key={t.slug}>{t.title}</span>)}</p>
        </div>
        {row.value != null ? <span className="r29-coin mdesk-coin"><b dir="ltr">{row.value}</b></span> : null}
      </li>;
    })}</ul>
    {data && !items.length && !busy ? <p className="adm29-note">אין חומר שמתאים לסינון הזה.</p> : null}
    {data?.next ? <button type="button" className="r29-btn is-quiet mdesk-next" onClick={() => load(data.next)} disabled={!!busy}>להציג עוד</button> : null}

    <div className="mdesk-bar" data-open={picked.size > 0 || undefined}>
      {plan ? <div className="mdesk-plan" role="group" aria-label="לפני ביצוע">
        <p><strong>{plan.action.label}</strong>{plan.args.topic ? `: ${topics.find(t => t.slug === plan.args.topic)?.title || ""}` : plan.args.reason ? `: ${REASONS[plan.args.reason]}` : ""}. יתבצע על {fmt(plan.result.done)} מתוך {fmt(plan.result.rows)}.</p>
        {refused.length ? <p className="adm29-note">לא ישתנו: {refused.map(([why, n]) => `${fmt(n)} ${REFUSALS[why] || why}`).join(", ")}.</p> : null}
        <div className="r29-btn-group"><button type="button" className="r29-btn is-gold" onClick={confirm} disabled={!!busy || !plan.result.done}>לבצע</button><button type="button" className="r29-btn is-quiet" onClick={() => setPlan(null)}>לא עכשיו</button></div>
      </div> : asking ? <div className="mdesk-plan">
        <Pick label={asking.ask === "topic" ? "לאיזה טופיק?" : "למה זה פרטי?"} value="" options={asking.ask === "topic" ? topics.map(t => [t.slug, t.title]) : Object.entries(REASONS)} onChange={v => v && ask(asking, { [asking.ask]: v })} />
        <button type="button" className="r29-btn is-quiet" onClick={() => setAsking(null)}>חזרה</button>
      </div> : <>
        <div className="mdesk-count"><strong>{picked.size ? `נבחרו ${fmt(picked.size)}` : "לא נבחר דבר"}</strong>
          {data?.total > picked.size && picked.size < 500 ? <button type="button" className="adm29-inline" onClick={pickAll}>{data.total > 500 ? "לבחור את 500 הראשונים" : `לבחור את כל ${fmt(data.total)}`}</button> : null}
          {picked.size ? <button type="button" className="adm29-inline" onClick={() => setPicked(new Set())}>לנקות</button> : null}</div>
        {picked.size ? <div className="mdesk-actions">{actions.map(a => <button key={a.id} type="button" className="r29-chip" title={a.note} disabled={!!busy} onClick={() => a.ask ? setAsking(a) : ask(a, a.args)}>{a.label}</button>)}</div> : null}
      </>}
    </div>
  </section>;
}
