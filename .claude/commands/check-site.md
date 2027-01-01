---
description: "בדוק את האתר" / "בדוק את האתר מקצה לקצה" — one command: the guest check on a GitHub runner plus the isolated end-to-end run (synthetic accounts, throwaway local backend), one consolidated report in Hebrew. No passwords, codes or secrets; no production write.
---

Run the guest check and the isolated end-to-end run, then report to ZURIEL in Hebrew only. Neither run logs in to production, saves to production, asks for a password or a login code, or changes or bypasses a protection. The procedure, its limits and the coverage map are in `docs/site-check-2029.md`; for a visual change, complete its [visual handoff](../../docs/site-check-2029.md#visual-handoff).

Before an audit, a fix or a report about the live site, and before the words "the live site shows", complete the four verifications in `docs/site-check-2029.md#live-first`.

Do not try the live site from the agent container, even in the `sod1820` cloud environment where its domains are allowed: the site's own edge (`BAD_BOT` in `middleware-core.js`) answers every automated client 403 by design. That is not a fault to work around; the runner is the only place this check runs.

Use your own authenticated GitHub connection. When it exposes workflow dispatch, use the GitHub MCP tools (load them with ToolSearch: `actions_run_trigger`, `actions_list`, `get_job_logs`). Where `gh` works, the `gh api` forms below are equivalent.

1. Start both on the runner:
   MCP: `actions_run_trigger` with `method: run_workflow`, `workflow_id: site-check-2029.yml`, `ref: main` (and the same for `site-qa-2029.yml`).
   To check specific pages too (e.g. a post published a minute ago), pass `inputs: { paths: "/post/<slug> /post/<slug2>" }` to the guest workflow (up to 10 site paths).
   gh: `gh api -X POST repos/zuriel337/sod1820/actions/workflows/site-check-2029.yml/dispatches -f ref=main [-f inputs[paths]="/post/<slug>"]` and
   `gh api -X POST repos/zuriel337/sod1820/actions/workflows/site-qa-2029.yml/dispatches -f ref=main`.
   The live check with the acceptance account runs by itself after every release (job `account` of the same workflow); read its latest run. By hand, on main only: `inputs: { account: true }`. NOT RUN means the owner has not activated it, and is reported as open coverage.
2. Wait for both (about 3 minutes for the guest run; wait with a background `sleep`, then check once): MCP `actions_list` `list_workflow_runs` with `resource_id: <file>`; gh `gh api "repos/zuriel337/sod1820/actions/workflows/<file>/runs?per_page=1" --jq '.workflow_runs[0]|"\(.id) \(.status) \(.conclusion)"'`.
3. Guest result lines: MCP `actions_list` `list_workflow_jobs` with the run id, then `get_job_logs` (`job_id`, `return_content: true`) and keep the `PASS`/`FAIL`/`EDGE`/`BLOCKED_AT_EDGE` lines; gh `gh api repos/zuriel337/sod1820/actions/jobs/<JOB_ID>/logs | grep -E '^[^ ]+ (PASS|FAIL|BLOCKED_AT_EDGE)'`.
4. End-to-end: save the QA job log (MCP `get_job_logs` content, or `gh api repos/zuriel337/sod1820/actions/jobs/<QA_JOB_ID>/logs`) to a file, then build the consolidated report from it: `node scripts/site-e2e-report-2029.mjs <file>`. The report lists, per family and role, what passed, what failed, what did not run and what is not tested yet, with the reason.
5. Parity (read only, when the Supabase MCP is available to you): `node scripts/qa-prod-parity.mjs --query`, run its output with `execute_sql`, save the JSON result and run `node scripts/qa-prod-parity.mjs --check <file>`. An empty result means the QA definitions still match production; any row is a drift to report, never to "fix" by writing to production.
6. Report: the guest result per profile (desktop 1440, phone 390, Pixel 7), every FAIL, every `BLOCKED_AT_EDGE` as open coverage (an edge refusal is a finding, never something to work around), the end-to-end totals and the NOT_TESTED list with its reasons, what was never checked (a real device, anything against production), and both run links. If the source SHA matters, compare it with the Vercel alias before and after.

An independent review (standing authority of ZURIEL, 27.12.2026) is the same workflow with `inputs: { review: true }`: pictures, measurements and accessibility of every public room, to be looked at and judged. When it is due, what to read first and how to report: `docs/site-check-2029.md#independent-review`. Never repeat it for a version that already has one; for one room pass `paths`.

A scenario is PASS only when its result line was printed by the run. A route or RPC that an old test merely mentions is not coverage; never report it as checked.
