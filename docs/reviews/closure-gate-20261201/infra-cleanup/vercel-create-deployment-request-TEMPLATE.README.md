# vercel-create-deployment-request-TEMPLATE.json (S-66 / V1, prepared 2026-12-02, NOT applied)

Comment file for the template (JSON has no comments).

**What it is.** A copy of `docs/reviews/main-live-state-reconciliation-20261104/live-969-release/executed-production-request.json`
(sha256 `5976a7794e89a052d25652b6d9f4fa5a67a09c261bf9b1157f7f21b7f72d45a9`) in which **only** `projectSettings.commandForIgnoringBuildStep`
is replaced, by the exact-SHA allowlist form from `vercel-ignore-step.md`:

```sh
if [ "$VERCEL_GIT_COMMIT_SHA" = "<EXACT_SHA>" ]; then exit 1; else exit 0; fi
```

`exit 1` = build, `exit 0` = skip. Only the approved commit is built; every other push (archive refs, experiments, drafts, other SHAs on `main`) is skipped.

**Every other field is byte-identical to the executed request** (same key order, whitespace and final newline). `vercel-ignore-step.test.sh`
checks this: a line-level `diff` against the original shows exactly one changed line, the ignore command.

**Consequence: the template is not ready to send as it stands.** Because the other fields were kept byte-identical on purpose, these three
still carry the executed release's SHA `969b51423d8b67b7b8061d067b5366e1e2a1c5e4` and MUST be set to the approved SHA, together with `<EXACT_SHA>`,
by whoever prepares the future, separately approved `create_deployment`:

| field | today in the template |
|---|---|
| `gitSource.sha` | `969b51423d…` (executed release) |
| `projectSettings.buildCommand` (`--review-source=`) | `969b51423d…` |
| `meta.sourceSha` (and `meta.task`, `meta.acceptedPreview`, `meta.rollback2029`, `meta.legacyFallbackRetained`) | values of the 4.11.2026 release |

**Fail-safe behaviour.** If `<EXACT_SHA>` is left unreplaced it never equals a real commit, so the build is skipped (safe). The opposite mistake
is the dangerous one: replacing it with an EMPTY string would make an empty `VERCEL_GIT_COMMIT_SHA` match and build. The test script checks that
the replacement is a 40-hex SHA before it evaluates the command; do the same before sending.

**Limits (see `vercel-ignore-step.md`).** The ignore step cannot stop a build that fails at `build-container-init` (a ref whose tree lacks
`public-reading-deploy/`); the in-tree guard `kingdom-archive-guard.sh` covers that case.

**Use.** Only by a future `create_deployment` that ZURIEL approved for the exact commit (CLAUDE.md §0.4 and the production deployment procedure). Nothing here
changes Vercel settings; no PATCH to project settings is sent. Do not use this file for a Preview without a separate approval.
