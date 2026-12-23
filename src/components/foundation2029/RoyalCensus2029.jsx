// OWNER PREVIEW ONLY · the census of every part that was designed (ZURIEL 337, 23.12.2026): what exists today, what was already built instead, and a recommendation.
// The words are docs/reviews/royal-foundation-library-337-20261223/census.json. A part of today is drawn by its REAL component where it can stand alone (`live`).
// Pictures and links of the sessions' private design pages come only with the private copy (virtual:library-private) and are never in the repository.
import React, { useEffect, useMemo, useRef, useState } from "react";
import CENSUS from "../../../docs/reviews/royal-foundation-library-337-20261223/census.json";
import { PART_MEDIA } from "virtual:library-private";
import Picture from "./LibraryPicture.jsx";

const GROUPS = [["gematria", "המחשות גימטריה"], ["gems", "סמלים ומדליונים"], ["calc", "מחשבון"], ["trees", "עצים וגרפים"], ["meters", "מדים ותרשימים"], ["journeys", "מסעות ומעברים"], ["research", "מחקר"], ["books", "ספרים והדרכה"], ["people", "חלונות וקהילה"]];
const VERDICT = { upgrade: "לשדרג", "owner-choice": "לבחירתך", keep: "להשאיר", "retire-candidate": "מועמד לפרישה" };
// ZURIEL, 23.12.2026: stones stay designed and kept, and appear nowhere for now. They show only behind one button at the end.
const ASIDE = "בצד כרגע", AT_REST = CENSUS.reduce((sum, item) => sum + item.alts.filter(alt => alt.aside).length, 0);
const seen = (item, aside) => item.alts.map((alt, at) => ({ ...alt, at })).filter(alt => aside || !alt.aside);
const STATE = { built: "בנוי", partial: "בנוי חלקית", idea: "רעיון" };
const KEY = "sod2029:library-choice";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

// One live page of another session, only when asked for. The page keeps its own code and its own access.
function LivePage({ page, name, height, theme }) {
  const box = useRef(null), link = `https://claude.ai/artifact/${page}`;
  useEffect(() => {
    const el = box.current; let gone = false, shown = null;
    const a = Object.assign(document.createElement("a"), { href: link, target: "_blank", rel: "noopener", textContent: `פתיחת "${name}" בלשונית` });
    el.replaceChildren(a);
    (async () => {
      const embed = await globalThis.claude?.use?.("embed").catch(() => null), handle = gone ? null : await embed?.render?.(el, { server: "Artifacts", tool: "render_artifact", input: { slug: link }, editable: false, theme: theme === "dark" ? "dark" : "light" });
      if (gone) handle?.remove?.(); else shown = handle;
    })();
    return () => { gone = true; shown?.remove?.(); el.replaceChildren(); };
  }, [link, name, theme]);
  return <div className="rfl-livepage" ref={box} title={name} style={height ? { height } : undefined} />;
}

function Today({ item, live }) {
  const pics = PART_MEDIA[item.id]?.today || [], views = [...(live ? [["live", "הרכיב עצמו"]] : []), ...pics.map(name => [name, name.startsWith("room-") ? "בחדר" : "מקרוב"])];
  const [view, setView] = useState(null), now = views.find(entry => entry[0] === view) || views[0];
  return <figure className="rfl-side">
    <figcaption><b>היום</b>{views.length > 1 ? <span className="rfl-tabs" role="group" aria-label="איך רואים">{views.map(([id, label]) => <button key={id} type="button" aria-pressed={now[0] === id} onClick={() => setView(id)}>{label}</button>)}</span> : null}</figcaption>
    {!now ? <p className="rfl-empty">{item.where ? "אין צילום. הרכיב נפתח רק עם נתונים או אחרי כניסה." : "אין היום רכיב כזה."}</p>
      : now[0] === "live" ? <div className="rfl-alive">{live()}</div> : <Picture name={now[0]} alt={`${item.name}, כמו שהוא היום`} />}
    {item.what ? <p>{item.what}</p> : null}
  </figure>;
}

function Instead({ item, theme, aside }) {
  const alts = seen(item, aside), [at, setAt] = useState(0), [open, setOpen] = useState(false), alt = alts[at] || alts[0], media = alt ? PART_MEDIA[item.id]?.alts?.[alt.at] || {} : {};
  if (!alt) return <figure className="rfl-side"><figcaption><b>חלופות</b></figcaption><p className="rfl-empty">{item.alts.length ? "החלופות שנבנו שמורות בצד כרגע." : "לא נבנתה חלופה, ואין בה צורך כרגע."}</p></figure>;
  return <><figure className="rfl-side is-new">
    <figcaption><b>חלופות</b><span className="rfl-tabs" role="group" aria-label="חלופות שנבנו">{alts.map((entry, i) => <button key={entry.name} type="button" aria-pressed={entry === alt} onClick={() => { setAt(i); setOpen(false); }}>{entry.name}{entry.aside ? <small>{ASIDE}</small> : null}</button>)}</span></figcaption>
    {media.pic ? <Picture name={media.pic} alt={alt.name} /> : <p className="rfl-empty">{media.page ? "אין תמונה. הדף עצמו נפתח כאן למטה." : "קיים כקוד בענף של הסשן, בלי תמונה."}</p>}
    <p>{alt.good}</p><p className="rfl-measure">{alt.weak}</p>
    <p className="rfl-measure">{[STATE[alt.state], alt.source, alt.by].filter(Boolean).join(" · ")}</p>
    {media.page ? <button type="button" className="r29-btn is-quiet" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? "לסגור את הדף החי" : "לפתוח חי"}</button> : null}
    {open && media.pick ? <p className="rfl-measure">בדף שנפתח בוחרים מהרשימה: {alt.name}.</p> : null}
  </figure>{open && media.page ? <LivePage key={media.page} page={media.page} name={alt.name} height={media.h} theme={theme} /> : null}</>;
}

export default function RoyalCensus2029({ live = {}, theme }) {
  const [group, setGroup] = useState("gematria"), [verdict, setVerdict] = useState(null), [id, setId] = useState(null), [mine, setMine] = useState(load), [said, setSaid] = useState(""), [aside, setAside] = useState(false);
  const all = useMemo(() => CENSUS.filter(entry => aside || entry.aside !== "all"), [aside]);
  const count = useMemo(() => Object.fromEntries(Object.keys(VERDICT).map(key => [key, all.filter(item => item.verdict === key).length])), [all]);
  const list = all.filter(item => verdict ? item.verdict === verdict : item.group === group), item = list.find(entry => entry.id === id) || list[0];
  const choose = value => setMine(old => { const next = { ...old }; if (next[item.id] === value) delete next[item.id]; else next[item.id] = value; try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage is optional */ } return next; });
  const copy = async () => { try { await navigator.clipboard.writeText(CENSUS.filter(entry => mine[entry.id]).map(entry => `${entry.name}: ${mine[entry.id]}`).join("\n")); setSaid("הועתק. אפשר להדביק לי בשיחה."); } catch { setSaid("ההעתקה נחסמה בדפדפן הזה."); } };
  const total = Object.keys(mine).length;
  return <div className="rfl-census">
    <div className="rfl-tabs is-verdicts" role="group" aria-label="לפי המלצה">{Object.entries(VERDICT).map(([key, label]) =>
      <button key={key} type="button" data-verdict={key} aria-pressed={verdict === key} onClick={() => setVerdict(verdict === key ? null : key)}><i aria-hidden="true" />{label} <bdi>{count[key]}</bdi></button>)}</div>
    <div className="rfl-tabs" role="group" aria-label="משפחות">{GROUPS.map(([key, label]) =>
      <button key={key} type="button" aria-pressed={!verdict && group === key} onClick={() => { setVerdict(null); setGroup(key); }}>{label}</button>)}</div>
    <ul className="rfl-names">{list.map(entry => <li key={entry.id}><button type="button" data-verdict={entry.verdict} aria-pressed={item.id === entry.id} onClick={() => setId(entry.id)}><i aria-hidden="true" />{entry.name}{entry.aside === "all" ? <small>{ASIDE}</small> : null}{mine[entry.id] ? <small>נבחר</small> : null}</button></li>)}</ul>
    <article className="rfl-item" key={item.id} data-census={item.id}>
      <header><h3>{item.name}</h3><p className="rfl-measure">{item.room}</p></header>
      {aside && item.aside ? <p className="rfl-aside"><b>{ASIDE}.</b> {item.aside === "all" ? "האבנים שמורות ואינן מופיעות באתר עד שתחליט." : "האבנים שמורות ואינן מופיעות. שאר ההמלצה בתוקף."}</p> : null}
      <p className="rfl-advice" data-verdict={item.verdict}><b><i aria-hidden="true" />{VERDICT[item.verdict]}.</b> {aside ? item.advice : item.now || item.advice}</p>
      <div className="rfl-versus"><Today item={item} live={live[item.id]} /><Instead key={String(aside)} item={item} theme={theme} aside={aside} /></div>
      <div className="rfl-kept">
        {item.abilities.length ? <div><h4>מה הוא יודע היום</h4><ul>{item.abilities.map(text => <li key={text}>{text}</li>)}</ul></div> : null}
        {item.keeps ? <div><h4>מה נשמר בכל מקרה</h4><p>{item.keeps}</p></div> : null}
        {item.said ? <div><h4>מה כבר הוחלט</h4><p>{item.said}</p></div> : null}
      </div>
      <div className="rfl-pick" role="group" aria-label={`הבחירה שלך: ${item.name}`}><span>הבחירה שלך:</span>
        {["להשאיר את של היום", ...seen(item, aside).map(entry => entry.name), "אף אחת מאלה"].map(value => <button key={value} type="button" className="r29-btn is-quiet" aria-pressed={mine[item.id] === value} onClick={() => choose(value)}>{value}</button>)}</div>
    </article>
    <p className="rfl-line is-start"><button type="button" className="r29-btn is-quiet" aria-pressed={aside} onClick={() => setAside(value => !value)}>{aside ? "להסתיר את מה שבצד" : `להציג את מה שבצד (${AT_REST})`}</button></p>
    {total ? <p className="rfl-line is-start" role="status"><span>{total === 1 ? "בחרת רכיב אחד" : `בחרת ${total} רכיבים`}</span><button type="button" className="r29-btn is-primary" onClick={copy}>להעתיק את הבחירות</button><span>{said}</span></p> : null}
  </div>;
}
