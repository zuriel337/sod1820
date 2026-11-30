import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { GUIDANCE } from "../src/components/experience2029/razielGuidanceSteps2029.js";

const sharedContracts = ["raziel_companion_layer_law", "raziel_routing_law", "inter_agent_coordination_law"];
const sharedFiles = ["src/components/experience2029/SystemFrame2029.jsx", "src/components/experience2029/RazielPanel2029.jsx",
  "src/components/experience2029/RazielGuidance2029.jsx", "src/components/experience2029/razielGuidanceSteps2029.js",
  "src/components/experience2029/razielGuidance2029.css", "src/components/experience2029/royal2029.css",
  "src/lib/paletteTokens2029.js", "src/lib/themePreset2029.js"];
const files = {
  gematria: ["src/pages/CalculatorPro2029Page.jsx", "src/lib/gematria.js", "src/lib/research/numberCoreProjection.js"],
  cipher: ["src/pages/Els2029Page.jsx", "src/components/experience2029/ElsNativeClassic2029.jsx",
    "src/components/experience2029/ElsSavePanel2029.jsx", "src/lib/elsMatrices.js", "src/lib/research/els2029Projection.js",
    "supabase/functions/els-search-bridge/index.ts", "public-reading-deploy/transport.js"],
  world: ["src/pages/PublishedFindings2029Page.jsx", "src/pages/World2029Page.jsx", "src/components/research/ZviFindingCards2029.jsx",
    "src/lib/research/worldPublicFindingReader.js"],
};
const contractIds = [...new Set([...sharedContracts, ...Object.values(GUIDANCE).flatMap(guide => guide.contracts)])];
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const read = path => JSON.parse(readFileSync(path, "utf8"));

function fingerprint(path) {
  try { return git("hash-object", "--", path); } catch { return null; }
}

function snapshot(metadata, frames = []) {
  const routes = Object.fromEntries(Object.entries(GUIDANCE).map(([key, guide]) => [key, {
    capability: guide.capability,
    entry: guide.entry,
    files: Object.fromEntries([...sharedFiles, ...files[key]].map(path => [path, fingerprint(path)])),
    contracts: Object.fromEntries([...sharedContracts, ...guide.contracts, "project_codex:19"].map(id => [
      id, metadata.filter(row => row.id === id).map(({ version, fingerprint }) => ({ version, fingerprint })),
    ])),
    frames: frames.filter(frame => frame.frame.startsWith(key)),
  }]));
  return { revision: git("rev-parse", "HEAD"), routes };
}

function compare(previous, current) {
  return Object.fromEntries(Object.entries(current.routes).map(([key, route]) => {
    const before = previous.routes[key];
    const reasons = [];
    const unknown = [];
    if (!before) reasons.push("מסלול חדש");
    for (const [path, hash] of Object.entries(route.files)) {
      if (!hash) unknown.push(path);
      else if (before?.files?.[path] !== hash) reasons.push("קוד השתנה · " + path);
    }
    for (const [id, observed] of Object.entries(route.contracts)) {
      const baseline = before?.contracts?.[id] || [];
      if (observed.length > 1) reasons.push("תצפיות סותרות על מקור פעיל · " + id);
      else if (observed.length !== 1 || baseline.length !== 1) unknown.push(id);
      else if (JSON.stringify(observed[0]) !== JSON.stringify(baseline[0])) reasons.push("מקור השתנה · " + id);
    }
    return [key, { capability: route.capability, reasons, unknown,
      status: reasons.length ? "review_required" : unknown.length ? "unverified" : "unchanged",
      proposal: reasons.length ? "הריצו את התרחיש בדפדפן, עדכנו את הצעדים שנפגעו וצרפו ראיות לאישור צוריאל." : null }];
  }));
}

const [mode, first, second] = process.argv.slice(2);
if (mode === "--query") {
  const ids = contractIds.map(id => "'" + id + "'").join(", ");
  console.log(`select "מזהה_חוק" as id, "גרסה"::text as version, md5("חוק" || E'\\n' || "תיאור") as fingerprint
from public.rules_active where "מזהה_חוק" in (${ids})
union all
select 'project_codex:' || id, updated_at::text, md5(body) from public.project_codex where id in (19, 37)
order by 1, 2;`);
} else if (mode === "--snapshot" && first) {
  // Save alongside tested browser evidence. Keep the accepted snapshot as the basis for later comparisons.
  console.log(JSON.stringify(snapshot(read(first), second ? read(second) : []), null, 2));
} else if (mode === "--compare" && first && second) {
  const previous = read(first);
  const current = snapshot(read(second));
  console.log(JSON.stringify({ acceptedRevision: previous.revision, candidateRevision: current.revision,
    routes: compare(previous, current) }, null, 2));
} else {
  console.error("Use --query, --snapshot metadata.json [browser-frames.json], or --compare snapshot.json metadata.json");
  process.exitCode = 1;
}
