import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localPgBin, startLocalPg } from "./helpers/els-matrix-reading-durable-jobs-local-pg.mjs";
import { extractCandidates, trailingMethods } from "../src/lib/analysisFlow.js";
import { admitMessage, intakeClaims } from "../supabase/functions/_shared/gematriaIntake.source.js";

// 337 · one intake for every researcher, the method is always kept, one approval publishes.
// The proposal runs against a REAL throwaway PostgreSQL holding the live schema and the live engine functions. The project database is never touched.
// As root initdb refuses, so: unshare -U --map-user=1000 --map-group=1000 node --test test/gematria-intake-method-337.test.mjs
const DIR = "docs/reviews/gematria-intake-method-337-20261224/";
const file = p => readFileSync(new URL("../" + DIR + p, import.meta.url), "utf8");
// GEMATRIA_REAL_FILE: a private file with the messages that are not public yet. This repository is public, so they are never committed.
const waiting = process.env.GEMATRIA_REAL_FILE ? JSON.parse(readFileSync(process.env.GEMATRIA_REAL_FILE, "utf8")).messages : [];
const real = [...JSON.parse(file("fixture/real-messages.json")).messages, ...waiting];
const KANDRO = "e4fc2c19-9669-49e5-9564-d27cc3558f67", YANIV = "d0fe09cd-ccc2-4f37-9c94-0de9e75e2b86", OTHER = "33333333-3333-4333-8333-333333333333";
const BOSS = "99999999-9999-4999-8999-999999999999", SRC = "577013e0-5b23-44f8-a26b-f835edfbd496", ADMIN_GROUP = "44444444-4444-4444-8444-444444444444";
const q = s => s == null ? "null" : "'" + String(s).replace(/'/g, "''") + "'";
const bin = localPgBin();

test("the method the writer put after the number is read, and nothing is guessed", () => {
  const one = s => { const c = extractCandidates(s).filter(x => x.type === "explicit-claim"); return c.map(x => [x.value, x.method || null]); };
  assert.deepEqual(one("יום אחד הוא יודע ליהוה = 787 גדול"), [[787, "גדול"]]);
  assert.deepEqual(one("התגלות (מסתתר) = 1237"), [[1237, "מסתתר"]], "a method before the number still wins");
  assert.deepEqual(one("מתן כהנא = 566"), [[566, null]]);
  assert.equal(trailingMethods(" גדולה מאוד").method, null, "«גדולה» is a word, not the method «גדול»");
  assert.equal(trailingMethods(" 2026 מילוי").method, null, "a method that belongs to another number is not taken for this one");
});

test("the real messages of both researchers are read line by line", () => {
  const by = id => intakeClaims(real.find(m => m.id.startsWith(id)).lines.join("\n"));
  assert.deepEqual(intakeClaims("*בְּרֵאשִׁית בָּרָא* = 488 אלבם\n👑 וַיְהִי אוֹר  = 720 *מילוי*").claims, [{ phrase: "בראשית ברא", value: 488, method: "אלבם" }, { phrase: "ויהי אור", value: 720, method: "מילוי" }]);
  assert.deepEqual(by("60ee").claims.map(c => [c.value, c.method]), [[1237, null], [2026, "מילוי"], [5787, "ריבוע"]]);
  assert.deepEqual(by("8d30").claims.map(c => c.method), [null, "מסתתר", "מסתתר", null]);
  assert.ok(by("8d30").claims.every(c => !/[*()]/.test(c.phrase)));
  assert.deepEqual(intakeClaims("עומר אדם = 361 · משיח בא = 361 · אסון = 361").unread.length, 1, "a line that is not fully read goes to review");
  assert.deepEqual(intakeClaims("ובהתאם לכך הפסוק: *וגאלך קדוש ישראל=1011!* (ישעיהו)").claims, [{ phrase: "וגאלך קדוש ישראל", value: 1011, method: null }], "the words that introduce the finding are not part of it");
  assert.deepEqual(intakeClaims("בוקר טוב, נפגש ב-12:30"), { claims: [], unread: [] });
});

async function open() {
  const pg = startLocalPg(bin);
  try { return await fill(pg); } catch (e) { pg.stop(); throw e; }
}
async function fill(pg) {
  const db = await pg.connect();
  await db.query(file("fixture/live-schema-and-engine.sql"));
  await db.query(`insert into public.users values ('${BOSS}','admin');
    insert into public.contributors(id, slug, display_name, wa_names) values ('${KANDRO}','shachar-kandro','יצחק שחר קנדרו', array['שחר יצחק קנדרו']), ('${YANIV}','yaniv-levi','יניב לוי','{}'), ('${OTHER}','someone','חוקר אחר','{}');
    insert into public.channel_ingest_sources(id, channel, chat_id, admin_only, enabled, intake_mode) values ('${SRC}','gilui-yomi','fixture@g.us',false,true,'research_first'), ('${ADMIN_GROUP}','ki-la-hamelucha-gematria','fixture2@g.us',true,true,'research_first');
    insert into public.gematria_words(phrase, source, other_method, is_verified, is_published, visibility_reason) values
      ('ימין ושמאול תפרצי','יניב לוי','מילוי',true,true,null), ('תפרצי בתשפז','יניב לוי','ריבוע',true,true,null),
      ('גדעון איזנקוט ראש הממשלה','יצחק שחר קנדרו','רגיל',true,true,null), ('רוסיה איראן סין ארהב','יצחק שחר קנדרו','מסתתר',true,true,null),
      ('בית המקדש השלישי','יצחק שחר קנדרו',null,false,false,'pending_wa'), ('כח המשיח השליטה בתודעה','wa-vip',null,true,true,'verified'),
      ('שלום רב','excel_import',null,true,false,'rejected_by_admin');`);
  const val = async sql => (await db.query(sql))[0]?.[0];
  const as = async (uid, sql) => { await db.query(`select set_config('request.jwt.claim.sub', ${q(uid || "")}, false)`); return val(sql); };
  let n = 0;
  const msg = async (text, o = {}) => {
    const id = o.id || `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`, who = o.who || YANIV, src = o.src || SRC;
    await db.query(`insert into public.channel_updates(id, text, source, status, channel, contributor_id, created_at, private_reason, ext_msg_id, group_source_intake_public) values ('${id}', ${q(text)}, 'auto', ${q(o.status || "intake")}, ${q(o.channel || "gilui-yomi")}, '${who}', ${o.at || "now() + interval '1 minute'"}, ${q(o.priv)}, '${id}', ${!o.reply})`);
    if (o.proof !== false) await db.query(`insert into public.channel_update_group_proof(update_id, source_id, channel, ext_msg_id, group_chat_id, sender_jid, identity_contributor_id, identity_basis, incoming, text_only, held_at) values ('${id}','${src}',${q(o.channel || "gilui-yomi")},'${id}','fixture@g.us','fixture@c.us',${o.basis ? "null" : q(who)},${q(o.basis || "verified_phone_unique")},true,true,${o.held ? "now()" : "null"})`);
    return id;
  };
  const rpc = async (name, a) => { try { return { data: JSON.parse(await val(`select public.${name}('${a.p_update_id}', ${q(JSON.stringify(a.p_claims))}::jsonb, ${q(JSON.stringify(a.p_unread))}::jsonb)`)) }; } catch (e) { return { error: e }; } };
  const send = async (text, o) => { const id = await msg(text, o); return { id, ...(await admitMessage(rpc, id, text)) }; };
  return { pg, db, val, as, msg, rpc, send };
}
const brief = r => r.claims.map(c => `${c.phrase}=${c.value} ${c.method || c.reason}:${c.result}`);

test("end to end on the real findings of both researchers", { skip: !bin, timeout: 90000 }, async t => {
  const { pg, db, val, as, rpc, send, msg } = await open();
  try {
    // Order decided by ZURIEL: package #1808 first. Without its reader the proposal stops and changes nothing.
    await assert.rejects(db.query(file("01-apply.PROPOSAL.sql")), /install #1808/);
    await db.query("rollback; create function public.fn_research_finding_records_v1() returns int language sql as 'select 1'");
    await db.query(file("01-apply.PROPOSAL.sql"));

    await t.test("each real message: what is published, what is linked, what goes to review", async () => {
      const out = {};
      for (const m of real) out[m.id.slice(0, 4)] = await send(m.lines.join("\n"), { id: m.id, who: m.who === "kandro" ? KANDRO : YANIV, status: m.status });
      for (const r of Object.values(out)) assert.equal(r.ok, true, JSON.stringify(r));
      assert.deepEqual(brief(out["8d30"]), ["גדעון איזנקוט ראש הממשלה=1237 רגיל:linked", "רוסיה איראן סין ארהב=1237 מסתתר:linked", "ה ת ח ל ה ח ד ש ה=1237 mismatch:review", "מתן כהנא=566 רגיל:published"]);
      assert.deepEqual(brief(out["60ee"]), ["ימין ושמאול תפרצי=1237 mismatch:review", "ימין ושמאול תפרצי=2026 מילוי:linked", "תפרצי בתשפז=5787 ריבוע:linked"]);
      // The same shapes as the waiting messages, with phrases that are already public.
      const shape = await send("בְּרֵאשִׁית בָּרָא = 488 אלבם\nוַיְהִי אוֹר = 720 מילוי\nתורת הצופן = 1237\nשמע ישראל = 1292  אותיות אחרי\nאֱמֶת  =  1641  (ריבוע 483)");
      assert.deepEqual(brief(shape), ["בראשית ברא=488 אלבם:published", "ויהי אור=720 מילוי:published", "תורת הצופן=1237 רגיל:published", "שמע ישראל=1292 אותיות אחרי:published",
        "אמת=1641 קדמי:published", "אמת=483 ריבוע:linked"], "two methods of one phrase: one word, two proofs");
      // The three waiting messages, when their private file is given.
      const waits = waiting.flatMap(m => brief(out[m.id.slice(0, 4)]).map(x => x.split(":")[1]));
      assert.ok(waits.every(x => ["published", "linked"].includes(x)), waits.join());
      if (process.env.SHOW) for (const [k, r] of Object.entries(out)) console.log(k, brief(r));
    });

    await t.test("one row, right credit, right method and value in the one reader every surface uses", async () => {
      const rows = await db.query(`select g.phrase, g.source, m.method_key, m.value, m.label from public.gematria_words g cross join lateral public.gematria_word_method_value_v1(g.id, null) m where g.visibility_reason = 'standing_grant' order by g.phrase`);
      const map = Object.fromEntries(rows.map(r => [r[0], r.slice(1)]));
      assert.deepEqual(map["בראשית ברא"], ["יניב לוי", "אלבם", "488", "אלבם"]);
      assert.deepEqual(map["שמע ישראל"], ["יניב לוי", "אותיות אחרי", "1292", "אותיות אחרי"], "a method without a column is no longer shown as regular");
      assert.deepEqual(map["מתן כהנא"], ["יצחק שחר קנדרו", "רגיל", "566", "רגיל"]);
      assert.equal(await val(`select count(*) from (select fn_normalize_for_calc(phrase) from public.gematria_words group by 1 having count(*) > 1) d`), "0", "no phrase twice");
      assert.equal(await val(`select count(*) from public.gematria_words g, public.gematria_word_method_value_v1(g.id, null) m where fn_normalize_for_calc(phrase) = 'אמת' and m.method_key = 'קדמי' and m.label = 'משולש' and m.value = 1641`), "1");
      assert.equal(await val(`select label from public.gematria_words g, public.gematria_word_method_value_v1(g.id, null) where phrase = 'כח המשיח השליטה בתודעה'`), "חישוב רגיל · שיטת הגילוי לא נרשמה");
    });

    await t.test("the evidence is kept once and does not show the same finding twice", async () => {
      assert.equal(await val(`select count(*) from public.research_objects where terms[1] in ('בראשית ברא','ויהי אור') and privacy_scope = 'public_candidate' and status = 'approved'`), "2");
      const r = await send("כח המשיח השליטה בתודעה = 1237");
      assert.equal(r.claims[0].result, "linked");
      assert.equal(await val(`select privacy_scope || (meta #>> '{governance,published}') || contributor from public.research_objects where id = '${r.claims[0].research_object_id}'`), "publictrueיניב לוי", "a second finder is public evidence on the same word");
      assert.equal(await val(`select coalesce(other_method,'') || source from public.gematria_words where phrase = 'כח המשיח השליטה בתודעה'`), "wa-vip", "someone else's word is not relabelled");
    });

    await t.test("sending the same message again adds nothing", async () => {
      const before = await db.query("select (select count(*) from public.gematria_words), (select count(*) from public.research_objects), (select sum(hits) from public.word_review_queue)");
      for (const m of real) {
        const { claims, unread } = intakeClaims(m.lines.join("\n"));
        const { data } = await rpc("gematria_intake_message_v1", { p_update_id: m.id, p_claims: claims, p_unread: unread });
        assert.ok(data.claims.every(c => ["already", "review"].includes(c.result)), JSON.stringify(data));
      }
      assert.deepEqual(await db.query("select (select count(*) from public.gematria_words), (select count(*) from public.research_objects), (select sum(hits) from public.word_review_queue)"), before);
    });

    await t.test("closed doors: identity, time, group, privacy, hold, no grant", async () => {
      const no = async (o, reason) => assert.equal((await send("תורת הצופן הגדול = 1", o)).reason, reason);
      await no({ proof: false }, "identity_not_proven");
      await no({ basis: "unverified" }, "identity_not_proven");
      await no({ at: "now() - interval '1 day'" }, "before_grant");
      await no({ held: true }, "message_held");
      await no({ reply: true }, "message_closed");
      await no({ priv: "personal", status: "private" }, "message_private");
      await no({ status: "off" }, "message_private");
      await no({ who: OTHER }, "no_grant");
      await no({ src: ADMIN_GROUP, channel: "ki-la-hamelucha-gematria" }, "group_not_public");
    });

    await t.test("unclear, wrong, sensitive and closed findings wait for the owner", async () => {
      const one = async s => (await send(s)).claims[0];
      assert.equal((await one("דור אחרון לביאת משיח = 1277")).reason, "mismatch");
      assert.equal((await one("משיח בן דוד = 424 מסתתר")).reason, "mismatch", "a named method is never replaced by one that happens to fit");
      assert.equal((await one("רצח ראש העיר = 1080")).result, "review");
      assert.equal((await one("יצחק שחר קנדרו משיח = 1375")).result, "review");
      const sens = await val("select public.fn_ragil('רצח ראש העיר')"), person = await val("select public.fn_ragil('יצחק שחר קנדרו צדיק')"), closed = await val("select public.fn_ragil('שלום רב')");
      assert.equal((await one(`רצח ראש העיר = ${sens}`)).reason, "sensitive_person");
      assert.equal((await one(`יצחק שחר קנדרו צדיק = ${person}`)).reason, "person_of_the_system");
      assert.equal((await one(`שלום רב = ${closed}`)).reason, "word_closed_by_admin");
      const id = await msg("בוקר טוב"), lie = await rpc("gematria_intake_message_v1", { p_update_id: id, p_claims: [{ phrase: "דור אחרון לביאת משיח", value: 1276 }], p_unread: [] });
      assert.equal(lie.data.claims[0].reason, "not_in_source", "a claim that is not in the message is not accepted");
    });

    await t.test("cancel and add a researcher with a row, no code", async () => {
      assert.match(await as(BOSS, `select public.admin_researcher_grant_revoke_v1('${YANIV}', null, 'בדיקה')`), /"revoked": 3/);
      assert.equal((await send("דור אחרון לביאת משיח = 1276")).reason, "no_grant");
      assert.match(await as(BOSS, `select public.admin_researcher_grant_v1('${OTHER}', 'gilui-yomi', 'בדיקה')`), /"ok": true/);
      assert.equal((await send("דור אחרון לביאת משיח = 1276", { who: OTHER })).claims[0].result, "published");
      assert.match(await as(BOSS, `select public.admin_researcher_grant_v1('${OTHER}', 'ki-la-hamelucha-gematria', 'בדיקה')`), /not_a_proven_public_group/);
      await assert.rejects(as(YANIV, `select public.admin_researcher_grant_v1('${YANIV}', 'gilui-yomi', 'x')`), /admin only/);
      await db.query("set role authenticated");
      await assert.rejects(db.query("select * from public.researcher_publish_grants"), /permission denied/);
      await assert.rejects(db.query(`select public.gematria_intake_message_v1('${real[0].id}', '[]', '[]')`), /permission denied/);
      await db.query("reset role");
    });

    await t.test("one approval publishes, with the method, from every path", async () => {
      const id = await val("select id from public.gematria_words where phrase = 'בית המקדש השלישי'");
      assert.equal(await as(BOSS, `select public.wa_word_review('${id}', 'approve', 'מסתתר', 1516)`), "method_check:mismatch");
      assert.equal(await as(BOSS, `select public.wa_word_review('${id}', 'approve', null, 1516)`), "approved");
      assert.equal(await val(`select public.gematria_public_word_eligible('${id}')::text || other_method from public.gematria_words where id = '${id}'`), "trueרגיל");
      assert.equal(await val("select public.wa_add_word('עלות השחר', 'wa-x', null, 1237, 'מסתתר')"), "queued");
      assert.equal(await as(BOSS, "select public.admin_add_word('עלות השחר')"), "added", "adding a waiting phrase publishes it");
      assert.equal(await val("select other_method || is_published from public.gematria_words where phrase = 'עלות השחר'"), "מסתתרtrue");
      assert.equal(await as(BOSS, "select public.admin_add_word('הנה מקום יהוה', '{\"ragil\": 5}', 'משולש', 1237)"), "added");
      assert.equal(await val("select other_method || ragil from public.gematria_words where phrase = 'הנה מקום יהוה'"), "קדמי272", "the engine's numbers, not the browser's");
      assert.equal(await as(BOSS, "select public.admin_add_word('התחלת הגאולה', '{}', 'מילוי', 1237)"), "method_check:mismatch");
    });

    await t.test("a review row that is approved keeps the claim's method", async () => {
      await db.query(`insert into public.word_review_queue(original_text, extracted, reason, kind, flags, source) values ('מסרים של המשיח','מסרים של המשיח','possible_variant','phrase','{"claim":{"value":1237,"stated":"מסתתר"}}','יניב לוי')`);
      const id = await val("select id from public.word_review_queue where extracted = 'מסרים של המשיח'");
      assert.equal(await as(BOSS, `select public.resolve_word_review('${id}', 'approve')`), "approved:queued:engine_verified=true");
      assert.equal(await val("select other_method || is_published || source from public.gematria_words where phrase = 'מסרים של המשיח'"), "מסתתרtrueיניב לוי");
      assert.equal(await as(BOSS, `select public.resolve_word_review('${id}', 'approve')`), "already_decided:approved");
      const wrong = await val("select id from public.word_review_queue where reason = 'mismatch' and extracted = 'דור אחרון לביאת משיח'"), closed = await val("select id from public.word_review_queue where reason = 'word_closed_by_admin' limit 1");
      assert.equal(await as(BOSS, `select public.resolve_word_review('${wrong}', 'approve')`), "method_check:mismatch", "a wrong calculation is not published by a plain approval");
      assert.equal(await as(BOSS, `select public.resolve_word_review('${closed}', 'approve')`), "blocked_by_prior_admin_rejection");
    });

    await t.test("a community contribution in another method is promoted too", async () => {
      await db.query("insert into public.research_contributions(id, gematria_claim, author_name) values ('55555555-5555-4555-8555-555555555555', '{\"claim\":\"התגלות = 1237 מסתתר\"}', 'חוקר אחר'), ('55555555-5555-4555-8555-555555555556', '{\"claim\":\"תיקון כל התיקונים = 1237\"}', 'חוקר אחר')");
      const a = JSON.parse(await as(BOSS, "select public.promote_finding_to_dict('55555555-5555-4555-8555-555555555555')")), b = JSON.parse(await as(BOSS, "select public.promote_finding_to_dict('55555555-5555-4555-8555-555555555556')"));
      assert.deepEqual([a.added, a.methods, a.unverified], [["התגלות"], { "התגלות": "מסתתר" }, []]);
      assert.deepEqual([b.added, b.methods], [["תיקון כל התיקונים"], { "תיקון כל התיקונים": "רגיל" }]);
    });

    await t.test("the check file passes, and the rollback restores every function letter for letter", async () => {
      for (const r of await db.query(file("03-verify.sql"))) assert.equal(r[1], "t", r[0]);
      const words = await val("select count(*) from public.gematria_words");
      await db.query(file("02-rollback.sql"));
      assert.equal(await val("select count(*) from public.gematria_words"), words, "nothing published is deleted");
      assert.equal(await val("select count(*) from public.researcher_publish_grants where revoked_at is null"), "0");
      await db.query(file("01-apply.PROPOSAL.sql"));   // the first block compares the live hashes of all nine functions
      assert.equal(await val("select count(*) from public.researcher_publish_grants where revoked_at is null"), "6");
    });
  } finally { pg.stop(); }
});
