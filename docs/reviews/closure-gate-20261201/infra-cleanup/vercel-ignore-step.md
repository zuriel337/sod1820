# Vercel · Ignored Build Step: exact-SHA allowlist (proposal, NOT applied)

**Today** (the value that `create_deployment` stores in the project every release, from `docs/reviews/main-live-state-reconciliation-20261104/live-969-release/executed-production-request.json`):

```sh
if [ "$VERCEL_ENV" = "production" ] && [ "$VERCEL_GIT_COMMIT_SHA" = "<SHA>" ]; then exit 1; elif [ "$VERCEL_GIT_COMMIT_REF" = "main" ]; then exit 0; else exit 1; fi
```
`exit 1` means BUILD, `exit 0` means SKIP. So for every ref other than `main` the answer is BUILD: any branch whose tree lacks the repository guard
(`git.deploymentEnabled=false`) is built, and so would any ref created by an agent or by an experiment.

**Proposed** (the same template for a Production release and for an approved protected Preview; the SHA is the one ZURIEL approved):

```sh
if [ "$VERCEL_GIT_COMMIT_SHA" = "<APPROVED_SHA>" ]; then exit 1; else exit 0; fi
```
Only the exact commit that was approved is built; archive refs, experiments, drafts and every other push are skipped. Checked locally (exit 1 = build):

| commit | environment | result |
|---|---|---|
| the approved SHA | production | build |
| the approved SHA | preview | build (an approved protected Preview) |
| `4b9e31d3` (the Kingdom archive) | preview | **skip** |
| any other branch head | preview | **skip** |
| a different SHA on main | production | skip (as today: merge is not deploy) |

**Limit, stated honestly:** the Kingdom failure happened at `build-container-init`, before any command runs, because the ref had no `public-reading-deploy/`
directory. The ignore step cannot stop that case; the in-tree guard (`kingdom-archive-guard.sh`) does. The two layers are complementary.

**How it is applied** (no PATCH to project settings, as the release procedure requires): the next approved `create_deployment` carries the new
`commandForIgnoringBuildStep` in `projectSettings`; the stored value changes with that deployment. Until then the stored value is the "today" one.
Files to update in the same PR: the procedure in `CLAUDE.md` (Production deployment procedure, step 1) and the example request JSON.
