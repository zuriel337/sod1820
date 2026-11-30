# System Map Gate

For program order, use the [existing Master Roadmap](../SOD1820_MASTER_ROADMAP.md#program-order).

Before changing navigation, system-map labels, destinations, or public build-state:

1. Resolve the domain in the [Owner Index](../SOD1820_MASTER_OWNER_INDEX.md) and read the relevant active law or project_codex item.
2. Verify the canonical DB owner/source of truth.
3. Verify live routes in src/App2029.jsx and the implementing page/component.
4. Classify the surface as LIVE, BUILT_NOT_PUBLIC, or FUTURE.
5. Never infer “missing” from UI absence or a narrow code search.
6. Never create a parallel destination when a canonical route/data owner already exists.

## Historical route evidence (2026-09-04)
- ELS tool: /code
- Canonical cipher library: /codes
- Canonical cipher detail: /codes/:slug
- Research cipher collection: /codes/מחקר (public but intentionally unlisted)
- ELS Work Area: /lab/els
- Sources/texts: no dedicated canonical public index confirmed in this pass; system map must show BUILDING rather than redirecting to Beit Midrash.

This file is a guardrail/crosswalk, not a new source of truth. Canonical contracts remain in project_codex and domain contracts; routes/data owners remain authoritative for implementation.
