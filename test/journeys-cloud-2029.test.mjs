// Journeys in the cloud (337, 26.12.2026): the shared journey system against a REAL throwaway PostgreSQL with the repository's
// research-path migrations and the 14a proposal. One reader, two devices: start anywhere in the palace, keep several journeys,
// save in the cloud and continue on another device exactly where the research stopped. The life journey is refused.
// Nothing here touches the project database. As root initdb refuses, so:
//   unshare -U --map-user=1000 --map-group=1000 node --test test/journeys-cloud-2029.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createResearchContext } from "../src/lib/research/researchContext.js";
import { continueResearchPathContext } from "../src/lib/research/researchPathRuntime.js";
import { createRemoteJourneyStore } from "../src/lib/journeys2029/journeyStore2029.js";
import { saveJourneyFromContext, myJourneys, resumeJourney, stationTrace, stationFromPathStep } from "../src/lib/journeys2029/journeyPath2029.js";
import { METHODS } from "../src/lib/gematria.js";
import { gematriaFindingIdentity } from "../src/lib/research/gematriaFindingIdentity.js";
import { ANNA, BEN, bin, lab, lit } from "./helpers/journeys14aLab2029.mjs";

const value = (method, word) => METHODS.find((m) => m.key === method).fn(word);

// The site's client shape ({ rpc }) over the throwaway database, with the real role switch: a missing grant fails as through the API,
// and a function that is not there answers as PostgREST does (PGRST202), so the store says "not_applied".
const clientOf = (uid, db) => ({
  async rpc(name, args) {
    await db.query(`begin; set local role authenticated; set local request.jwt.claim.sub='${uid}'`);
    try {
      const rows = await db.query(`select public.${name}(${Object.entries(args).map(([k, v]) => `${k} => ${lit(v)}`).join(", ")})`);
      await db.query("commit");
      return { data: JSON.parse(rows[0][0]), error: null };
    } catch (e) {
      await db.query("rollback");
      return { data: null, error: { code: e.code === "42883" ? "PGRST202" : e.code, message: e.message } };
    }
  },
});

// Every room adds a station through the same continueResearchPath call. ctx is the reader's Context on one device.
const room = (ctx, context, options) => { const r = continueResearchPathContext({ ...ctx, ...context }, options); assert.equal(r.ok, true); return r.context; };
const calculator = (ctx, word) => room(ctx, { subject: { id: String(value("רגיל", word)), type: "number", label: `${word} = ${value("רגיל", word)}`, href: `/calculator?q=${encodeURIComponent(word)}` },
  selection: { expression: word, method: "רגיל", resultValue: value("רגיל", word) }, lens: "gematria" }, { href: `/calculator?q=${encodeURIComponent(word)}`, surface: "gematria", reason: "selected_method" });
const hall = (ctx, word, method) => { const href = `/heichal?lab=methods&q=${encodeURIComponent(word)}&m=${encodeURIComponent(method)}`;
  return room(ctx, { subject: { id: String(value(method, word)), type: "number", label: `${word} ב${method} = ${value(method, word)}`, href },
    selection: { expression: word, method, resultValue: value(method, word) }, lens: "heichal" }, { href, surface: "heichal", reason: "selected_method", representation: { verification: "experimental" } }); };
const book = (ctx) => room(ctx, { subject: { id: "ahavat-torah:migdal-oz", type: "book_part", label: "מגדל עוז · שם ה׳ בתורה", href: "/book/ahavat-torah/migdal-oz" },
  selection: { locator: "p6", sourceRef: "ahavat-torah" }, lens: "book" }, { href: "/book/ahavat-torah/migdal-oz#p6", surface: "books", reason: "selected_passage" });
const cipher = (ctx) => room(ctx, { subject: { id: "משיח-טבת-עשירי-1820", type: "cipher", label: "משיח טבת עשירי", href: "/codes/משיח-טבת-עשירי-1820" },
  selection: { term: "משיח טבת עשירי", corpus: "torah", skip: 776, start: 1359 }, lens: "els" }, { href: "/codes/משיח-טבת-עשירי-1820", surface: "els", reason: "selected_finding" });
const numberPage = (ctx, n, phrase) => room(ctx, { subject: { id: String(n), type: "number", label: String(n), href: `/number/${n}` },
  selection: { expression: phrase, method: "ragil", resultValue: n }, lens: "number" }, { href: `/number/${n}`, surface: "number", reason: "selected_method" });

// The page's own reaction to a save: the steps that were sent are done, the journey becomes the saved one.
const afterSave = (ctx, saved) => ({ ...ctx, journey: { ...ctx.journey, id: saved.path_id, revisionNo: saved.revision_no, pendingSteps: [], lastSavedStep: saved.steps.at(-1) } });
const it = (name, run, options) => test(name, { skip: !bin }, () => lab(run, options));

it("start in the calculator, through the hall, the book and the cipher; save in the cloud; continue on another device exactly there", async ({ pg, db }) => {
  const phone = createRemoteJourneyStore({ client: clientOf(ANNA, db) });
  let ctx = createResearchContext({});
  ctx = calculator(ctx, "בראשית");
  ctx = hall(ctx, "בראשית", "מילוי");
  ctx = book(ctx);
  ctx = cipher(ctx);
  assert.equal(value("רגיל", "בראשית"), 913); assert.equal(value("מילוי", "בראשית"), 1829);
  const a = await saveJourneyFromContext(phone, ctx);
  assert.equal(a.ok, true, JSON.stringify(a)); assert.equal(a.revision_no, 1); assert.equal(a.steps.length, 4);
  ctx = afterSave(ctx, a);

  // A second journey, in parallel, started on a number page.
  let other = createResearchContext({});
  other = numberPage(other, 1820, "אין סוף אין קץ אין תכלית אין מספר");
  const b = await saveJourneyFromContext(phone, other);
  assert.equal(b.ok, true); assert.notEqual(b.path_id, a.path_id);

  // Another device, the same account, nothing in memory: the cloud is the only source.
  const desk = createRemoteJourneyStore({ client: clientOf(ANNA, await pg.connect()) });
  const mine = await myJourneys(desk);
  assert.equal(mine.total, 2); assert.equal(mine.partial, undefined, "with 14a the whole list comes back");
  assert.deepEqual(new Set(mine.items.map((j) => j.path_id)), new Set([a.path_id, b.path_id]));

  const back = await resumeJourney(desk, a.path_id, createResearchContext({}));
  assert.equal(back.href, "/codes/משיח-טבת-עשירי-1820", "it opens where the research stopped");
  assert.equal(back.context.selection.term, "משיח טבת עשירי"); assert.equal(back.context.selection.skip, 776); assert.equal(back.context.selection.start, 1359);
  assert.equal(back.context.journey.id, a.path_id);
  const traces = back.stations.map(stationTrace);
  assert.deepEqual(traces.map((t) => t.room), ["המחשבון", "ההיכל", "ספר", "צופן"]);
  assert.deepEqual([traces[0].expression, traces[0].method, traces[0].result], ["בראשית", "רגיל", 913]);
  assert.deepEqual([traces[1].method, traces[1].result, traces[1].verification], ["מילוי", 1829, "experimental"], "the hall result stays experimental");
  // The finding itself has the site's one name, the same as in the calculator, on the number page and in a saved item.
  const named = (methodKey) => gematriaFindingIdentity({ expression: "בראשית", methodKey, methodVersion: 1 }).id;
  assert.deepEqual(traces.map((t) => t.findingId), [named("רגיל"), named("מילוי"), null, null], "a book page and a cipher are not gematria findings");
  assert.equal(traces[2].locator, "p6"); assert.equal(back.stations[2].href, "/book/ahavat-torah/migdal-oz#p6");

  // Back to an exact earlier station: the hall, on the exact method.
  const atHall = await resumeJourney(desk, a.path_id, createResearchContext({}), { index: 1 });
  assert.equal(atHall.context.selection.method, "מילוי"); assert.match(atHall.href, /^\/heichal\?lab=methods/);

  // Continue on the desk: a new station is the next revision of the same journey; the other journey is untouched.
  const more = hall(back.context, "בראשית", "אתבש");
  const a2 = await saveJourneyFromContext(desk, more, { pathId: a.path_id });
  assert.equal(a2.ok, true); assert.equal(a2.revision_no, 2); assert.equal(a2.steps.length, 5);
  assert.equal(stationFromPathStep(a2.steps.at(-1)).picked_from.source, "hall");
  assert.equal((await desk.latest(b.path_id)).revision_no, 1);

  // The phone was behind: its next station is added on top of what the desk saved, never over it.
  const late = await saveJourneyFromContext(phone, numberPage(ctx, 913, "בראשית"), { pathId: a.path_id });
  assert.equal(late.ok, true);
  assert.deepEqual(late.steps.slice(0, 5).map((s) => s.selection?.method ?? null), a2.steps.map((s) => s.selection?.method ?? null), "nothing the desk saved is lost");
  assert.equal(late.revision_no, 3);

  // Saving again with nothing new changes nothing.
  assert.equal((await saveJourneyFromContext(desk, afterSave(more, a2), { pathId: a.path_id })).unchanged, true);
});

it("the life journey is refused in the cloud, and nothing is written", async ({ db }) => {
  const store = createRemoteJourneyStore({ client: clientOf(ANNA, db) });
  let ctx = calculator(createResearchContext({}), "אהבה");
  ctx = room(ctx, { subject: { id: "life", type: "number", label: "מסע החיים", href: "/2029/me/journey" }, selection: { expression: "אהבה" }, lens: "life" },
    { href: "/2029/me/journey", surface: "life_journey_2029", reason: "selected_method" });
  const r = await saveJourneyFromContext(store, ctx);
  assert.deepEqual([r.ok, r.error], [false, "life_journey_private"]);
  assert.equal((await db.query("select count(*) from public.research_path_revisions"))[0][0], "0");
});

it("a branch whose answer was lost is asked for again and stays one branch; branching once more is another", async ({ db }) => {
  const real = clientOf(ANNA, db);
  let lose = false;
  const store = createRemoteJourneyStore({ client: { ...real, rpc: async (name, args) => { const answer = await real.rpc(name, args); return lose ? { data: null, error: { message: "lost" } } : answer; } } });
  const a = await saveJourneyFromContext(store, cipher(hall(calculator(createResearchContext({}), "בראשית"), "בראשית", "מילוי")));
  const branches = async () => Number((await db.query(`select count(distinct path_id) from public.research_path_revisions where path_id <> '${a.path_id}'`))[0][0]);
  lose = true;
  assert.equal((await store.fork(a.path_id, a.revision_id, 1)).ok, false);
  assert.equal(await branches(), 1, "the server made it; only the answer was lost");
  lose = false;
  const branch = await store.fork(a.path_id, a.revision_id, 1);
  assert.equal(branch.ok, true); assert.equal(branch.steps.length, 2);
  assert.equal(await branches(), 1, "the same branch came back");
  assert.notEqual((await store.fork(a.path_id, a.revision_id, 1)).path_id, branch.path_id);
  assert.equal((await store.latest(a.path_id)).steps.length, 3, "the journey it came from is untouched");
});

it("a station chosen after going back to the middle is saved with the station it left from", async ({ db }) => {
  const store = createRemoteJourneyStore({ client: clientOf(ANNA, db) });
  const a = await saveJourneyFromContext(store, cipher(hall(calculator(createResearchContext({}), "בראשית"), "בראשית", "מילוי")));
  const back = await resumeJourney(store, a.path_id, createResearchContext({}), { index: 0 });
  const saved = await saveJourneyFromContext(store, hall(back.context, "בראשית", "אתבש"), { pathId: a.path_id });
  assert.equal(saved.ok, true, JSON.stringify(saved));
  assert.deepEqual((await store.latest(a.path_id)).steps.map((s) => s.transition ?? null), [null, null, null, "branch:0"]);
});

it("another reader cannot open my journey", async ({ db }) => {
  const mine = createRemoteJourneyStore({ client: clientOf(ANNA, db) });
  const a = await saveJourneyFromContext(mine, calculator(createResearchContext({}), "שלום"));
  const ben = createRemoteJourneyStore({ client: clientOf(BEN, db) });
  assert.equal(await resumeJourney(ben, a.path_id, createResearchContext({})), null);
  assert.equal((await myJourneys(ben)).total, 0);
});

it("before 14a is applied: saving and continuing work on the live functions; the list honestly shows only the latest journey", async ({ pg, db }) => {
  const phone = createRemoteJourneyStore({ client: clientOf(ANNA, db) });
  const a = await saveJourneyFromContext(phone, cipher(book(calculator(createResearchContext({}), "בראשית"))));
  assert.equal(a.ok, true);
  const desk = createRemoteJourneyStore({ client: clientOf(ANNA, await pg.connect()) });
  const mine = await myJourneys(desk);
  assert.equal(mine.partial, "list_not_applied"); assert.equal(mine.total, 1); assert.equal(mine.items[0].path_id, a.path_id);
  const back = await resumeJourney(desk, a.path_id, createResearchContext({}));
  assert.equal(back.href, "/codes/משיח-טבת-עשירי-1820");
}, { apply: "" });
