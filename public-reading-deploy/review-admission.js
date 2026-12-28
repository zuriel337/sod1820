// Pure admission checks for the existing protected review artifact.
// A staged Production-target review does not authorize canonical serving,
// indexing, domain assignment or cutover; those remain separately dormant.
// The operator pins an exact Git SHA in this deployment's build command; the
// compiler records its own platform identity, which runtime must match exactly.
// No user request/header/query or shared site flag selects this mode.
export const REVIEW_PROJECT_ID = "prj_43q7k7QFAcWnin1tcBjce5xOi7Cq";
export const REVIEW_BRANCH = "gpt/2029-main-live-state-reconcile-20261104";
export const PRODUCTION_REVIEW_BRANCH = "main";
// Additional protected-Preview review branches. ZURIEL approved this exact branch on 11.11.2026 (number page, SEO, Typography V2).
// Exact names only, Preview target only: a Production target never admits them, no pattern or prefix match, and each further branch
// needs its own recorded approval. The receipt still pins the exact source SHA, deployment id and host, and the runtime still
// requires every platform field to match, so a branch name alone never authorizes anything.
// Requested by ZURIEL on 12.11.2026: ONE protected Preview of the "מפת המציאות" prototype, exact branch below. Same rules as above: exact name,
// Preview target only, no Production. Only on this branch's Preview does the build switch on VITE_REALITY_MAP_PREVIEW; elsewhere it is "false".
export const REALITY_MAP_PREVIEW_BRANCH = "ccr-b8e8ab12-9hoamu";
// Approved by ZURIEL on 17.11.2026 ("ניסוי CDN ... באמצעות סביבת בדיקה מבודדת"): ONE protected Preview of the Post-document CDN cache
// experiment, exact branch below. Same rules: exact name, Preview target only, never Production, no flag of its own.
export const CDN_EXPERIMENT_PREVIEW_BRANCH = "ccr-dcadb071-v1z5ol";
// Approved by ZURIEL on 18.11.2026 ("תן לי פרוביו", then "מאשר, תוסיף ותבנה" for this exact branch): ONE protected Preview of the Bible code
// (ELS) fixes, exact branch below. Same rules: exact name, Preview target only, never Production, no flag of its own.
// Approved again by ZURIEL on 18.11.2026 ("מאשר את שניהם"): a second protected Preview of the same branch, for the joint discovery + Fable panel.
export const ELS_FIXES_PREVIEW_BRANCH = "ccr-06bc2910-pgarr4";
// Requested by ZURIEL on 20.11.2026 ("תן לי פרוביו אמיתי"): ONE protected Preview of the Post colour / Dimension Five reading changes, exact
// branch below. Same rules: exact name, Preview target only, never Production, no flag of its own.
export const POST_COLOUR_PREVIEW_BRANCH = "ccr-b086914f-f5wwfd";
export const ADDITIONAL_REVIEW_BRANCHES = Object.freeze(["claude/number-typography-v2-20261111", REALITY_MAP_PREVIEW_BRANCH, CDN_EXPERIMENT_PREVIEW_BRANCH, ELS_FIXES_PREVIEW_BRANCH, POST_COLOUR_PREVIEW_BRANCH]);
// ZURIEL's Tzvi corpus execution authorization (20.11.2026): protected guest
// acceptance of this exact source-lineage branch. Preview only; no auth alias,
// Production admission, or relaxation of the pinned platform identity.
export const TZVI_SOURCE_REVIEW_BRANCH = "gpt/tzvi-source-lineage-20261120";
// #1456 user requested one protected acceptance Preview; no Production authority.
export const STATISTICS_REVIEW_BRANCH = "codex/1456-sitewide-statistics-20261120";
// #1462 (ZURIEL 20.11.2026): Preview of the consolidated statistics acceptance branch. Preview only;
// no auth alias, no Production admission, no SQL. Without the SQL the activity strip says "unavailable".
export const STATISTICS_ACCEPTANCE_REVIEW_BRANCH = "claude/pr-1461-acceptance-review-28cnqo";
// Approved by ZURIEL on 20.11.2026 ("אני מאשר ליצור Preview מוגן לענף ccr-62250444-voptzj ... לענף המדויק בלבד, ללא פתיחה ציבורית"): ONE protected
// Preview of the indexing / first-words package. Same rules: exact name, Preview target only, never Production, no flag of its own.
export const INDEXING_FIRST_WORDS_PREVIEW_BRANCH = "ccr-62250444-voptzj";
// Approved by ZURIEL on 20.11.2026 ("מאשר להכין את 1 ו־2 יחד בפריוויו לנייד ב־/community/calculator. פתח ענף נפרד מ־#1463"): ONE protected Preview
// of the community calculator share card, exact branch below (built on top of #1463). Same rules: Preview target only, never Production.
export const COMMUNITY_SHARE_PREVIEW_BRANCH = "ccr-62250444-voptzj-community-share";
// ZURIEL, 23.11.2026: explicit acceptance Preview for PR #1522 ahead of coordinated website + ELS Edge production release.
// Exact branch only, Preview target only, and pinned Vercel SHA/host; never confers Production or domain authority.
export const ELS_REGISTERED_REVIEW_BRANCH = "gpt/els-onboarding-access-plan-20261123";
// ZURIEL, 25.11.2026 ("תעלה פריביו מוגן", then "פריביו" after the exact-list patch was described): ONE protected Preview of the Home "עדכונים אחרונים" /
// "עכשיו" threads work. Exact branch only, Preview target only, no alias, never Production; it adds no flag and no domain authority.
export const HOME_NOW_UNIFIED_PREVIEW_BRANCH = "ccr-7ed7f384-d0u3rk";
// Decision 337 (26.11.2026), S1 request in docs/reviews/security-edge-package-20261126/README.md section 6 (a Preview is built only after ZURIEL approves that exact request): ONE protected Preview of the edge security-probe package (403 for scanner paths, authenticated reporting, canary), exact branch
// below. Same rules: exact name, Preview target only, never Production, no flag of its own. The Preview proves the 403, the headers and that the matcher compiles;
// recording needs the Production OIDC token and is proven by the first scheduled canary after a separately approved deployment.
// Existing Git-branch alias in the same project, verified through Vercel.
export const SECURITY_EDGE_PREVIEW_BRANCH = "ccr-s1-security-edge-20261126";
// ZURIEL, 26.11.2026 ("הצג Preview מוגן ובדיקות דפדפן אמיתיות"): ONE protected Preview of the community network-protection UI. Exact branch only, Preview target
// only, no alias, never Production; it adds no flag and no domain authority. The SQL it needs is NOT applied, so the staff panel stays hidden on this Preview.
export const COMMUNITY_NET_PROTECTION_PREVIEW_BRANCH = "ccr-community-net-protection-20261126";
// ZURIEL, 29.11.2026 ("הכן תיקון בענף ותצוגה מקדימה לטלפון"): ONE protected Preview of the Post video fix (player ratio, posters, VideoObject, no
// site-updates window on a Post). Exact branch only, Preview target only, no alias, never Production; it adds no flag and no domain authority.
export const POST_VIDEO_MOBILE_PREVIEW_BRANCH = "claude/post-video-mobile-20261129";
// ZURIEL 29.11.2026 (337): the reading flow restored ("עדכונים אחרונים" at the end of a Post, the footer's "מימד חמש" row and player), protected Preview only.
export const READING_FLOW_PREVIEW_BRANCH = "claude/reading-flow-restore-20261129";
// ZURIEL 29.11.2026 approved this exact branch for a protected Follow Preview only.
export const FOLLOW_CHAIN_PREVIEW_BRANCH = "codex/follow-chain-337";
// ZURIEL 30.11.2026 authorized this exact branch for protected Preview only.
export const USABLE_FIRST_SCREEN_PREVIEW_BRANCH = "codex/usable-first-screen-337";
export const WORLD_HEICHAL_PREVIEW_BRANCH = "codex/world-heichal-release-337";
// #1634 uses the same source for its protected review and its release candidate.
// A deployment still requires separate approval of the exact source SHA.
export const ELS_337_RELEASE_REVIEW_BRANCH = "codex/337-cipher-card-layout";
// The finding page continues #1634. The existing exact-source receipt is still required for a protected Preview.
export const ELS_337_FINDING_PAGE_REVIEW_BRANCH = "codex/337-cipher-finding-page";
// ZURIEL 3.12.2026 (337, "מאשר" after the exact wording): ONE protected Preview of the reality-map live-units design (PR #1657). Exact branch only,
// Preview target only, no alias, never Production; it adds no flag, no SQL and no domain authority. The Preview serves the stored posts as they are.
export const DESIGN_LIVE_UNITS_PREVIEW_BRANCH = "claude/design-live-units-proposal-337-20261203";
// ZURIEL, 30.11.2026: a protected Preview for the exact S5 census branch.
export const ELS_CENSUS_PREVIEW_BRANCH = "codex/els-census-337";
// ZURIEL 7.12.2026 ("כן תן לי פרוויו אמיתי", answering the PR #1677 question): ONE protected Preview of the 5107 discovery acceptance fixes (header date, Home map,
// feeds, ticker wording, equation letters). Exact branch only, Preview target only, no alias, never Production; it adds no flag, no SQL and no domain authority.
export const DISCOVERY_ACCEPTANCE_PREVIEW_BRANCH = "claude/discovery-live-acceptance-20261207";
// ZURIEL 10.12.2026 (337, PR #1710): ONE protected Preview of the Community likes and attached-pictures fixes (direct like, overlapping liker avatars, batched like summaries,
// pictures shown with collapsed text). Exact branch only, Preview target only, no alias, never Production; it adds no flag, no SQL and no domain authority.
export const COMMUNITY_LIKES_IMAGES_PREVIEW_BRANCH = "claude/eloquent-cerf-po1iqk";
// ZURIEL 18.12.2026 (337): Royal Community hub design Preview. Exact branch, Preview target only, never merged, no alias, never Production.
export const ROYAL_COMMUNITY_HUB_PREVIEW_BRANCH = "claude/royal-community-hub-337-1797618461";
// ZURIEL 23.12.2026 (337, "מאשר עקרונית להתקדם בהרכבת העולם בפריוויו מוגן בלבד", "השתמש בתשתית הפריוויו המוגנת הקיימת"): the royal World's evolving
// protected Preview. Exact branch, Preview target only, no alias, never Production; it adds no flag, no SQL and no domain authority.
export const ROYAL_WORLD_PREVIEW_BRANCH = "claude/wonderful-pascal-fgxmvz";
// 337 · World integration, exact preview branch only (no production admission).
export const WORLD_INTEGRATION_PREVIEW_BRANCH = "codex/337-world-royal-preview-20261228";
export const REVIEW_BRANCHES = Object.freeze([REVIEW_BRANCH, ...ADDITIONAL_REVIEW_BRANCHES, TZVI_SOURCE_REVIEW_BRANCH, STATISTICS_REVIEW_BRANCH, STATISTICS_ACCEPTANCE_REVIEW_BRANCH, INDEXING_FIRST_WORDS_PREVIEW_BRANCH, COMMUNITY_SHARE_PREVIEW_BRANCH, ELS_REGISTERED_REVIEW_BRANCH, HOME_NOW_UNIFIED_PREVIEW_BRANCH, SECURITY_EDGE_PREVIEW_BRANCH, COMMUNITY_NET_PROTECTION_PREVIEW_BRANCH, POST_VIDEO_MOBILE_PREVIEW_BRANCH, READING_FLOW_PREVIEW_BRANCH, FOLLOW_CHAIN_PREVIEW_BRANCH, USABLE_FIRST_SCREEN_PREVIEW_BRANCH, WORLD_HEICHAL_PREVIEW_BRANCH, ELS_337_RELEASE_REVIEW_BRANCH, ELS_337_FINDING_PAGE_REVIEW_BRANCH, DESIGN_LIVE_UNITS_PREVIEW_BRANCH, ELS_CENSUS_PREVIEW_BRANCH, DISCOVERY_ACCEPTANCE_PREVIEW_BRANCH, COMMUNITY_LIKES_IMAGES_PREVIEW_BRANCH, ROYAL_COMMUNITY_HUB_PREVIEW_BRANCH, ROYAL_WORLD_PREVIEW_BRANCH, WORLD_INTEGRATION_PREVIEW_BRANCH]);
// ZURIEL 17.12.2026 (337): the shell-budget gate runs in REPORT-ONLY mode for an isolated design Preview that can never be merged.
// This list is EMPTY on main and in every release candidate (test/preview-budget-report-only-337.test.mjs and royal-parity-337 enforce it);
// an entry exists only on a separate, never-merged Preview branch that is also an exact REVIEW_BRANCHES entry. It does not touch the baseline.
export const PREVIEW_BUDGET_REPORT_ONLY_BRANCHES = Object.freeze([]);
export function previewBudgetReportOnly({ identity, env = {}, listed = PREVIEW_BUDGET_REPORT_ONLY_BRANCHES } = {}) {
  return Boolean(identity) && identity.mode === "protected-preview-review" && identity.target === "preview" && identity.productionAuthorized === false
    && env.VERCEL_ENV !== "production" && identity.branch !== PRODUCTION_REVIEW_BRANCH && REVIEW_BRANCHES.includes(identity.branch) && listed.includes(identity.branch);
}
// Existing Git-branch alias in the same project, verified through Vercel.
// A stable callback avoids a different Auth allowlist entry for every commit.
export const REVIEW_AUTH_HOST = "sod1820-git-gpt-2029-public-cutover-f-7ce8ee-sod1820-s-projects.vercel.app";
const sourceShaPattern = /^[0-9a-f]{40}$/;
const deploymentPattern = /^dpl_[A-Za-z0-9]+$/;
const hostPattern = /^sod1820-[a-z0-9]+-sod1820-s-projects\.vercel\.app$/;
function reviewPlatform(env, target = "preview") {
  const branches = target === "preview" ? REVIEW_BRANCHES
    : target === "production" ? [PRODUCTION_REVIEW_BRANCH] : [];
  return branches.length > 0 && Boolean(env) && typeof env === "object"
    && env.VERCEL === "1" && env.VERCEL_ENV === target
    && env.VERCEL_TARGET_ENV === target
    && env.VERCEL_PROJECT_ID === REVIEW_PROJECT_ID
    && typeof env.VERCEL_GIT_COMMIT_REF === "string" && branches.includes(env.VERCEL_GIT_COMMIT_REF)
    && sourceShaPattern.test(env.VERCEL_GIT_COMMIT_SHA || "")
    && deploymentPattern.test(env.VERCEL_DEPLOYMENT_ID || "")
    && hostPattern.test(env.VERCEL_URL || "");
}

// Vercel materializes the selected nested vercel.json at repository root.
// Accept that one unstaged replacement only when its complete parsed value
// matches the nested config read from the pinned Git commit. Array order counts;
// the ordinary file mode must also remain 100644 in Git's raw worktree diff.
// This does not ignore dirty files or authorize any platform/runtime identity.
export function protectedReviewConfigMaterialization({ reviewMode, reviewTarget = "preview", env, trackedStatus, trackedDiff,
  committedConfig, workingConfig }) {
  if (reviewMode !== true || !reviewPlatform(env, reviewTarget) || trackedStatus !== " M vercel.json\0"
    || !/^:100644 100644 [0-9a-f]{40} 0{40} M\0vercel\.json\0$/.test(trackedDiff || "")
    || typeof committedConfig !== "string" || typeof workingConfig !== "string") return false;
  function equal(left, right) {
    if (Object.is(left, right)) return true;
    if (!left || !right || typeof left !== "object" || typeof right !== "object"
      || Array.isArray(left) !== Array.isArray(right)) return false;
    const keys = Object.keys(left);
    return keys.length === Object.keys(right).length && keys.every(key =>
      Object.prototype.hasOwnProperty.call(right, key) && equal(left[key], right[key]));
  }
  try {
    const committed = JSON.parse(committedConfig), working = JSON.parse(workingConfig);
    return committed !== null && typeof committed === "object" && !Array.isArray(committed)
      && equal(committed, working);
  } catch { return false; }
}

export function protectedReviewBuildIdentity({ env, sourceSha, sourceDirty, requestedSourceSha, reviewTarget = "preview" }) {
  if (!reviewPlatform(env, reviewTarget) || sourceDirty || !sourceShaPattern.test(sourceSha || "")
    || requestedSourceSha !== sourceSha || env.VERCEL_GIT_COMMIT_SHA !== sourceSha)
    throw new Error("public_reading_protected_review_identity_rejected");
  return Object.freeze({ schema: 1, mode: reviewTarget === "production" ? "staged-production-review" : "protected-preview-review", target: reviewTarget,
    sourceSha, branch: reviewTarget === "production" ? PRODUCTION_REVIEW_BRANCH : env.VERCEL_GIT_COMMIT_REF, projectId: REVIEW_PROJECT_ID,
    deploymentId: env.VERCEL_DEPLOYMENT_ID, host: env.VERCEL_URL,
    // The stable auth callback host belongs to the original review branch only; an additional branch never inherits it.
    ...(reviewTarget === "preview" && env.VERCEL_GIT_COMMIT_REF === REVIEW_BRANCH && env.VERCEL_BRANCH_URL === REVIEW_AUTH_HOST ? { authHost: REVIEW_AUTH_HOST } : {}),
    productionAuthorized: false, indexingAuthorized: false,
    ...(reviewTarget === "production" ? { cutoverAuthorized: false, domainAssignmentAuthorized: false } : {}) });
}
export function protectedReviewRuntimeAuthorized(identity, env) {
  const target = identity?.mode === "protected-preview-review" ? "preview"
    : identity?.mode === "staged-production-review" ? "production" : null;
  return Boolean(target) && identity?.schema === 1
    && identity.target === target && identity.productionAuthorized === false
    && identity.indexingAuthorized === false && reviewPlatform(env, target)
    && (target !== "production" || identity.cutoverAuthorized === false
      && identity.domainAssignmentAuthorized === false)
    && identity.projectId === env.VERCEL_PROJECT_ID
    && identity.branch === env.VERCEL_GIT_COMMIT_REF
    && identity.sourceSha === env.VERCEL_GIT_COMMIT_SHA
    && identity.deploymentId === env.VERCEL_DEPLOYMENT_ID
    && identity.host === env.VERCEL_URL
    && (identity.authHost === undefined || target === "preview" && identity.branch === REVIEW_BRANCH && identity.authHost === REVIEW_AUTH_HOST && env.VERCEL_BRANCH_URL === REVIEW_AUTH_HOST);
}

// Explicit public-capable Production candidate. It is created unrouted and
// protected; only a separately authorized platform traffic switch is cutover.
// No request parameter, host header, shared flag or environment switch can
// generate this compiled receipt. Production creation needs its own approval.
export function publicCandidateBuildIdentity({env,sourceSha,sourceDirty,requestedSourceSha}) {
  if (!reviewPlatform(env,"production") || sourceDirty || !sourceShaPattern.test(sourceSha || "")
      || requestedSourceSha !== sourceSha || env.VERCEL_GIT_COMMIT_SHA !== sourceSha)
    throw new Error("public_production_candidate_identity_rejected");
  return Object.freeze({schema:1,mode:"public-production-candidate",target:"production",
    sourceSha,branch:PRODUCTION_REVIEW_BRANCH,projectId:REVIEW_PROJECT_ID,
    deploymentId:env.VERCEL_DEPLOYMENT_ID,host:env.VERCEL_URL,
    canonicalServingPrepared:true,indexingPrepared:true,
    productionAuthorized:false,cutoverAuthorized:false,domainAssignmentAuthorized:false});
}
export function publicCandidateRuntimeAuthorized(identity,env) {
  return identity?.schema === 1 && identity.mode === "public-production-candidate"
    && identity.target === "production" && identity.canonicalServingPrepared === true
    && identity.indexingPrepared === true && identity.productionAuthorized === false
    && identity.cutoverAuthorized === false && identity.domainAssignmentAuthorized === false
    && identity.authHost === undefined && reviewPlatform(env,"production")
    && identity.projectId === env.VERCEL_PROJECT_ID
    && identity.branch === env.VERCEL_GIT_COMMIT_REF
    && identity.sourceSha === env.VERCEL_GIT_COMMIT_SHA
    && identity.deploymentId === env.VERCEL_DEPLOYMENT_ID && identity.host === env.VERCEL_URL;
}
