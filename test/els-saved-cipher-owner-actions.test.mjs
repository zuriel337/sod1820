import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("save panel: a guest sees a sign-in link, only a member gets the form and the library links", async () => {
  const panel = await read("src/components/experience2029/ElsSavePanel2029.jsx");
  assert.match(panel, /!user \? <div className="els29-native-save-guest">/);
  assert.match(panel, /loginHref = "\/login"/);
  assert.match(panel, /href=\{loginHref\}/);
  assert.match(panel, /\{user \? <a className="r29-btn is-quiet" href="\/els\?library=mine">/);
  // ZURIEL 19.11.2026: new saves request publication, private is an explicit choice;
  // updates of an existing private record stay private. Mounted coverage lives in els-save-panel-lifecycle.
  // ZURIEL 26.11.2026: the default is private; a library choice must be visible and explicit.
  assert.match(panel, /isPublic: !updating && !publishableSaved && publishInLibrary/);
  assert.match(panel, /descriptionLength >= 1 && descriptionLength <= maxDescriptionLength/);
});

test("library: owner actions exist only on the personal, non-compact view", async () => {
  const library = await read("src/components/experience2029/ElsSavedLibrary2029.jsx");
  assert.match(library, /personal && !compact && onChanged \? <CipherOwnerActions/);
  assert.match(library, /<CipherCard key=\{row\.id\} row=\{row\} personal=\{personal\} onOpen=\{onOpen\} onChanged=\{data\.reload\} workspaceMode=\{workspaceMode\} \/>/);
  // The compact folder never offers destructive actions.
  assert.match(library, /<CipherCard key=\{row\.id\} row=\{row\} personal=\{view === "mine"\} compact strip=\{strip\} onOpen=\{onOpen\} workspaceMode=\{workspaceMode\} workspaceHref=\{workspaceHref\} \/>/);
  // Approved (published) evidence cannot be renamed or deleted from the owner UI.
  assert.match(library, /const approved = row\.status === "published"/);
  assert.match(library, /\{approved \? null : <button[^\n]*>שנה שם/);
  assert.match(library, /\{approved \? null : <button[^\n]*>מחק</);
  // Deleting and making public both require an explicit confirmation step.
  assert.match(library, /aria-label="אישור מחיקה"/);
  assert.match(library, /aria-label="אישור פרסום לציבור"/);
  assert.doesNotMatch(library, /בקש הוספה לספרייה/);
  assert.match(library, /row.auto_published && row.self_published/);
});

test("data layer and migration: owner-only RPCs, published rows locked, anon has no access", async () => {
  const lib = await read("src/lib/elsMatrices.js");
  assert.match(lib, /rpc\("rename_my_els_matrix", \{ p_id: id, p_title: title \}\)/);
  assert.match(lib, /rpc\("delete_my_els_matrix", \{ p_id: id \}\)/);
  const sql = await read("supabase/migrations/20261106090000_els_owner_manage_v1.sql");
  for (const fn of ["rename_my_els_matrix", "delete_my_els_matrix"]) {
    assert.match(sql, new RegExp(`create or replace function public\\.${fn}`));
    assert.match(sql, new RegExp(`revoke all on function public\\.${fn}[^;]*from public, anon`));
    assert.match(sql, new RegExp(`grant execute on function public\\.${fn}[^;]*to authenticated`));
  }
  assert.equal((sql.match(/security definer/g) || []).length, 2);
  assert.equal((sql.match(/set search_path to 'public'/g) || []).length, 2);
  assert.equal((sql.match(/'not_owner'/g) || []).length, 2);
  assert.equal((sql.match(/'published_locked'/g) || []).length, 2);
  assert.match(sql, /delete from public\.els_records where id = p_id/);
});

test("tool dock: one labelled straight row for Classic and Research", async () => {
  const css = await read("src/components/experience2029/systemToolDock2029.css");
  assert.match(css, /\[data-tool-owner\]:not\(\.has-context-trail\)\{\s*display:flex;flex-direction:row;flex-wrap:nowrap/);
  assert.match(css, /\.sod29-bar-zone\{display:contents\}/);
  assert.match(css, /\.sod29-bar-zone>button>small\{\s*position:static;display:block/);
  const native = await read("src/components/experience2029/ElsNativeClassic2029.jsx");
  assert.doesNotMatch(native, /id: "search", label: "חיפוש בצופן"/);
  assert.match(native, /\["findings", "סריקה וממצאים", "סריקה", "els"\], \["results", "תוצאות", "תוצאות", "posts"\], \["research", "שמירה", "שמירה", "books"\]/);
});

test("public release: Research owns the Fable extension and the dock has no standalone AI action", async () => {
  const native = await read("src/components/experience2029/ElsNativeClassic2029.jsx");
  assert.doesNotMatch(native, /id: "ai"|data-soon="true"|els29-ai-inspector/);
  assert.match(native, /readingExtension=\{researchWorkspace && !quickDiscoveryOpen && !publicClassic && \(matrixReading \|\| onRazielMatrix\) \?/);
  assert.equal((native.match(/<ElsMatrixReadingCard2029 /g) || []).length, 1);
  const dock = await read("src/components/experience2029/SystemToolDock2029.jsx");
  assert.match(dock, /disabled=\{action\.disabled\}/);
  assert.match(dock, /if \(!action\.disabled\) onInvoke/);
  const switcher = await read("src/components/experience2029/ElsMatrixProfileSwitch.jsx");
  assert.match(switcher, /allowed\.includes\(option\.key\)/);
  const worker = await read("public-reading-deploy/transport.js");
  // Page publication and the library request are the member's own (exact bodies); library approval stays administrator-only.
  assert.match(worker, /rpc === "rename_my_els_matrix" \|\| rpc === "delete_my_els_matrix"/);
  assert.match(worker, /rpc === "self_publish_matrix" \|\| rpc === "request_els_library_review"/);
  assert.doesNotMatch(worker, /rpc === "moderate_els_matrix"/);
  const library = await read("src/components/experience2029/ElsSavedLibrary2029.jsx");
  assert.doesNotMatch(library, /publicReadingActionsLocked/);
  assert.doesNotMatch(library, /requestLibraryReview\(row\.id, true\)/);
  assert.match(library, /if \(!isAdmin[^\n]*return null/);
  assert.match(library, /await moderateMatrix\(row.id, "hidden"\)/);
});

test("Operation Visibility Law: one always-on-screen meter covers opening, search, verification, scan, save and context loading", async () => {
  const native = await read("src/components/experience2029/ElsNativeClassic2029.jsx");
  const meter = await read("src/components/experience2029/ElsOperationMeter2029.jsx");
  const css = await read("src/components/experience2029/elsOperationMeter2029.css");
  assert.match(native, /<ElsOperationMeter2029 phase=\{!active \|\| \(compactWorkspace && buildingMatrix\) \? null/);
  assert.match(native, /buildingMatrix \? <div className="els29-matrix-entry-loading" role="status"/);
  assert.match(native, /\{loadPhase \|\| "טוען את המטריצה…"\}/);
  for (const phase of ["פותח את המטריצה והמנוע הקנוני", "מאמת מול המנוע הקנוני", "מחפש את המילה במטריצה", "סורק את הממצאים", "שומר את הצופן", "טוען מקור והקשר"]) assert.ok(native.includes(phase), phase);
  assert.match(native, /onEngineReady=\{\(\) => setEngineReady\(true\)\}/);
  const embed = await read("src/components/TzofenEmbed.jsx");
  assert.match(embed, /messageContextRef\.current\.onEngineReady\?\.\(\)/);
  // honest by construction: no invented percentage, always attached to the screen, announced to assistive tech
  assert.doesNotMatch(meter, /%/);
  assert.match(meter, /role="status" aria-live="polite"/);
  assert.match(css, /position:fixed/);
  assert.match(css, /prefers-reduced-motion/);
  const page = await read("src/pages/Els2029Page.jsx");
  assert.match(page, /return ELS_MATRIX_PROFILE\.RESEARCH;/);
});
