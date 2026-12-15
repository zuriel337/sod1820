import { fullContentCardDateLabel } from "../../lib/research/contentCardDate2029.js";
// Home shares the exact admitted objects and the frame's only rotating ticker.
import React, { useContext, useState } from "react";
import { Link } from "react-router-dom";
import DiscoveryTicker2029, { openUpdatesForm } from "./DiscoveryTicker2029.jsx";
import DiscoveryAxis2029 from "./DiscoveryAxis2029.jsx";
import { DISCOVERY_POST, DISCOVERY_UNIT, DISCOVERY_SCENES } from "./discoveryScenes2029.js";
import { publicPostUnitHref } from "../../lib/publicPostUrls.js";
import { SystemFeedContext2029 } from "./systemFeedContext2029.js";
import { GemExpression2029, GemValue2029 } from "./GemOperand2029.jsx";

// Royal Majesty A+, MagicPath 483210168172158976. Decorative geometry only.
function Crown() {
  return <svg width="57" height="37" viewBox="0 0 64 40" fill="none" aria-hidden="true"><path d="M7 11 20 22 32 5 44 22 57 11 50 32H14Z" stroke="currentColor" strokeWidth="1.5" /><path d="M15 35h34M20 22v9M44 22v9M32 5v25" stroke="currentColor" strokeOpacity=".6" />{[[7, 11], [32, 5], [57, 11]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.4" fill="currentColor" />)}</svg>;
}
function Art({ n }) {
  return <div className="dt29-art"><svg viewBox="0 0 400 250" className="dt29-orbit" aria-hidden="true"><defs><radialGradient id="mjGlow"><stop stopColor="#ead28b" stopOpacity=".23" /><stop offset="1" stopColor="#d4af37" stopOpacity="0" /></radialGradient><linearGradient id="mjGold"><stop stopColor="#7d5726" /><stop offset=".48" stopColor="#f9e3a0" /><stop offset="1" stopColor="#9a713a" /></linearGradient><linearGradient id="mjFloor" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#122b49" /><stop offset="1" stopColor="#07101d" /></linearGradient></defs><path d="M0 155H400V250H0Z" fill="url(#mjFloor)" /><circle cx="200" cy="111" r="145" fill="url(#mjGlow)" />{[60, 72, 96, 111].map((r, i) => <circle key={r} cx="200" cy="111" r={r} fill="none" stroke="url(#mjGold)" strokeWidth={i === 1 ? 1.4 : .55} strokeOpacity={i === 1 ? .95 : .45} />)}{Array.from({
        length: 32
      }, (_, i) => {
        const a = i * Math.PI / 16;
        return <line key={i} x1={200 + 98 * Math.cos(a)} y1={111 + 98 * Math.sin(a)} x2={200 + 107 * Math.cos(a)} y2={111 + 107 * Math.sin(a)} stroke="#d4af37" strokeOpacity=".5" />;
      })}<ellipse cx="200" cy="111" rx="182" ry="57" transform="rotate(-16 200 111)" fill="none" stroke="#7baabf" strokeOpacity=".36" /><ellipse cx="200" cy="111" rx="182" ry="57" transform="rotate(16 200 111)" fill="none" stroke="#d4af37" strokeOpacity=".33" /><path d="M12 17H60M12 17V49M388 17H340M388 17V49M12 230H60M12 230V198M388 230H340M388 230V198" stroke="url(#mjGold)" strokeOpacity=".75" strokeWidth="1.1" />{[0, 1, 2, 3].map(i => <ellipse key={i} cx="200" cy={203 + i * 7} rx={72 + i * 31} ry="9" fill="none" stroke="#d4af37" strokeOpacity={.34 - i * .07} />)}<path d="M0 155H400" stroke="#d4af37" strokeOpacity=".5" /><path d="M0 111H31L44 99 56 129 68 85 82 137 94 111H128M272 111H306L318 85 332 137 344 99 356 129 369 111H400" stroke="url(#mjGold)" strokeWidth="1.2" fill="none" strokeOpacity=".8" /><circle cx="128" cy="111" r="3" fill="#f5df9e" /><circle cx="272" cy="111" r="3" fill="#f5df9e" /></svg><div className="dt29-number" style={{"--digits":String(n).length}}><GemValue2029 value={n} /></div></div>;
}

function Reading({ word }) {
  return <span className="dt29-reading"><GemExpression2029 phrase={word.text} value={word.value} method={word.method} />
    {" = "}<GemValue2029 value={word.value} phrase={word.text} method={word.method} />
    {word.method !== "רגיל" && <small> · {word.method}</small>}</span>;
}

function Family({ story, en }) {
  return <>
    <div className="dt29-gems"><small>{en ? "Standard gematria" : "גימטריה רגילה"}</small>
      {/* Quoted from the admitted family item. fn_method_value('רגיל', phrase), 14 Dec 2026. */}
      {["זוג","בבואה","אדוה","עץ"].map(text => <Reading key={text} word={{text, value:text === "עץ" ? 160 : 16, method:"רגיל"}} />)}
    </div>
    <section className="dt29-meeting" aria-label="סרביה">
      <h4>{en ? "Serbia · One event, two readings" : "סרביה · אירוע אחד, שתי קריאות"}</h4>
      <p>{en ? "On December 12, explosions struck a factory in Barič, Serbia." : "ב־12 בדצמבר אירעו פיצוצים במפעל בבאריץ׳ שבסרביה."}</p>
      <div className="dt29-branches">
        <div><small>{en ? "Initial report" : "דיווח ראשוני"}</small><b><GemValue2029 value={1600}>1,600</GemValue2029> {en ? "injured" : "פצועים"}</b>
          <span>{en ? "The count was later revised" : "המניין עודכן בהמשך"}{story ? <> {en ? "to over " : "ליותר מ־"}<GemValue2029 value={1700}>1,700</GemValue2029> {en ? "according to Reuters" : "לפי רויטרס"}</> : null}.</span></div>
        {story && <div><small>{en ? "Interpretation · Alon Levi" : "פרשנות · אלון לוי"}</small><b>סָרָבִים · סֶרְבִּים</b>
          <span>״כי סָרָבִים וסלונים אותך״<br/>{en ? "Ezekiel 2:6" : "יחזקאל ב׳, ו׳"}</span></div>}
      </div>
      {story && <Link className="dt29-story" to={story}>{en ? "Watch Alon Levi’s video →" : "▷ מה קורה הבורא · לסרטון של אלון לוי ←"}</Link>}
    </section>
  </>;
}


export default function DiscoverySection2029() {
  const feed = useContext(SystemFeedContext2029);
  const en = feed?.english;
  const [selected, select] = useState(null);
  const rows = (feed?.discoveryRows || []).filter(row => row.mediaHref || row.code);
  const post = id => feed?.siteUpdateSources?.datedPosts?.find(row =>
    row.sourceRef === "posts:" + id && row.publicState === "published_source_representation"
    && row.postHref && Date.parse(row.sourcePublishedAt) <= Date.now());
  const election = post(5107);
  const flight = post(5112);
  const focus = rows.find(r => r.id === selected) || rows.find(r => r.family) || rows[0];
  // A standalone section without a Frame keeps the original single carousel.
  if (!feed) return <><DiscoveryAxis2029 /><DiscoveryTicker2029 /></>;
  return <div className="dt29-majesty" lang={en ? "en" : "he"} dir={en ? "ltr" : "rtl"}>
    <div className="dt29-crest"><Crown /></div>
    <p className="dt29-intro">{en ? "The Creator speaks through time" : "הבורא מדבר דרך הזמן"}</p>
    <a className="dt29-story" href="#home-newsletter" onClick={openUpdatesForm}>{en ? "Sign up for updates. Lots of surprises ahead!" : "הירשמו לעדכונים, הרבה הפתעות בדרך!"}</a>
    <div className="dt29-time">
      {election && <article><small>{en ? "Two years in one verse · Yaniv Levi" : "שתי שנים בפסוק אחד · יניב לוי"}</small>
        <h3>{en ? "The Hebrew and Gregorian years" : "השנה העברית והשנה הלועזית"}</h3>
        {en && <p>“You shall spread out to the right and to the left” · Letter names</p>}
        <Reading word={{text:"ימין ושמאול תפרצי",value:2026,method:"מילוי"}} />
        {en && <p>“Break through in 5787” · Square, adding the prefixes of each Hebrew word</p>}
        <Reading word={{text:"תפרצי בתשפז",value:5787,method:"ריבוע"}} />
        <Link to={publicPostUnitHref(election.postHref, DISCOVERY_UNIT)}>{en ? "Isaiah 54:3 · Read the discovery →" : "לגילוי בישעיהו נ״ד, ג׳ ←"}</Link>
      </article>}
      {flight && <article><small>{en ? "A hint in the year · Flight 1073" : "רמז באותיות השנה · טיסה 1073"}</small>
        <h3><bdi>FZ</bdi> ← פ״ז ← תשפ״ז</h3>
        <p>{en ? "The post reads FZ as Pe and Zayin, the last two letters of the Hebrew year 5787." : "בקריאה המוצעת בפוסט, אותיות הטיסה רומזות לפ״ז, שתי האותיות האחרונות של שנת תשפ״ז."}</p>
        <Link to={flight.postHref}>{en ? "Read about the flight →" : "לקריאה בפוסט הטיסה ←"}</Link>
      </article>}
    </div>
    {election && <div className="dt29-history">
      <DiscoveryAxis2029 />
      <details><summary>{en ? "Yaniv Levi’s gematria · " : "גילויי הגימטריה של יניב לוי · "}<GemValue2029 value={776} /> ו־<GemValue2029 value={1335} /></summary>
        {DISCOVERY_SCENES.map(scene => <div key={scene.id}>
          {scene.words.map(word => <Reading key={word.text} word={word} />)}
          {scene.join && <p>{scene.join.lead} {scene.join.words.map(word => <Reading key={word.text} word={word} />)}</p>}
          {scene.hint && <p>{scene.hint}</p>}
          <Link to={publicPostUnitHref(DISCOVERY_POST, scene.station)}>{en ? "View in post →" : "לתחנה בפוסט ←"}</Link>
        </div>)}
      </details>
    </div>}
    <h2 className="dt29-reality">{en ? "Reality Stream" : "זרם המציאות"}</h2>
    <div className="dt29-crest"><Crown /></div>
    <p className="dt29-intro">{en ? "The Creator speaks through reality" : "הבורא מדבר דרך המציאות"}</p>
    {focus ? <div className="dt29-grid">
      <article className="dt29-feature" id="discovery-focus" aria-live="polite">
        <div className="dt29-date"><span>✧ {en ? (focus.code ? "Reality Code" : focus.family ? "Number family" : "Discovery") : focus.code ? "קוד המציאות" : focus.family ? "משפחת המספרים" : "מוקד הגילוי"}</span>
          <time dateTime={focus.at}>{fullContentCardDateLabel(focus.at)}</time></div>
        {focus.mediaHref ? <Link to={focus.href} className="dt29-photo">
          <img src={focus.mediaHref} alt={focus.headline} decoding="async" loading="lazy" />
        </Link> : focus.value ? <Art n={focus.value} /> : null}
        <div className="dt29-copy">
          <h3>{focus.family ? (en ? "The pair and its reflection" : "סוד הזוג והבבואה") : focus.headline}</h3>
          <div className="dt29-family" dir="ltr">{focus.numbers.map(n => <GemValue2029 key={n} value={n} />)}</div>
          {focus.family && <Family en={en} story={focus.story} />}
          <Link to={focus.href} className="dt29-open">{en ? "Open the original source →" : focus.family ? "לכל אירועי המשפחה במקור ←" : "לגילוי במקור ←"}</Link>
        </div>
      </article>
      <section className="dt29-list" aria-label="רמזים ותצפיות">
        <h3>{en ? "Hints and observations " : "רמזים ותצפיות "}<small>{rows.length}</small></h3>
        <ol>{rows.map(row => <li key={row.id} data-current={row === focus}>
          {row.value ? <GemValue2029 value={row.value} className="dt29-seal" /> : <span aria-hidden="true">✧</span>}
          <div><Link to={row.href}>{row.family ? (en ? "Number family · The pair and its reflection" : "משפחת המספרים · סוד הזוג והבבואה") : row.headline}</Link>
            <small>{row.code ? "קוד המציאות · " : ""}{fullContentCardDateLabel(row.at)}</small></div>
          <button type="button" aria-label={"הצגה במוקד · " + row.headline} aria-controls="discovery-focus" aria-pressed={row === focus}
            onClick={() => { select(row.id); document.getElementById("discovery-focus")?.scrollIntoView({block:"start"}); }}>←</button>
        </li>)}</ol>
      </section>
    </div> : feed.loading || feed.siteUpdateSources?.loading ? <p role="status">{en ? "Loading discoveries…" : "טוען את הגילויים…"}</p> : null}
  </div>;
}
