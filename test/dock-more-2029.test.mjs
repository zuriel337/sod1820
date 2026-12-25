// The global command island: one bar that expands upward (preview, ZURIEL 19.11.2026).
// Order כאן · גימטריה · רזיאל · עכשיו · עוד (Design V2 §14.16). ShareActions opens from עוד.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const frame = readFileSync(new URL("../src/components/experience2029/SystemFrame2029.jsx", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/components/experience2029/MorePanel2029.jsx", import.meta.url), "utf8");
const global = frame.slice(frame.indexOf("is-single-command-bar"), frame.indexOf("data-command-mode=\"tool\""));

test("global dock: exactly five controls in the order כאן, גימטריה, רזיאל, עכשיו, עוד", () => {
  const at = (re) => { const m = global.match(re); assert.ok(m, String(re)); return m.index; };
  const order = [at(/<small>כאן<\/small>/), at(/<small>גימטריה<\/small>/), at(/<RazielOrb/), at(/"עכשיו"/), at(/<small>עוד<\/small>/)];
  assert.deepEqual([...order].sort((a, b) => a - b), order, "bar order");
  assert.match(global, /className="sod29-dock-gimatria" onClick=\{openGimatria\}/);
  assert.match(global, /aria-label="עוד · פעולות, כלים, חיפוש ואזור אישי"/); assert.match(global, /onClick=\{openMore\}/);
  assert.doesNotMatch(global, /<small>שיתוף<\/small>/);
  assert.match(frame, /onShare=\{openShare\}/);
  assert.match(panel, /icon="share" title="שיתוף"[^>]*onPress=\{onShare\}/);
  assert.equal((global.match(/<button\b/g) || []).length + (global.match(/<RazielOrb/g) || []).length, 5);
});

test("each bar entry says whether its expansion is open; one expansion at a time", () => {
  assert.match(frame, /const barExpansion = transientKind === TRANSIENT\.MORE \? \(transient\?\.payload\?\.shareOnly \? "share" : "more"\) : transientKind === TRANSIENT\.CONTEXT \? "here" : transientKind === TRANSIENT\.ATTENTION \|\| transientKind === TRANSIENT\.WORKSPACE \? "now" : null;/);
  assert.match(global, /aria-expanded=\{barExpansion === "here"\}/);
  assert.match(global, /aria-expanded=\{transientKind === TRANSIENT\.CAPABILITY && transient\?\.payload\?\.capability === "number"\}/);
  assert.match(global, /aria-expanded=\{barExpansion === "more"\}/);
  assert.match(frame, /expansion="here"/); assert.match(frame, /expansion=\{shareOnly \? "share" : "more"\}/);
});

test("gimatria stays open to everyone: a direct tile in עוד with its own lock_number state, not behind כלים", () => {
  assert.match(frame, /onNumber=\{openGimatria\} numberLocked=\{numberLocked\}/);
  assert.match(frame, /const numberLocked = numberFeature\.loading \|\| numberFeature\.blocked;/);
  assert.match(panel, /<RoyalRow2029 icon="number" title="גימטריה"[^>]*state=\{numberLocked \? "locked" : "live"\}[^>]*onPress=\{onNumber\}/);
});

test("כאן opens to every registered member; a guest gets the sign-in, or the published Post outline on a post", () => {
  assert.match(global, /className="sod29-dock-here" disabled=\{hereLocked && authLoading\}/);
  assert.match(global, /barExpansion==="here" \? closeTransient\(\) : hereLocked \? openWorkspace\(\) : openTransient\(TRANSIENT\.CONTEXT\)/);
  // ZURIEL 25.12.2026: a member is a checked, non-anonymous account; the control room keeps its own rule and Raziel, the hall and the review tools still ask contextLocked
  assert.match(frame, /const hereOpen = reviewHere \|\| \(contextLocked && !authLoading && user && !user\.is_anonymous && surface !== "control"\);/);
  assert.match(frame, /const contextLocked = authLoading \|\| isAdmin !== true;/);
  assert.match(frame, /const hereLocked = contextLocked && !postNavigationSource && !hereOpen;/);
  assert.match(frame, /const reviewHere = HERE_REVIEW && !authLoading && !user && surface !== "control";/);
  const flags = readFileSync(new URL("../src/lib/publicLaunch2029.js", import.meta.url), "utf8");
  const projection = flags.slice(flags.indexOf("export const OWNER_REVIEW"), flags.indexOf("export const OWNER_HALL"));
  assert.match(projection, /VITE_PUBLIC_LAUNCH_READ_ONLY_PREVIEW === "true"/);
  assert.match(projection, /VITE_ROYAL_HERE_REVIEW === "owner-only"/);
  assert.ok(projection.includes(".includes(window.location.hostname)"));
  assert.ok(flags.includes('OWNER_HALL = OWNER_REVIEW && import.meta.env?.VITE_ROYAL_HEICHAL_20 === "owner-only"'));
  assert.match(frame, /if \(kind === TRANSIENT\.CONTEXT && hereLocked\) return;/);
  const guest = frame.indexOf("if (transientKind === TRANSIENT.CONTEXT && contextLocked && !hereOpen)");
  const admin = frame.indexOf("if (transientKind === TRANSIENT.CONTEXT) return", guest);
  assert.ok(guest >= 0 && admin > guest);
  const readerPanel = frame.slice(guest, admin);
  assert.match(readerPanel, /if \(!postNavigationSource\) return null;/);
  assert.match(readerPanel, /<PublicPostNavigation2029 source=\{postNavigationSource\}/);
  assert.doesNotMatch(readerPanel, /SurfaceContextRail2029|selectedRoyal|bottomTrail/);
  const outline = readFileSync(new URL("../src/components/experience2029/PublicPostNavigation2029.jsx", import.meta.url), "utf8");
  assert.match(frame, /surface === "post" && contextLocked && !authLoading/);
  assert.match(frame, /publishedSource\?\.path === postPath && publishedSource\.source\.isConnected/);
  assert.match(outline, /actions\?\.dataset\.postActionTarget === "posts:" \+ source\.dataset\.publicPostId/);
  assert.match(outline, /source\.contains\(target\)/);
  assert.doesNotMatch(outline, /SurfaceContextRail2029|selectedRoyal|bottomTrail/);
});

test("the full עוד panel keeps actions, tools, search and the personal area; sharing is the share-only panel", () => {
  const more = frame.slice(frame.indexOf("transientKind === TRANSIENT.MORE)"), frame.indexOf("transientKind === TRANSIENT.TOOLS)"));
  assert.match(more, /<MorePanel2029/); assert.match(more, /openAction\(inspectTarget\)/); assert.match(more, /onTools=\{openTools\}/); assert.match(more, /onSearch=\{openSiteSearch\}/);
  assert.match(panel, /data-share-owner="ShareActions"/); assert.match(panel, /onPress=\{onAction\}/); assert.match(panel, /onPress=\{onTools\}/);
  assert.match(panel, /\{!shareOnly \? null : share\?\.href \?/, "share appears only in the share-only expansion");
  assert.match(panel, /data-share-subject="true"/, "the share expansion names what is shared");
  const tools = frame.slice(frame.indexOf("transientKind === TRANSIENT.TOOLS)"), frame.indexOf("transientKind === TRANSIENT.RAZIEL_LOCKED)"));
  assert.match(tools, /חיפוש באתר/); assert.match(tools, /חזרה לעוד/);
});

test("research indicator: loaded on demand from the existing operation only, no store or poller of its own", () => {
  assert.match(frame, /const ResearchActivity2029 = React\.lazy\(\(\) => import\("\.\/ResearchActivity2029\.jsx"\)\);/);
  assert.match(frame, /const researchTask = research\.elsResearchOperation\?\.task \|\| null;/);
  const chip = readFileSync(new URL("../src/components/experience2029/ResearchActivity2029.jsx", import.meta.url), "utf8");
  assert.match(chip, /canonicalProgressPercent\(\{ current, total \}\)/);
  assert.doesNotMatch(chip, /localStorage|sessionStorage|indexedDB|fetch\(|supabase/);
  assert.match(chip, /role="progressbar"/); assert.match(chip, /aria-live="polite"/);
});
