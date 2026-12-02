# C2 · Sender gates: reply email now, push as a spec

Proposal only. Nothing was applied, deployed, changed in cron or sent. Evidence below was read on 2.12.2026 from project `linswmnnkjxvweumprav` (read-only SQL and `get_edge_function`).

## 1. What was read

| Object | Fact | Evidence |
|---|---|---|
| cron job 120 `reply-email-auto` | `*/30 * * * *`, active; POSTs `…/functions/v1/notify-reply-email?max=100` with the vault secret `FB_ADMIN_KEY` in header `x-fb-admin-key` | `cron.job`; command md5 `62764d11153dac3322433ef18e0a8595` (secret not printed) |
| edge function `notify-reply-email` | live version 2, `verify_jwt=false`, auth = `x-fb-admin-key == FB_ADMIN_KEY`. Selects through PostgREST (service role) every `user_notifications` row `kind='reply'`, `email` not null, no `email` in `channels_sent`, oldest first, limit 500, sends the first `max` (100). Per row: claim = PATCH `channels_sent` adding `email` (only if absent) → send through Resend → on failure PATCH back. **It never reads `notification_prefs` or any consent.** | source as read: `evidence/notify-reply-email.index.ts.as-read`, sha256 `164927436ca1c664d0827ed72403259256ff755be15150e1f352c23496d2823c` (the repo copy `supabase/functions/notify-reply-email/index.ts` is the same code pretty-printed; equal after removing whitespace and trailing commas) |
| edge function `send-push` | live version 12, admin-only broadcast (see C3) | `evidence/send-push.index.ts.as-read`, sha256 `6080616c11a031b844f4b84a48b7c0d0042059a3039b04809d094613c01afa8b`. **Drift:** the repo copy differs from live in two comment lines and the default title (`סוד1820` live vs `סוד 1820` repo) |
| writers of `user_notifications.channels_sent` | `dispatch`, `notify_on_contribution`, `notify_topic` write `['in_app']` at insert; `outbox_mark_system` appends `whatsapp` when the drain marks a send as sent; `notify-reply-email` appends `email`. Nothing else in `pg_proc`, and `supabase/functions` contains `channels_sent` only in `notify-reply-email` | `pg_proc.prosrc` search; repo grep |
| triggers on `user_notifications` | exactly one: `trg_user_notification_wa_project` AFTER INSERT | `pg_trigger` |

Other edge functions that send mail (`send-newsletter`, `send-reengage`, `notify-approval`, `notify-page-ready`, `contact-notify`, `send-family-invitation-email`, `email-reply`, `welcome-backfill`) were **not audited here**; none of them touches `channels_sent`.

## 2. The size of the problem (aggregates only, 30 days)

- 72 reply emails recorded as sent, to 10 members. 66 of the 72 went to members who do not have `email` in `notification_prefs.channels` (6 of those members have no prefs row at all, one has a row without email). 3 members have the preference.
- 0 backlog right now (`kind='reply'`, not yet sent: 0), so a gate applied today does not strand old mail.
- Held rows would accumulate at about 66 per 30 days (2.2 a day).

## 3. What a DB-only change can and cannot do

`notify-reply-email` reads and claims through the table directly, so the only database hook is the claim itself.

**Stage 1, SQL only (`C2-email-gate.sql`, needs C1 first).** A BEFORE UPDATE trigger on `user_notifications` that fires only when `email` is newly added to `channels_sent` and returns NULL (skips that one UPDATE) unless the member currently allows email. The function then gets an empty PATCH result, counts it as `dup` and does not send. Tested with the real claim statement under `service_role`. Effect: **from the moment it is applied, nobody receives a reply email without the email channel on**, with no edge deploy and no cron change.

What stage 1 cannot do: held rows are never removed from the function's queue. It re-selects them every 30 minutes (oldest first, first 100). After roughly 100 held rows the newest *eligible* mails could starve behind them. At 66 per 30 days that is about 45 days away. It also wastes up to 100 empty PATCH calls per run once held rows exist.

**Stage 2, edge function (`C2-notify-reply-email.diff`, REQUIRES `deploy_edge_function` approval).** Two edits to the live source (exact `old_str`/`new_str` pairs in `C2-notify-reply-email.edits.json`; full file `C2-notify-reply-email.proposed.index.ts`, sha256 in `00-README.md`):

1. **E1.** The target list comes from `rpc/notification_email_targets_v1` (service-role-only RPC added by `C2-email-gate.sql`) instead of the raw table query. The RPC returns only rows the gate allows, so held rows leave the queue and `dry=1` reports the real number. `claimAndSend` and `resendSend` are byte-identical (checked in the test); the trigger stays as a second lock against a race (member revokes between select and claim).
2. **E2.** A footer line in every email: why you get it and a link to `/2029/me/notifications`, the page where the channel is switched off. Without it the channel is consented but not visibly revocable from the mail itself.

Deploy order: C1 → `C2-email-gate.sql` → edge deploy. Rolling back the edge function: redeploy `evidence/notify-reply-email.index.ts.as-read`. Rolling back the SQL while the stage-2 function is live breaks it (the RPC disappears), so roll back the edge function first. `C2-email-gate.rollback.sql` says the same.

## 4. The rule the gate applies (one definition, `fn_notification_channel_allowed_v1`)

A reply email may be recorded as sent only if all hold:

1. `notification_prefs.channels` of that user contains `email`, and `muted_until` is null or in the past;
2. the consent ledger (C1) does not say the last action on `email` was a revoke;
3. if the member has a ledger grant, the notification was created at or after the latest grant (consent is prospective: switching on never releases old mail, and a notification created while the channel was off stays unsent after a later grant).

Members who saved `email` before the ledger existed have no ledger row: for them rule 1 alone decides, exactly as today. AC2 counts them (`legacy_without_consent_row`). Muting is enforced at creation only on the `community_2029` branch of `notify_on_contribution` (the legacy branch does not check it); the gate checks it again at send time.

## 5. The 7 members who currently receive email without consent (decision for ZURIEL)

The files **do not auto-grant** anything: no ledger row and no prefs row is created for anyone. Options:

| Option | What happens | Cost |
|---|---|---|
| **A. Stop until they opt in (default, what the files do)** | After stage 1 the 7 get no email. They keep every in-app notification. The personal area asks them to switch email on (C1 RPC), after which mail resumes for new replies only. | They stop getting mail they never asked for; some may miss replies until they opt in. |
| B. One-time notice with a link | A single email, sent by ZURIEL's decision outside these files, saying that reply emails now need an explicit switch, with the link to `/2029/me/notifications`. | It is itself an email to people without a recorded consent; whether a service notice is acceptable is ZURIEL's call. No file here sends it. |
| C. Keep reply email as a service message with a visible "stop" | Change rule 1 of the helper to "not revoked and not muted" (one predicate in `fn_notification_channel_allowed_v1`) and deploy the E2 footer. | Does not meet "explicit consent"; listed only because D-P1(א) in `PACKAGE.md` asked for it. Not written as a file. |

Whichever is chosen, say so before the SQL is applied: with option A the first effect is visible at once.

## 6. What this does NOT do

- No change to cron, secrets, `notify_on_contribution`, `dispatch`, the newsletter path or any in-app behaviour.
- Does not cover `dm`, `writer_post`, `new_follower` or other kinds: today the function only emails `kind='reply'`, so there is nothing else to gate. A future email sender must call `fn_notification_channel_allowed_v1` or `notification_email_targets_v1`.
- Does not remove the direct write path: `src/lib/supabaseApi2029.js saveNotificationPrefs` (and the existing RLS on `notification_prefs`) still lets a member put `email` into `channels` without a ledger row. That counts as the legacy case (allowed, reported by AC2). Moving the client to `notification_channel_set_v1` is a separate client change; locking the column down is not proposed because the same upsert also writes topics.
- Delivery is not confirmed: "recorded in `channels_sent`" means Resend accepted the request (`r.ok`).

## 7. Approvals

- `C2-email-gate.sql` (+ rollback): SQL apply approval (0.4), after C1.
- `C2-notify-reply-email.proposed.index.ts`: **`deploy_edge_function`** approval for the exact file and sha256, after the SQL. Not needed for stage 1.
- No cron change is part of this.
