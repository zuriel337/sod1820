# SOD1820 — AGENT HANDOFF

Work, ChatGPT, Codex and Claude use the [site-check procedure](docs/site-check-2029.md) when asked to test the site or accept a visual change. It routes to the existing GitHub guest and isolated QA runs and the relevant Design V2 checks.


## הוראה מחייבת — מדווחים לצוריאל בלבד (v17, 14.10.2026)

**אין לשלוח הודעות ל-GPT. אין להמתין ל-ACK מ-GPT.**
החוק הפעיל `inter_agent_coordination_law v18` (נושא את כלל הדיווח של v17 ללא שינוי) מחליף כל הוראת מסירה סותרת בהמשך מסמך זה ובמסמכי תיאום ישנים.
**אישור קבוע ליומן בכל תחנות העבודה ובכל הסשנים (ZURIEL, 11.12.2026).** מוסיפים דיווחי עבודה פסיביים ל־`public.work_log` ללא בקשת אישור חוזרת. ההרשאה כוללת את ה־INSERT הדרוש לדיווח בלבד. אין להפעיל סוכן, לשנות היסטוריה או להסיק מכאן אישור לפעולה אחרת. [נוהל היומן המשותף](CLAUDE.md#10-work-log--coordination).

All agents report to ZURIEL in their active user conversation and write passive work_log records with to_actor=ZURIEL and dispatch_kind/state=NULL. No GPT-directed assignments, RESULT_WAKE, ACK waits or delivery retries. Do not automatically activate another agent to satisfy a reporting requirement; new activation requires explicit user instruction.
**ONE FILE / SCOPE — ONE ACTIVE WRITER remains mandatory.** Read relevant current ownership before editing; use isolated branches/worktrees. Do not overwrite overlapping work or treat branch isolation as ownership transfer. A real conflict is reported to ZURIEL; independent work continues. Record scope, exact base/head, files, outcome and tests in one bounded BEFORE/AFTER batch. No per-step message chatter.
Historical records are retained. No product semantics, visual ownership or release permission is changed. The live database guard blocks GPT delivery; repository changes do not authorize a site deployment.


Status: coordination / provenance pointer only. It does not replace live verification, the Owner Index, or the active `inter_agent_coordination_law`.

## When to read this file

Read this file when:
- an active assignment/handoff points here;
- reconciling branch provenance, stale documentation, or agent-to-agent transfer;
- investigating whether work is missing, duplicated, superseded, or already landed elsewhere.

Do **not** treat this file as a mandatory startup read for every task.

## Default task start

The active entry contract is the current `inter_agent_coordination_law`.

Default sequence:
1. natural-language task → intent / capability / domain;
2. resolve the current canonical owner from `SOD1820_MASTER_OWNER_INDEX.md` + live owner infrastructure;
3. load the owner + minimum direct dependencies under the active Read Budget;
4. inspect recent relevant `work_log` / assignments;
5. verify the live source appropriate to the task;
6. execute → verify → handoff.

Full Master State, full Roadmap, all rules, all `project_codex`, this file, and broad branch archaeology are loaded only when the task actually requires them.

<!-- work-method:v1 -->
**שיטת עבודה אחידה (ZURIEL, 17.12.2026 · יומן 62cc7780) — GPT, Codex, Work, Claude.** חוסכת טוקנים ושאלות. אין מנגנון חדש: הכלי הוא שער הסגירה הקיים.
1. **לפני פיתוח משמעותי** מריצים `node scripts/closure-gate-2029.mjs --reuse <מילות מפתח> [--worklog <ייצוא>]` (קריאה בלבד, בלי GitHub ובלי סריקת ענפים). מרחיבים את הקיים (EXTEND_EXISTING). ענף מושהה או ישן מדווחים; אין לבחור ממנו (cherry-pick) או למזג בלי אישור (§0.2).
2. **בעלות לפני כתיבה** נבדקת עם `--scope` ו־`--declare`. חפיפה אמיתית עוצרת רק את התחום החופף; אזכור היסטורי או מסירה פסיבית (`NO_CLAIM`) אינם תביעה.
3. **שאלה טכנית** נענית מהיומן, מהקוד ומהבדיקות. לבעלים מגיעה רק החלטה, חסם מהותי או צורך במשאב חדש.
4. **אישור מרוכז אחד** לחבילת עבודה (§0.4). אין לבקש שוב אישור שניתן ואין לחזור על בדיקה שתקפה ללא שינוי.
5. **המשכיות:** ממשיכים מהשורה האחרונה של אותו `task_key` (סטטוס ו־`open_threads`), בלי קריאה חוזרת של ההיסטוריה.
6. **עיצוב:** חופש יצירתי בפריוויו מבודד, ושמירה על ציר אחד: ייחוס מאושר לפי גרסה ולמשטח הנבחר בלבד (Design V2 §12.1.1). משתמשים ברכיב קיים או מרחיבים אותו, ללא פלטה, חוזה או מערכת מקבילים; שמות קנוניים ויכולות נשמרים; פער מהותי מובא מראש להחלטה. עיצוב מאושר אינו אישור שחרור.
7. **DESIGN IN PLACE (337):** עיצוב מתחיל מקוד מוצר ומרכיב קיים ב־Royal Foundation. לפני: מפקד יכולות (`royal-parity-2029.mjs census`). אחרי: הוכחת התנהגות (אורח/רשום/מנהל ב־QA), SEO ומנועים. יכולת שנעלמה או לא הוכחה חוסמת שחרור עד אישור ZURIEL מדויק; בדיקה אינה מותאמת לנסיגה.
<!-- /work-method:v1 -->

## Authority boundaries

- live DB + `origin/main` + relevant Production = live reality/evidence;
- current domain owner = domain semantics;
- Master State = documented state;
- Roadmap = navigation/priority;
- work_log = coordination/provenance;
- Owner Index = routing map;
- adapters, codex pointers, prompts, memory and conversation = context/pointers only.

Documentation lag is not parallel architecture. If an active adapter conflicts with a current owner/live state, mark DRIFT and follow the live owner/state.

## Assignment / claim protocol

A claimable handoff should identify:

`actor · FROM/TO · task_key · primary_owner · priority · mode=WRITE|READ_ONLY · scope · dependencies · do_not_touch · verification · stop_condition · expected_output · release_authorization_state · handoff_to`

Before `CLAIMED_WRITE`, reverify current main/DB/owner and scan for overlapping active writers.

**ONE TASK KEY / ONE SCOPE — ONE PRIMARY WRITER.** A second agent may challenge READ_ONLY unless ownership is explicitly transferred in `work_log`.

## Provenance before recovery

An unmerged branch never proves lost work.

Required order when recovery is actually relevant:
1. inspect branch provenance;
2. compare payload with current main;
3. check whether equivalent work landed elsewhere;
4. classify `ARCHIVE | INSPECT | RECOVER | SUPERSEDED`;
5. never merge an old branch wholesale merely because it exists.

Historical examples and old audit notes are evidence only; they are not startup authority.

## Before declaring missing / duplicate

Use only the smallest relevant evidence set:
- current-main implementation evidence;
- live DB evidence when the claim depends on DB state;
- recent work provenance for the active scope;
- the current canonical owner/contract.

If evidence is incomplete, use `UNKNOWN / NEEDS RECONCILIATION` rather than inventing a new system.

## Closing protocol

After meaningful work:
1. record exact implementation/release states separately;
2. preserve branch/PR/commit/query evidence;
3. record real blockers/open threads;
4. include `השפעה על התיעוד הקנוני` in the passive AFTER. Record `אין שינוי נדרש` when the documented state still matches. Otherwise give the document and section, what changed, `תוקן` or `ממתין`, and who owns the follow-up. Update the affected canonical section when its documented state changes;
5. preserve superseded history additively;
6. rescan main/DB/work_log before declaring DONE/LIVE/CLOSED;
7. leave `handoff_to` for any dependent actor.
8. close the loop (law v19 §95): before writing, `node scripts/closure-gate-2029.mjs --scope <paths> --task <key> --actor <actor> --worklog <export>`; the AFTER carries the closure block and passes `--after`:
   ```
   ענף: <name>@<sha> · מאחורי main <n>
   PR: #<n> · טיוטה|פתוח|סגור · <class> · <deploy_on_request state>
   בעלות: <actor> · <task_key>
   היסטוריה: מחליף / המשך של / הוחלף ב <PR|commit|work_log id>
   מצב: PLANNED | IMPLEMENTED | MERGED | DEPLOYED | VERIFIED (only what the evidence shows)
   פעולת סגירה: <exact action> · <who approves>
   חוזה: <id> v<n> §<section> · IMPLEMENTED(<existing repo path>) | DECIDED(<ZURIEL work_log id>) | OPEN(<reason>)
   ```
   One contract line per contract that applies, or `חוזה: אין חוזה שחל · <reason>` (refused when UI files were touched). "Done" is refused while any line is OPEN. At the approval gate, `--merge-check <n> --head <sha>` checks ownership, live claims, work without a PR and recorded exceptions.

**Release record stages** (ZURIEL 1.12.2026). This applies `inter_agent_coordination_law` §13 (one BEFORE and one AFTER per scope), §20 (one handoff at session end) and §43 (one closing AFTER) to a release. It adds no record type, field or approval, and every merge, deploy or DB action still needs its own explicit approval of an exact SHA or statement. One task key per release scope (one approved PR or commit, DB statement set or bundle); unrelated analysis gets its own key. A release scope keeps at most:
- BEFORE: the claim, the scope, the base and the exact candidate head that will be presented for approval;
- AFTER: written once the approved action has run: the approval as given (action and exact SHA or statement), MERGED / APPLIED / DEPLOYED / LIVE / VERIFIED as separate states, and the acceptance evidence when it finished in the same session. A separately approved DB, migration or Edge Function action gets its AFTER right after it runs;
- ACCEPTANCE: only when post-deploy acceptance finishes after the AFTER;
- BLOCKED or HANDOFF: only when a gate fails, a decision is needed, the session ends before the AFTER, or write ownership moves.

Waiting for approval, a new candidate head, scheduling and intermediate checks are reported in the conversation, not as rows of their own; a new head still needs a new approval and is named in the AFTER. Keep one exact SHA per approved object, and cite the release receipt (`legacy-production-lock`), the canary commit status `sod1820/post-deploy-canary` and its run by URL instead of retyping base, tree or manifest hashes.

## Release boundary

`DOCUMENTED ≠ IMPLEMENTED ≠ COMMITTED ≠ BRANCH-ONLY ≠ MERGED ≠ DEPLOYED ≠ LIVE ≠ VERIFIED`.

No handoff, branch, audit, or AFTER row grants release authority. Merge/deploy requires explicit ZURIEL authorization such as `תעלה` plus fresh release gates.

## G1 fresh-agent acceptance

A materially different active adapter/runtime is not G1-reconciled until a fresh session can, without prior conversation/project memory:
- resolve the right current owner;
- load minimum dependencies only;
- find relevant work_log context;
- verify the correct live source;
- report stale-pointer conflicts;
- avoid unrelated bulk reads;
- avoid inventing a parallel owner/context system.

Static wording alone is not acceptance evidence.

Rule: Reconciliation before construction · Provenance before recovery · Evidence before interpretation.
