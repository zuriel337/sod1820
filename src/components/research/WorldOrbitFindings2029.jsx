import { WorldBranchTrail, worldInteriorHref } from "./WorldBranchTrail2029.jsx";
import React, { useEffect, useState } from "react";
import { GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { ResearchText2029 } from "./ResearchNumbers2029.jsx";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { worldExactSourceHref } from "../../lib/research/worldExactSource2029.js";
import { NUMBER_MATERIAL_LABELS } from "../../lib/research/numberWorldMaterial2029.js";
import { WORLD_LANDING_VIEW } from "../../lib/research/worldLandingNavigation.js";
import { mapWorldHref } from "../../lib/research/mapUnitReading2029.js";
import { readWorldOrbitReading, saveWorldOrbitReading, worldOrbitFindingPoint, worldOrbitReadingLink } from "../../lib/research/worldOrbitReading2029.js";
import ContentCardDate2029 from "./ContentCardDate2029.jsx";
import { RoyalResearchCalculation, RoyalResearchMark } from "./RoyalResearchText2029.jsx";
import NumberMaterialOrbit2029, { useNumberWorldMaterial } from "./NumberMaterialOrbit2029.jsx";
import "../experience2029/royal2029.css";

const NumberItems = React.lazy(() => import("./NumberWorldMaterial2029.jsx")
  .then((module) => ({ default: module.NumberWorldItems2029 })));
const RelatedFindings = React.lazy(() => import("./WorldZviSourceFindings2029.jsx"));

// Editorial captions for existing public findings. The actual findings and
// messages always open in their canonical readers, which read them by ID.
const selections = [
  { id: "c8dc9f5a-8449-4bca-ac0f-21bf631699d7", sourceId: "30ec9595-ad4e-48e9-8121-3227357bdd18",
    batchKey: "TZVI_CORPUS_500_20261120_B01", title: "פסוק בתהילים בגימטריה 677", type: "פסוק", family: "verse", lines: ["דמינו אלהים חסדך בקרב היכלך"],
    citation: "תהילים מ״ח, י׳", explanation: "הפסוק ״דמינו אלהים חסדך בקרב היכלך״ נותן 677.", value: 677, method: "רגיל", date: "2026-10-21T09:23:24.821897Z" },
  { id: "a79afbf4-0b2d-416e-a695-162da2158fbd", sourceId: "95371cd2-d212-4341-afd1-995fecf84e88",
    batchKey: "TZVI_CORPUS_500_20261120_B01", title: "הר הזיתים ומחזוריות", type: "הצלבה", family: "numeric-relation", lines: ["הר הזיתים", "מחזוריות הנהגת הבורא"],
    review: "החישוב השמור לביטוי המלא ״מחזוריות הנהגת הבורא״ הוא 1354 ברגיל. השוויון ל־677 שנטען ברשומה דורש בדיקה.",
    value: 677, date: "2026-10-22T00:37:27.485372Z" },
  { id: "c2eaec59-0a50-4ab6-93ab-6597e4423266", sourceId: "bc0aa8ce-30fc-4a22-b42d-113a456f5e58",
    title: "שתי דרכים להגיע ל־1820", type: "סימטריה חשבונית", family: "symmetry", lines: ["שרית + שרית", "סוד × י-הוה"],
    explanation: "בחישובים השמורים ברגיל, שרית = 910, סוד = 70 וי-הוה = 26. מתקבל 910 + 910 = 70 × 26.",
    value: 1820, date: "2026-10-21T22:27:35.321475Z" },
  { id: "45a4bd7e-95ef-48ef-982c-5c5dffdbd1df", sourceId: "2835b05e-e3c8-4d37-baad-47a495ae1b74",
    title: "שלושה ביטויים בגימטריה 685", type: "השוואת ביטויים", family: "numeric-relation",
    lines: ["את אליה הנביא לפני", "הגיע זמן גאולתכם", "עטרה ליושנה"],
    explanation: "שלושת הביטויים מופיעים בהודעה אחת. לכל אחד נשמר חישוב של 685 בשיטה הרגילה.",
    value: 685, method: "רגיל", date: "2026-08-23T10:34:19Z", dateLabel: "הודעת המקור נקלטה" },
  { id: "def850a5-f5eb-485c-a3c4-45923b16a283", sourceId: "d50965ea-23b4-4fc2-a83e-7c9464d03e9a",
    title: "חיים וחכם בשתי שיטות", type: "השוואת שיטות", family: "calculation", lines: ["חיים", "חכם"],
    explanation: "לשני הביטויים נשמרו אותם ערכים בשתי שיטות. ברגיל 68, במסתתר 32. ההודעה מציגה את הערך 68.",
    value: 68, method: "רגיל", alternate: { value: 32, method: "מסתתר" }, date: "2026-08-17T13:51:14Z", dateLabel: "הודעת המקור נקלטה" },
  { id: "42ee7d01-16be-4469-963c-a7c9a332e678", sourceId: "bce25fc0-934f-4d95-995e-9a0d2b8bff2b",
    title: "כפרת ופרכת", type: "אנגרמה", family: "anagram", lines: ["כפרת", "פרכת"],
    explanation: "אותן ארבע אותיות בשני סדרים. שני הביטויים באותה הודעה, ובשניהם ״ועשית״ משלים לערך 1486.",
    value: 1486, date: "2026-09-01T11:12:41Z", dateLabel: "הודעת המקור נקלטה" },
  { id: "abdf6745-6aeb-4d18-a7c9-022b7c5c8747", sourceId: "2c0abe32-fcfb-4f05-8d0a-d1e5ac84d874",
    title: "אמת ושבעים ואחד", type: "השוואת ביטויים", family: "numeric-relation", lines: ["אמת", "שבעים ואחד"], explanation: "המילה ״אמת״ והביטוי ״שבעים ואחד״ שווים בגימטריה, 441.",
    value: 441, method: "רגיל", date: "2026-10-21T21:53:32.641421Z" },
  { id: "bc6c3827-688f-4e68-82df-d6beb824093a", sourceId: "448c54d8-94fe-4428-9039-c9b2fbfd2725",
    title: "אחות קטנה ואליך ישברו", type: "פיוט ומקרא", family: "numeric-relation", lines: ["אחות קטנה", "אליך ישברו"], explanation: "הפיוט ״אחות קטנה״ והביטוי ״אליך ישברו״ נפגשים בערך 579.",
    value: 579, method: "רגיל", date: "2026-09-19T23:12:29.187274Z" },
];
const treasurySelections = selections.filter((entry) => !entry.review);
function featuredRepresentatives(entries) {
  const messages = new Set(), batches = new Set(), types = new Set();
  return entries.filter(({ sourceId, batchKey, family }) => {
    if (messages.has(sourceId) || (batchKey && batches.has(batchKey)) || types.has(family)) return false;
    messages.add(sourceId);
    if (batchKey) batches.add(batchKey);
    types.add(family);
    return true;
  });
}
const storageKey = "sod29.world.orbitFinding";
const anchorFor = (id) => `world-orbit-finding-${id}`;

function pickFinding() {
  let previous;
  try { previous = sessionStorage.getItem(storageKey); } catch { /* storage is optional */ }
  const pool = treasurySelections.filter((entry) => entry.id !== previous);
  return pool[Math.floor(Math.random() * pool.length)].id;
}

function FindingEvidence({ finding }) {
  return <div className="sod29-treasury-evidence">
    {finding.lines.map((line, i) => <React.Fragment key={line}>
      {i ? <span aria-hidden="true">{finding.family === "anagram" || finding.review ? "⇄" : "="}</span> : null}
      {finding.family === "anagram"
        ? <span className="sod29-treasury-letters" data-world-research-tone="phrase" aria-label={line}>{Array.from(line, (letter, index) => <b key={index} aria-hidden="true">{letter}</b>)}</span>
        : finding.method ? <RoyalResearchCalculation expression={line} method={finding.method} value={finding.value}>{line}</RoyalResearchCalculation>
          : <RoyalResearchMark>{line}</RoyalResearchMark>}
    </React.Fragment>)}
    {finding.method ? <span>= <bdi data-world-research-tone="calculation"><GemValue2029 value={finding.value} /></bdi> · {finding.method}</span> : null}
  </div>;
}

export default function WorldOrbitFindings2029({ children, showFindings, onSearch, searchOpen }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [random] = useState(pickFinding);
  const [lastReading, setLastReading] = useState(readWorldOrbitReading);
  const [postFindings, setPostFindings] = useState(null);
  const [mapEvidence, setMapEvidence] = useState(null);
  const [postRetry, setPostRetry] = useState(0);
  const params = new URLSearchParams(location.search);
  const requested = params.get("orbit");
  const chosen = selections.find((entry) => entry.id === requested) || selections.find((entry) => entry.id === random);
  const pane = params.get("material");
  const kind = Object.hasOwn(NUMBER_MATERIAL_LABELS, pane) ? pane : null;
  const related = pane === "related";
  const posts = pane === "posts";
  const inSeries = params.get("view") === WORLD_LANDING_VIEW.REALITY_MAP;
  const [material, retry] = useNumberWorldMaterial(chosen.value, showFindings && Boolean(kind));
  const paneSearch = (next, orbit = chosen.id) => {
    const search = new URLSearchParams({ orbit });
    if (inSeries) {
      search.set("view", WORLD_LANDING_VIEW.REALITY_MAP);
      const selected = params.get("selected");
      if (selected) search.set("selected", selected);
    }
    if (next) search.set("material", next);
    return search.toString();
  };
  const selectPane = (next) => {
    navigate({ pathname: "/world", search: paneSearch(next) }, { preventScrollReset: true });
  };

  useEffect(() => {
    if (!showFindings) return;
    try { sessionStorage.setItem(storageKey, chosen.id); } catch { /* storage is optional */ }
    if (!location.hash.startsWith("#world-orbit-finding-")) return;
    const card = document.getElementById(location.hash.slice(1));
    card?.scrollIntoView({ block: "center" });
    card?.querySelector("a")?.focus({ preventScroll: true });
  }, [chosen.id, location.hash, showFindings]);

  useEffect(() => {
    if (!showFindings || !posts) return;
    let active = true;
    setPostFindings(null);
    import("../../lib/research/worldPublicFindingReader.js")
      .then(({ fetchWorldPublicFindingsPage }) => fetchWorldPublicFindingsPage({ pageSize: 4, verifiedPostUnitsOnly: true }))
      .then(result => { if (active) setPostFindings(result); })
      .catch(() => { if (active) setPostFindings({ error: true }); });
    return () => { active = false; };
  }, [posts, showFindings, postRetry]);

  useEffect(() => {
    if (!showFindings || !posts || inSeries || import.meta.env.VITE_MAP_READING_RELEASE !== "true") return;
    const controller = new AbortController();
    setMapEvidence(null);
    import("../../lib/research/mapUnitCatalog2029.js")
      .then(({ readTreasuryPostCalculations }) => readTreasuryPostCalculations(controller.signal))
      .then(rows => { if (!controller.signal.aborted) setMapEvidence({ rows }); })
      .catch(() => { if (!controller.signal.aborted) setMapEvidence({ error: true }); });
    return () => controller.abort();
  }, [posts, showFindings, inSeries, postRetry]);

  useEffect(() => {
    if (!posts || !postFindings?.rows?.length || !location.hash.startsWith("#world-post-unit-")) return;
    const row = document.getElementById(location.hash.slice(1));
    row?.scrollIntoView({ block: "center" });
    row?.focus({ preventScroll: true });
  }, [posts, postFindings, location.hash]);

  // Leave the approved World front, room tree and reality stream untouched.
  // The index inside the other rooms also leads into the integrated hierarchy.
  const entrance = <Link className="sod29-action" to={worldInteriorHref("branches")}>ענפי הידע</Link>;
  const view = params.get("view");
  if (!showFindings) {
    const inside = [WORLD_LANDING_VIEW.CONNECTIONS, WORLD_LANDING_VIEW.FINDINGS, WORLD_LANDING_VIEW.SOURCES,
      WORLD_LANDING_VIEW.EXPLORE, WORLD_LANDING_VIEW.JOURNEY, WORLD_LANDING_VIEW.LIVE].includes(view);
    if (!inside || (view === WORLD_LANDING_VIEW.SOURCES && params.has("order"))) return children;
    const branch = view === WORLD_LANDING_VIEW.CONNECTIONS ? "topics"
      : view === WORLD_LANDING_VIEW.SOURCES ? "sources" : "discoveries";
    const reading = params.has("read") || params.has("source") || location.hash === "#world-public-content-map";
    return <>{children}{!reading && <WorldBranchTrail branch={branch} />}</>;
  }
  const anchor = anchorFor(chosen.id);
  const sliceReturn = `/world?${paneSearch(kind || (related ? "related" : posts ? "posts" : null))}#${anchor}`;
  const sourceRef = `channel_updates:${chosen.sourceId}`;
  const resumeFinding = selections.find((entry) => entry.id === lastReading?.orbit);
  const resume = resumeFinding && worldOrbitReadingLink(lastReading);
  const rememberFinding = (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    const row = link?.closest('[id^="world-number-material-"], [id^="world-post-unit-"]');
    const point = worldOrbitFindingPoint(link?.getAttribute("href"), row ? sliceReturn.replace(`#${anchor}`, `#${row.id}`) : sliceReturn);
    if (!point) return;
    saveWorldOrbitReading(point);
    setLastReading(point);
  };
  const otherFindings = featuredRepresentatives([chosen, ...treasurySelections]).slice(1, 5);
  return <><h2 className="sod29-treasury-title">אוצר המלוכה</h2><div className="sod29-world-orbit-stage">
    <article id={anchor} className="r29 sod29-world-orbit-finding" data-world-research-front={chosen.family} data-world-reader-source={sourceRef}
      data-world-reader-href={worldExactSourceHref(sourceRef)} data-world-reader-finding={chosen.id}>
      <h3><Link to={`/world?${new URLSearchParams({ finding: chosen.id, returnTo: sliceReturn })}`} onClick={rememberFinding}>{chosen.title}</Link></h3>
      <FindingEvidence finding={chosen} />
      {chosen.alternate ? <FindingEvidence finding={{ ...chosen, ...chosen.alternate }} /> : null}
      {chosen.citation ? <span>{chosen.citation}</span> : null}
      {chosen.review ? <RoyalResearchMark tone="pending">השוואה דורשת אימות</RoyalResearchMark> : null}
      <span className="sod29-treasury-kind">{chosen.type}</span>
      <small>צבי (OPOC)</small>
      <ContentCardDate2029 label={chosen.dateLabel || "נוסף למחקר"} value={chosen.date} />
      <details><summary>על הגילוי</summary><p><ResearchText2029 text={chosen.review || chosen.explanation} numbers={[chosen.value]} /></p></details>
      <div className="r29-btn-group">
        <Link className="r29-btn is-quiet" to={worldExactSourceHref(sourceRef)} state={{ returnTo: sliceReturn }}>הודעת המקור</Link>
        <button className="r29-btn is-quiet" type="button" aria-expanded={related} aria-controls="world-orbit-results"
          onClick={() => selectPane(related ? null : "related")}>{chosen.batchKey ? "עוד מהאצווה" : "עוד מההודעה"}</button>
      </div>
    </article>
    <NumberMaterialOrbit2029 value={chosen.value} active={kind} data={material?.data} featured onKindSelect={selectPane}
      returnToNumber={`/number/${chosen.value}#number-world-public`} orbit={chosen.id} />
    <div className="sod29-orbit-index-actions">
      {["series", "topics", "numbers", "journeys", "community"].includes(params.get("room")) && entrance}
      <button type="button" className="sod29-action" aria-expanded={searchOpen}
        aria-controls="world-orbit-menu" onClick={onSearch}>חיפוש ואינדקס בעולם</button>
      <button type="button" className="sod29-action" aria-expanded={posts} aria-controls="world-orbit-results" onClick={() => selectPane(posts ? null : "posts")}>ממצאים מעובדים מפוסטים</button>
      {resume ? <Link className="sod29-action" to={resume.href} state={resume.state}>המשך קריאה · <bdi>{resumeFinding.value}</bdi></Link> : null}
    </div>
  </div>
  <div id="world-orbit-results" className="sod29-world-orbit-results" hidden={!kind && !related && !posts} onClickCapture={rememberFinding}>
    {kind ? <React.Suspense fallback={<p role="status">פותח את החומר של {chosen.value}…</p>}>
      <NumberItems key={`${chosen.id}-${kind}`} inline value={chosen.value} orbit={chosen.id} kind={kind} state={material} retry={retry} />
    </React.Suspense> : null}
    {related ? <React.Suspense fallback={<p role="status">פותח ממצאים נוספים…</p>}>
      <RelatedFindings key={chosen.id} autoOpen scope="all" omitFinding={chosen.id}
        sourceRef={chosen.batchKey ? undefined : sourceRef} batchKey={chosen.batchKey}
        returnTo={sliceReturn} />
    </React.Suspense> : null}
    {posts ? <section className="sod29-treasury-posts" aria-label="ממצאים מיחידות פוסט">
      {postFindings === null ? <p role="status">טוען ממצאים מפוסטים…</p> : null}
      {postFindings?.error ? <p role="status">קריאת הממצאים נכשלה. <button type="button" className="r29-btn is-quiet" onClick={() => setPostRetry(attempt => attempt + 1)}>ניסיון חוזר</button></p> : null}
      {postFindings?.rows?.length === 0
        ? <p>{postFindings.coverage?.partial
          ? "בחתך שנבדק אין ממצא עם יחידת מקור מאומתת."
          : "אין כרגע ממצאים מאומתים עם קישור ליחידת פוסט."}</p> : null}
      {postFindings?.rows?.length ? <ul>{postFindings.rows.map(row => {
        const anchor = `world-post-unit-${row.id}`;
        const returnTo = `/world?${paneSearch("posts")}#${anchor}`;
        return <li key={row.id}>
          <Link to={`/world?${new URLSearchParams({ finding: row.id, returnTo })}`} id={anchor}>{row.title}</Link>
          {row.contributor ? <small>{row.contributor}</small> : null}
          <a className="sod29-orbit-finding-source" href={row.sourceHref} target="_blank" rel="noreferrer"
            aria-label="יחידת המקור · נפתחת בלשונית חדשה">יחידת המקור</a>
        </li>;
      })}</ul> : null}
      {!inSeries && import.meta.env.VITE_MAP_READING_RELEASE === "true" && mapEvidence === null
        ? <p role="status">טוען חישובים ממפת המציאות…</p> : null}
      {!inSeries && mapEvidence?.error
        ? <p role="status">החישובים ממפת המציאות לא נטענו. <button type="button" className="r29-btn is-quiet"
          onClick={() => setPostRetry(attempt => attempt + 1)}>ניסיון חוזר</button></p> : null}
      {!inSeries && mapEvidence?.rows?.length ? <ul aria-label="חישובים מאומתים ממפת המציאות">{mapEvidence.rows.map(({ value, calculations, sources }) => {
        const [primary, companion] = sources;
        const locator = primary.evidenceLocator || primary.sourceLocator;
        return <li key={value} data-world-reader-href={primary.evidenceHref || primary.href}
          data-world-reader-source={`posts:${primary.postId}#${locator}`}>
          {calculations.map(calculation => <RoyalResearchCalculation key={`${calculation.id}:${calculation.method}`} {...calculation} />)}
          {primary.evidence.credit ? <small>{primary.evidence.credit}</small> : null}
          <Link className="sod29-orbit-finding-source" to={mapWorldHref(primary.key, location.search)}>
            {value === 718 ? "לציר במפת המציאות" : "ליחידה במפת המציאות"}
          </Link>
          {value !== 718 ? <a className="sod29-orbit-finding-source" href={primary.evidenceHref || primary.href} target="_blank" rel="noreferrer">
            {primary.postId === 5084 ? "מקור · ברכת כהנים" : "מקור · שבילי שפה"}
          </a> : null}
          {companion ? <a className="sod29-orbit-finding-source" href={companion.href} target="_blank" rel="noreferrer">הופעה נוספת · תורת הרמז</a> : null}
        </li>;
      })}</ul> : null}
    </section> : null}
  </div>
  <section className="sod29-treasury-picks" aria-label="עוד באוצר המלוכה">
    {otherFindings.map(finding => <Link key={finding.id} className="sod29-treasury-pick" data-world-research-front={finding.family}
      to={`/world?${paneSearch(null, finding.id)}#${anchorFor(finding.id)}`} preventScrollReset>
      <bdi><GemValue2029 value={finding.value} /></bdi><span className="sod29-treasury-kind">{finding.type}</span><strong><ResearchText2029 text={finding.title} numbers={[finding.value]} /></strong>
    </Link>)}
  </section>
  </>;
}
