import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localPgBin, startLocalPg } from "./helpers/els-matrix-reading-durable-jobs-local-pg.mjs";
import { admitMessage } from "../src/lib/research/gematriaIntake2029.js";
import { newestGematria } from "../src/lib/research/homeNewGematria2029.js";
import { currentYears2029, yearLabel2029 } from "../src/lib/research/gematriaTime2029.js";
import { timeFindings2029 } from "../src/lib/research/timeFindings2029.js";

// 337 · the intake and the publication as ONE whole. A message enters by the live proof functions, the proposal admits it, and then the LIVE READERS of the
// surfaces (home, statistics, researcher page, number page, number dossier, community, tree) are asked, letter for letter as they are in Production (24.12.2026).
// Isolated throwaway PostgreSQL. The project database is never touched. The finding texts here are examples written for the test.
// As root initdb refuses, so: unshare -U --map-user=1000 --map-group=1000 node --test test/gematria-intake-surfaces-337.test.mjs
const DIR = "docs/reviews/gematria-intake-method-337-20261224/";
const file = p => readFileSync(new URL("../" + DIR + p, import.meta.url), "utf8");
const KANDRO = "e4fc2c19-9669-49e5-9564-d27cc3558f67", YANIV = "d0fe09cd-ccc2-4f37-9c94-0de9e75e2b86", WRITER = "33333333-3333-4333-8333-333333333333";
const BOSS = "99999999-9999-4999-8999-999999999999", GILUI = "577013e0-5b23-44f8-a26b-f835edfbd496", TORAT = "44444444-4444-4444-8444-444444444444", BLAZE = "55555555-5555-4555-8555-555555555550";
const PHONE = { [KANDRO]: "972500000001", [YANIV]: "972500000002", stranger: "972500000009" };   // invented numbers
const q = s => s == null ? "null" : "'" + String(s).replace(/'/g, "''") + "'";
const bin = localPgBin();

async function open() {
  const pg = startLocalPg(bin);
  try {
    const db = await pg.connect();
    await db.query(file("fixture/live-schema-and-engine.sql"));
    await db.query(file("fixture/live-surfaces.sql"));
    await db.query(`create extension if not exists "uuid-ossp" schema extensions`);
    await db.query(`insert into public.users values ('${BOSS}','admin');
      insert into public.contributors(id, slug, display_name, wa_names, phone, dossier_settings) values
        ('${KANDRO}','shachar-kandro','יצחק שחר קנדרו', array['שחר יצחק קנדרו'], '${PHONE[KANDRO]}', '{"general_feed_enabled":"true"}'),
        ('${YANIV}','yaniv-levi','יניב לוי','{}', '${PHONE[YANIV]}', '{"general_feed_enabled":"true","wa_page_only":"true"}'),
        ('${WRITER}','someone','חבר קהילה','{}', null, '{}');
      insert into public.channel_ingest_sources(id, channel, chat_id, admin_only, enabled, intake_mode) values ('${GILUI}','gilui-yomi','gilui@g.us',false,true,'research_first'),
        ('${TORAT}','torat-haremez','torat@g.us',false,true,'research_first'), ('${BLAZE}','blaze-888','blaze@g.us',false,true,'research_first');`);
    await db.query(file("01-apply.PROPOSAL.sql"));
    const val = async sql => (await db.query(sql))[0]?.[0];
    const json = async sql => JSON.parse(await val(sql));
    const as = async (uid, sql) => { await db.query(`select set_config('request.jwt.claim.sub', ${q(uid || "")}, false)`); return val(sql); };
    let n = 0;
    // The same three calls the ingest makes: the row, the proof (identity by phone, on the server), and the admission.
    const receive = async (who, text, { source = GILUI, channel = "gilui-yomi", chat = "gilui@g.us", media = null, at = "now() + interval '1 second'" } = {}) => {
      const id = `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`, kind = media && `${media}Message`, mime = media === "video" ? "video/mp4" : "image/jpeg";
      let ref = null;
      if (media) ref = "storage-object:" + await val(`insert into storage.objects(bucket_id, name, metadata) values ('submission-inbox', 'in/${id}', '{"mimetype":"${mime}","size":"1000"}') returning id`);
      await db.query(`insert into public.channel_updates(id, text, source, status, channel, created_at, ext_msg_id, image_url, group_source_intake_public) values ('${id}', ${q(text)}, 'auto', 'intake', '${channel}', ${at}, 'wa-${id}', ${q(ref)}, true)`);
      const proof = await json(`select public.record_channel_update_group${media ? "_media" : ""}_proof_v1('${id}', '${source}', 'wa-${id}', '${chat}', '${PHONE[who]}@c.us', true, '${kind || "textMessage"}')`);
      if (media && proof.publishable) {
        const path = await val(`select 'sod1820/2029/${media}/' || to_char(created_at at time zone 'UTC', 'YYYY/MM') || '/' || extensions.uuid_generate_v5('6f0c2f4e-1b1d-5b8a-9c3e-2029a5e7d1c0'::uuid, 'wa-channel:' || channel || ':' || ext_msg_id) || '/original.${media === "video" ? "mp4" : "jpg"}' from public.channel_updates where id = '${id}'`);
        await db.query(`insert into storage.objects(bucket_id, name, metadata) values ('media', '${path}', '{"mimetype":"${mime}","size":"1000"}')`);
        proof.recorded = await json(`select public.record_group_source_public_media_v1('${id}', '${path}')`);
      }
      const rpc = async (name, a) => { try { return { data: await json(`select public.${name}('${a.p_update_id}', ${q(JSON.stringify(a.p_claims))}::jsonb, ${q(JSON.stringify(a.p_unread))}::jsonb)`) }; } catch (e) { return { error: e }; } };
      return { id, proof, ...(await admitMessage(rpc, id, text)) };
    };
    // What a visitor gets from every surface about one phrase. All live readers; none of them was changed for this test except gematria_word_method_value_v1 (01-apply).
    const surfaces = async (phrase, { value, method, slug, cid }) => {
      await db.query("select pg_stat_force_next_flush()"); await db.query("select pg_stat_clear_snapshot()");
      const feed = await json("select public.discovery_center_feed_v1()");
      const lookup = await db.query(`select method, value from public.fn_number_lookup_2029_page(${value}) where phrase = ${q(phrase)} order by method`);
      return {
        feed, home: newestGematria(feed).filter(x => x.phrase === phrase).map(x => [x.value, x.method, x.creditSlug]),
        researcher: await db.query(`select excerpt from public.writer_public_material_v1('${cid}', 'gematria') where title = ${q(phrase)}`),
        number: lookup.filter(r => r[0] === method).length, dossier: JSON.stringify((await json(`select public.number_dossier_json(${value})`)).methods).includes(phrase),
        stats: await json(`select public.research_findings_v1('number', '${value}')`), mine: await json(`select public.research_findings_v1('researcher', '${slug}')`),
      };
    };
    return { pg, db, val, json, as, receive, surfaces };
  } catch (e) { pg.stop(); throw e; }
}

test("the six cases, from the message to every surface", { skip: !bin, timeout: 110000 }, async t => {
  const { pg, db, val, json, as, receive, surfaces } = await open();
  const everywhere = (s, { value, method }, label) => {
    assert.equal(s.home.length, 1, `${label}: home, once`); assert.deepEqual(s.home[0].slice(0, 2), [value, method], `${label}: home, value and method`);
    assert.equal(s.researcher.length, 1, `${label}: the researcher's page, once`); assert.equal(s.number, 1, `${label}: the number page under its method`);
    assert.equal(s.stats.findings, 1, `${label}: counted once in the number`); assert.equal(s.stats.stages.research, 1); assert.equal(s.stats.stages.promo, 1);
  };
  try {
    await t.test("1 · a community writer's gematria that the owner approved", async () => {
      await db.query(`insert into public.research_contributions(id, author_contributor_id, author_name, status, intent, origin, target_type, target_id, body, gematria_claim)
        values ('66666666-6666-4666-8666-666666666661', '${WRITER}', 'חבר קהילה', 'published', 'gematria', 'community', 'number', '1237', 'התגלות = 1237 מסתתר', '{"claim":"התגלות = 1237 מסתתר"}')`);
      const before = await json("select public.research_findings_v1('number','1237')");
      assert.deepEqual([before.findings, before.stages.research], [1, 0], "a contribution waits: it is not research yet");
      const r = JSON.parse(await as(BOSS, "select public.promote_finding_to_dict('66666666-6666-4666-8666-666666666661')"));
      assert.deepEqual([r.added, r.methods], [["התגלות"], { "התגלות": "מסתתר" }]);
      const s = await surfaces("התגלות", { value: 1237, method: "מסתתר", slug: "someone", cid: WRITER });
      everywhere(s, { value: 1237, method: "מסתתר" }, "community");
      assert.deepEqual(s.stats.in_several_sources, 1, "the contribution and the word are one finding from two sources");
    });

    await t.test("2 · Kandro, automatic from the group", async () => {
      const r = await receive(KANDRO, "מתן כהנא = 566");
      assert.deepEqual([r.proof.identity_basis, r.claims[0].result, r.claims[0].method], ["verified_phone_unique", "published", "רגיל"]);
      const s = await surfaces("מתן כהנא", { value: 566, method: "רגיל", slug: "shachar-kandro", cid: KANDRO });
      everywhere(s, { value: 566, method: "רגיל" }, "Kandro"); assert.equal(s.home[0][2], "shachar-kandro"); assert.ok(s.dossier);
    });

    await t.test("3 · Yaniv Levi, automatic from the group, in a method that is not regular", async () => {
      const r = await receive(YANIV, "ויהי אור = 720 *מילוי*", { source: TORAT, channel: "torat-haremez", chat: "torat@g.us" });
      assert.deepEqual([r.claims[0].result, r.claims[0].method], ["published", "מילוי"]);
      const s = await surfaces("ויהי אור", { value: 720, method: "מילוי", slug: "yaniv-levi", cid: YANIV });
      everywhere(s, { value: 720, method: "מילוי" }, "Yaniv"); assert.equal(s.home[0][2], "yaniv-levi"); assert.ok(s.dossier);
    });

    await t.test("4 · a finding of this year appears in «העת הזאת» by itself, and leaves it when the year changes", async () => {
      const now = currentYears2029(), year = yearLabel2029({ calendar: "hebrew", year: now.hebrew }).replace("״", ""), phrase = `גאולה ${year}`, value = Number(await val(`select public.fn_ragil(${q(phrase)})`));
      assert.equal((await receive(YANIV, `${phrase} = ${value} רגיל`)).claims[0].result, "published");
      const s = await surfaces(phrase, { value, method: "רגיל", slug: "yaniv-levi", cid: YANIV });
      assert.equal(s.home.length, 1);
      const engine = await import("../src/lib/gematria.js");
      const rows = (await db.query("select id, phrase, source, other_method, created_at from public.gematria_words g where public.gematria_public_word_eligible(g.id)")).map(([id, phrase, source, other_method, created_at]) => ({ id, phrase, source, other_method, created_at }));
      assert.deepEqual(timeFindings2029(rows, { engine, now }).map(x => [x.phrase, x.value, x.method]), [[phrase, value, "רגיל"]], "only the finding with this year in it, from the same row");
      assert.deepEqual(timeFindings2029(rows, { engine, now: { hebrew: now.hebrew + 1, gregorian: now.gregorian + 1 } }), [], "next year it is no longer «now», with no manual update");
      assert.deepEqual(timeFindings2029([{ ...rows.find(x => x.phrase === phrase), other_method: null }], { engine, now }), [], "a finding without a method is not shown as regular");
    });

    await t.test("5 · more evidence for the same finding is not counted twice", async () => {
      const count = async () => { const s = await json("select public.research_findings_v1('number','566')"); return [s.findings, s.records]; };
      const words = await val("select count(*) from public.gematria_words"), [f0, r0] = await count();
      const again = await receive(YANIV, "עוד רמז: מתן כהנא = 566", { source: TORAT, channel: "torat-haremez", chat: "torat@g.us" });   // another researcher, another group
      assert.equal(again.claims[0].result, "linked");
      const [f1, r1] = await count();
      assert.deepEqual([f0, f1, r1 - r0], [1, 1, 1], "one finding, one more evidence record");
      assert.equal(await val("select count(*) from public.gematria_words"), words, "no second word");
      const s = await surfaces("מתן כהנא", { value: 566, method: "רגיל", slug: "shachar-kandro", cid: KANDRO });
      assert.equal(s.home.length, 1); assert.equal(s.home[0][2], "shachar-kandro", "the first finder keeps the credit");
      assert.equal((await receive(KANDRO, "מתן כהנא = 566")).claims[0].result, "linked"); assert.deepEqual((await count())[0], 1);
    });

    await t.test("6 · a finding without a method stays for clarification, and is not shown as regular anywhere", async () => {
      // אחד = 13 גם ברגיל וגם בסידורי: שתי שיטות מתאימות ולא נאמר באיזו.
      const r = await receive(KANDRO, "אחד = 13");
      assert.deepEqual([r.claims[0].result, r.claims[0].reason], ["review", "method_ambiguous"]);
      const bare = await val("select public.wa_add_word('כתר עליון', 'יניב לוי')"); assert.equal(bare, "queued");
      const id = await val("select id from public.gematria_words where phrase = 'כתר עליון'");
      assert.equal(await as(BOSS, `select public.wa_word_review('${id}', 'approve')`), "method_missing", "even an approval does not turn it into a regular finding");
      assert.equal(await as(BOSS, "select public.admin_add_word('מגדל אור')"), "method_missing");
      await db.query(`update public.contributors set media = '[{"f":"x"}]' where id = '${YANIV}'`);
      const card = JSON.parse(await as(BOSS, "select public.admin_promote_contrib_card('yaniv-levi', 'x', array['שער השמים'])"));
      assert.deepEqual(card.no_method, ["שער השמים"]);
      await as("", "select 1");
      for (const phrase of ["אחד", "כתר עליון", "מגדל אור", "שער השמים"]) {
        const value = Number(await val(`select public.fn_ragil(${q(phrase)})`)), s = await surfaces(phrase, { value, method: "רגיל", slug: "yaniv-levi", cid: YANIV });
        assert.deepEqual([s.home.length, s.researcher.length, s.number, s.dossier, s.stats.findings], [0, 0, 0, false, 0], phrase);
      }
      assert.equal(await as(BOSS, `select public.wa_word_review('${id}', 'approve', 'רגיל', 786)`), "approved", "naming the method is what publishes it");
      assert.equal(await val("select extracted from public.word_review_queue where reason = 'method_ambiguous'"), "אחד", "and it waits in the review list with its reason");
    });

    await t.test("pictures and sources: the picture stays with its message, and a claim in its caption is a finding", async () => {
      const r = await receive(KANDRO, "ימות המשיח = 819\nhttps://example.org/a", { media: "image" });
      assert.deepEqual([r.proof.publishable, r.proof.recorded.ok, r.claims[0].result], [true, true, "published"]);
      const rows = await db.query("select id, body, contributor_slug, media_kind, media_url from public.world_group_source_arrivals_v2(40)");
      const row = rows.find(x => x[0] === r.id);
      assert.deepEqual([row[2], row[3], /\/media\/sod1820\/2029\/image\//.test(row[4]), row[1].includes("[קישור]")], ["shachar-kandro", "image", true, true], "community: the whole picture with its credit; the address itself is not shown");
      assert.equal(await val(`select source_ref from public.research_objects where id = '${r.claims[0].research_object_id}'`), `channel_updates:${r.id}`, "the finding keeps the way back to the message and its picture");
      assert.equal(await val("select count(*) from public.gallery_images"), "0", "today a group picture does not enter the reality stream by itself");
      const quiet = await receive(YANIV, "📷 עדכון", { media: "image" });
      assert.deepEqual([quiet.proof.publishable, quiet.claims], [true, []], "a picture with no caption is shown as it is, and no finding is invented from it");
      const unknown = await receive("stranger", "יום הדין = 125", { media: "image" });
      assert.deepEqual([unknown.proof.identity_basis, unknown.proof.publishable, unknown.reason], ["unverified", false, "identity_not_proven"]);
      const all = JSON.stringify(await db.query("select id, body, media_url from public.world_group_source_arrivals_v2(40)"));
      assert.ok(!all.includes(unknown.id) && !/972500|example\.org/.test(all));
    });

    await t.test("the tree: a published finding stands under its number; a place of its own is a separate decision", async () => {
      const s = await json("select public.research_findings_v1('all')");
      assert.equal(s.stages.tree, 0, "no node is created by a calculation (reality_graph_law v4)");
      assert.ok(s.stages.promo >= 5); assert.ok(s.researchers.some(x => x.slug === "yaniv-levi") && s.researchers.some(x => x.slug === "shachar-kandro"));
    });
  } finally { pg.stop(); }
});
