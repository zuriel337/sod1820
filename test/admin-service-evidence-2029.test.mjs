// AC1 (ZURIEL 2.12.2026): the admin center reports service state from what the existing health reader measured, never from a sentence in the code.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { serviceEvidence } from "../src/lib/admin2029/serviceEvidence2029.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const health = {
  generated_at: "2026-12-02T12:00:00Z", db: { connections: 31, max_connections: 60 },
  cron: [
    { job_name: "ga4-daily-server-sync", active: true, last_status: "succeeded", last_run_at: "2026-12-02T05:00:00Z", failures_24h: 0 },
    { job_name: "reply-email-auto", active: true, last_status: "failed", last_run_at: "2026-12-02T11:30:00Z", failures_24h: 2 },
  ],
  bots: { outbox_pending: 1, outbox_failed: 2, cron: [{ job_name: "wa-poll", active: true }, { job_name: "wa-vip", active: false }] },
  communications: { sent: 236, pending: 1 }, usage: { ai_cost_usd_7d: 12.5, ai_cost_basis: "EXACT", vercel_bandwidth_mb_est_7d: 1500 },
};
const by = (list, name) => list.find(s => s.name === name);

test("each service is described from the reading, with its own evidence and its own limit", () => {
  const list = serviceEvidence(health, v => `@${v}`);
  assert.match(by(list, "Supabase").text, /חיבורים 31\/60/);
  assert.equal(by(list, "Supabase").measured, true);
  assert.match(by(list, "Google Analytics 4").text, /ga4-daily-server-sync: פעילה · ריצה אחרונה @2026-12-02T05:00:00Z \(הצליחה\) · כשלים ב־24 שעות: 0/);
  const resend = by(list, "Resend");
  assert.match(resend.text, /reply-email-auto: פעילה .*\(נכשלה\) · כשלים ב־24 שעות: 2/, "a failing job is reported as failing, not as 'active'");
  assert.match(resend.text, /page-ready-auto לא נמצאה בקריאה/, "a job missing from the reading is said to be missing");
  assert.match(resend.text, /ראיה לריצה, לא למסירה/);
  assert.match(by(list, "WhatsApp").text, /1 מתוך 2 משימות פעילות/);
  assert.match(by(list, "WhatsApp").text, /236 סומנו כנשלחו \(תיעוד שליחה, לא אישור מסירה\)/);
  assert.match(by(list, "Anthropic").text, /\$12\.50 \(מדידה מדויקת\)/);
});

test("a service with no reader here says so; an estimate stays an estimate", () => {
  const list = serviceEvidence(health);
  for (const name of ["Meta / Facebook", "Microsoft Clarity"]) { assert.equal(by(list, name).measured, false); assert.equal(by(list, name).text, "לא נבדק כאן"); }
  assert.equal(by(list, "Vercel").measured, false);
  assert.match(by(list, "Vercel").text, /\(הערכה\)/);
  const empty = serviceEvidence({ cron: [] });
  assert.equal(by(empty, "Supabase").text, "לא נבדק כאן");
  assert.equal(by(empty, "Anthropic").measured, false);
  assert.equal(by(empty, "WhatsApp").text, "לא נבדק כאן");
  assert.equal(serviceEvidence(null), null);
});

test("the settings gate has no hard-coded service state left, and reuses the health reader", () => {
  const gate = read("src/components/admin2029/AdminGateSettings2029.jsx");
  assert.doesNotMatch(gate, /const SERVICES\b/);
  for (const claim of ["פעיל · נבדק בספירת נמענים", "פעיל · חלק מהבוטים כבויים", "לא מחובר", "פעיל · נבדק בשער האנליטיקס"]) assert.equal(gate.includes(claim), false, `no written claim: ${claim}`);
  assert.match(gate, /getSystemHealth/);
  assert.match(gate, /serviceEvidence\(d, when\)/);
  assert.match(gate, /לא שההודעות הגיעו/);
});
