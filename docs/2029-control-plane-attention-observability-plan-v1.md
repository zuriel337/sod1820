# בקרה פנימית וחיווי — מפת עבודה וקבלה

ב־G4 בודקים רישום של כל משטח, זמינות מקור, בעלות, הרשאה, איתות וקבלה. דרישות הבטא, הכסף והחשיפה הבינלאומית נכנסות בחלונותיהן. חיווי על היעדר נתונים חייב להישאר גלוי.

סדר ההתקדמות ב[מפת הדרכים](../SOD1820_MASTER_ROADMAP.md#program-order). היקף הפעלה בפועל נבדק ב[מסמך המצב](../SOD1820_MASTER_STATE.md) ובמסירת הבעלים.

<a id="4"></a>

## 4. Surface Registration / Launch Contract

Every 2029 surface — present or future — must register once into shared rails.

### Required registration fields

At minimum:

- `surface_id`;
- route family / route owner;
- canonical entity/subject type;
- semantic owner reference;
- availability state: OPEN / BUILDING / LATER / GATED;
- public/private/internal class;
- locale behavior;
- access/entitlement class;
- indexability decision;
- canonical/OG/share owner;
- crawler behavior;
- meaningful actions;
- expensive actions;
- Research Context participation;
- trace/cost participation;
- privacy/PII class;
- Attention owner;
- launch/acceptance fixtures.

### Baseline telemetry required before OPEN

Every public surface must support:

- page/view;
- entry/landing;
- acquisition/referrer/campaign;
- country;
- device/browser;
- locale;
- anonymous/authenticated/access tier;
- traffic class;
- engagement/dwell/scroll where meaningful;
- error/fallback/unavailable;
- release SHA attribution;
- before/after comparison.

### Meaningful actions

Each surface declares semantic actions from the existing action vocabulary rather than inventing local analytics taxonomies.

Examples:

- search;
- compute;
- select;
- open;
- inspect;
- run;
- ask;
- explain;
- deepen;
- save;
- add_to_research;
- follow;
- share;
- subscribe;
- sign_up;
- login;
- upload;
- publish;
- purchase;
- spend_credit;
- play/listen;
- resume;
- exact_return.

The surface may add an owner-approved action when genuinely necessary, but must not encode UI button names as permanent analytics semantics.

### Launch law

A surface is not OPEN/Golden/Public merely because it renders.

It must prove:

1. route/identity;
2. availability truth;
3. SEO/indexability decision;
4. telemetry;
5. meaningful actions;
6. bot/crawler safety;
7. error/performance;
8. privacy/access;
9. Attention/owner mapping;
10. release evidence;
11. exact before/after measurement ability.

Failure means BUILDING/GATED, not silent partial launch.

## 16. Release acceptance for a new surface

Before any new surface goes OPEN:

### Identity
- canonical surface id;
- route/alias policy;
- entity identity.

### SEO
- index/noindex;
- canonical;
- sitemap if eligible;
- OG/share;
- crawler side-effect safety.

### Analytics
- view;
- engagement;
- meaningful actions;
- acquisition;
- traffic class;
- locale/access/device/country;
- release SHA.

### Runtime
- error/fallback;
- performance;
- trace/cost if expensive.

### Attention
- owner;
- detector coverage where applicable;
- operational failure state.

### Replay
- before/after query;
- fixture/test;
- evidence linked to deployed version.

No separate “analytics cleanup later” phase is allowed for a newly OPEN surface.

## 18. Pre-Public-Beta Control Plane V1 acceptance

Must be able to answer:

- What production SHA is live?
- Are required release gates healthy?
- Is there a current security/infra incident?
- What is Human-like vs Unknown vs bot/AI pressure?
- Which 2029 surfaces have real users?
- Which surface has the worst current engagement/performance regression?
- Is GA4 available?
- Is Search Console fresh?
- Is Discover/Image/Video/News source available or unavailable?
- Is Clarity active for 2029?
- Is Vercel analytics configured or not?
- Which recommendations are pending?
- What evidence supports each recommendation?
- Which owner should act?
- Does action require Human Gate?

If these require raw SQL/manual multi-tool investigation every time, V1 is not complete.

## 19. Public Beta V2 acceptance

After enough traffic:

- exact day/week/month/year/custom window;
- rolling 7/30/90;
- release before/after;
- per-surface/capability;
- acquisition → action → return funnel;
- cohort retention;
- mobile/desktop;
- locale/country;
- Human-like/Unknown/bot/AI;
- Google Web/Discover/etc;
- cost/useful outcome;
- anomaly/recommendation;
- evidence-linked keep/revert decision.

At least one full improvement loop must be reproducible from evidence.

## 20. G5 / G6 acceptance additions

### G5

Before money:

- payment chain observable;
- entitlement/credits observable;
- reconciliation observable;
- failure/replay observable;
- cost/margin observable;
- conversion observable.

### G6

Before multilingual exposure:

- locale parity observable;
- hreflang/canonical observable;
- language/search demand observable;
- international traffic class observable;
- international performance observable;
- global abuse evidence observable.

## 22. Do-not-build list

Do not create:

- Analytics Store 2;
- Alert Store 2;
- Security Dashboard truth;
- GSC Store 2;
- page-local tracking taxonomies;
- per-surface notification systems;
- new bot classifier merely for admin;
- a second user identity;
- a second release ledger;
- autonomous “AI operator” that changes production from recommendations;
- a dashboard that hides UNKNOWN/NOT_CONFIGURED.

Extend existing owners and project them.

## 23. Human Gate boundaries

This plan authorizes documentation and read-only audit only.

Separate implementation/release authorization remains required for:

- DB schema/grants/RLS;
- security policy;
- rate limits;
- country/ASN/Turnstile controls;
- secrets/environment changes;
- payment/entitlement activation;
- destructive retirement;
- production deploy/merge where required by project law.

Recommendation acceptance is not automatically execution authorization when the affected owner requires a stronger gate.

## מפרטים ותלויות לפי נושא

| נושא | מפרט מפורט |
|---|---|
| 1. North Star | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L10-L26) |
| 5. Full current + future surface inventory | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L326-L401) |
| 6. One Attention model | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L402-L512) |
| 7. Control Plane information architecture | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L513-L671) |
| 8. Time model | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L672-L717) |
| 9. Google / Search / Discover plan | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L718-L765) |
| 10. GA4 / first-party / Vercel / Clarity roles | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L766-L829) |
| 11. Instrumentation coverage monitor | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L830-L863) |
| 12. Recommendation engine — governed learning | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L864-L898) |
| 13. Alerts vs dashboards | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L899-L930) |
| 14. Suggested initial detectors | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L931-L986) |
| 15. Privacy / retention | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L987-L1003) |
| 24. Final target | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L1199-L1215) |

## מפקדים, הצעות סדר והכרעות מתוארכות

| נושא | מפרט מפורט |
|---|---|
| 2. Build timing — when to build what | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L27-L142) |
| 3. Current readiness baseline · read-only audit · 2026-10-06 | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L143-L227) |
| 17. G4 implementation order | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L1048-L1068) |
| 21. Current known gaps to schedule, not panic over | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L1141-L1159) |

[הנוסח המלא, סמכויות המקור והראיות המתוארכות](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-control-plane-attention-observability-plan-v1.md#L1-L1215)
