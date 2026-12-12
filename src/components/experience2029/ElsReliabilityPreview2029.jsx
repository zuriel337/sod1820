import React, { useEffect, useState } from "react";
import Sod2029Shell from "./Sod2029Shell.jsx";
import Native from "./ElsNativeClassic2029.jsx";
import ProfileSwitch from "./ElsMatrixProfileSwitch.jsx";
import { getSavedMatrices } from "./elsReliabilityFixture.js";
import "./els2029-research.css";

// Reproducible coordinates from the checked-in text. No row IDs, profiles,
// live metadata or media. Opening and verification use the existing engine.
const example = (term, skip, start, direction, findings) => ({
  id: "example-" + skip, title: term, search_term: term, scope: "torah",
  skip_distance: skip, start_index: start, direction, corpus_id: "0b022e8eef6f9c16",
  positions: { findings },
});
const examples = [
  example("קולומביה", 4545, 248765, "fwd", [{ t: "חללנהל", sh: ["1514_1_254827"] }]),
  example("אזנקוט", 12369, 278555, "back", [
    {t:"הערבימיעשואתו",sh:[],sourceShown:["1_1_204341"]}, {t:"רדמהרמזה",sh:[],sourceShown:["1_1_266180"]},
    {t:"כישחתעמכ",sh:[],sourceShown:["1_1_266188"]}, {t:"אשר",sh:[],sourceShown:["1_1_266196"]},
    {t:"פנדרוס",sh:[],sourceShown:[]},
  ]),
  example("ובו תגנב", 4286, 73698, "back", [
    {t:"בנימינ",sh:[],sourceShown:["1_1_69412"]}, {t:"עלהבידי",sh:["4287_-1_60843"]},
  ]),
  example("תורה קדשה", 10065, 50890, "fwd", []),
];

export default function ElsReliabilityPreview2029() {
  const direct = new URLSearchParams(window.location.search).get("example") === "azankot";
  const [matrix, open] = useState(() => direct ? examples[1] : examples[0]);
  const [saved, setSaved] = useState([]);
  const [profile, change] = useState("RESEARCH");
  useEffect(() => {
    const refresh = () => getSavedMatrices().then(setSaved);
    refresh();
    window.addEventListener("els-review-saved", refresh);
    return () => window.removeEventListener("els-review-saved", refresh);
  }, []);
  return <Sod2029Shell surface="els" title="הצופן התנ״כי" introVariant="compact" wide>
    <section className="sod29-section r29" aria-label="בדיקת אמינות">
      <strong>פריוויו מוגן · בדיקת אמינות</strong>
      <p>הבדיקה מול עותק מקומי של הטקסט. השמירות זמינות עד רענון הדף. אין פרסום או כתיבה לחשבון.</p>
      <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
        {examples.map(row => <button key={row.id} className="r29-btn is-quiet" aria-pressed={matrix?.id === row.id}
          onClick={() => open(row)}>{row.title}</button>)}
        <button className="r29-btn is-primary" onClick={() => open(null)}>חיפוש חדש</button>
      </div>
      {saved.length > 0 && <div aria-label="שמירות בבדיקה">{saved.map(row =>
        <button key={row.id} className="r29-btn is-quiet" onClick={() => open(row)}>שחזור · {row.title}</button>)}</div>}
    </section>
    <section className="sod29-focus-stage" data-els-2029-surface="v1">
      <section className="sod29-section" data-els-classic-2029="native-v1">
        <Native initialFindingsOpen={direct && matrix === examples[1]} key={matrix?.id || "new"} matrix={matrix} matrixFirst compactWorkspace unifiedWorkspace
          researchProfile={profile === "RESEARCH"} onResearchProfileChange={enabled => change(enabled ? "RESEARCH" : "CLASSIC")}
          compactProfiles={<ProfileSwitch compact profile={profile} onChange={change} allowed={["CLASSIC","RESEARCH"]} />} />
      </section>
    </section>
  </Sod2029Shell>;
}
