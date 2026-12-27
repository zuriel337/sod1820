import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const SWITCH = new URL("../src/components/experience2029/ElsMatrixProfileSwitch.jsx", import.meta.url);
const PAGE = new URL("../src/pages/Els2029Page.jsx", import.meta.url);
const REPRESENTATION = new URL("../src/components/experience2029/Els2029Representation.jsx", import.meta.url);

test("Guided/Research/Classic switch stays controlled and uses one profile model", async () => {
  const source = await readFile(SWITCH, "utf8");
  assert.match(source, /els2029MatrixMode\.js/);
  assert.match(source, /ELS_MATRIX_PROFILE\.GUIDED/);
  assert.match(source, /ELS_MATRIX_PROFILE\.RESEARCH/);
  assert.match(source, /ELS_MATRIX_PROFILE\.CLASSIC/);
  assert.match(source, /aria-pressed=\{selected\}/);
  assert.match(source, /ELS_MATRIX_PROFILE\.CLASSIC \? <span className="els29-profile-free" lang="en" dir="ltr" aria-hidden="true">FREE<\/span>/);
  assert.match(source, /onChange\?\.\(option\.key\)/);
  assert.doesNotMatch(source, /useState\s*\(/);
  assert.doesNotMatch(source, /fetch\s*\(|supabase|localStorage|sessionStorage/);
});

test("ELS 2029 opens in Research and mode changes do not own replay or search", async () => {
  const page = await readFile(PAGE, "utf8");
  assert.match(page, /OperationalEls2029Page\(\{ previewAdvanced = false, publicClassic = false, publication = null \}\)/);
  assert.match(page, /<OperationalEls2029Page key=\{publicClassic \? "public-classic" : "full"\} \{\.\.\.props\} publicClassic=\{publicClassic\} \/>/);
  assert.match(page, /ELS_MATRIX_PROFILE\.GUIDED/);
  assert.match(page, /projectElsMatrixProfile/);
  assert.match(page, /<ElsMatrixProfileSwitch profile=\{matrixProfile\} onChange=\{setMatrixProfile\} allowed=\{guidedVisible \? null : \[ELS_MATRIX_PROFILE\.RESEARCH, ELS_MATRIX_PROFILE\.CLASSIC\]\} \/>/);
  assert.match(page, /const guidedProfile = profileModel\.profile === ELS_MATRIX_PROFILE\.GUIDED/);
  assert.match(page, /const advancedResearchProfile = profileModel\.profile === ELS_MATRIX_PROFILE\.RESEARCH/);
  assert.match(page, /const researchProfile = profileModel\.profile !== ELS_MATRIX_PROFILE\.CLASSIC/);
  assert.match(page, /<Els2029Representation layers=\{replayLayers\} profile=\{matrixProfile\}/);

  const replayStart = page.indexOf("if (elsState.loading || elsState.blocked || !replayKey)");
  const replayEnd = page.indexOf("const replayProjection");
  assert.ok(replayStart >= 0 && replayEnd > replayStart);
  const replayEffect = page.slice(replayStart, replayEnd);
  assert.doesNotMatch(replayEffect, /matrixProfile|researchProfile/);
  assert.match(replayEffect, /\}, \[replayKey, elsState\.loading, elsState\.blocked\]\)/);

  assert.match(page, /advancedResearchProfile \?\s*<aside className="sod29-inspector"/);
  assert.match(page, /aria-label="ELS adaptive action slots"/);
  assert.match(page, /aria-label=\{guidedProfile \? "תוצאות הגילוי המודרך" : "סביבת המחקר של הצופן"\}/);
  assert.match(page, /data-els-classic-2029="native-v1"/);
  assert.match(page, /active=\{!library && \(!guidedProfile \|\| researchLoad\?\.guidedDiscovery === true \|\| directSavedOpen\)\}/);
  assert.match(page, /data-els-guided-tools="single-window-v1"/);
  assert.match(page, /data-els-guided-workspace="separate-v1"/);
  assert.match(page, /hidden=\{guidedProfile && !directSavedOpen && researchLoad\?\.guidedDiscovery !== true\}/);
  assert.doesNotMatch(page, /href="\/lab\/els"/);
  assert.match(page, /one canonical Tzofen engine/);
  assert.doesNotMatch(page, /display: researchProfile \? "none" : "block"/);
});

test("ELS 2029 public release: Classic and Research are open, Guided, AI scan and Raziel stay with the administrator; the cipher library stays readable", async () => {
  const page = await readFile(PAGE, "utf8");
  // The level comes from the one public-release policy; it only holds its last value while the same account is being re-verified.
  assert.match(page, /const publicClassic = revalidating \? decided\.current\.publicClassic : !actionAccess2029\("els\.workspace", auth\)\.allowed/);
  assert.match(page, /const revalidating = Boolean\(user\?\.id\) && !profile && decided\.current\.userId === user\.id && decided\.current\.publicClassic !== null/);
  // Classic and Research are open to the public; Guided discovery stays with the administrator.
  assert.match(page, /if \(requested === "research"\) return ELS_MATRIX_PROFILE\.RESEARCH;\s+if \(requested === "classic" \|\| directSavedOpen \|\| sharedMatrix\.present\) return ELS_MATRIX_PROFILE\.CLASSIC/);
  // Opens in Research for everyone; Guided only by explicit request and never for the public.
  assert.match(page, /const guidedVisible = !publicClassic && import\.meta\.env\?\.VITE_ELS_GUIDED_DISCOVERY === "visible"/);
  assert.match(page, /if \(requested === "guided" && guidedVisible\) return ELS_MATRIX_PROFILE\.GUIDED/);
  assert.match(page, /allowed=\{guidedVisible \? null : \[ELS_MATRIX_PROFILE\.RESEARCH, ELS_MATRIX_PROFILE\.CLASSIC\]\}/);
  assert.match(page, /return ELS_MATRIX_PROFILE\.RESEARCH;\n  \}\);/);
  assert.match(page, /<ElsRecentCiphers2029 onOpen=\{openCipher\}/);
  assert.match(page, /const library = publication \? null : params\.get\("library"\)/);
  assert.match(page, /const recordId = publication \? \(!loadsDismissed \? publication\.recordId : null\) : params\.get\("record"\)/);
  // The unified preview also offers the bounded public search; admins retain the full tool.
  assert.ok(page.includes("advancedSearch={!isAdmin && (registeredAdvanced || unifiedWorkspace) ? <ElsRegisteredAdvanced2029"));
  assert.ok(page.includes("publicSearch={!registeredAdvanced}"));
  assert.ok(page.includes(": !isAdmin ? null : <ElsAdvancedSearch2029"));
  assert.ok(page.includes("const registeredAdvanced = Boolean(verified && user?.id && user?.is_anonymous !== true)"));
  const replayEffect = page.slice(page.indexOf("if (elsState.loading || elsState.blocked || !replayKey)"), page.indexOf("const replayProjection"));
  assert.match(replayEffect, /CONTEXT_REQUIRED/);
  assert.match(page, /hidden=\{!advancedResearchProfile \|\| publicClassic\}/);
  const native = await readFile(new URL("../src/components/experience2029/ElsNativeClassic2029.jsx", import.meta.url), "utf8");
  // Guests keep the save tool so they can see how to save; only members get the form.
  assert.doesNotMatch(native, /publicClassic && !user && id === "research"/);
  assert.doesNotMatch(native, /publicClassic && !user && tool === "research"/);
  assert.doesNotMatch(native, /publicClassic && !user \? null : <ElsSavePanel2029/);
  assert.match(native, /<ElsSavePanel2029 visible=\{activeTool === "research"\}/);
  assert.match(native, /onWorkspace=\{publicClassic \? undefined :/);
  assert.doesNotMatch(native, /id: "ai"|els29-ai-inspector/);
  assert.match(native, /readingExtension=\{researchWorkspace && !quickDiscoveryOpen && !publicClassic && \(matrixReading \|\| onRazielMatrix\) \? \(\) => <section className="els29-reading-extension" hidden=\{!readingExtensionOpen\}/);
  assert.doesNotMatch(native, /getReadingSeeds/);
  assert.match(native, /const \[readingExtensionOpen, setReadingExtensionOpen\] = useState\(false\)/);
  assert.match(native, /readingExtensionVisited \? <React\.Suspense/);
  assert.equal((native.match(/<ElsMatrixReadingCard2029 /g) || []).length, 1);
});

test("Classic representation remains a flat projection of the same canonical layers", async () => {
  const source = await readFile(REPRESENTATION, "utf8");
  assert.match(source, /profile = "RESEARCH"/);
  assert.match(source, /data-els-matrix-profile=/);
  assert.match(source, /CLASSIC · 2D REPRESENTATION/);
  assert.match(source, /מטריצה קלאסית · אותו occurrence/);
  assert.match(source, /projectEls2029Representation\(layers\)/);
  assert.doesNotMatch(source, /verifyEls2029Selection|els-search-bridge|supabase/);
});
