# 00 · README: DB and edge-function proposals for member channels and the admin evidence panel · 2.12.2026

TO=ZURIEL (through the main agent). Project `linswmnnkjxvweumprav`. **Proposals only.** Nothing was applied, deployed or sent; no cron, secret, grant or policy was changed on production. Production was touched only by `execute_sql` SELECT/catalog reads (definitions, md5, policies, grants, cron command, aggregate counts, vault secret **names**) and `get_edge_function` (read).

State ladder (§12): **DOCUMENTED and TESTED in an isolated local PostgreSQL 16** (151 checks, `test-run-output.txt`). Not IMPLEMENTED, not COMMITTED by me (the git tree belongs to another writer), not MERGED, not DEPLOYED, not LIVE, not VERIFIED on production.

## 1. What is reused and what is new

| Need | Reused (exists today) | New (in these files) |
|---|---|---|
| Where the choice lives | `notification_prefs.channels` (`email`, `push`, `whatsapp`), read at insert time by `fn_user_notification_wa_project` | one RPC `notification_channel_set_v1` that changes only `channels`, never `topics` (replaces the direct upsert of `saveNotificationPrefs`) |
| Proof of an explicit choice | nothing | append-only table `notification_channel_consent` (user, channel, grant/revoke, source token, time) + `notification_channel_state_v1` (own state) |
| WhatsApp | link flow `request_wa_link_code` / `verify_wa_link_code` / `unlink_my_wa`, the projection trigger, `bot_outbox`, `wa-system-outbox`, `outbox_mark_system` | nothing new beyond the C1 gate (`whatsapp_not_linked`) and cancelling already-queued pending rows on revoke |
| Email | cron `reply-email-auto`, edge `notify-reply-email`, `channels_sent` | a DB gate on the claim (trigger) + a service-role target list RPC + two edits to the edge source |
| Push | table `push_subscriptions`, `push_subscription_upsert_v1`, edge `send-push` (admin broadcast) | **nothing safe to build today: SPEC ONLY** (C3) |
| Admin evidence | `admin_system_health`, `admin_command_center`, `admin_notify_get` read and **found unable** to carry it (see AC2 header) | one read-only function `admin_member_channel_evidence_v1` (aggregates, three tiers) |

No new queue, store, engine, agent or ranking system. The only new table is the ledger, because no table records "the member said yes/no, when, from where".

## 2. Order

Apply: **C1** → **C2-email-gate.sql** (stage 1, SQL only; stops unconsented reply mail at once) → *(optional, separate approval)* **edge deploy of notify-reply-email** (stage 2) → **AC2** (needs only C1, so it can come right after C1). C3 and C4 are not applied (spec and call order).

Roll back in reverse: edge function (if deployed) → AC2 → C2 → C1. Each rollback file refuses to run if a later layer still exists, and C1's refuses to drop a ledger that has rows (flag `sod.allow_ledger_drop='yes'`, after archiving).

Every SQL file is one `begin … commit` transaction, re-checks its md5 guards first, and is idempotent (re-applying re-creates the same objects). Run each as its own call.

## 3. Files, sha256, exact approval sentences, and what each does NOT do

Approval sentences are what ZURIEL says; each names the exact file and hash, per §0.4 (an approval for one file is not an approval for another, and is consumed by use).

### C1 · `C1-channel-consent.sql`
sha256 `6e3f255957bb2adc4576e20573e92630a16a1b4b91d68dd44c2b57d342cb2387`
Adds: the ledger table (RLS: owner SELECT only, no client INSERT/UPDATE/DELETE, append-only trigger that lets the account-erasure FK cascade through), `notification_channel_set_v1(channel, on, source)` and `notification_channel_state_v1()` (EXECUTE for `authenticated` only; revoked from PUBLIC, anon, service_role).
Approval: «מאשר להחיל על הפרויקט `linswmnnkjxvweumprav` את הקובץ `C1-channel-consent.sql` (sha256 `6e3f255957bb2adc4576e20573e92630a16a1b4b91d68dd44c2b57d342cb2387`) כפי שהוא, בלי שינוי ובלי קובץ אחר.»
Does NOT: replace any existing object (pins `fn_user_notification_wa_project`, `push_subscription_upsert_v1`, `verify_wa_link_code` by md5); send anything; touch cron, edge functions, policies or grants of existing tables; subscribe an email to the newsletter; grant anything for existing members (members who saved a channel earlier stay "legacy": allowed as today, counted by AC2); make the push channel work (see C3).
Rollback `C1-channel-consent.rollback.sql` sha256 `49a9a60c744847a451197e5fd6b1db782446081280a6b287c2845aeaf0a582e5`: «מאשר להחיל את `C1-channel-consent.rollback.sql` (sha256 `49a9a60c744847a451197e5fd6b1db782446081280a6b287c2845aeaf0a582e5`)»; if the ledger holds rows add: «ומאשר למחוק את יומן ההסכמות אחרי שנשמר עותק».

### C2 · `C2-email-gate.sql` (stage 1, SQL) and `C2-notify-reply-email.proposed.index.ts` (stage 2, edge)
`C2-email-gate.sql` sha256 `7aec20025cb1ba2d31ba9134fecc2b350fcd9ac29663a8238aa26883570b006d` · rollback `4a397c8410a69df1925d44810edddaba2172d638ba74165965d0c8ceb32f447f`
`C2-notify-reply-email.proposed.index.ts` sha256 `ec64eed15b3f7caace541fe4e3338fd0443d3b9c19e07fc444392ebc5818d850` · diff `242af3cd6640d3ce8d4a9af6f1769e2eaaeae9dd9effa9576a761286b1697fc5` · edits `60c690bf18959738b3f3dcc3e32070c3dcc6fcf0c8cd6cddf2a14bae7559c9df` · analysis `C2-sender-gates.md` `3e845ab69ca27976fcbb74feab94096839c440c6a3edc7ec050bdbbcbc7e95c7`
Stage 1 adds: `fn_notification_channel_allowed_v1` (the single "may this channel be used" rule, owner-only), a BEFORE UPDATE trigger that fires only when `email` is newly added to `channels_sent` and skips the update unless allowed, and `notification_email_targets_v1` (service_role only).
Approval (SQL): «מאשר להחיל את `C2-email-gate.sql` (sha256 `7aec20025cb1ba2d31ba9134fecc2b350fcd9ac29663a8238aa26883570b006d`) אחרי C1, ואת החלטת החברים: אפשרות א (מי שאין לו העדפת מייל שמורה מפסיק לקבל מייל תגובה עד שיסמן).» (say ב or ג instead to change the decision; see C2 §5).
Approval (edge): «מאשר `deploy_edge_function` של `notify-reply-email` מהקובץ `C2-notify-reply-email.proposed.index.ts` (sha256 `ec64eed15b3f7caace541fe4e3338fd0443d3b9c19e07fc444392ebc5818d850`), אחרי שהוחל C2-email-gate.sql, בלי שינוי cron או secrets.»
Edge rollback: «מאשר `deploy_edge_function` של `notify-reply-email` מהקובץ `evidence/notify-reply-email.index.ts.as-read` (sha256 `164927436ca1c664d0827ed72403259256ff755be15150e1f352c23496d2823c`)».
SQL rollback approval: «מאשר להחיל את `C2-email-gate.rollback.sql` (sha256 `4a397c8410a69df1925d44810edddaba2172d638ba74165965d0c8ceb32f447f`)» (after the edge rollback if stage 2 is live).
Does NOT: change cron job 120, secrets, `notify_on_contribution`, `dispatch` or any in-app notification; send the one-time notice to the 7 members; cover any other mail sender (none audited besides this one); remove the direct write path of `channels`; confirm delivery. **Stage 1 alone has a known limit:** held rows stay in the old function's queue and could starve newer mail after about 100 held rows (about 45 days at the current rate); stage 2 removes it.

### C3 · `C3-push-projection.sql` (SPEC ONLY)
sha256 `ec3bf4844ccbcbb91324e907ecfd1eb09a2e5be8ae1bb87d4d2643671a13aaba`
The file refuses to run (its first statement raises). It records why no safe push projection exists today (no push outbox; `bot_outbox` is the WhatsApp outbox; `send-push` is an admin broadcast with no per-user target, authorised by `PUSH_ADMIN_KEY` which is not in the vault; nothing triggers it), the design that would work (pull model like `reply-email-auto`, new small edge function `notify-member-push`, cron, the same gate) and a draft of its SQL half, tested only with the guard stripped.
Approval: **none requested.** Say «הכן את C3 כקובץ להחלה» and I will produce an applicable file plus the edge function source; that would need its own SQL approval, a `deploy_edge_function` approval and a cron approval.
Does NOT: apply, deploy or schedule anything.

### C4 · `C4-whatsapp-consent-link.md`
sha256 `7e64e33f6141b06ae38ef5456c68b080240062303392670350fffe2ce22903ec`
Call order for the UI, proof that the existing projection honours a revoke at once for new notifications and that C1 cancels queued pending ones, and the known gap (`unlink_my_wa` leaves `whatsapp` in prefs). No file to apply.

### AC2 · `AC2-admin-member-channel-evidence-v1.sql`
sha256 `d882e6dff38cf7a31dcf206ac158df6181dbb9e5542fbe4d88f0221e154442a6` · rollback `3ece0e0384f88106e222293714b8ae538884b78bad951aaec3c63ff9926bb7c3`
Adds one read-only function, admin check copied from `admin_command_center` / `admin_wa_candidates` (`users.role='admin'` for `auth.uid()`, else `raise exception 'admin only'`), EXECUTE for `authenticated` only. Returns aggregates only, per channel: preference saved (with ledger/legacy/drift split) · send recorded (with "recipients who do not prefer it now") · delivery confirmed (`count: null`, basis UNKNOWN, always today), plus email queue split, push subscription counts and "member_event_sender: NONE", WhatsApp link/queue/cancelled counts, 30-day ledger counts.
Approval: «מאשר להחיל את `AC2-admin-member-channel-evidence-v1.sql` (sha256 `d882e6dff38cf7a31dcf206ac158df6181dbb9e5542fbe4d88f0221e154442a6`) אחרי C1.» Rollback: «מאשר להחיל את `AC2-admin-member-channel-evidence-v1.rollback.sql` (sha256 `3ece0e0384f88106e222293714b8ae538884b78bad951aaec3c63ff9926bb7c3`)».
Does NOT: change `admin_system_health`, `admin_command_center` or `admin_notify_get`; return any id, name, email, phone, endpoint or message text (tested); claim delivery. The admin UI calls it next to `admin_system_health` (`src/lib/visits.js` pattern); that client change is separate.

### Test and evidence
- `test-db-proposals-realpg.sh` sha256 `45602980fa840c351bbca9eb3ea63d8eef76d4d2e888c8060fde4627da3ca512` — throwaway PG16, port 54396, mktemp socket dir, cleanup trap, never touches Supabase. Output: `test-run-output.txt` sha256 `04c0a3a25b6145bb65ead216a4d7e7a8080c8f0bc195f7f89794cde499d83d4c` (**ALL PASS (151)**).
- `test-fixtures/prod-originals-20261202.sql` sha256 `ef8989e505c1cd63c27bd78bd2f1c921c083fb7ae1d93f804d884019fac68f84` — four production functions copied verbatim; the test asserts their md5 equals production (all four matched).
- `evidence/notify-reply-email.index.ts.as-read` sha256 `164927436ca1c664d0827ed72403259256ff755be15150e1f352c23496d2823c`, `evidence/send-push.index.ts.as-read` sha256 `6080616c11a031b844f4b84a48b7c0d0042059a3039b04809d094613c01afa8b` — the sources exactly as `get_edge_function` returned them (live versions 2 and 12).

## 4. md5 of every original object read (`md5(pg_get_functiondef(oid))`, production, 2.12.2026, PostgreSQL 17.6)

| Object | md5 | Role here |
|---|---|---|
| `fn_user_notification_wa_project()` | `935373b5ec737523b9e45b7930687046` | relied on, pinned in C1 and C2; **never replaced** |
| `outbox_mark_system(text,text,text)` | `45c3bcec90e9e2c6bdf184a539a3d62d` | pinned in C2 (records `whatsapp` in `channels_sent`) |
| `push_subscription_upsert_v1(text,text,text,text[],text,text)` | `3ea7bc8be3266300e8f66b964f719b18` | pinned in C1 |
| `verify_wa_link_code(text,text)` | `2ca92dcc7aeef1d2b6fe99ca96fe8959` | pinned in C1 |
| `request_wa_link_code(text)` | `815dd7cc35bee6314115763f03c0739a` | read |
| `unlink_my_wa(text)` | `b80cbc7a03c974e248ed8466ef33ad1d` | read |
| `admin_unlink_wa(text)` | `ae25d9dc548603f2204907a175da7566` | read |
| `notify_on_contribution()` | `1e9bbff3b5df25815eab171f5ca5ab06` | read |
| `notify_on_dm()` | `7214bfca859dfa8058969eb99c4fa531` | read |
| `dispatch(text,text,text,text,text,text,text,uuid)` | `c2bf5b273b5ef4644997786a95835553` | read |
| `notify_topic(text,text,text,text,text,text,uuid)` | `84c7f7985b3dee73a91a39ebcc3e3f3a` | read |
| `watch_toggle(text,text,boolean,text)` | `807aaccbb3b7f8d8ed412eb0b3dbea3e` | read; C1 takes the same advisory lock |
| `notify_on_new_follower()` | `b5a36b3df43eb75d7580353833088411` | read (fires on prefs INSERT/UPDATE OF topics; C1's insert has empty topics and exits at once) |
| `outbox_claim_system(text,integer)` / `outbox_ref_status(text)` | `29f608d0910371a4206e3237e25424bc` / `37cb6b220f1d432effa5169bc7a4f61a` | read |
| `rd_is_admin()` | `3005d3f9ef5e4e58203452a42899fc9c` | read (the admin check AC2 copies is the inline `users.role='admin'` form used by 108 of 140 `admin_*` functions) |
| `admin_system_health()` | `e00bbb9401b8d8fcddef28f6c356d7bd` | read; not touched |
| `admin_command_center()` | `299d51f7ae21bd9109a1a8bcc74e9f4a` | read; not touched |
| `admin_notify_get()` | `7c0697969db92dac87afb789c75c5cb6` | read; not touched |
| `delete_my_account()` / `erasure_my_account_prepare_v2()` / `export_my_data_v1()` | `cbb2a114e25dd087f0647a3be8ab7e09` / `a729e4d72afd27a862d54bbc9b013577` / `d4eb58f6e153477d5e27386b8d2e47e1` | read; erasure cascades the ledger; the export does **not** include it (follow-up) |
| cron job 120 `reply-email-auto` command | `62764d11153dac3322433ef18e0a8595` (md5 of the command text; secret not printed) | read; unchanged |
| trigger `trg_user_notification_wa_project` | `CREATE TRIGGER trg_user_notification_wa_project AFTER INSERT ON public.user_notifications FOR EACH ROW EXECUTE FUNCTION fn_user_notification_wa_project()` | pinned textually in C2 |

All md5 values above were read twice on 2.12.2026 (discovery, and again just before this README was written); they were identical both times.

Grants and policies read (unchanged by all files): `notification_prefs` RLS `np_auth_{select,insert,update,delete}` (`user_id = auth.uid()`), authenticated `arwdm`; `user_notifications` RLS `un_owner_read`/`un_owner_update`, authenticated `rm`, anon `m`; `push_subscriptions` RLS `ps_auth_*`, authenticated `arwdm`; `wa_account_links` RLS `wa_links_owner_read` (`auth.uid() = user_id`), authenticated `rm`; `bot_outbox` RLS on, no client grants.

## 5. Read-only checks to run after an apply (SELECT only)

```sql
-- C1
select to_regclass('public.notification_channel_consent') is not null as ledger,
       has_table_privilege('authenticated','public.notification_channel_consent','insert') as client_can_insert,   -- must be false
       has_function_privilege('anon','public.notification_channel_set_v1(text,boolean,text)','execute') as anon_can_set; -- must be false
select md5(pg_get_functiondef('public.fn_user_notification_wa_project()'::regprocedure));  -- must equal 935373b5ec737523b9e45b7930687046
-- C2
select string_agg(tgname, ',' order by tgname) from pg_trigger where tgrelid='public.user_notifications'::regclass and not tgisinternal;
-- AC2 (as an admin session) : select public.admin_member_channel_evidence_v1();
```

## 6. Not verified (said plainly)

- The test ran on PostgreSQL 16; production is 17.6. Nothing 17-specific is used, but it was not run on 17.
- Roles and default privileges were modelled after Supabase's (anon, authenticated, service_role; default grants on public). The real project may carry extra grants (for example to `supabase_admin`); the post-apply check above covers the roles that matter.
- PostgREST was not run. That an UPDATE skipped by a BEFORE trigger returns an empty representation to the PATCH of `notify-reply-email` follows from PostgREST's `UPDATE … RETURNING`; the same SQL statement was run under `service_role` in the test and returned no row, and the function treats an empty result as `dup`.
- The proposed edge source parses as TypeScript (esbuild) but was not type-checked or executed under Deno, and no email was sent.
- The `send-push` repo copy differs from the live source (two comment lines, default title): flagged, not fixed.
- Other mail-sending edge functions were not audited.
- Production counts quoted (72 / 10 / 3 / 66, 12 links, 1 member with `whatsapp`, 0 with `push`, 2 members with a push subscription) are aggregates read on 2.12.2026 and will drift.
- A push preference can be stored (C1) only if the member has a subscription row with their `user_id`: `push_subscription_upsert_v1` records `user_id` only when the browser subscribed while signed in; visitor-only subscriptions cannot be attributed and give `push_not_subscribed`.

## 7. Open questions for ZURIEL

1. **The 7 members** who got reply mail without a saved preference: option A (stop until they opt in, the default in the files), B (one-time notice, sent by you, not by any file) or C (keep as a service message with a visible stop; not written). C2 §5.
2. **Push:** until a sender exists, may the UI offer the push channel at all? C1 can store the preference, but nothing sends. Recommendation: do not offer it as working (PA1 wording: "registered in this browser; sending is not active").
3. **Push design:** new function `notify-member-push` (recommended) or a member mode inside `send-push`; and whether DM bodies may ever be in a push payload (the draft withholds them).
4. **Prospective consent:** switching a channel on never releases older notifications (a reply written before the grant is never emailed). Acceptable?
5. **Revoke cancels pending WhatsApp rows** by writing `status='expired'` into `bot_outbox` from the RPC. Accept that write, or revoke should only stop new ones?
6. **WhatsApp unlink gap:** write `C1b` (trigger on `wa_account_links`) or rely on UI order (C4 §4)?
7. **Erasure and export:** the ledger is deleted with the account (FK cascade). `export_my_data_v1` does not include it; adding it means replacing that function (a separate proposal with its own md5 guard).
8. **Direct writes:** `saveNotificationPrefs` still upserts `channels` directly; until the client calls `notification_channel_set_v1`, new explicit choices appear in AC2 as `legacy_without_consent_row`. Column-locking `channels` is not proposed because the same upsert writes topics.
9. **Email footer:** E2 adds a plain link to `/2029/me/notifications`; a one-click `List-Unsubscribe` header would need an unauthenticated endpoint and is not proposed.

## 8. Approvals needed, by kind (summary)

| Kind | Items |
|---|---|
| SQL apply (§0.4: DB/SQL/migrations, functions, grants) | C1, C2-email-gate.sql, AC2 (each separately; each rollback separately) |
| `deploy_edge_function` | `notify-reply-email` from `C2-notify-reply-email.proposed.index.ts` (stage 2, optional but needed within about 45 days of stage 1); rollback = redeploy the as-read source |
| cron change | none in these files (C3's design would need one, later) |
| secrets / vault | none |
| merge / deploy to Production of the site | none: no repo file outside `docs/` was created; the UI changes (PA2 channels row, calling the RPCs, the admin panel) are separate client work |
