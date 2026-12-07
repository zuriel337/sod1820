# Home desktop density — acceptance evidence (2026-12-07)

Task `337_HOME_DESKTOP_DENSITY_20261207` · TO=ZURIEL · status: CANDIDATE, branch-only (not pushed, not merged, not deployed).

- Base: origin/main `3e620c3235`
- Candidate: branch `claude/home-desktop-density-20261207`, head `d65e88a945` (local only, awaiting push approval)
- Not touched: #1677 (head ddf3407902), main, Production aliases, DB, Preview.

## What the images are
Each image: base on the left, candidate on the right. Route `/2029`, viewport 1440x1000, night theme (default), guest, no login.
Built locally from an **emulated public-client Vite build** with the public-release flags, served by `vite preview`.
It is NOT the Vercel public-candidate artifact (that build needs Vercel platform env and cannot run here).

| file | sha256 | section |
|---|---|---|
| final-opening.png | 7a771e33fcc87e03bf04584d7d01ae34952d305c7f60a5458b17c2d4efee5c9a | opening |
| final-discovery.png | e2e360f865d665f0a0a5804ad2ab1f46dbd0bb9a0cd828707e1657fc82a16759 | discovery ("the present time") |
| final-trio.png | e48dd27d2c51693856a54d931dbeea9d9492020047bb125913ae934c88f72da5 | thread / calculator / pulse |

## Measured (head d65e88a945)
- `npm run build` exit 0; shell budget PASS (eagerJsGzip 169440, frameJsGzip 41824, frameCssGzip 34358 vs limit 34362).
- Production-mode desktop CLS (5 alternating runs): base median 0.0892 (0.0863–0.0934); candidate median 0.0769 (0.0764–0.0857).
- Mobile/tablet: all new rules sit in `@media (min-width: 1100px)`; rects identical to base, pixel diff <= 0.022% (measured at b0f419e3b8; later commits only touched the same media block / removed opening padding).
- 3 home tests fail on clean main as well (identical on base and candidate).

## Known remaining
- Calculator column in the trio has ~130–190px blank at its bottom (thread column is taller).
- Phone CLS ≈ 0.113 on both base and candidate in local emulation (pre-existing, not changed here).
- Not measured here: the real Vercel artifact, real devices.
