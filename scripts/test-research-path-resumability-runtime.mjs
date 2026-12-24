import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { buildResearchPathStep, researchContextForPath } from "../src/lib/research/researchPathRuntime.js";
import { contextFromResearchPathSnapshot, resumeHrefFromResearchPath, buildResearchPathIdentityMetadata, buildResearchPathRepresentation } from "../src/lib/research/researchPathSave2029.js";
import { normalizeResearchContext } from "../src/lib/research/researchContext.js";
import "../src/lib/research/researchPathContinuity.test.js";
import {
  JOURNEY_2029_EVENTS,
  JOURNEY_2029_KINDS,
  JOURNEY_2029_MODES,
  buildJourney2029ContextPatch,
  buildJourney2029Telemetry,
  normalizeJourney2029Event,
  normalizeJourney2029Kind,
  normalizeJourney2029Mode,
} from "../src/lib/research/journey2029Telemetry.js";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const migration = read("supabase/migrations/20260922205800_g3_research_path_resumability_runtime_v1.sql");
const provider = read("src/lib/research/ResearchProvider.jsx");
const frame = read("src/components/experience2029/SystemFrame2029.jsx") + "\n" + read("src/components/experience2029/WorkspaceProjection2029.jsx"); // the personal workspace panel moved to its own lazy module (shell budget, 16.11.2026)

const context = normalizeResearchContext({
  subject: { id: "1820", type: "number", label: "1820", href: "/2029/number/1820" },
  selection: {
    entityId: "1820",
    entityType: "number",
    expression: "סוד",
    method: "רגיל",
    resultValue: 1820,
    locator: "number:1820",
  },
  lens: "number",
  dimensions: { mode: "detail", expressionFocusExplicit: true },
  access: { tier: "admin", scope: "private" },
  journey: {
    id: "11111111-1111-4111-8111-111111111111",
    kind: "research_path",
    position: 2,
    revisionId: "22222222-2222-4222-8222-222222222222",
    revisionNo: 3,
  },
  returnTo: {
    href: "/world",
    label: "העולם",
    subject: { id: "1820", type: "number", label: "1820" },
    selection: { entityId: "1820", entityType: "number" },
    lens: "world",
    dimensions: { mode: "overview" },
    journey: {
      id: "11111111-1111-4111-8111-111111111111",
      kind: "research_path",
      position: 1,
      revisionId: "22222222-2222-4222-8222-222222222222",
      revisionNo: 3,
    },
  },
});

const safe = researchContextForPath(context);
assert.equal(safe.access, undefined, "authorization/access state must never become durable Path truth");
assert.equal(safe.subject.id, "1820");
assert.equal(safe.journey.revisionNo, 3);
assert.equal(safe.returnTo.journey.revisionNo, 3);

const step = buildResearchPathStep(context, { href: "/heichal", label: "1820", surface: "heichal" });
assert.equal(step.step_index, 0);
assert.equal(step.entity_type, "number");
assert.equal(step.entity_ref, "1820");
assert.equal(step.href, "/heichal");
assert.equal(step.surface, "heichal");

const rep = buildResearchPathRepresentation(context, { href: "/heichal", label: "מסלול 1820", surface: "heichal" });
assert.equal(rep.schema, "research-context-v1");
assert.equal(rep.context.access, undefined);
assert.equal(rep.href, "/heichal");
assert.deepEqual(buildResearchPathIdentityMetadata(context), {
  root_type: "number",
  root_ref: "1820",
  root_label: "1820",
});

const resumed = contextFromResearchPathSnapshot({
  ok: true,
  path_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  revision_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  revision_no: 4,
  steps: [{ step_index: 0 }, { step_index: 1 }],
  representation: rep,
});
assert.equal(resumed.subject.id, "1820");
assert.equal(resumed.access, null);
assert.equal(resumed.journey.id, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
assert.equal(resumed.journey.kind, "research_path");
assert.equal(resumed.journey.position, 1);
assert.equal(resumed.journey.revisionId, "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
assert.equal(resumed.journey.revisionNo, 4);
assert.equal(resumeHrefFromResearchPath({ ok: true, representation: rep }), "/heichal");

// Journey 2029 foundation: one bounded vocabulary + privacy-safe telemetry envelope.
assert.deepEqual(JOURNEY_2029_EVENTS, ["start", "step", "save", "resume", "fork", "complete"]);
assert.deepEqual(JOURNEY_2029_MODES, ["organic", "guided"]);
assert.ok(JOURNEY_2029_KINDS.includes("discovery"));
assert.ok(JOURNEY_2029_KINDS.includes("person_life"));
assert.equal(normalizeJourney2029Kind("person_life"), "person_life");
assert.equal(normalizeJourney2029Kind("unknown-kind"), "general_research");
assert.equal(normalizeJourney2029Mode("guided"), "guided");
assert.equal(normalizeJourney2029Mode("anything-else"), "organic");
assert.equal(normalizeJourney2029Event("start"), "start");
assert.equal(normalizeJourney2029Event("landing"), null);
assert.deepEqual(buildJourney2029ContextPatch({ kind: "els", mode: "guided", sourceSurface: "Heichal 2029" }), {
  dimensions: {
    journey2029Active: true,
    journey2029Kind: "els",
    journey2029Mode: "guided",
    journey2029SourceSurface: "heichal_2029",
  },
});

const privateJourneyContext = normalizeResearchContext({
  subject: { id: "person:PRIVATE-REF:self", type: "person", label: "Private Name", href: "/private" },
  selection: { entityId: "person:PRIVATE-REF:self", entityType: "person", expression: "SECRET SEARCH TERM" },
  lens: "person",
  dimensions: {
    journey2029Active: true,
    journey2029Kind: "person_life",
    journey2029Mode: "organic",
    journey2029SourceSurface: "person",
    privateName: "SECRET FAMILY NAME",
  },
});
const telemetry = buildJourney2029Telemetry("start", {
  context: privateJourneyContext,
  pathId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
});
assert.equal(telemetry.surface, "journey_2029");
assert.equal(telemetry.eventType, "start");
assert.equal(telemetry.options.journeyId, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
assert.deepEqual(telemetry.options.props, {
  journey_kind: "person_life",
  journey_mode: "organic",
  source_surface: "person",
  root_type: "person",
  has_path: true,
});
const telemetryJson = JSON.stringify(telemetry);
for (const forbidden of ["PRIVATE-REF", "Private Name", "SECRET SEARCH TERM", "SECRET FAMILY NAME"]) {
  assert.equal(telemetryJson.includes(forbidden), false, "Journey telemetry must never leak private/root content");
}
assert.equal(buildJourney2029Telemetry("landing", { context: privateJourneyContext }), null);
assert.equal(buildJourney2029Telemetry("save", { context, pathId: "not-a-path-id" }).options.journeyId, null);

// Golden 878: persistence identity (Research Path UUID) and semantic Journey identity
// must coexist. The path UUID remains journey.id after resume; the Golden identity
// is carried inside durable Context dimensions and therefore reopens the same World Journey.
const golden878Context = normalizeResearchContext({
  subject: { id: "1202", type: "number", label: "1202", href: "/world" },
  selection: { entityId: "1202", entityType: "number" },
  lens: "world",
  dimensions: {
    journeySource: "world-golden-878",
    journeySemanticId: "golden:878:v1",
    journeyRoot: 878,
    journeyVisitedValues: [878, 1202],
    journeyMeetingSlugs: ["charvot-barzel-1202"],
  },
  journey: { id: "golden:878:v1", kind: "golden", position: 1, findingId: "charvot-barzel-1202" },
  returnTo: { href: "/world", label: "מסע 878" },
});
const golden878Rep = buildResearchPathRepresentation(golden878Context, {
  href: "/world",
  label: "מסע 878 · 1202",
  surface: "world",
});
assert.equal(golden878Rep.context.dimensions.journeySemanticId, "golden:878:v1");
assert.equal(golden878Rep.context.journey.id, "golden:878:v1");

const golden878Resumed = contextFromResearchPathSnapshot({
  ok: true,
  path_id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  revision_id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  revision_no: 2,
  steps: [{ step_index: 0 }, { step_index: 1 }],
  representation: golden878Rep,
});
assert.equal(golden878Resumed.journey.id, "cccccccc-cccc-4ccc-8ccc-cccccccccccc");
assert.equal(golden878Resumed.journey.kind, "research_path");
assert.equal(golden878Resumed.dimensions.journeySemanticId, "golden:878:v1");
assert.equal(golden878Resumed.dimensions.journeyRoot, 878);
assert.deepEqual(golden878Resumed.dimensions.journeyVisitedValues, [878, 1202]);
assert.equal(resumeHrefFromResearchPath({ ok: true, representation: golden878Rep }), "/world");

// Server contract: direct tables remain closed, the RPC owns auth/ownership and
// user writes can never self-promote governance/publication/access.
for (const fn of ["fn_research_path_append_v1", "fn_research_path_resume_v1", "fn_research_path_fork_v1"]) {
  assert.match(migration, new RegExp(`function public\\.${fn}`));
}
assert.match(migration, /security definer/gi);
assert.match(migration, /auth\.uid\(\)/);
assert.match(migration, /created_by_user_id = v_uid/);
assert.match(migration, /for update/);
assert.match(migration, /p_expected_revision_no/);
assert.match(migration, /revision_conflict/);
assert.match(migration, /'candidate'/);
assert.match(migration, /'private'/);
assert.match(migration, /revoke execute[\s\S]+from public, anon/i);
assert.match(migration, /grant execute[\s\S]+to authenticated, service_role/i);
assert.match(migration, /fn_research_path_steps_valid/);
assert.match(migration, /research_path_revisions_path_save_key_uq/);
assert.match(migration, /research_paths_owner_fork_key_uq/);
assert.match(migration, /pg_advisory_xact_lock/);
assert.match(migration, /research-path-save:/);
assert.equal(/insert into public\.research_plans/i.test(migration), false, "research_plans stays unused in v1");
assert.equal(/insert into public\.journey_saves/i.test(migration), false, "legacy journey_saves is not migrated");

// Runtime integration: loading the latest Path is read-only projection state.
// Only the explicit resumeResearchPath callback may replace session Context.
assert.match(provider, /const \[pathResume, setPathResume\]/);
assert.match(provider, /getLatestResearchPath\(\)\.then/);
assert.match(provider, /only: now restore the stored navigation state/i);
assert.match(provider, /saveCurrentResearchPath/);
assert.match(provider, /resumeResearchPath/);
assert.match(provider, /forkResearchPathSnapshot/);
assert.match(provider, /forkResearchPath/);
assert.match(provider, /research_path_resume_required/);
assert.match(provider, /emitJourney2029\("fork"/);
// The recovery pass loads with the save itself; the provider hands it the session check.
const pathRemote = fs.readFileSync("src/lib/research/researchPathRemote.js", "utf8");
assert.match(provider, /stillOpen: sessionCurrent/);
assert.match(pathRemote, /revision_conflict/);
assert.match(pathRemote, /SAME operation key/);
assert.match(provider, /emitJourney2029\("save"/);
assert.match(provider, /emitJourney2029\("resume"/);
assert.equal(/emitJourney2029\("start"/.test(provider), false, "Path save/resume must not fabricate Journey starts");
// Sync-runtime era: explicit resume commits the restored Context through the same
// principal-bound runtime (which persists it), not a bespoke sessionStorage writer.
assert.match(provider, /actions\.setResearchContext\(next\)/);
assert.match(frame, /data-research-path-resume="available"/);
assert.match(frame, /שמור מסלול/);
assert.match(frame, /המשך מהמסלול השמור/);
assert.match(frame, /המקור והפרסום לא משתנים/);

console.log("Research Path resumability runtime acceptance: PASS");
