# CI failure on #1660 head `ded267ce2e` — `auth-browser-acceptance-2029` (4.12.2026)

**בעברית:** כשל ששורשו **טרם הוכח**. לא שוחזר בבידוד (300/300 על שלושת העצים), לא הוכח שהבדיקה פגומה ולא הוכח שהשינוי ב־#1660 אינו קשור. לא שונתה בדיקה, לא שונה סף ולא שונתה תקופת 14 הימים. אין צורך בהרצות חוזרות נוספות ללא ראיה חדשה (הנחיית ZURIEL, 4.12.2026); הראיה הבאה האפשרית היא ה־`remaining` האמיתי בכשל הבא.

Status: **ROOT CAUSE NOT ESTABLISHED.** Not reproduced in isolation; not proven unrelated to #1660; not proven a defective test. No test, threshold or 14-day period was changed. No home/newsletter code was touched. #1660 stays BRANCH-ONLY (no merge, no deploy).

## The failure
- Run 47370652045, attempt 1, head `ded267ce2e97`, job `auth-browser-acceptance-2029`.
- Test `guest home: timer opens the existing sheet; dismissal survives navigation for 14 days` (`test/guest-newsletter-restoration-20261115.browser.mjs:78`):
  `assert.ok(remaining > 13.99 * 86400000 && remaining <= 14 * 86400000)` evaluated to false. The log does not print `remaining`, so **the actual value is unknown** (cannot say whether the value was above 14 days, i.e. clock stepped back, or the key was missing).
- The other 6 tests of the file and the rest of the job passed in that attempt (6 pass / 1 fail).
- Attempt 2 of the same run (same SHA, no code change): job **success**. A passing re-run alone proves nothing about stability; it is recorded only as one more sample.

## Comparison under identical conditions (isolated, same machine, same moment)
Three clean worktrees of the exact commits, each built with the CI environment variables (`VITE_GA_ID=G-TEST`), Node 24.21.0 (= `.nvmrc`), Playwright 1.55.0 (= CI), the **real unmodified** test, run interleaved A/B/C with two busy-loop CPU hogs on a 4-core machine:

| tree | commit | runs | pass | fail |
|---|---|---|---|---|
| main base | `0204641cbe32` | 100 | 100 | 0 |
| previous green head | `b912b56309` | 100 | 100 | 0 |
| current head | `ded267ce2e` | 100 | 100 | 0 |

Raw rows: `ab-matrix-results.tsv`; driver: `ab-matrix.sh`. Earlier, with an instrumented copy of the test (`probe-run.sh`; records `Date.now()`, stored value and offset from 14 days, no assertion change in the repo): 25 runs × 3 trees × 2 load levels = 150 runs, stored value always present, `remaining` always in range (offset from 14 days −6…−71 ms, i.e. elapsed time between the click and the read).

Not reproduced = failure rate on this machine is below about 1 % per run. With 100 samples per tree this **cannot** separate "rate 0" from "about 1–2 %" (P(0/100 | 1.7 %) ≈ 18 %), and it cannot separate the trees from each other. CI history: this test failed in **1 of 50 completed runs** of the job (60 listed, 9 cancelled; the second red job in the list, `112af77faf`, failed elsewhere), and the single failure is on our head.

## Deviations from CI (reported, not hidden)
- Chromium: local build 1243, not the Chromium 140 that Playwright 1.55.0 expects (not downloadable through the session proxy).
- 4 local cores with synthetic CPU loops, not a GitHub-hosted runner.
- Instrumented probes are copies; the A/B/C matrix uses the unmodified test.

## Fake-clock mechanism (Playwright 1.55.0)
- Dismissal writes `String(Date.now() + 14*86400000)` synchronously in `dismissGuestNewsletterInvite2029` (called from `SystemFrame2029.closeTransient`); the test reads `Number(stored) - Date.now()` later. The assertion therefore fails only if `Date.now()` is **lower** at the read than at the write (a backward step), or the key is absent. Equal values pass (`<=`).
- Pure-Playwright probe `clockmono.mjs` (no app code, one page, 300 repeated `fastForward(31000)` with timers, sampling `Date.now()` over separate `page.evaluate` calls): **42 backward steps in 900 samples**, including ~31 s and ~2 ms ones, and `remaining > 14d` observed across evaluates. So the Playwright fake clock **can** be non-monotonic. Reading of the 1.55 source: `fastForward → _runTo(to)` ends with an unconditional `_advanceNow(to)`, while the real-time sync (`_syncRealTime`, ceil of `performance.now()`) can already have moved the clock past `to`.
- But the shape that the real test uses (fresh page, **one** `fastForward(31000)`, then reads) — `clockmono2.mjs`, 120 fresh-page trials with and without timers — showed **0 backward steps**. The repeated-fast-forward result is therefore a synthetic finding about the tool, **not** shown to be the mechanism of the CI failure. It is a plausible candidate only.

## What is and is not established
- Established: the failure is real in CI attempt 1; the code path under test (dismissal write) is synchronous; the diff of #1660 vs `main` touches no file of that path (`SystemFrame*`, `useGuestNewsletterInvite2029.js`, `GuestNewsletterInvite2029.jsx`, the fixture or the test); Playwright's fake clock is non-monotonic under repeated fast-forward.
- Not established: that #1660 is unrelated (`supabaseApi2029.js`, `aiAnalysis.js`, `NameMultiSearch.jsx` are in the shared bundle and could shift load/timing); that the test is flaky by the clock mechanism; the actual `remaining` of the failed attempt.
- Cheapest next evidence (needs no test change): on the next CI failure keep the artifact `auth-browser-evidence`; or, with ZURIEL's decision, a diagnostic-only run of this test with the value printed (a message on the assertion, no change of the assertion itself or of the 14 days). Nothing was done to the test.

## Routing
The brief asked to hand a confirmed test defect to the existing "learning from CI failures" path. A read-only search of the repo (`docs`, `scripts`, `.github`, Owner Index, handoff/gate docs) and of Supabase (`nodes` rules, tables named *ci/failure/lesson/learn/incident/flak*) found **no such path** (only the unrelated `learned_patterns` tables). No defect is confirmed, so nothing was routed; this folder is the record. ZURIEL to name the intended path if it exists elsewhere.
