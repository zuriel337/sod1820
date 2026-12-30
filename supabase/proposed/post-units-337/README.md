# post-units-337: a post's discovery units become findings

**Proposal only. Nothing here is applied to any database.** Applying `01-intake.sql` needs an explicit owner approval for the exact file and commit (CLAUDE.md 0.4).

## What it does

A writer marks a discovery unit inside a post: an element with `data-sod-unit="X"` and `id="X"`, holding claims written as
`data-expression`, `data-method` (optional) and `data-result`. Today nothing in the database reads such a unit.
With this package the database reads it when the post is saved:

1. Every claim is checked by the existing engine, `gematria_method_resolve_v1`. A claim the engine does not confirm never becomes a finding;
   it goes to the existing review queue (`word_review_queue`) with the reason.
2. The confirmed claims of one unit about one number become **one row** in `research_objects`: a **private candidate**,
   addressed `posts:<post id>#<unit id>`. Two or more expressions make a relation, one makes a fact.
3. The owner approves with **one act**, `admin_post_unit_publish_v1`: preview, then apply with the code of the preview. It approves, opens and
   marks the row as published, and on request places it on its number, through the existing single-row functions only
   (`admin_research_review`, `admin_research_set_publication_v1`, `admin_research_attach_existing_graph_node_v1`). It leaves one receipt in
   `decision_ledger` in the format of the desk, so the existing `admin_material_bulk_v1('undo', ...)` takes the whole act back.
4. The row then follows its post. When the unit is removed or says something else, or the post leaves the public or is deleted, the row is
   **closed**: it becomes private and remembers what it was. When the post says the same thing again and is public, the row returns to what
   it was. An administrator's own decision always wins: a row an administrator closed or withheld is never opened by a save.

## What it does not do

- It never approves and never publishes by itself. A new row is always a private candidate.
- It never deletes a row and never edits what an approved row says. A changed claim becomes a new candidate that names the old row as its parent.
- It does not calculate. The engine is the only authority for a value.
- It adds no table, column, index or policy, and changes no stored row when it is applied.
- It does not read existing posts. A post is read when it is next saved.
- It invents no date, no heading and no credit. Credit is the display name of the one public researcher the post's writer names, or nobody.

## The objects (`01-intake.sql`: six functions, two triggers)

| Object | What it is |
| --- | --- |
| `fn_post_units_v1(text)` | Reads the units in a post's HTML: `unit_id`, `title_id`, `label`, `added_on`, `body`, `problem`, `in_stack`. Pure. |
| `fn_post_unit_claims_v1(text)` | Reads the claims in one unit: `ord`, `expression`, `method`, `result_text`. Pure. |
| `fn_post_is_public_v1(bigint)` | Is this post public. The rule belongs to `fn_research_open_findings_v1`; the file refuses to apply when the two differ. |
| `post_unit_intake_v1(bigint)` | The intake. Runs as its owner; only the service role may call it directly. Returns a report. |
| `trg_post_unit_intake_v1()` and two triggers on `public.posts` | Run the intake after a post is saved or deleted. A failure of the intake, or a statement timeout that reaches it, becomes a warning and never stops the save; what the intake did in that save is taken back as a whole. A post with no unit and no row of the intake is not read. |
| `admin_post_unit_publish_v1(uuid[], boolean, text)` | The owner approval. Refuses everyone but an administrator (42501). |

A refused unit comes back in the report with its `problem`: `id_invalid`, `id_mismatch`, `id_not_unique`, `hidden`, `not_closed`.

`in_stack` is true when the unit is, or lies inside, an element that carries both `data-sod-update-stack` and `data-reading-timeline`.
This is the World reader's own rule for an authored unit. The intake stores it in `meta.ext.post_unit.in_stack`, and both reports carry it.
A unit published with `in_stack = false` gets the note `world: "needs_stack_or_registry"` in the approval report. The note does not block
the publication: the number page, the researcher's treasury and the discovery feed do not depend on it.

## Cost of a save

The intake runs inside the save of a post, so its time is added to the save. Two things take time: reading the HTML, and one engine call
for each claim.

Measured in review on 30.12.2026 (not by this harness):

- Reading the units and claims of the 8 real posts that carry units took 0.02 to 0.05 s each on a local PostgreSQL 16. A synthetic post of
  370,000 characters with 80 units and 200 claims took about 1 s to read.
- The live post with the most claims has 43, so its intake is expected under about 1 s. This is an estimate, not a live run.

The role that saves posts has a statement timeout. When a save reaches it while the intake works, the save is **not** cancelled: the trigger
catches the cancel, takes back what the intake did in that save, raises a warning that names the post, and the post is saved (check N6).
The findings then stay as they were before that save until the post is saved again; see "Not covered".

## Identity

The authored unit id is the fragment: `source_ref = 'posts:' || post id || '#' || unit id`. This is what the live readers and every client
already use. The name the identity law gives a dated update (`update:<date>:<heading>`) is kept as provenance only, in
`meta.ext.post_unit.update_fragment`, and only when the writer wrote both a date and a heading. **This choice is flagged for independent review.**

A row another writer already wrote for the same post, with the same number and the same terms, is adopted: it gets the unit's mark and
nothing else in it changes. A row that was private follows the unit from then on, like the intake's own rows. A row that was already open was
published on its own: the intake only marks it when the unit stops saying it and never changes who sees it (`own_visibility`). The reader's
own rule still hides it while its post is not public. This is also for review.

## Applying and rolling back

1. Apply `01-intake.sql` (one transaction). It first checks that every table and function it needs exists and that the public-post rule of
   `fn_research_open_findings_v1` is still the one it copies; otherwise it stops and changes nothing. Applying it again is harmless.
2. Roll back with `01-intake.rollback.sql` (one transaction): the two triggers and the six functions go.

After a rollback **every row stays as it is**: the findings, their revisions, the review-queue rows and the receipts. A receipt can still be
undone at the desk. A published row then no longer follows its post; closing it is the administrator's act.

New permissions: `authenticated` may execute `admin_post_unit_publish_v1`; `service_role` may execute `post_unit_intake_v1`.
Visitors and members get nothing else.

sha256:

```
ddf1ea5860204da2e62aafe069b7dabd8dcfc4991bf3846f492b80f927a5a273  01-intake.sql
cd8594ecc771eff42cba5200dd978d26586d682941c982ed16b627afbcbf3ab3  01-intake.rollback.sql
```

## The harness

`bash supabase/proposed/post-units-337/verify-realpg.sh` creates a throwaway PostgreSQL cluster on a private socket (port 54415, no network),
runs every scenario and removes the cluster. `PG_BIN` chooses the server binaries; CI uses PostgreSQL 17
(the real PostgreSQL step of `.github/workflows/sitewide-statistics-2029.yml`, an existing job; no new check is added). Each check prints `ok <n> - <name>` or `not ok <n> - <name>`; the last line of a passing run is
`ALL CHECKS PASSED (<n>)`. A check that did not run fails the run.

### Where each loaded object comes from

The functions of the live system are not copied into this package. The harness loads them from the files that already hold them:

| Object | File |
| --- | --- |
| `fn_research_source_uid`, `fn_research_claim_uid`, `fn_snapshot_research_object_revision`, `fn_zvi_standing_approve_research_object`, `admin_research_review`, `admin_research_attach_existing_graph_node_v1`, and `admin_research_set_publication_v1` before its patch | `supabase/proposed/world-classification-337-20261224/fixtures/` |
| `private_reason` and its rule, `fn_research_private_reason_v1`, `admin_research_set_publication_v1` as patched | `supabase/proposed/world-classification-337-20261224/01-states.sql` (run whole) |
| `admin_material_bulk_v1`, `admin_material_queue_v1` | `supabase/proposed/world-classification-337-20261224/03-desk.sql` (run whole) |
| four more functions those two files pin or patch (`channel_update_save_to_research`, `guard_group_source_status_hold_v1`, `group_source_media_publishable_v1`, `world_group_source_arrivals_v2`) | `supabase/proposed/world-classification-337-20261224/fixtures/` |
| `fn_research_open_findings_v1` | `supabase/proposed/research-activity-layers-337-20261224/01-readers.apply.psql` |
| `fn_research_finding_state_v1`, `fn_research_finding_records_v1` | `supabase/proposed/research-activity-layers-337-20261224/03-shared-readers.sql` |
| `gematria_public_word_eligible`, `gematria_word_method_value_v1` | `supabase/proposed/research-activity-layers-337-20261224/fixtures/` |
| `fn_normalize_for_calc` | `supabase/migrations/20260826150000_gematria_normalize_v1_db_git_reconciliation.sql` |
| `fn_dispatch_method` | `supabase/migrations/20260830150000_mfx2_dispatch_method_lifecycle_enforcement.sql` |
| `fn_method_value` and its search path | `supabase/migrations/20260829151530_engine_governance_predicates_and_composite_engine.sql`, `supabase/migrations/20260829152311_engine_governance_function_search_path_hardening.sql` |
| `fn_graph_space_is_public` | `supabase/migrations/20260913152415_g2_graph_privacy_contribution_boundary_v1.sql` |
| `fn_letter_val`, `fn_ragil`, `fn_atbach` | `test/fixtures/live-method-trace-scanner-functions-20261224.json` |
| `gematria_method_resolve_v1` | `docs/reviews/gematria-intake-method-337-20261224/01-apply.PROPOSAL.sql` |
| `rd_is_admin` | `docs/reviews/gematria-intake-method-337-20261224/fixture/live-schema-and-engine.sql` |

`fixtures.sql` holds only what no file holds: the roles, `auth.uid()` as a test setting, the tables in the smallest shape the scenarios
need, the triggers and the two reading rules of `research_objects`, two rows of the method registry, and invented rows. The people in it
are stand-ins. The only real names are the two public expressions of the acceptance unit, as they are written in the post.

### Scenarios

| | What is proven |
| --- | --- |
| setup | Every live function was loaded from its file, and the loaded engine calculates. |
| A | The acceptance unit creates exactly one row: a verified relation of 683 with both terms, a private candidate with the designed meta. No visitor or member reads it. |
| B | Saving again and running the intake again write nothing: one row, no revision. |
| C | The approval: refused to a member and a visitor; the intake is not callable by them; the preview changes nothing; a wrong code is refused; with the code the row is approved, public and published; a visitor reads it; `fn_research_open_findings_v1` and `fn_research_finding_records_v1(683)` return it; placing works when the number is in the tree and reports `number_not_in_tree` when it is not; rows the post no longer says, rows of a deleted post, rows of another writer and a claim the engine no longer confirms are refused. |
| D | The World reader's conditions: a unit inside the stack is placed with `in_stack = true`; the top-level 683 unit is published with the note `needs_stack_or_registry`; `in_stack` follows the reader's rule in five shapes. |
| E | A new heading, new styles, another order and one more paragraph leave the same single public row. |
| F | A changed claim of a published unit closes the row and creates a private candidate with `parent_id`; editing back restores the row and closes the other. |
| G | The unit removed: closed. Returned unchanged: restored. |
| H | Each way out of the public (draft tag, hidden from home, future date, source `gpt-draft`, empty slug) closes the row and the way back restores it; in each of these states, and in eight more, `fn_post_is_public_v1` equals the reader. |
| I | The post deleted: the row stays, closed. |
| J | A wrong result, an unknown method, a non-Hebrew expression, an unread number and a too long expression create no finding and one review-queue row each; the confirmed claim beside them still becomes a finding; a unit with no confirmed claim creates no row; saving again adds no hit. |
| K | One unit with claims on 38 and 138 makes two rows under one address; two methods are written beside their expressions; a unit inside a unit keeps only its own claims. |
| L | A row of another writer for the same post, number and terms is adopted; there is no second row. One that was already open keeps its own publication; a private one stays private. |
| M | Credit: one public researcher named by the post gives that name; a shared name, a private or locked researcher, no writer, two writers or a system label give nobody. The researcher whose own messages are approved on arrival by `trg_00_zvi_standing_approve_research_object` writes a post: its unit is still a private candidate (the control row of his own message is approved in the same check). |
| N | Refused markup creates no row and is reported; capital letters, single quotes and entities are read as a browser reads them; when the engine raises, the post is saved with a warning and the next save catches up; a post with no unit is not read; when the statement timeout fires while the intake works, the post is saved with a warning, nothing half-written stays and the next save catches up. |
| O | A row the administrator closed is not reopened by a save; a withheld row is never restored, also after its release. |
| P | The receipt is undone by the existing `admin_material_bulk_v1('undo', ...)`: a private candidate again, with no place. |
| Q | The rollback removes the functions and triggers; posts are saved and deleted as before; every row remains. |
| R | Applying the file twice, and a third time over existing rows, changes nothing. |
| S | When the reader's rule of a public post changes, the file refuses to apply. |

## Not covered

State exactly what a reviewer should not assume:

- **A save whose intake did not complete.** When the intake fails or is cut by the statement timeout, the post is saved and the findings stay
  exactly as they were before that save. So if that save changed or removed a published unit, the older public row stays open until the
  next save of the post that completes. (A post that leaves the public is not exposed to this by the engine's time: closing its rows calls
  no engine.) The warning in the database log names the post; nothing else reports it.
- **Hidden ancestors.** Only the unit's own tag is checked for `hidden` and `aria-hidden="true"`. A unit inside a hidden element is still read.
- **A post that becomes public only by its date passing.** Nothing saves the post at that moment, so the intake does not run until the next save.
- **The desk's own "open" action.** `admin_material_bulk_v1('open', ...)` does not ask whether the post is public or whether the unit still says the claim. Only `admin_post_unit_publish_v1` does.
- **Existing posts.** There is no backfill here. Reading posts that already carry units is a separate step, and each batch is a separate owner approval.
- **Client readers.** Home, updates and the share card belong to another session and are not changed or tested here.
- **The exact-unit link on the number page.** The findings list returns the post, not the unit.
- **A top-level unit and the World.** A unit that is not inside the stack container reaches the World only through the existing client registry. Closing that is either an authoring rule (units go inside the stack) or a change in the World reader; both belong to other owners.
- **Readers that are not loaded.** The discovery feed function and the World client reader are not run by the harness. Their conditions are checked on the row itself (C8, D1, D2).
- **PostgreSQL 17.** The local runs used PostgreSQL 16. The PostgreSQL 17 run is the CI step. It skips on a draft pull request, so on a draft it is started by hand on the exact head.
- **A writer without a public researcher page.** The row gets no credit of its own; the credit stays where the reader already finds it, on the post it points to.
- **Unusual HTML.** A tag written inside an HTML comment is counted as a tag. An element never closed is refused as `not_closed`.
- **Undo after a later change.** The desk undoes a row only while it has not changed since the approval (the existing rule of the desk). A row that was closed or re-labelled afterwards is reported as `changed_later` and left as it is.
- **A row that was `public_candidate` when it was closed** loses the closed mark when its post returns but stays private.
