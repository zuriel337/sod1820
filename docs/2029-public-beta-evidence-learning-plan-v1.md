# מדידת הבטא ולמידה — מפת עבודה וקבלה

הקבלה מבחינה בין גולשים, בוטים ותנועה לא מסווגת, ומבודדת בדיקות. הגדרות המדידה, חלון הזמן, הקבוצות וייחוס ההגעה נקבעים בחבילה המאושרת. החלטות מעורבות והמלצה נשענות על ראיות בנות השוואה.

סדר ההתקדמות ב[מפת הדרכים](../SOD1820_MASTER_ROADMAP.md#program-order). היקף הפעלה בפועל נבדק ב[מסמך המצב](../SOD1820_MASTER_STATE.md) ובמסירת הבעלים.

## 3. Measurement identity: never collapse Human/Bot/Unknown

Use explicit layers:

1. **EDGE_GOODBOT** — allowed known search/AI crawler where classified;
2. **EDGE_AI** — public AI crawler/agent traffic where classified;
3. **EDGE_BADBOT** — blocked/hostile/generic bot classification;
4. **EDGE_BROWSER_UNKNOWN** — browser-like request; not Human proof;
5. **FIRST_PARTY_SUSPECTED** — JS/session-level automation heuristic;
6. **FIRST_PARTY_HUMAN_LIKE** — non-suspected first-party session; still not identity proof;
7. **AUTHENTICATED_USER** — authenticated principal; stronger identity, still separate from engagement;
8. **ENGAGED_HUMAN_SIGNAL** — session with meaningful multi-view/interaction/dwell/search/save/share etc.

A quarantine/JS proof may move a request through an abuse gate; it never upgrades the request to Human.

## 6. Public Beta Evidence Window

After required G4 Goldens + Pre-Cutover Security Gate + ZURIEL Cutover Human Gate:

**Open 2029 as Public Beta and measure before locking G5 product economics.**

Default evidence window:
- at least **two full weekly cycles (~14 days)**;
- extend when the window is dominated by holidays, exceptional bot waves, instrumentation changes or insufficient traffic;
- G5 architecture may continue, but final Free/Registered/Premium/Credits allocation should consume this evidence window.

Minimum questions before G5 allocation:

- which surfaces are entered vs actually used;
- top internal searches / numbers / ELS intents / Raziel tools;
- save/share/follow/signup/return rates;
- mobile vs desktop friction;
- top acquisition channels and their engagement/return quality;
- where users abandon journeys;
- expensive capability usage and cost per useful outcome;
- which user intents repeatedly hit BUILDING/unavailable states;
- authenticated vs anonymous retention;
- abuse/bot pressure by route/capability;
- which features show repeated demand strong enough to justify Premium/Credits.

## 11. Acceptance before calling the system “learning”

The lane is complete enough for Public Beta when:

- every core public surface emits the common envelope or a mapped compatible projection;
- traffic-class denominators are explicit;
- day/week/month/year + release-window comparison works;
- the Control Plane can answer one end-to-end question from acquisition → surface → capability → outcome;
- recommendations link to evidence and confidence/window;
- no recommendation can mutate production without the applicable owner/Human Gate;
- raw-retention limits and long-term rollups are preserved;
- one pre/post release experiment can be replayed and independently recomputed.

## מפרטים ותלויות לפי נושא

| נושא | מפרט מפורט |
|---|---|
| 1. Why this exists | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-public-beta-evidence-learning-plan-v1.md#L8-L22) |
| 4. One evidence envelope across 2029 | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-public-beta-evidence-learning-plan-v1.md#L122-L144) |
| 5. Time axes | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-public-beta-evidence-learning-plan-v1.md#L145-L170) |
| 7. Governed self-learning loop | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-public-beta-evidence-learning-plan-v1.md#L196-L225) |
| 7.5 Surface coverage law for present + future 2029 | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-public-beta-evidence-learning-plan-v1.md#L226-L259) |
| 8. Control Plane projection | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-public-beta-evidence-learning-plan-v1.md#L260-L297) |
| 10. Data-source expansion | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-public-beta-evidence-learning-plan-v1.md#L311-L325) |

## מפקדים, הצעות סדר והכרעות מתוארכות

| נושא | מפרט מפורט |
|---|---|
| 2. Current read-only baseline · 2026-10-06 | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-public-beta-evidence-learning-plan-v1.md#L23-L106) |
| 9. Legacy → 2029 learning use | [סעיף המקור](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-public-beta-evidence-learning-plan-v1.md#L298-L310) |

[הנוסח המלא, סמכויות המקור והראיות המתוארכות](https://github.com/zuriel337/sod1820/blob/19625bed2a2cac1b8c578d088d163730d2af272c/docs/2029-public-beta-evidence-learning-plan-v1.md#L1-L337)
