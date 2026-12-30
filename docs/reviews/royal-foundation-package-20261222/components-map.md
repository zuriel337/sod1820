# מפת הרכיבים המלכותיים

**מצב:** `main` = חי בענף הראשי · `1765` = רק במועמד של קודקס · `337` = רק בענף הניהול המבודד.
**סוג:** משותף = לכל חדר · חדר = צורה של חדר אחד, נרשמת אך לא כופה.
נתיבים תחת `src/`.

## מעטפת

| צורה | בעלים | מצב | סוג | הרחבה |
|---|---|---|---|---|
| צבע לפי תפקיד | `lib/paletteTokens2029.js` · `lib/palette2029.js` | main | משותף | תפקיד חדש נוסף כאן בלבד |
| משפחות `.r29-*` (כפתור, שדה, תגית, מדליון, מטבע, גיליון, כלל, אולם ועוד) | `components/experience2029/royal2029.css` | main | משותף | variant על משפחה קיימת |
| גיליון ודיאלוג | `components/experience2029/RoyalSheet2029.jsx` | main | משותף | תוכן שונה, אותה התנהגות. `NumberDrawer2029`, ‏`MorePanel2029`, ‏`SourcePanel2029` ממשיכים בנפרד עד איחוד |
| רקע אתר | `components/experience2029/royalBackdrop2029.css` | main | משותף | אור לפי חדר דרך טוקנים |
| אור חדרים | `components/experience2029/royalShell2029.css` | 1765 | משותף (מוצע) | לעבור לטוקנים `room-light/deep/air` |
| התקדמות | `components/CanonicalProgress.jsx` (20 צרכנים) | main | משותף | props בלבד (v7) |
| תנועה: כניסה לתצוגה | `components/experience2029/useReveal2029.js` · `lib/homeMotion2029.js` | main | משותף | כאן נוספות תבניות כניסה |
| תנועה: מנוע | `components/experience2029/RoyalMotion2029.jsx` | 1765 | משותף (מוצע) | מנוע אחד, לא אנימציות מקומיות |

## תוכן

| צורה | בעלים | מצב | סוג | הרחבה |
|---|---|---|---|---|
| ביטוי ומספר לחיצים | `components/experience2029/GemOperand2029.jsx` (כ־50 צרכנים) | main | משותף | אינו מגדיר מראה |
| אריח ושורה | `RoyalTile2029.jsx` · `RoyalRow2029.jsx` | main | משותף | אינם מיכל חובה (v15 §2) |
| שיתוף | `components/ShareActions.jsx` | main | משותף | props (v13) |
| דיווח תקלה | `components/IssueReport.jsx` | main | משותף | — |
| מדליון תורם וחותם דרגה | `contributor2029/ContributorPersonMedallion2029.jsx` · `ContributorRankSeal2029.jsx` | main | משותף | על `.r29-medal` |
| "הארמון שלי" | `components/experience2029/MyPalace2029.jsx` | 1765 | חדר (אזור אישי) | — |

## נתונים והמחשות

| צורה | בעלים | מצב | סוג | הרחבה |
|---|---|---|---|---|
| **כדור אור** (מספר שדורש תשומת לב) | `admin2029/room/observatorySky2029.js` + `.cr-orb` | 337 | חדר, מועמד למשותף | `orb`: משקל (חם/חם־מעט/שקט/לא ידוע), גוון, מצב |
| **כוכבות** (קבוצות כדורים במיקום קבוע) | `admin2029/room/Observatory2029.jsx` | 337 | חדר (ניהול) | — |
| **נהרות אור** (סדרות יומיות) | `observatorySky2029.js` | 337 | חדר, מועמד למשותף | `river`: סדרות, סמן זמן, ריחוף |
| **מסלול עדיפויות** (קו עם תחנות ופעולה) | `Observatory2029.jsx` | 337 | חדר, מועמד למשותף | `path`: כל רשימה מדורגת |
| **מכונת זמן** (מחוון יום עם קריאה) | `Observatory2029.jsx` | 337 | חדר, מועמד למשותף | `timeline`: יום שלא נקרא מוצג כ־"—" |
| **אסטרולבה** (חוגת שנים־עשר בתים) | `admin2029/room/Astrolabe2029.jsx` | 337 | חדר (ניהול), תצוגה חלופית | `dial`: צמתים מהנתונים |
| תרשימי ניהול (נקודות משימה, מד, חלקים, מגמה, נהר) | `admin2029/room/RoomViz2029.jsx` | 337 | חדר, מועמד למשותף | `charts`: `meter`, ‏`parts`, ‏`trend` |
| נהר מציאות | `research/RealityRiver2029.jsx` | main | משותף (מחקר) | — |
| צירי זמן | `experience2029/Timeline2029.jsx` · `research/MapUnitTimeline2029.jsx` · `ZviGroupTimeline2029.jsx` | main | להשוות לפני צורה נוספת | — |
| סרט חי | `experience2029/GlobalLivingRibbon2029.jsx` | main | חדר (בית) | — |
| מסלול וטבעת מחקר | `research/ResearchOrbit2029.jsx` · `NumberMaterialOrbit2029.jsx` · `WorldOrbitFindings2029.jsx` | main | להשוות ל־`orbit` | — |
| טבעת שיטות ויהלום | `gematria2029/CalculatorOrbit2029.jsx` · `CalculatorDiamond2029.jsx` | 1765 | חדר (מחשבון) | — |
| במת המספר | `number2029/FusionNumberStage2029.jsx` · `RoyalHeroArt2029.jsx` | 1765 | חדר (דף המספר) | — |
| גרף העולם | `research/WorldGraphCanvas2029.jsx` | main | חדר (העולם) | — |
| מפת לידה | `experience2029/BirthCharts2029.jsx` | main | חדר (מסע החיים, פרטי) | — |

## עצים

| צורה | בעלים | מצב | הרחבה |
|---|---|---|---|
| עץ ההיכל | `components/heichal/HeichalTreeEvidence2029.jsx` | main | חדר (היכל) |
| עץ סיפור | `research/StoryTreeSequence2029.jsx` | main | רצף לאורך עץ |
| עץ דעת ותבונות | `pages/DaatTevunotTree2029Page.jsx` | main | חדר |
| עץ מלכותי | `experience2029/RoyalTree337.jsx` | 1765 | מועמד ל־`tree` המשותף |
| עץ חיים במסע | `experience2029/LifeJourneyTree2029.jsx` | main | חדר פרטי |

`lib/admin2029/adminTree2029.js` הוא עץ נתונים של הניווט ולא צורה חזותית.

## תלת־ממד

נטען רק בכוונה מפורשת של המשתמש, אחרי `evaluateS4Capability` (`lib/spatial/gpuCapability.js`), ועם חלופה שטוחה.

| צורה | בעלים | מצב |
|---|---|---|
| **חומרים משותפים** (ספיר וזהב פיזיים, סביבת אור, מרקמי הילה) | `gematria2029/RoyalSpatialMaterials2029.jsx` | main · משותף: כל סצנה חדשה מתחילה כאן |
| מבנים, קובייה, איקוסהדרון, התכנסות, מסתתר | `gematria2029/{Structure,Cube,Icosa,Convergence,Mistater}Scene3D2029.jsx` | main · חדר (מעבדת הגימטריה) |
| אות בנפח | `experience2029/GlyphVolume2029.jsx` · `SpatialGlyphScene2029.jsx` · `gematria2029/HebrewGlyph2029.jsx` | main · משותף |
| מפת לידה במרחב | `experience2029/BirthMapScene3D2029.jsx` | main · חדר פרטי |
| מודלים של ספר יצירה | `books2029/yetzirahModels/` | main · חדר (ספרים) |

## רקעים ונכסים

- `main`: ‏`royalBackdrop2029.css`, ‏`lib/homeAtmospherePreload2029.js`.
- `1765`: ‏`public/royal337/` (16 קבצים). לפני קטלוג: לכל נכס מקור, רישיון, משקל וחלופה לנייד.
- חדר התצפית: שמיים, כוכבים וקשתות מצוירים בקנבס מטוקני הערכה, בלי קבצים.

## שמות בחוק שאין להם רכיב

`ShareBar`, ‏`ResearchChip`, ‏`AIAnalysisCard`, ‏`Discourse`, ‏`ToolActions`: לא נמצא ב־`src` רכיב בשם זה. `CipherCard` קיים כפונקציה פנימית ב־`ElsSavedLibrary2029.jsx`. `ReactionBar`, ‏`UserBadge`, ‏`ShareActions`, ‏`StrongHintBadge` קיימים. השער הסגור הוא `FeatureClosedNotice2029.jsx`.
