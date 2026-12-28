// The board of /stats (ZURIEL 337, 25.12.2026): the royal gauges in their full size, one after another. The same facts, floors and drawings as every room; nothing new is counted here.
// First what people search in the calculators and in the cipher, then what they research, then how far the findings went. ZURIEL 28.12.2026: the research groups stand second, right after the pulse of reality; the talk of the site is one line at the end.
import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import RoyalGauge2029 from "./RoyalGauges2029.jsx";
import { useGaugeFacts } from "./useGaugeFacts2029.js";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { AwakeRows } from "./Awake2029.jsx";
import NumberNews337 from "../palacePulse337/NumberNews337.jsx";
import { SearchWall337 } from "./SearchWall337.jsx";
import { sourceOf } from "../../lib/community/communityRoyalSources2029.js";
import { gaugeNote, gaugeSentence, he } from "./gaugeModels2029.js";
import { evaluateS4Capability } from "../../lib/spatial/gpuCapability.js";
import { isAnon, onAnonChange } from "../../lib/privacy.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";
import "./royalGauges2029.css";
import "./statsBoard2029.css";

/** A drawing that already writes every one of its figures says the sentence only to a screen reader. */
const DRAWN = new Set(["searches", "trends", "stages", "states"]);
const Pillars = lazy(() => import("./StagesHall3D2029.jsx"));

/** One gauge in its full size. Its place is kept from the first frame; the drawing itself comes when a reader is near it, so its one movement is seen. */
function Gauge({ form, facts, high, note = true, title = null }) {
  const ref = useRef(null), [near, setNear] = useState(false);
  useEffect(() => {
    if (!window.IntersectionObserver) { setNear(true); return undefined; }
    const watch = new IntersectionObserver(list => { if (list.some(e => e.isIntersecting)) { watch.disconnect(); setNear(true); } }, { rootMargin: "0px" });
    watch.observe(ref.current); return () => watch.disconnect();
  }, []);
  return <figure ref={ref} className="sb337-gauge" data-gauge={form}>
    {title ? <h3>{title}</h3> : null}
    <span className="sb337-draw" style={{ "--high": `${high}px` }}>{near ? <RoyalGauge2029 form={form} facts={facts} /> : null}</span>
    <figcaption>{DRAWN.has(form) ? <span className="sr-only">{gaugeSentence(form, facts)}</span> : <b>{gaugeSentence(form, facts)}</b>}{note ? <span>{gaugeNote(form, facts)}</span> : null}</figcaption>
  </figure>;
}
/** A band whose answer is still on its way: its name and its full place, so nothing below it moves when it lands. */
const Waiting = ({ band, title }) => <section className="sb337-band is-waiting" data-waiting={band}><h2>{title}</h2><CanonicalProgress compact title="קורא נתונים" phase={title} /></section>;
const FOUND = "מהקליטה ועד הפרסום", RHYTHM = "הצ׳אט של האתר";
const Doors = ({ children }) => <p className="sb337-doors">{children}</p>;

function Asked({ trends }) {
  return [["מספרים", trends.numbers], ["ביטויים", trends.phrases]].filter(([, list]) => list.length).map(([name, list]) => <ol key={name} className="rg29-pick sb337-asked" aria-label={`${name} שנחקרים עכשיו`}>{list.slice(0, 15).map(x => <li key={x.phrase || x.n}>
    <Link to={x.phrase ? numberExpressionFocusHref(x.value, { expression: x.phrase }) : `/number/${x.n}`}>{x.phrase ? <span>{x.phrase}</span> : null}<bdi>{he(x.phrase ? x.value : x.n)}</bdi>{x.turn ? <i data-turn={x.turn} role="img" aria-label={x.turn > 0 ? "בעלייה" : "בירידה"} /> : null}</Link></li>)}</ol>);
}

/** The two open groups, each with its week and the week before it. */
const Voices = ({ groups }) => <ul className="sb337-voices">{groups.list.map(g => <li key={g.id}>
  <span>{sourceOf(g.id).label}</span><bdi>{he(g.now)}</bdi><small>הודעות השבוע, בשבוע שלפניו {he(g.before)}</small></li>)}</ul>;

export default function StatsBoard2029({ readers, onState = null }) {
  const { facts, waiting } = useGaugeFacts("stats", { readers, open: true }), [hidden, setHidden] = useState(isAnon), [hall, setHall] = useState(false);
  useEffect(() => onAnonChange(setHidden), []);
  const f = facts, any = Boolean(f && (f.awake || f.searches || f.trends || f.findings || f.groups || f.days || waiting.length));
  useEffect(() => { if (f) onState?.(any ? "ready" : "none"); }, [f, any, onState]);
  if (!any) return null;
  const three = Boolean(f.findings) && evaluateS4Capability().ok, stages = <RoyalGauge2029 form="stages" facts={f} />;
  return <div className="rg29 sb337">
    {f.awake ? <section className="sb337-band is-lead" aria-labelledby="sb337-awake">
      <h2 id="sb337-awake">דופק המציאות<small>המספרים שחוזרים עכשיו באירועים ובתיעודים</small></h2>
      <AwakeRows awake={f.awake} />
      <Doors><Link to="/reality">לזרם המציאות</Link><Link to="/world">לעולם ולעץ</Link></Doors>
    </section> : null}
    {f.groups ? <section className="sb337-band is-three" id="groups" aria-labelledby="sb337-groups">
      <h2 id="sb337-groups">קהילת המחקר<small>מה נכתב בקבוצות המחקר הפתוחות</small></h2>
      <Voices groups={f.groups} />
      {f.groups.clock ? <Gauge form="clock" facts={f.groups} high={300} /> : null}
      {f.groups.week ? <Gauge form="week" facts={f.groups} high={270} /> : null}
      <Gauge form="pulse" facts={f.groups} high={210} />
      <Doors><Link to="/community">לקהילת המחקר</Link></Doors>
    </section> : null}
    {f.awake?.research.length ? <section className="sb337-band" aria-labelledby="sb337-research">
      <h2 id="sb337-research">דופק המחקר<small>המספרים שחוזרים בממצאים, בצפנים ובגימטריות מאומתות</small></h2>
      <AwakeRows awake={f.awake} layer="research" first={4} />
    </section> : null}
    {f.awake?.joined.length ? <section className="sb337-band" aria-labelledby="sb337-joined">
      <h2 id="sb337-joined">מציאות ומחקר יחד<small>מספרים שאירוע ומחקר נפגשים בהם</small></h2>
      <AwakeRows awake={f.awake} layer="joined" first={4} />
    </section> : null}
    <section className="sb337-band" aria-labelledby="sb337-news">
      <h2 id="sb337-news">חידוש מספרי מאומת<small>גימטריות מההודעות הציבוריות שהמנוע אימת, ועוד אינן ממצא</small></h2>
      <NumberNews337 />
    </section>
    {f.wall ? <section className="sb337-band" id="wall" aria-labelledby="sb337-wall">
      <h2 id="sb337-wall">קיר החיפושים החיים<small>מה מחפשים עכשיו בארמון</small></h2>
      <SearchWall337 wall={f.wall} />
      {hidden ? <p className="sb337-private" role="status">מחקר פרטי פעיל. מה שמחפשים עכשיו אינו עולה לקיר.</p> : null}
    </section> : null}
    {f.searches ? <section className="sb337-band" aria-labelledby="sb337-search">
      <h2 id="sb337-search">כמה מחפשים בארמון<small>כמות בלבד, בלי תוכן החיפוש</small></h2>
      <Gauge form="searches" facts={f} high={330} />
      <div className="sb337-side">
        {f.people ? <Gauge form="people" facts={f} high={250} /> : null}
        {f.total ? <Gauge form="total" facts={f} high={250} /> : null}
      </div>
      <Doors><Link to="/gematria">למחשבון</Link><Link to="/code">לצופן התנ״כי</Link></Doors>
      {hidden ? <p className="sb337-private" role="status">מחקר פרטי פעיל. מה שמחפשים עכשיו אינו נכלל כאן.</p> : null}
    </section> : null}
    {f.trends ? <section className="sb337-band" aria-labelledby="sb337-asked">
      <h2 id="sb337-asked">הנחקרים ביותר<small>פופולריות: מה חיפשו הרבה, לא מה שהתעורר במציאות</small></h2>
      <Gauge form="trends" facts={f} high={250} />
      <Asked trends={f.trends} />
    </section> : null}
    {f.findings ? <section className="sb337-band" aria-labelledby="sb337-found">
      <h2 id="sb337-found">{FOUND}</h2>
      {hall && three ? <figure className="sb337-gauge is-wide"><Suspense fallback={stages}><Pillars facts={f} fallback={stages} /></Suspense><figcaption><b>{gaugeSentence("stages", f)}</b><span>{gaugeNote("stages", f)}</span></figcaption></figure> : <Gauge form="stages" facts={f} high={280} />}
      <Gauge form="states" facts={f} high={120} title="מצב האישור" />
      <Doors>{three ? <button type="button" aria-pressed={hall} onClick={() => setHall(v => !v)}>{hall ? "חזרה לציור" : "העמודים בתלת־ממד"}</button> : null}<Link to="/world">לעץ המחקר</Link></Doors>
    </section> : waiting.includes("findings") ? <Waiting band="findings" title={FOUND} /> : null}
    {f.days ? <section className="sb337-band" data-quiet aria-labelledby="sb337-rhythm">
      <h2 id="sb337-rhythm">{RHYTHM}<small>{he(f.days.slice(-7).reduce((n, d) => n + d.n, 0))} הודעות ב־7 ימים</small></h2>
    </section> : waiting.includes("rhythm") ? <Waiting band="rhythm" title={RHYTHM} /> : null}
  </div>;
}
