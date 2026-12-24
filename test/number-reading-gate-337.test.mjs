import { installFixture } from "../docs/reviews/name-reading-20261204/settlement-337/local.mjs";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { localPgBin, startLocalPg } from "./helpers/els-matrix-reading-durable-jobs-local-pg.mjs";

// The number-reading family of the existing hold (supabase/proposed/20261220000100_number_reading_gate_v1_*.sql) against a REAL PostgreSQL that has the
// repository's own capability gate and the already-live name settlement. Nothing here touches the project database. Skipped when no local PostgreSQL exists;
// as root initdb refuses, so run it as an ordinary user (see the README of the package).
const sql = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const bin = localPgBin();
const PROPOSAL = "supabase/proposed/20261220000100_number_reading_gate_v1_PROPOSAL.sql";
const ROLLBACK = "supabase/proposed/20261220000100_number_reading_gate_v1_ROLLBACK.sql";

test("real PostgreSQL: the number family on the existing hold — closed by default, own keys, ceiling, settlement, no cross-family use, rollback", { skip: !bin }, async () => {
  const pg = startLocalPg(bin);
  try {
    const c = await pg.connect();
    await installFixture(c);
    const once = async (q) => {
      const a = await pg.connect();
      try { await a.query("set role service_role"); return JSON.parse((await a.query("select public." + q))[0][0]); } finally { a.close(); }
    };
    const used = async (k) => Number((await c.query(`select coalesce(sum(n),0) from public.ai_usage where identity='${k}'`))[0][0]);
    const IP = "ip:203.0.113.9~num:n";
    const numberGate = (k, tier, limit, capability = "ai-analyze:number", flag = "lock_number_reading") => ({
      p_identity: k, p_capability: capability, p_flag_key: flag, p_budget_tier: tier, p_budget_limit_override: limit,
      ...(k.startsWith("u:") ? { p_user_ref: k.slice(2, -6) } : k.startsWith("v:") ? { p_visitor: k.slice(2, -6) } : {}),
    });
    async function hold(g, network) {
      const t = randomUUID();
      const net = network === undefined ? (g.p_identity.startsWith("v:") ? { p_identity: IP, p_budget_tier: "anon", p_budget_limit_override: 30 } : null) : network;
      const gate = await once(`name_reading_hold_v1('${t}','${JSON.stringify(g)}',${net ? "'" + JSON.stringify(net) + "'" : "null"})`);
      const keys = net ? [g.p_identity, net.p_identity] : [g.p_identity];
      return { gate, finish: (valid, k = keys) => once(`name_reading_finish_v1('${t}','${gate.hold_day}',array['${k.join("','")}'],${valid})`) };
    }
    const failing = async (g, network) => { try { await hold(g, network); return null; } catch (e) { return String(e.message); } };

    // 1. Before the proposal: the number family is refused (only the name family exists).
    assert.match(await failing(numberGate("v:a~num:n", "anon", 1)), /invalid name gate/);

    // 2. Apply the proposal: the flag is created CLOSED and the name family is unchanged.
    await c.query(sql(PROPOSAL));
    assert.deepEqual(await c.query("select enabled from public.site_flags where key='lock_number_reading'"), [["t"]]);
    const closed = await hold(numberGate("v:a~num:n", "anon", 1));
    assert.equal(closed.gate.allowed, false, "closed by default: nobody but the admin path gets a number reading");
    assert.equal(await used("v:a~num:n"), 0);
    const nameOk = await hold({ p_identity: "v:nm:n", p_capability: "ai-analyze:name_lab", p_flag_key: "lock_name_reading", p_budget_tier: "anon", p_budget_limit_override: 1, p_visitor: "nm" }, { p_identity: "ip:198.51.100.1:n", p_budget_tier: "anon", p_budget_limit_override: 3 });
    assert.equal(nameOk.gate.allowed, true, "the name family still works exactly as before");
    assert.equal((await nameOk.finish(true)).consumed, true);

    // 3. Open the flag: a guest has 3 a day; one address has 30 whatever the visitor id; a failed reading spends nothing.
    await c.query("update public.site_flags set enabled=false where key='lock_number_reading'");
    const spend = async (g, network) => { const h = await hold(g, network); if (h.gate.allowed) await h.finish(true); return h.gate.allowed; };
    const first = await hold(numberGate("v:a~num:n", "anon", 3));
    assert.equal(first.gate.allowed, true);
    assert.equal(await used("v:a~num:n"), 0, "a hold is not a spend");
    assert.equal((await first.finish(true)).consumed, true);
    assert.deepEqual([await used("v:a~num:n"), await used(IP)], [1, 1]);
    const failed = await hold(numberGate("v:a~num:n", "anon", 3));
    assert.equal((await failed.finish(false)).consumed, false);
    assert.equal(await used("v:a~num:n"), 1, "a failed reading consumes no unit");
    assert.deepEqual([await spend(numberGate("v:a~num:n", "anon", 3)), await spend(numberGate("v:a~num:n", "anon", 3)), await spend(numberGate("v:a~num:n", "anon", 3))], [true, true, false], "the guest's 4th is refused");
    for (let i = 0; i < 27; i++) assert.equal(await spend(numberGate(`v:g${Math.floor(i / 3)}~num:n`, "anon", 3)), true, `address reading ${i + 4}`);
    assert.equal(await spend(numberGate("v:late~num:n", "anon", 3)), false, "the address's 31st is refused, however many visitor ids");
    assert.equal(await used("v:late~num:n"), 0, "the refused visitor's row is rolled back with the network row");
    assert.equal(await used(IP), 30);

    // 4. A registered account: 20 a day and, on its own key, 3 deep; no address ceiling.
    const u = "u:99999999-9999-4999-8999-999999999999";
    const deepGate = { ...numberGate(`${u}~numl:n`, "user", 3), p_user_ref: u.slice(2) };
    for (let i = 0; i < 20; i++) assert.equal(await spend(numberGate(`${u}~num:n`, "user", 20), null), true, `reading ${i + 1}`);
    assert.equal(await spend(numberGate(`${u}~num:n`, "user", 20), null), false, "the 21st is refused");
    for (let i = 0; i < 3; i++) assert.equal(await spend(deepGate, null), true, `deep ${i + 1}, although the regular allowance is spent`);
    assert.equal(await spend(deepGate, null), false, "the 4th deep reading is refused");
    assert.deepEqual([await used(`${u}~num:n`), await used(`${u}~numl:n`)], [20, 3]);

    // 5. The families never touch each other's keys or capabilities.
    assert.match(await failing(numberGate("v:x:n", "anon", 1)), /invalid name scope/, "number gate with a name key");
    assert.match(await failing(numberGate("v:x~num:n", "anon", 1, "ai-analyze:name_lab", "lock_name_reading")), /invalid name scope/, "name gate with a number key");
    assert.match(await failing(numberGate("v:x~num:n", "anon", 1, "ai-analyze:name_lab")), /invalid name gate/, "number flag with a name capability");
    assert.match(await failing(numberGate("v:x~num:n", "anon", 1, "ai-analyze:number", "lock_name_reading")), /invalid name gate/, "name flag with the number capability");
    assert.match(await failing(numberGate("v:x~num:n", "anon", 1, "ai-analyze:verse")), /invalid name gate/, "any other capability");
    assert.match(await failing(numberGate("v:x~num:n", "anon", 1), { p_identity: "ip:1.2.3.4:n", p_budget_tier: "anon", p_budget_limit_override: 3 }), /invalid name scope/, "a name-family address key under a number gate");
    assert.match(await failing(numberGate("v:x~num:n", "anon", 0)), /invalid name scope/, "a limit below 1");
    assert.match(await failing(numberGate("v:x~num:n", "admin", 1)), /invalid name gate/, "an admin is never metered through the hold");

    // 6. Settlement is the existing function: an unknown ticket / an expired hold settles nothing.
    const OTHER = { p_identity: "ip:198.51.100.77~num:n", p_budget_tier: "anon", p_budget_limit_override: 3 };
    const stale = await hold(numberGate("v:stale~num:n", "anon", 1), OTHER);
    await c.query("update public.ai_usage set name_holds=(select jsonb_object_agg(key,'2000-01-01T00:00:00Z'::text) from jsonb_each_text(name_holds)) where name_holds is not null and name_holds <> '{}'::jsonb");
    assert.equal((await stale.finish(true)).settled, false);
    assert.equal(await used("v:stale~num:n"), 0);

    // 7. Rollback: the number family is refused again, the flag is gone, the name family keeps working. In-flight number holds block the rollback.
    const inflight = await hold(numberGate("v:inflight~num:n", "anon", 1), { ...OTHER, p_identity: "ip:198.51.100.78~num:n" });
    assert.equal(inflight.gate.allowed, true);
    await assert.rejects(c.query(sql(ROLLBACK)), /number hold in flight/);
    await c.query("rollback");
    assert.equal((await inflight.finish(false)).settled, true);
    await c.query(sql(ROLLBACK));
    assert.deepEqual(await c.query("select count(*) from public.site_flags where key='lock_number_reading'"), [["0"]]);
    assert.match(await failing(numberGate("v:z~num:n", "anon", 1)), /invalid name gate/);
    const nameAfter = await hold({ p_identity: "v:nm2:n", p_capability: "ai-analyze:name_lab", p_flag_key: "lock_name_reading", p_budget_tier: "anon", p_budget_limit_override: 1, p_visitor: "nm2" }, { p_identity: "ip:198.51.100.2:n", p_budget_tier: "anon", p_budget_limit_override: 3 });
    assert.equal(nameAfter.gate.allowed, true);
  } finally { pg.stop(); }
});
