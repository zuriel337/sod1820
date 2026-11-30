import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { worldExactSourceHref } from "../../lib/research/worldExactSource2029.js";
import { NUMBER_MATERIAL_LABELS } from "../../lib/research/numberWorldMaterial2029.js";
import { WORLD_LANDING_VIEW } from "../../lib/research/worldLandingNavigation.js";
import { readWorldOrbitReading, saveWorldOrbitReading, worldOrbitFindingPoint, worldOrbitReadingLink } from "../../lib/research/worldOrbitReading2029.js";
import ContentCardDate2029 from "./ContentCardDate2029.jsx";
import NumberMaterialOrbit2029, { useNumberWorldMaterial } from "./NumberMaterialOrbit2029.jsx";

const NumberItems = React.lazy(() => import("./NumberWorldMaterial2029.jsx")
  .then((module) => ({ default: module.NumberWorldItems2029 })));
const RelatedFindings = React.lazy(() => import("./WorldZviSourceFindings2029.jsx"));

// Editorial captions for existing public findings. The actual findings and
// messages always open in their canonical readers, which read them by ID.
const selections = [
  { id: "a79afbf4-0b2d-416e-a695-162da2158fbd", sourceId: "95371cd2-d212-4341-afd1-995fecf84e88",
    batchKey: "TZVI_CORPUS_500_20261120_B01", title: "הר הזיתים ומחזוריות",
    explanation: "״הר הזיתים״ ו״מחזוריות״ נותנים אותו ערך בגימטריה, 677.", value: 677, date: "2026-10-22T00:37:27.485372Z" },
  { id: "c8dc9f5a-8449-4bca-ac0f-21bf631699d7", sourceId: "30ec9595-ad4e-48e9-8121-3227357bdd18",
    batchKey: "TZVI_CORPUS_500_20261120_B01", title: "פסוק בתהילים בגימטריה 677",
    explanation: "הפסוק ״דמינו אלהים חסדך בקרב היכלך״ נותן 677.", value: 677, date: "2026-10-21T09:23:24.821897Z" },
  { id: "c2eaec59-0a50-4ab6-93ab-6597e4423266", sourceId: "bc0aa8ce-30fc-4a22-b42d-113a456f5e58",
    title: "שתי דרכים להגיע ל־1820", explanation: "הערך של ״שרית״ פעמיים שווה למכפלת הערכים של ״סוד״ ו״י־הוה״.",
    value: 1820, date: "2026-10-21T22:27:35.321475Z" },
  { id: "abdf6745-6aeb-4d18-a7c9-022b7c5c8747", sourceId: "2c0abe32-fcfb-4f05-8d0a-d1e5ac84d874",
    title: "אמת ושבעים ואחד", explanation: "המילה ״אמת״ והביטוי ״שבעים ואחד״ שווים בגימטריה, 441.",
    value: 441, date: "2026-10-21T21:53:32.641421Z" },
  { id: "bc6c3827-688f-4e68-82df-d6beb824093a", sourceId: "448c54d8-94fe-4428-9039-c9b2fbfd2725",
    title: "אחות קטנה ואליך ישברו", explanation: "הפיוט ״אחות קטנה״ והביטוי ״אליך ישברו״ נפגשים בערך 579.",
    value: 579, date: "2026-09-19T23:12:29.187274Z" },
];
function featuredRepresentatives(entries) {
  const messages = new Set(), batches = new Set();
  return entries.filter(({ sourceId, batchKey }) => {
    if (messages.has(sourceId) || (batchKey && batches.has(batchKey))) return false;
    messages.add(sourceId);
    if (batchKey) batches.add(batchKey);
    return true;
  });
}
const representatives = featuredRepresentatives(selections);
const storageKey = "sod29.world.orbitFinding";
const anchorFor = (id) => `world-orbit-finding-${id}`;

function pickFinding() {
  let previous;
  try { previous = sessionStorage.getItem(storageKey); } catch { /* storage is optional */ }
  const pool = representatives.filter((entry) => entry.id !== previous);
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export default function WorldOrbitFindings2029({ children, showFindings, onSearch, searchOpen }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [random] = useState(pickFinding);
  const [lastReading, setLastReading] = useState(readWorldOrbitReading);
  const params = new URLSearchParams(location.search);
  const requested = params.get("orbit");
  const chosen = representatives.find((entry) => entry.id === requested) || representatives.find((entry) => entry.id === random);
  const pane = params.get("material");
  const kind = Object.hasOwn(NUMBER_MATERIAL_LABELS, pane) ? pane : null;
  const related = pane === "related";
  const inSeries = params.get("view") === WORLD_LANDING_VIEW.REALITY_MAP;
  const [material, retry] = useNumberWorldMaterial(chosen.value, showFindings && Boolean(kind));
  const paneSearch = (next) => {
    const search = new URLSearchParams({ orbit: chosen.id });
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

  if (!showFindings) return children;
  const anchor = anchorFor(chosen.id);
  const sliceReturn = `/world?${paneSearch(kind || (related ? "related" : null))}#${anchor}`;
  const sourceRef = `channel_updates:${chosen.sourceId}`;
  const resumeFinding = representatives.find((entry) => entry.id === lastReading?.orbit);
  const resume = resumeFinding && worldOrbitReadingLink(lastReading);
  const rememberFinding = (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    const row = link?.closest('[id^="world-number-material-"]');
    const point = worldOrbitFindingPoint(link?.getAttribute("href"), row ? sliceReturn.replace(`#${anchor}`, `#${row.id}`) : sliceReturn);
    if (!point) return;
    saveWorldOrbitReading(point);
    setLastReading(point);
  };
  return <><div className="sod29-world-orbit-stage">
    <article id={anchor} className="sod29-world-orbit-finding">
      <h2><Link to={`/world?${new URLSearchParams({ finding: chosen.id, returnTo: sliceReturn })}`} onClick={rememberFinding}>{chosen.title}</Link></h2>
      <p>{chosen.explanation}</p>
      <small>צבי (OPOC)</small>
      <ContentCardDate2029 label="נוסף למחקר" value={chosen.date} />
      <div className="sod29-orbit-finding-actions">
        <Link className="sod29-orbit-finding-source" to={worldExactSourceHref(sourceRef)} state={{ returnTo: sliceReturn }}>הודעת המקור</Link>
        <button className="sod29-orbit-finding-source" type="button" aria-expanded={related} aria-controls="world-orbit-results"
          onClick={() => selectPane(related ? null : "related")}>{chosen.batchKey ? "עוד מהאצווה" : "עוד מההודעה"}</button>
      </div>
    </article>
    <NumberMaterialOrbit2029 value={chosen.value} active={kind} data={material?.data} featured onKindSelect={selectPane}
      returnToNumber={`/number/${chosen.value}#number-world-public`} orbit={chosen.id} />
    <div className="sod29-orbit-index-actions">
      <button type="button" className="sod29-action" aria-expanded={searchOpen}
        aria-controls="world-orbit-menu" onClick={onSearch}>חיפוש ואינדקס בעולם</button>
      {resume ? <Link className="sod29-action" to={resume.href} state={resume.state}>המשך קריאה · <bdi>{resumeFinding.value}</bdi></Link> : null}
    </div>
  </div>
  <div id="world-orbit-results" className="sod29-world-orbit-results" hidden={!kind && !related} onClickCapture={rememberFinding}>
    {kind ? <React.Suspense fallback={<p role="status">פותח את החומר של {chosen.value}…</p>}>
      <NumberItems key={`${chosen.id}-${kind}`} inline value={chosen.value} orbit={chosen.id} kind={kind} state={material} retry={retry} />
    </React.Suspense> : null}
    {related ? <React.Suspense fallback={<p role="status">פותח ממצאים נוספים…</p>}>
      <RelatedFindings key={chosen.id} autoOpen scope="all" omitFinding={chosen.id}
        sourceRef={chosen.batchKey ? undefined : sourceRef} batchKey={chosen.batchKey}
        returnTo={sliceReturn} />
    </React.Suspense> : null}
  </div></>;
}
