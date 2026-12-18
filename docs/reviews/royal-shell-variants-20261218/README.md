# Royal shell — three visual variants on SystemFrame2029 (preview, 18.12.2026)

TO=ZURIEL · branch `claude/royal-integration-337-20261217` · preview-only (`VITE_ROYAL_FOUNDATION_PREVIEW`), not merged, not released, production unchanged.

Selection: add `?rs=sky`, `?rs=palace` or `?rs=observatory` to any URL of a preview build (kept for the tab). No value = the shell as dressed before. A variant is a `data-rs-variant` attribute on the existing frame root plus `src/components/experience2029/royalShellVariants2029.css`; no component, store or mechanism differs. After the choice the chosen block becomes the shell stylesheet and the other two are deleted.

- A · Sky (הרקיע המלכותי): floating glass capsule header with the crown on a halo, two glass pods of light-orbs for the rail, wide glass bottom bar with Raziel in a ring of light, sapphire aurora backdrop.
- B · Palace (הארמון העתידני): architrave header with a keystone-arch crown, fluted pilaster rail with doorway niches, stepped plinth bottom bar, gate-arched panels and number page, palace colonnade backdrop.
- C · Observatory (המצפה המלכותי): no boxes — ruler-line header, small crown in orbit rings, an axis rail with a node per destination, instrument-scale bottom bar, corner-bracket panels, orbit-and-dot-grid backdrop.

Same page, same state, desktop 1440 and mobile 390: `compare-home-*.png`, `compare-n358-*.png` (guest, local build; no live site, no CI).
Not verified: preservation gates on the variants, role tests, performance; first pass.
