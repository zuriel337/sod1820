# 337 · ELS public opt-in

This proposal extends G01 and G06 in the existing [lifecycle contract](../../../audits/els_lifecycle_reconciliation/ELS_LIFECYCLE_CONTRACT_DECISION_PACK.md).
The public change includes no data repair. No approval to merge, apply SQL, or deploy is implied.

- A signed-in owner explicitly chooses public sharing. Publication is conditional on the existing replay gate. A private save, an omitted flag, or a recommendation does not opt in.
- Library membership is distinct from research curation. Owner-approved publication does not trigger subscriber or ticker announcements.
- Existing public readers use publication time for newly admitted records and creation time for historical ones. The personal library retains save order.
- Owner withdrawal and administrator withholding both revoke public record access. Files already distributed through public URLs or external caches may persist.
- Tests use the existing public engine goldens and synthetic accounts. The SQL runner creates a disposable socket-only PostgreSQL instance. Its announcement triggers are local stand-ins.

## Release and rollback

After the required checks and separate approvals, coordinate [the database proposal](../../../supabase/proposed/els-public-auto-20261211/apply.sql) with the new client. The client requires the new fields. Older clients describe page-only publication. Account for this change in consent wording before enabling the policy. Validate the library, recent rows, public links, account isolation, moderation and post-withdrawal reads. Any historical promotion requires a separate private operation.

For rollback restore the previous approved client first. Reconcile any automatic publications with their owners before the [database rollback](../../../supabase/proposed/els-public-auto-20261211/rollback.sql), which aborts if any remain. Check for intervening schema changes. Preserve hides, revoked consent and existing decisions on the suggestions queue.
