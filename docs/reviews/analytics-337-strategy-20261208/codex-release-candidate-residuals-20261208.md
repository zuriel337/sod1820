# יתרות ייחודיות אפשריות של `codex/measurement-337-release-candidate` — מסירה מתועדת (8.12.2026)

**החלטה (ZURIEL, 8.12.2026, שינוי סדר עדיפויות דחוף):** היתרות נשמרות במסירה מתועדת; הבעלות החוסמת של הענף משוחררת (השהיה מתועדת, לא מחיקה ולא מיזוג); **אין להכניס קוד ישן לחבילת החירום (#1686)**.

## עובדות (נמדדו 8.12.2026 18:30Z)
- ענף: `codex/measurement-337-release-candidate`, ראש `5fc905f1cbc4bb95b20b800de233f96631b317c0`. הענף נשמר כמות שהוא, כולל ההיסטוריה.
- בסיס משותף עם main: `2645952d77a78df2ae50e8ccbeb7b6ea456bdb62`; `origin/main` בזמן המדידה: `d103dd593bda3603a86b8688ed845671574b0f3c`.
- 279 קומיטים מאחורי main, 7 לפניו (לא בהיסטוריית main, ולא שקולים ב־`git cherry`): `aecc559e9`, `1d2d6e791`, `c2bfd4dcf`, `17be24b76`, `d7f9524ef`, `6fd17e039`, `5fc905f1c`.
- ה־PR של הענף (#1618) סגור ולא מוזג.
- השוואת תוכן: מכל השורות שהענף הוסיף ב־110 קבצים, כל השורות פרט לאלה שלמטה כבר ב־main. ההשוואה לפי שורות, לא לפי כוונה: ייתכן שחלקן הוחלפו במימוש אחר ב־main.

## היתרות (שורות שהענף הוסיף וחסרות ב־main)

### `docs/reviews/measurement-closure-20261127/RELEASE-337.sha256`
```
ed6080e6885d910d409a72a2ad9c7d7608e136030579566f3683ca7e16767906  supabase/proposed/page-views-v6-20261129/PROPOSAL.sql
```

### `src/components/experience2029/DimensionFiveFeed2029.jsx`
```
      emit("video_2029", "playback_summary", { props: { provider: "native", entry_surface: "footer", played_ms: playedMs } });
```

### `src/components/experience2029/NowPublications2029.jsx`
```
function RowDetail({ model, onOpen, feed, autoPlay = false, onSource = null, opened = true, playbackEntry = null }) {
```

### `src/components/experience2029/PostLatestUpdates2029.jsx`
```
      emit("nav_2029", "post_link_intent", { props: { from_surface: "post_latest", target_post_id: Number(postMatch[1]) } });
      registerNavSpec2029();
    const postMatch = /^post:([1-9]\d{0,11})$/.exec(hit.model.id);
    if (target === "post" && postMatch && event.target.closest("a[href]")) {
    }
import { registerNavSpec2029 } from "../../lib/publicReadingNavSpec2029.js";
```

### `src/components/experience2029/SystemFrame2029.jsx`
```
    if (transientKind === TRANSIENT.ATTENTION) return <PanelShell {...common} activity={expansionActivity} panelKind="now" expansion="now" icon="◉" kicker="פרסומי האתר" title="עכשיו">{storyStage >= 1 && !worldLocked ? <React.Suspense fallback={null}><OrGeulaStory2029 feed={feed} entry="now" onOpen={go} /></React.Suspense> : null}<NowTabs2029 activeKind={transientKind} onWorld={ope
const OrGeulaStory2029 = React.lazy(() => import("./OrGeulaSourceShortcut2029.jsx"));
```

### `supabase/proposed/page-views-v6-20261129/ACCEPTANCE.sh`
```
check "$(snap_td)" "$TD0" 'pre-cutover daily history remains unchanged'
```

### `supabase/proposed/page-views-v6-20261129/PROPOSAL.sql`
```
         case when agg.d >= (@@CUTOVER@@::timestamptz)::date then agg.activity end,
         case when agg.d >= (@@CUTOVER@@::timestamptz)::date then agg.moved_page end,
         case when agg.d >= (@@CUTOVER@@::timestamptz)::date then agg.page_views end,
      and (h.day < (@@CUTOVER@@::timestamptz)::date or h.definition_version='page_views_v6_20261129')
    from public.fn_human_entrances(p_from-1,p_to+1) h
    where h.day between p_from and p_to
  -- earlier days get NULL in the new columns. Existing historical rows stay untouched.
  -- page_views_v6 (29.11.2026): page_views / moved_page / activity are written only for days at or after the cutover day;
  where traffic_daily.day >= (@@CUTOVER@@::timestamptz)::date;
-- What does NOT change: sessions before :cutover are computed by the exact v13 formula (so the hourly 7-day refresh rewrites
-- historical traffic_daily rows with the same values), the human/bot/unknown classification (fn_ti_clean_classification untouched),
```

### `test/measurement-337-mobile.browser.mjs`
```
    await dialog.getByText("פריט בדיקה",{exact:true}).waitFor();
  else { res.setHeader("content-type","text/html"); res.end('<meta name="viewport" content="width=device-width, initial-scale=1"><main></main><script src="/bundle.js"></script>'); }
  if (req.url === "/bundle.js") { res.setHeader("content-type","text/javascript"); res.end(result.outputFiles[0].text); }
```

### `test/open-activity-20261127-realpg.sh`
```
check "$(Q -c "select expires_at > now() + interval '1 hour' from public.analytics_cache where producer='fn_ti_open_activity2029'")" t 'the settled snapshot lives until after the next Jerusalem midnight'
```

## הערה על מקור
כדי לקרוא את ההקשר המלא של כל שורה: `git show origin/codex/measurement-337-release-candidate:<נתיב>` או `git diff 2645952d7 origin/codex/measurement-337-release-candidate -- <נתיב>`.

## בעלות ותנאי חזרה
- שוחרר החסם: הענף מושהה ביומן (שורת PARKED) עם החלטת ZURIEL; אין בעלים פעיל.
- חזרה: כל משימה בתחום המדידה (`page-views-v6`, ניווט פוסט, ‏`playback_summary`) קוראת תחילה מסמך זה; רק מה שעדיין נדרש עובר, כקוד חדש מעל `main` העדכני בענף חדש, לא בהעתקה מהענף הישן.
