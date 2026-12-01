import { PROTECTED_REVIEW_BUILD } from "./.generated/protected-review-build.js";
import { protectedReviewRuntimeAuthorized, publicCandidateRuntimeAuthorized, WORLD_HEICHAL_PREVIEW_BRANCH, ELS_PROGRESSIVE_OPENING_REVIEW_BRANCH } from "./review-admission.js";
import { PUBLIC_READING_ORIGINS } from "./deployment-policy.js";
export { PUBLIC_READING_DEPLOYMENT_AUTHORIZATION, CANONICAL_ORIGIN,
  PUBLIC_READING_ORIGINS } from "./deployment-policy.js";

// The generated receipt is null for the ordinary dormant local build. A hosted
// review build is bound to this exact immutable deployment, source SHA and host.
// A separately selected staged Production-target review remains bound to its
// immutable review host. Canonical/public serving and indexing remain denied;
// this generated receipt is never cutover or domain-assignment authorization.
export function deploymentAuthorized() {
  const env = typeof process === "undefined" ? undefined : process?.env;
  return protectedReviewRuntimeAuthorized(PROTECTED_REVIEW_BUILD, env)
    || publicCandidateRuntimeAuthorized(PROTECTED_REVIEW_BUILD, env);
}
// ZURIEL 1.12.2026 (337): the admin Heichal shell is served only by the authorized protected World/Heichal review build;
// Production keeps the existing closed (503) answer for /heichal until a separate approval.
export function worldHeichalReviewBuild() {
  return deploymentAuthorized() && PROTECTED_REVIEW_BUILD?.mode !== "public-production-candidate"
    && PROTECTED_REVIEW_BUILD?.branch === WORLD_HEICHAL_PREVIEW_BRANCH;
}
export function protectedReviewOrigin() {
  return deploymentAuthorized() && PROTECTED_REVIEW_BUILD.mode !== "public-production-candidate"
    ? `https://${PROTECTED_REVIEW_BUILD.host}` : null;
}
export function protectedReviewAuthOrigin() {
  return deploymentAuthorized() && PROTECTED_REVIEW_BUILD.target === "preview" && PROTECTED_REVIEW_BUILD.authHost
    ? `https://${PROTECTED_REVIEW_BUILD.authHost}` : null;
}
export function protectedElsWorkspaceReview(origin) {
  return typeof origin === "string" && PROTECTED_REVIEW_BUILD?.target === "preview"
    && PROTECTED_REVIEW_BUILD.branch === ELS_PROGRESSIVE_OPENING_REVIEW_BRANCH
    && (origin === protectedReviewOrigin() || origin === protectedReviewAuthOrigin());
}
export const protectedHeichalReview = protectedElsWorkspaceReview;
export function publicCandidateOrigin() {
  return deploymentAuthorized() && PROTECTED_REVIEW_BUILD.mode === "public-production-candidate"
    ? `https://${PROTECTED_REVIEW_BUILD.host}` : null;
}
export function publicIndexingAllowed(origin) {
  return Boolean(publicCandidateOrigin()) && PUBLIC_READING_ORIGINS.includes(origin);
}
export function publicReadingOriginAllowed(origin) {
  const review = protectedReviewOrigin();
  const candidate = publicCandidateOrigin();
  return review ? origin === review || origin === protectedReviewAuthOrigin()
    : Boolean(candidate) && origin === candidate || PUBLIC_READING_ORIGINS.includes(origin);
}
