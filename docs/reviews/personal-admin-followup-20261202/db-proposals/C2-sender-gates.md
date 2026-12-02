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

**Stage 1, SQL only (`C2-email-gate.sql`, needs C1 first).** A BEFORE UPDATE trigger on `user_notifications` that fires only when `email` is newly added to `channels_sent` and returns NULL (skips that one UPDATE) unless the member has a documented grant (rule in section 4). The function then gets an empty PATCH result, counts it as `dup` and does not send. Tested with the real claim statement under `service_role`. Effect: **from the moment it is applied, nobody receives a reply email without a documented grant in the ledger (C2b gives the members served today theirs, in the same window)**, with no edge deploy and no cron change.

What stage 1 cannot do: held rows are never removed from the function's queue. It re-selects them every 30 minutes (oldest first, first 100). After roughly 100 held rows the newest *eligible* mails could starve behind them. At 66 per 30 days that is about 45 days away. It also wastes up to 100 empty PATCH calls per run once held rows exist.

**Stage 2, edge function (`C2-notify-reply-email.diff`, REQUIRES `deploy_edge_function` approval).** Two edits to the live source (exact `old_str`/`new_str` pairs in `C2-notify-reply-email.edits.json`; full file `C2-notify-reply-email.proposed.index.ts`, sha256 in `00-README.md`):

1. **E1.** The target list comes from `rpc/notification_email_targets_v1` (service-role-only RPC added by `C2-email-gate.sql`) instead of the raw table query. The RPC returns only rows the gate allows, so held rows leave the queue and `dry=1` reports the real number. `claimAndSend` and `resendSend` are byte-identical (checked in the test); the trigger stays as a second lock against a race (member revokes between select and claim).
2. **E2.** A footer line in every email: why you get it and a link to `/2029/me/notifications`, the page where the channel is switched off. Without it the channel is consented but not visibly revocable from the mail itself.

Deploy order: C1 → #1641 live → `C2-email-gate.sql` → `C2b-legacy-consent-import.sql` → edge deploy. Rolling back the edge function: redeploy `evidence/notify-reply-email.index.ts.as-read`. Rolling back the SQL while the stage-2 function is live breaks it (the RPC disappears), so roll back the edge function first. `C2-email-gate.rollback.sql` says the same.

## 4. The rule the gate applies (v2, one definition, `fn_notification_channel_allowed_v1`)

ZURIEL, 2.12.2026: a reply email goes out only on explicit consent or on an operator's continuity decision, and the two are never mixed. A reply email may be recorded as sent only if the member is not muted and one of these holds:

1. **Explicit consent the member gave:** the consent ledger (C1, written only by the member through `notification_channel_set_v1`) has a row for (member, `email`) whose latest action is a grant, `email` is in `notification_prefs.channels`, and the reply is not older than the start of the continuous consent (prospective).
2. **An active continuity decision** in its own table `notification_continuity_decision` (written only by the reviewed migration C2b, never by a client, append-only, no client privilege):
   - `member_saved_choice`: the member's own earlier saved choice (email in prefs): holds while that saved channel stays;
   - `service_continuity`: a service they already receive, with an active never-unsubscribed subscription row: holds until the member says no.
   A "no" in the personal area (a ledger revoke after the decision), the operator's `withdraw` row, or a mute ends it. It is shown as continuing service, never as consent.

Nothing else sends: not an old preference without a decision, not a subscription, not an old list membership (tested).

## 5. The members served today: no blanket stop, continuity by an operator decision, NOT consent

Read-only evidence (production, 2.12.2026, 90 days): 10 members were sent reply email. All 10 have an account email.

| Class | Members | Evidence found | What C2b records (continuity decision, not consent) | Sends (90 d) |
|---|---|---|---|---|
| A | 3 | `email` saved by the member in `notification_prefs.channels` (their own earlier choice) | `member_saved_choice / prefs-email`, dated at their own `prefs.updated_at` | 6 |
| B | 2 | active subscription imported from the old list (`mailpoet-import`), never unsubscribed | `service_continuity / mailpoet-active` | 25 |
| C | 4 | active subscription created with the account by the account trigger `handle_new_user` (`site-signup`: general, no consent timestamp), never unsubscribed | `service_continuity / signup-account` | 39 |
| D | 1 | subscription flagged inactive (`active=false`), never unsubscribed, `mailpoet-import` | **held, nothing written (ZURIEL, 2.12.2026: stays held)** | 2 |
| E / F / X | 0 | no subscription row / `unsubscribed_at` set / active from another source | held if any appear (C2b stops on a count mismatch) | 0 |

None of the 10 has `opening_updates_consented_at` or `site_updates_consented_at`. **No class is recorded as consent**: classes B and C rest on a list membership or an automatic subscription that carries no consent, and class A on a saved choice that predates the ledger. The continuity decision keeps an existing service running without asking again and without rewriting anyone's history; the member's real consent exists only when the member gives it (ledger row) and the sending-truth function reports the two separately (`explicit_consent` vs `continuity`).

Three tracks stay separate (different purposes, different consents):
1. **Join greeting for a new account** (also to old list subscribers): one automatic service message at account creation, not marketing, not touched by these files (mailing package W1-W3/E1-E2).
2. **Personal notifications on replies and messages** (C2/C2b): per member, cancelable in the personal area, never marketing.
3. **General mailing**: only by the member's consent in `subscribers` (`email_purposes`, unsubscribe); C2b neither reads it as consent nor changes it.

Production sending is unchanged until ZURIEL approves C2 and C2b; nothing is stopped or changed by these files before that.

## 6. What this does NOT do

- No change to cron, secrets, `notify_on_contribution`, `dispatch`, the newsletter path or any in-app behaviour.
- Does not cover `dm`, `writer_post`, `new_follower` or other kinds: today the function only emails `kind='reply'`, so there is nothing else to gate. A future email sender must call `fn_notification_channel_allowed_v1` or `notification_email_targets_v1`.
- Does not remove the direct write path: `src/lib/supabaseApi2029.js saveNotificationPrefs` (and the existing RLS on `notification_prefs`) still lets a member put `email` into `channels` without a ledger row. Under v2 that no longer enables any mail (no ledger row = no email), so **the personal-area change that calls `notification_channel_set_v1` (PR #1641) must be live before C2 is applied**, or a member who ticks email in the old screen would be silently ignored. Locking the column down is not proposed because the same upsert also writes topics.
- Delivery is not confirmed: "recorded in `channels_sent`" means Resend accepted the request (`r.ok`).

## 7. Approvals

- `C2-email-gate.sql` and `C2b-legacy-consent-import.sql` (+ rollbacks): SQL apply approval (0.4), after C1; C2b carries its approved counts and is approved together with C2.
- `C2-notify-reply-email.proposed.index.ts`: **`deploy_edge_function`** approval for the exact file and sha256, after the SQL. Not needed for stage 1.
- No cron change is part of this.
