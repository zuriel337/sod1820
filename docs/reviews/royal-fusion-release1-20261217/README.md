# Royal Fusion · release 1 candidate (337, 17.12.2026)

TO=ZURIEL · task `royal-fusion-release1-337-20261217` · BEFORE `375d65ef` · follows audit `87b73efc` (`docs/reviews/royal-fusion-audit-20261217/README.md`, branch `claude/eloquent-einstein-xskxgw`).

**State: BRANCH-ONLY candidate. Not merged, not deployed, no flag, domain, SQL, Edge or permission change.** Base is `48776065d2741a33dea2d548004e7a5ac6bde8e0` (the integrated Fusion head on `codex/337-fusion-review-20261217`, left untouched); the candidate is built on it, not cherry-picked.

## What changed against 48776065

| Area | Change |
|---|---|
| Hero (number page only) | Restored the gold alloy numeral, halo, stars and rings (`RoyalHeroArt2029.jsx`, static `aria-hidden` SVG, no canvas, no request) and a stats row from real page data (methods, layers, near numbers, connections). Looks `sapphire` and `observatory` differ in the ring art. Drawer mode is unchanged. |
| Colours | `royalMethods2029.css` no longer holds a literal hex. Role aliases `--rf-*` map to `--s29-brand-*`; the method-family hue data (`--rf-hue`) is kept. |
| AI labels | The canonical labels are back (`ניתוח AI של השיטה · רזיאל`, `ניתוח AI · פרשנות חד־פעמית`). The final naming of the Royal Intelligence and Raziel is deferred by ZURIEL. |
| Preview allowlist | The permanent `FUSION_337_PREVIEW_BRANCH` entry in `review-admission.js` and its two list assertions are NOT in the candidate. A preview-only branch carries them. |
| Design V2 | §12.1.1 (reference point by version, creative freedom in the isolated preview, scoped to the approved surface, no sitewide colour/background/glass/language), §12 item 7 (role alias is not a colour owner), §6.1 (Royal number hero bullet). §14.12 and §14.15 text unchanged. |

Not changed: shell, rails, "כאן", Heichal, global palette, calculator layout, saved-entity and method logic, AI quotas and gates.

## Evidence (local, not CI)

- `npm run build` + shell budget: PASS (frame CSS gzip +502 B, inside the limit).
- `test/royal-fusion-337.test.mjs` 8/8 (one new guard), `calculator-method-actions-2029` 12/12, `calculator-saved-entity-2029` 6/6.
- Related subset (number, royal, calculator, design, colour, palette, dense, visual, raziel, ai-analy, drawer, gem): all pass except 5 that fail identically on the baseline checkout for environment reasons (missing `react-test-renderer`, a missing source PDF, no browser fixtures). CI decides.
- Screenshots on the local build with live public data: night, day, parchment × 320, 390, 1440 for `/2029/number/358`, plus the observatory look; no horizontal overflow, no page error, stats row inside the hero at every width.

## Not verified

Real device, touch and keyboard walk-through, reduced motion at runtime, CLS and LCP measurement, English/LTR, the calculator and drawer routes in day/parchment/320, `react-test-renderer` tests, CI, the protected Preview (see the journal row for its state).
