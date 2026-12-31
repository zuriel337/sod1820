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
5. A row another writer already recorded for the post is used for a unit only when **its segment and its claims are proven equal**. A row that is
   proven different is left alone and the unit gets its own candidate. When neither can be shown, nothing is taken and nothing is added: the case
   waits for the owner's answer (see "Identity" and "A case that waits").

## What it does not do

- It never approves and never publishes by itself. A new row is always a private candidate.
- It never changes the address (`source_ref`), the words, the terms or the number of a row another writer recorded.
- It never deletes a row and never edits what an approved row says. A changed claim becomes a new candidate that names the old row as its parent.
- It does not calculate. The engine is the only authority for a value.
- It adds no table, column, index or policy, and changes no stored row when it is applied.
- It does not read existing posts. A post is read when it is next saved.
- It invents no date, no heading and no credit. Credit is the display name of the one public researcher the post's writer names, or nobody.

## The objects (`01-intake.sql`: eight functions, two triggers)

| Object | What it is |
| --- | --- |
| `fn_post_units_v1(text)` | Reads the units in a post's HTML: `unit_id`, `title_id`, `label`, `added_on`, `body`, `problem`, `in_stack`. Pure. |
| `fn_post_unit_claims_v1(text)` | Reads the claims in one unit: `ord`, `expression`, `method`, `result_text`. Pure. |
| `fn_post_is_public_v1(bigint)` | Is this post public. The rule belongs to `fn_research_open_findings_v1`; the file refuses to apply when the two differ. |
| `fn_post_unit_row_says_v1(...)` | Does a row of another writer state the same claims as a unit: `same`, `other_claims`, `unknown`, or nothing when it speaks of other words or another number. Reads only what the row itself states. |
| `post_unit_intake_v1(bigint)` | The intake. Runs as its owner; only the service role may call it directly. Returns a report. |
| `trg_post_unit_intake_v1()` and two triggers on `public.posts` | Run the intake after a post is saved or deleted. A failure of the intake, or a statement timeout that reaches it, becomes a warning and never stops the save; what the intake did in that save is taken back as a whole. A post with no unit and no row of the intake is not read. |
| `admin_post_unit_publish_v1(uuid[], boolean, text)` | The owner approval. Refuses everyone but an administrator (42501). |
| `admin_post_unit_decide_v1(bigint, text, integer, text, uuid, text)` | The owner's answer to a case that waits: the same finding, or a separate one. Refuses everyone but an administrator (42501). Never approves, opens or publishes. |

A refused unit comes back in the report with its `problem`: `id_invalid`, `id_mismatch`, `id_not_unique`, `id_reserved`, `hidden`, `not_closed`.
Two ids that differ only in capital letters are `id_not_unique`, and an id such as `a7` or `batch2` is `id_reserved`: the identity law reads
addresses without capital letters and drops such an ending, so these would give two units one address.

`in_stack` is true when the unit is, or lies inside, an element that carries both `data-sod-update-stack` and `data-reading-timeline`.
This is the World reader's own rule for an authored unit. The intake stores it in `meta.ext.post_unit.in_stack`, and both reports carry it.
A unit published with `in_stack = false` gets the note `world: "needs_stack_or_registry"` in the approval report. The note does not block
the publication: the number page, the researcher's treasury and the discovery feed do not depend on it.

## Cost of a save

The intake runs inside the save of a post, so its time is added to the save. Two things take time: reading the HTML, and one engine call
for each claim.

Measured in review on 30.12.2026 (not by this harness):

- Reading the units and claims of the 8 real posts chosen for that measurement took 0.02 to 0.05 s each on a local PostgreSQL 16. A synthetic post of
  370,000 characters with 80 units and 200 claims took about 1 s to read.
- The post is read once for each save. A row of another writer with the same number and words, also an adopted one, is weighed again on every save
  against what was read; this calls the engine only for the methods the row itself names.
- The live post with the most claims has 43, so its intake is expected under about 1 s. This is an estimate, not a live run.

The role that saves posts has a statement timeout. When a save reaches it while the intake works, the save is **not** cancelled: the trigger
catches the cancel, takes back what the intake did in that save, raises a warning that names the post, and the post is saved (check N6).
The findings then stay as they were before that save until the post is saved again; see "Not covered".

## Identity

The identity of a finding is its source **and** its claim (`research_object_identity_invariant_law`). `source_ref` is written once and is never
changed here, also when a row is adopted.

A new row of the intake is addressed by the authored unit id: `source_ref = 'posts:' || post id || '#' || unit id`. This is what the live
readers and every client already use. The name the identity law gives a dated update (`update:<date>:<heading>`) is kept as provenance only, in
`meta.ext.post_unit.update_fragment`, and only when the writer wrote both a date and a heading. **This choice is flagged for independent review.**

For the rows another writer recorded for the same post with the same number and the same words, two things are compared:

- **The segment.** The fragment of the row equals the unit's id, the id of its title, or the dated name of its update. The dated name is compared
  without quotation marks and with spaces as hyphens, as the live names are written. Exactly one unit of the post must have that name. An extraction
  number at the end (`#batch2`) is not a segment.
- **The claims.** The set of (expression, method, value) the row itself states equals the unit's set. The method is read from what the row itself
  records beside its words, wherever it records it, or from the one method it names for the whole row; each name goes through the engine's resolver.
  **Everything the row states is compared before anything is concluded:** one word by another method makes it another claim, also when the method of the
  other word is not written; anything else that does not agree (an unknown method, another number, a method or an engine named elsewhere in the row
  or in its sentence) leaves it unproven. Only when nothing disagrees may a missing method be read from the sentence: then the row is equal only when its
  statement has the same claim identity (`fn_research_claim_uid`) as the unit's, whose words name the method.

| Segment | Claims | What happens |
| --- | --- | --- |
| this unit's, one such row | equal | adopted, `basis: "segment_and_claims"` |
| another unit's | any | not this finding: the row is not touched, the unit gets its own private candidate |
| any | the same words and number by other methods | another finding: the same |
| none, or no unit of the post has that name | equal or not shown | waits: `no_segment`, `segment_unknown` |
| this unit's | not shown | waits: `claims_unclear` |
| two proven rows, or several doubtful ones and none proven | | waits: `several_rows`. One proven row beside doubtful ones is adopted, and they are left alone |
| the same address and the same statement, by another method | | waits: `address_taken` (the unique identity index holds one such row) |

An adopted row gets `meta.ext.post_unit` and nothing else in it changes: `unit_id`, `unit_ref`, `row_ref` (the address it had when it was adopted),
`basis`, and `decision` (the receipt) when an administrator answered. This record is where a reader finds the verified unit; the identity stays
where it was. **The record holds only while it is true.** On every save the segment and the claims are proven again against the whole post, as in a first
reading: when the heading, the date or the title's id moved to another unit, the row is that unit's from now on; when two units have the name, or none, the
record goes and the case waits; when the row's own writer changes its address or its claims, or the answer is undone, the same. So the same post gives the
same answer whatever was saved before it (check L25), and `source_ref` is the same throughout.

Two acts of an administrator stand above this:

- **An answer** (`same`) names a unit by its id and its claims by their fingerprint. As long as that unit is in the post and says those claims, the row is
  its finding, wherever the heading or the date went, and no other unit is given it. While that unit is not in the post, has another id or says something
  else, the answer rests: it does not pass to another unit, and the row is weighed as any other. When the unit is back with the same claims, so is the
  answer. A later answer about the same row replaces it.
- **A row of the unit's own** that an administrator approved, rejected or withheld stays the unit's row. A row of another writer that is recorded beside it, or
  whose heading moves to that unit, is left alone and nothing is asked. An untouched candidate of the unit has no such weight: when a row of another
  writer is proven equal, or a question about it waits, the candidate is closed. It is not deleted, and it returns when it is needed again.

A row that was published through its unit and whose place is now in doubt keeps its record, closed with `place_only`: the post still says the claim, so
who sees it does not change, but it opens the post without an exact place. When the post stops saying the claim it is closed like any other row.

A row that was private follows the unit from then on, like the intake's own rows. A row that was already open was published on its own: the intake
only marks it when the unit stops saying it and never changes who sees it (`own_visibility`). The reader's own rule still hides it while its post is
not public. This is also for review.

## A case that waits

The report says `needs_decision` with the reason and the ids of the rows, and one line waits in the existing queue `word_review_queue`
(`kind = 'post_unit_decision'`, its text is the address and the number). Later saves add nothing. The administrator answers with
`admin_post_unit_decide_v1(post, unit, number, answer, row, code)`, in the same two steps as the approval: without a code it is a preview that changes
nothing and returns a code; with the code it is done.

- `same` with one of the rows: that row is the unit's finding and gets the record above.
- `separate`: none of them is. The unit gets its own private candidate.

The answer publishes nothing and changes nobody's visibility; publishing stays the separate act of `admin_post_unit_publish_v1`. The memory of the
answer is its receipt in `decision_ledger` (who, when, the unit, the claims by their fingerprint, the rows), in the format of the desk. The next save
follows it. `admin_material_bulk_v1('undo', ...)` takes it back, and the case waits again. New words in the unit, or a new row, are a new case.

The queue's own buttons do not answer such a line: they approve words, and this line is an address. No screen for the answer is part of this package.

## The World reader (a proposal to its owner)

A finding opens at a place inside a post only when the World reader (`src/lib/research/worldPublicFindingReader.js`) knows the unit. Today it reads the
unit from the fragment of `source_ref`, so a finding of a dated update opens the post and not its unit. The reader belongs to the writer of the World;
**this package does not change it**. It brings:

- `reader-unit-locator.patch`: the change in the reader, and one new small file it imports, `src/lib/research/postUnitLocator2029.js`: a pure function that
  returns the verified unit id of a row, or nothing. It reads the record above and trusts it only when it is not closed, names a proof, and was given
  for the row's present address in the same post. A row without a record keeps its own plain fragment, as today. `source_ref` stays the identity and
  the source that is shown, and the reader's own check that the element is in the saved post is unchanged. The new file is not in the repository
  before the reader uses it, so that no unused code is added.
  The same patch changes one condition of the list of verified post units (`verifiedPostUnitsOnly`), in the same single request: it asked for addresses
  with a fragment, and now also for the rows an administrator gave to a unit, which may keep the bare address of their post. Which of the rows that come
  back do open at a unit is decided by that same proof. The conditions that were there (public, approved, verified, an active place, a public post, the unit
  in the post) and the limit of the page stay as they were.
- `reader-unit-locator.test.mjs`: applies the patch to a temporary copy of the reader, and opens and lists the very rows the harness produced
  (`reader-rows.json`; check L18 compares them). When the reader changed and the patch no longer fits, the test is skipped and says so.
  `POST_UNITS_READER_ROOT` runs it on the reader of another tree and `POST_UNITS_READER_PATCH` with another version of the patch.
- `postgrest-stand-in.mjs`: the database of that test. The product's own client builds the request, and every filter in it is applied by the rules of
  PostgREST; a filter, an operator, a table or a column it does not know is refused and fails the test.

For the owner of the reader, in this order:

1. `git apply supabase/proposed/post-units-337/reader-unit-locator.patch`. It creates `src/lib/research/postUnitLocator2029.js` and changes ten places in
   `src/lib/research/worldPublicFindingReader.js`: `readExactSource` and its one caller, `fetchPublicAnagramOccurrences`, `rowPublicSource` (new) and
   `postAdmissionKey`, `publicDiscoverySources`, and in `fetchWorldPublicFindingsPage` the request, the check of a row and the reading of its source.
2. `node --test supabase/proposed/post-units-337/reader-unit-locator.test.mjs test/world-public-finding-reader-2029.test.mjs`. From then on the first test
   runs on the reader itself.

`src/components/research/WorldOrbitFindings2029.jsx`, which shows the list, needs no change. The reader may take the patch before or after `01-intake.sql` is
applied: without records of the intake it behaves as today. Until it takes it, an adopted row with a dated name opens its post without the exact place, and
an answered row with a bare address is in no list of units. Nothing breaks.

## Applying and rolling back

1. Apply `01-intake.sql` (one transaction). It first checks that every table and function it needs exists and that the public-post rule of
   `fn_research_open_findings_v1` is still the one it copies; otherwise it stops and changes nothing. Applying it again is harmless.
2. Roll back with `01-intake.rollback.sql` (one transaction): the two triggers and the eight functions go.

After a rollback **every row stays as it is**: the findings, their revisions, the review-queue rows (also the cases that wait) and the receipts. A receipt can still be
undone at the desk. A published row then no longer follows its post; closing it is the administrator's act.

New permissions: `authenticated` may execute `admin_post_unit_publish_v1` and `admin_post_unit_decide_v1` (both refuse everyone but an administrator); `service_role` may execute `post_unit_intake_v1`.
Visitors and members get nothing else.

sha256:

```
191a6bad9e246824ae0641a27e08e7239f6f560e231d695ded68cac52f5b9163  01-intake.sql
331ae4ddac777f985fc11aad458b1285ab6a693c72405476f1269e9f2463a750  01-intake.rollback.sql
```

## The harness

`bash supabase/proposed/post-units-337/verify-realpg.sh` creates a throwaway PostgreSQL cluster on a private socket (port 54415, no network),
runs every scenario and removes the cluster. `POST_UNITS_INTAKE_SQL` runs the same scenarios on another version of the file (the version before
this one fails L19-L27, and with them the checks of the file's own sum, of `reader-rows.json` and of the rollback: 13 of 87), and `POST_UNITS_WRITE_ROWS=1` writes `reader-rows.json` anew. `PG_BIN` chooses the server binaries; CI uses PostgreSQL 17
(the real PostgreSQL step of `.github/workflows/sitewide-statistics-2029.yml`, an existing job; no new check is added). The node test runs in the same step:
`node --test supabase/proposed/post-units-337/reader-unit-locator.test.mjs`. Each check prints `ok <n> - <name>` or `not ok <n> - <name>`; the last line of a passing run is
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
| L1-L3 | A row of the same segment with the same claims is adopted: under the dated name, the unit id or the id of the title, and whichever way it states its method. Its address and words stay, there is no second row, and later saves write nothing. One that was open keeps its own publication, a private one stays private; the unit removed and returned marks and clears it. |
| L4-L5 | Two segments of one post that say the same: each has its own finding. The same words and number by another method: the row is not touched and the unit gets its own private candidate. |
| L6-L7 | No segment, an unknown segment, no method, a list of other words, two rows that fit: nothing is adopted or added, one line waits with its reason. The answer is refused to a member and a visitor, for a wrong row, where nothing waits and with a wrong code; a preview changes nothing. |
| L8-L13 | Both answers: "the same" marks the row and publishes nothing; "separate" makes the unit's own private candidate. The receipt remembers who, when, the unit, the claims and the rows; the answer holds after the unit is removed and returned; the desk undoes it and the case waits again; of two rows the named one is taken. |
| L14-L16 | The same address and statement by another method waits, because the identity index holds one such row. A row its writer moved or changed loses the unit's record and is weighed again. A candidate of the unit is not turned into a second row while a case waits. |
| L17 | A post that is not public: nothing is adopted, asked or answered. |
| L18 | `reader-rows.json` is exactly the rows and posts of this run. |
| L19-L20 | An adopted row whose heading and date moved to another unit is that unit's, exactly as in a first reading of the same post; with two units of the same heading and date it is nobody's and the case waits, again as in a first reading. Its address and words stay. |
| L21-L22 | An answer holds wherever the heading goes, rests while its unit is gone, renamed or says something else, and returns with it. |
| L23 | A row published through its unit follows the heading; in doubt it loses only its exact place; it is closed when the post stops saying it and returns with it. |
| L24 | A row recorded after the unit had its own candidate is weighed like any other and the candidate is closed; undoing "separate" returns that candidate and does not delete it; a row of the unit the administrator approved stays the unit's. |
| L25 | Every pair of seven posts, saved one after the other, over six sets of rows of other writers (294 histories): the last post alone decides which row belongs to which unit, what waits and who sees it. |
| L26-L27 | One word by another method is never hidden by a missing method of the other word, in any order and wherever the row writes it; other disagreements wait; a row that only says more elsewhere is still adopted. |
| M | Credit: one public researcher named by the post gives that name; a shared name, a private or locked researcher, no writer, two writers or a system label give nobody. The researcher whose own messages are approved on arrival by `trg_00_zvi_standing_approve_research_object` writes a post: its unit is still a private candidate (the control row of his own message is approved in the same check). |
| N | Refused markup creates no row and is reported, also an id the identity law would drop and ids that differ only in capital letters; capital letters, single quotes and entities are read as a browser reads them; when the engine raises, the post is saved with a warning and the next save catches up; a post with no unit is not read; when the statement timeout fires while the intake works, the post is saved with a warning, nothing half-written stays and the next save catches up. |
| O | A row the administrator closed is not reopened by a save; a withheld row is never restored, also after its release. |
| P | The receipt is undone by the existing `admin_material_bulk_v1('undo', ...)`: a private candidate again, with no place. |
| Q | The rollback removes the functions and triggers; posts are saved and deleted as before; every row remains. |
| R | Applying the file twice, and a third time over existing rows, changes nothing. |
| S | When the reader's rule of a public post changes, the file refuses to apply. |

## Not covered

State exactly what a reviewer should not assume:

- **A save whose intake did not complete.** When the intake fails or is cut by the statement timeout, the post is saved and the findings stay
  exactly as they were before that save. So if that save changed or removed a published unit, the older public row stays open until the
  next save of the post that completes, and if it moved a heading to another unit, the row opens at the unit it had until then. (A post that leaves the public is not exposed to this by the engine's time: closing its rows calls
  no engine.) The warning in the database log names the post; nothing else reports it.
- **Hidden ancestors.** Only the unit's own tag is checked for `hidden` and `aria-hidden="true"`. A unit inside a hidden element is still read.
- **A post that becomes public only by its date passing.** Nothing saves the post at that moment, so the intake does not run until the next save.
- **The desk's own "open" action.** `admin_material_bulk_v1('open', ...)` does not ask whether the post is public or whether the unit still says the claim. Only `admin_post_unit_publish_v1` does.
- **Existing posts.** There is no backfill here. Reading posts that already carry units is a separate step, and each batch is a separate owner approval.
- **Client readers.** Home, updates and the share card belong to another session and are not changed or tested here.
- **A line that waits and is no longer needed.** When a case settles itself (the writer corrected the heading), its line stays in the queue as it was. An
  answer to it is refused (`no_decision_waits`).
- **A record taken off a closed row.** When a row was closed by the intake and its writer changes it meanwhile, the unit's return takes the record off
  and leaves the row private. Its former state is in its revisions.
- **The words of a sentence.** A method named in the sentence of a row is looked for by the names of the registry. A sentence that uses such a name as an
  ordinary word waits for an answer; it is not adopted and not refused. The free text of a row's `evidence` is not read.
- **Rows without a number.** A row that states no number is weighed only when its statement is the unit's claim.
- **The exact-unit link on the number page.** The findings list returns the post, not the unit.
- **A top-level unit and the World.** A unit that is not inside the stack container reaches the World only through the existing client registry. Closing that is either an authoring rule (units go inside the stack) or a change in the World reader; both belong to other owners.
- **Readers that are not loaded.** The discovery feed function is not run by the harness; its conditions are checked on the row itself (C8, D1, D2). The World reader is run by the node test with the product's client and a stand-in for the database, not in a browser and not against the live site.
- **PostgreSQL 17.** The local runs used PostgreSQL 16. The PostgreSQL 17 run is the CI step. It skips on a draft pull request, so on a draft it is started by hand on the exact head.
- **A writer without a public researcher page.** The row gets no credit of its own; the credit stays where the reader already finds it, on the post it points to.
- **Unusual HTML.** A tag written inside an HTML comment is counted as a tag. An element never closed is refused as `not_closed`.
- **Undo after a later change.** The desk undoes a row only while it has not changed since the approval (the existing rule of the desk). A row that was closed or re-labelled afterwards is reported as `changed_later` and left as it is.
- **A row that was `public_candidate` when it was closed** loses the closed mark when its post returns but stays private.
