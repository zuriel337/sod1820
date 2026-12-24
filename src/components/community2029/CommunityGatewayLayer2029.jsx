// Royal Community gateway layer — PREVIEW ONLY (COMMUNITY_GATEWAY_337_20261224).
// The five-question ladder and the filters, over the gateway view-model. Reads nothing live and writes nothing. Numbers are plain links
// (/number/N, text = the number) so the site's one number window opens them through the existing mechanism.
import React, { createContext, useContext, useMemo } from "react";
import { Link } from "react-router-dom";
import { GATEWAY_STAGES, PROMOTION_DESTINATIONS, RESEARCH_STATE_FILTERS, gatewayChoices, promotionOptions, researchState, treeMark } from "../../lib/community/communityGateway2029.js";
import "./communityGateway2029.css";

export const GatewayViewer = createContext({});
export const NO_FILTERS = Object.freeze({ researcher: "", number: "", source: "", from: "", to: "", state: "all" });
const STATE_WORDS = Object.freeze({ none: "טרם נקלט", intake: "נקלט", calc: "חישוב אומת", research: "אושר מחקרית", tree: "שולב בעץ", promo: "אושר לפרסום" });

// Under a voice in the three alternatives: one quiet line — how far it got, where it sits in the tree, and (owner only) the protected queue and the
// promotion destinations. Promotion chips are inert markers of the owner's separate choices; nothing here promotes, sends or writes.
export function GatewayStrip({ item }) {
  const viewer = useContext(GatewayViewer);
  if (!item?.stages) return null;
  const tree = treeMark(item), state = researchState(item), promo = viewer.admin ? promotionOptions(item, viewer) : null;
  return <div className="cg-line" data-state={state}>
    <span className="cg-state">{STATE_WORDS[state]}</span>
    {item.queue && viewer.admin && <span className="r29-badge is-pinned cg-queue">תור קליטה מוגן · לא נחשף לציבור</span>}
    {tree && <><span className="r29-badge is-pinned">שולב בעץ</span><Link to={tree.href}>המיקום המדויק: {tree.place}</Link></>}
    {item.stages.promo.state === "done" && <span className="r29-badge">הובלט באישור נפרד: {(item.stages.promo.destinations || []).map(d => PROMOTION_DESTINATIONS.find(p => p.id === d)?.label || d).join(" · ")}</span>}
    {item.openQuestions.length > 0 && viewer.admin && <ul className="cg-open" aria-label="שאלות פתוחות">{item.openQuestions.map(q => <li key={q}>{q}</li>)}</ul>}
    {promo && tree && <span className="cg-promo" role="group" aria-label="קידום באישור נפרד לכל יעד (בחירת בעל האתר, לא מופעל בתצוגה)">
      {promo.map(o => <span key={o.id} className="r29-chip cg-dest" aria-disabled="true" data-allowed={o.allowed || undefined} title={o.allowed ? o.reader : o.blockers.join(" · ") || "כבר הובלט"}>{o.label}</span>)}
    </span>}
  </div>;
}

// The five stages as a quiet row of five lights: a legend and a filter. No counts: the preview's items are labelled examples, and a count of them would read as a statistic.
function Ladder({ active, onPick }) {
  return <ol className="cg-gate" aria-label="חמשת השלבים של ממצא חדש">
    {GATEWAY_STAGES.map((s, i) => <li key={s.id}>
      <button type="button" className="cg-node" aria-pressed={active === s.id} onClick={() => onPick(active === s.id ? "all" : s.id)} data-stage={s.id} title={s.asks}>
        <span className="r29-medal cg-medal" aria-hidden="true">{i + 1}</span><span className="cg-label">{s.label}</span><small className="cg-asks">{s.asks}</small>
      </button>
    </li>)}
  </ol>;
}

export function GatewayHeader({ all, filters, onFilters }) {
  const choices = useMemo(() => gatewayChoices(all), [all]);
  const set = patch => onFilters({ ...filters, ...patch });
  const dirty = Object.entries(filters).some(([k, v]) => v && !(k === "state" && v === "all"));
  return <section className="cg" aria-label="שער הממצאים של קהילת הרמז" data-gateway-preview>
    <header className="cg-head">
      <h2 className="cg-title">שער הממצאים</h2>
      <p className="cg-lead">כל ממצא חדש, מכל מקור, נכנס דרך הקהילה: חמש שאלות נפרדות, חמש ראיות נפרדות. השלמת שלב אינה פותחת את הבא.</p>
    </header>
    <Ladder active={filters.state} onPick={state => set({ state })} />
    <div className="cg-filters" role="group" aria-label="סינון הממצאים">
      <label>חוקר<select className="r29-input" value={filters.researcher} onChange={e => set({ researcher: e.target.value })}><option value="">כולם</option>{choices.researchers.map(r => <option key={r}>{r}</option>)}</select></label>
      <label>מספר<input className="r29-input" inputMode="numeric" list="cg-numbers" value={filters.number} onChange={e => set({ number: e.target.value })} placeholder="הקלידו מספר" /><datalist id="cg-numbers">{choices.numbers.map(n => <option key={n} value={n} />)}</datalist></label>
      <label>מקור<select className="r29-input" value={filters.source} onChange={e => set({ source: e.target.value })}><option value="">כל המקורות</option>{choices.sources.map(s => <option key={s}>{s}</option>)}</select></label>
      <label title="לפי מועד הקליטה; בלעדיו, תאריך הגילוי">מתאריך<input className="r29-input" type="date" value={filters.from} onChange={e => set({ from: e.target.value })} /></label>
      <label title="לפי מועד הקליטה; בלעדיו, תאריך הגילוי">עד תאריך<input className="r29-input" type="date" value={filters.to} onChange={e => set({ to: e.target.value })} /></label>
      <label>מצב מחקרי<select className="r29-input" value={filters.state} onChange={e => set({ state: e.target.value })}>{RESEARCH_STATE_FILTERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      {dirty && <button type="button" className="cg-clear" onClick={() => onFilters(NO_FILTERS)}>נקה סינון</button>}
    </div>
  </section>;
}
