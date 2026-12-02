# C4 · WhatsApp: how the existing link flow and the C1 gate compose

No new table, no new function, no SQL file: C4 is the call order. Everything below was read from production on 2.12.2026 or proven in `test-db-proposals-realpg.sh`.

## 1. The pieces that already exist

| Piece | What it does | md5 (`pg_get_functiondef`) |
|---|---|---|
| `request_wa_link_code(p_phone)` | auth required; normalises the phone; refuses `phone_taken`/`bad_phone`/`rate_limited` (5 an hour); inserts a code row and a `bot_outbox` row `bot='link-code'`; returns `{ok, queued, sent:false, delivery_receipt_confirmed:false, delivery_ref, expires_at, masked}` or `already_linked` | `815dd7cc35bee6314115763f03c0739a` |
| `wa-system-outbox` (edge) | drains `bot_outbox` rows with `bot in ('system','link-code')` through Green API; client calls it with `{ref}` right after the request (`src/lib/commandCenter.js requestWaLinkCode`); cron `wa-system-outbox` also drains every 2 minutes | edge v1, sha in the function listing |
| `verify_wa_link_code(p_phone, p_code)` | checks the code (5 attempts, 10 minutes), upserts `wa_account_links(user_id, phone)` with `verified_at = now()`, awards 100 credits once | `2ca92dcc7aeef1d2b6fe99ca96fe8959` |
| `unlink_my_wa(p_phone)` | `delete from wa_account_links where phone = … and user_id = auth.uid()` | `b80cbc7a03c974e248ed8466ef33ad1d` |
| `fn_user_notification_wa_project()` + trigger `trg_user_notification_wa_project` (AFTER INSERT on `user_notifications`) | for a notification with a `user_id`: reads that user's `notification_prefs` row; **projects only if** `channels` contains `whatsapp`, `muted_until` is not in the future, a verified `wa_account_links` row exists with a phone matching `^[0-9]{8,15}$`; then inserts `bot_outbox('un-wa:'||id, 'system', phone@c.us, text, {notification_id})` | `935373b5ec737523b9e45b7930687046` |
| `outbox_mark_system(key, outcome, msg_id)` | when the drain reports `sent` for an `un-wa:` row, appends `whatsapp` to that notification's `channels_sent` | `45c3bcec90e9e2c6bdf184a539a3d62d` |

Linking a phone is **not** consent to notifications today and stays that way: production has 12 linked accounts and 1 member with `whatsapp` in `prefs.channels`; the projection needs both.

## 2. What the UI calls, in order

1. **Read state.** `notification_channel_state_v1()` → `whatsapp.linked` (bool), `channels.whatsapp.preferred`, `channels.whatsapp.consent_last`, `channels.whatsapp.sent_30d`. Never show the phone; the existing `getMyLinkedPhones()` already returns the member's own link rows (phone, verified_at) under RLS if the screen needs them.
2. **Not linked → link first.** `request_wa_link_code(phone)` → invoke `wa-system-outbox` with the returned `delivery_ref` (existing client helper) → show "code sent" only if `ref_status === 'sent'`, otherwise "queued" (the helper already returns `sent:false` and `delivery_receipt_confirmed:false`) → `verify_wa_link_code(phone, code)`.
3. **Then ask, separately and in words, whether to receive notifications there.** `notification_channel_set_v1('whatsapp', true, 'personal-area')`.
   - `{ok:false, reason:'whatsapp_not_linked'}` if step 2 was skipped. The UI should route back to step 2, not retry.
   - `{ok:true, channel, on:true, at, recorded}` otherwise; `recorded:false` means it was already on and the ledger already agreed.
4. **Turn off.** `notification_channel_set_v1('whatsapp', false)`. Always allowed, no precondition. Returns `cancelled_queued`: how many messages already queued for that member were cancelled.
5. **Disconnect the phone.** Call step 4 **first**, then `unlink_my_wa(phone)`. See the gap in section 4.

Copy the UI may use: after a grant "WhatsApp notifications are on for the number you linked"; after a recorded send "sent to WhatsApp" (the provider accepted it, `bot_outbox.sent_msg_id` exists). It must not say delivered or read: no receipt is stored, and the existing link response already says `delivery_receipt_confirmed:false`.

## 3. Does the existing projection honour a revoke at once?

**Yes for every notification created after the revoke, no for what is already queued, and C1 closes the queued part except for rows already being sent.**

- `fn_user_notification_wa_project` reads `notification_prefs.channels` inside the INSERT transaction of each notification. The moment `notification_channel_set_v1('whatsapp', false)` commits, the next notification inserts nothing into `bot_outbox`. (Test: a notification created right after the revoke produced no `un-wa:` row.)
- A message already copied into `bot_outbox` before the revoke would still be sent by the drain (every 2 minutes, retries with back-off, expiry after 24 hours). `notification_channel_set_v1` therefore marks that member's still-**pending** `un-wa:` rows `status='expired'` with `payload.cancelled='consent_revoke'` (an existing terminal status that `outbox_claim_system` never claims). Test: 1 pending row cancelled, 0 later rows created.
- A row the drain has already claimed (`status='sending'`) cannot be recalled: provider acceptance is unknown by design. In the test such a row was left alone and then recorded as sent by the original `outbox_mark_system`. So the honest statement is: "no new WhatsApp message is created after you switch it off; one that was already on its way may still arrive within minutes".
- The projection never reads the ledger; it reads `prefs.channels`. The ledger is the audit trail, `prefs.channels` is the control. They are written together by the RPC, and AC2 reports the cases where they differ (`legacy_without_consent_row`, `ledger_revoked_but_still_saved`).

## 4. Known gap: unlink does not clear the preference

`unlink_my_wa` (and `admin_unlink_wa`, and account deletion) delete the link row but leave `whatsapp` in `prefs.channels`. Sending stops (no verified link), but the preference still reads "on", and **a later link, even of another phone, would restart WhatsApp notifications without a new explicit grant.** Two ways to close it, neither applied:

1. UI discipline: always call `notification_channel_set_v1('whatsapp', false)` before `unlink_my_wa` (step 5). Does not cover `admin_unlink_wa`.
2. A small AFTER DELETE trigger on `wa_account_links` that, when the user has no verified link left, removes `whatsapp` from `prefs.channels` and appends a ledger `revoke` with `source='wa-unlink'`. I did **not** write or test it (it adds a trigger to a table that `admin_unlink_wa`, `verify_wa_link_code`'s `ON CONFLICT … DO UPDATE` and `delete_my_account` write); say if you want it as `C1b`.

## 5. Out of scope

`verify_wa_link_code` awards 100 credits and other functions may message a freshly linked phone (`wa_account_links.welcomed_at`, memory features): those are existing link-flow behaviours that C1 does not change and does not consent to. The ledger records only user id, channel, action, source token and time, never the phone number; the phone and `verified_at` stay in `wa_account_links`.
