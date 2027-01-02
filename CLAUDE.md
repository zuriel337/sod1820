# SOD1820 — Claude Runtime Adapter

2029 היא המערכת הפעילה. אסור להחיות Legacy. אם לא אומתה בעלות על התחום והקבצים, עוצרים כתיבה ומדווחים `COORDINATION_UNVERIFIED` לצוריאל. מתחילים ב־§0.

## 0. משמעת סשן — פתיחה, ענפים ישנים, כפילות, Production ודוח מסירה (ZURIEL, 7.11.2026)

נוהל זה משותף ל־Codex ול־Claude. סתירה מדווחת לצוריאל לפי §0.1. הענף, הבעלות והאישורים נבדקים בכל סשן.

### 0.1 פתיחת סשן — לפני כל עבודת קוד, כתיבה או קביעת מצב

1. מזהים החלטה ובעל סמכות ב[מפת הבעלים](SOD1820_MASTER_OWNER_INDEX.md). מאמתים את הגרסה הפעילה האחרונה לפי המזהה ב־`public.nodes`, עם `type=rule` ו־`is_active=true`. קוראים את הסעיף והתלויות שנדרשים להחלטה (§3), וביומן העדכני את ההקצאות הנוגעות למשימה (§0.3). Codex נכנס דרך AGENTS.md.
2. מאמתים את שם המאגר וה־remote. בשאלת קריאה שאינה תלויה במצב, די במקור הרלוונטי. למצב או לכתיבה מריצים את בדיקות Git ב־§9, רושמים `origin/main`, ענף, HEAD ומצב העץ, ובודקים PR ו־CI בתחום ובגרסה הנבדקת.
3. בסיס העבודה הוא `origin/main` העדכני, או SHA שצוריאל ציין בסשן. מאמתים את קיומו, התאמתו ובעלות הכתיבה. מצב פריסה נקרא ב־Vercel. אישור בסיס אינו אישור שחרור (§0.4).
4. למשימה שנוגעת במסמך 37 קוראים את הסעיף ב־`project_codex.id=37` ב־Supabase. המאסטר ומפת העבודה מפנים אליו. החלטות 12.xx נקראות לפי תאריך, והמאוחרת גוברת. מצב חי והרשאה נבדקים בנפרד.
5. אם בסיס, הוראה, בעלות, יומן או ראיות סותרים זה את זה, עוצרים ומדווחים לצוריאל. עד להכרעה חל הכלל המגביל יותר.
6. **שער הסגירה** (`inter_agent_coordination_law` v24 §95). אחרי `git config core.hooksPath .githooks`: לפני כתיבה, ענף, commit או push מריצים `node scripts/closure-gate-2029.mjs --start --cache --worklog <ייצוא היומן>` ואחר כך `--declare --task <task_key> --actor <actor> --scope <נתיבים>`. עבודה חופפת של משימה אחרת שלא הוכרעה עוצרת את התחום הזה בלבד; המשך עבודה קיימת, עבודה עצמאית וביקורת בקריאה בלבד אינם נחסמים. ה־Hooks המקומיים במצב **דיווח** כברירת מחדל (מדווחים ואינם חוסמים עבודה מקומית); במצב **אכיפה** (`git config closure-gate.enforce true` או `CLOSURE_GATE_ENFORCE=1`) הם חוסמים לפי החוק; דחיפה ישירה ל־main חסומה בשני המצבים. בסיום, בלוק הסגירה (ענף, PR, בעלות, היסטוריה, מצב, פעולת סגירה, חוזה) עובר `--after`, ו״הושלם״ אסור כשיש שורת חוזה OPEN. הפירוט: [שער הסגירה](docs/reviews/closure-gate-20261201/README.md).

### 0.2 ענפים, PRs וסשנים ישנים

- ענף ישן אינו נקודת התחלה רק משום שהוא קיים: מתחילים מענף מבודד חדש מתוך ה־SHA המאושר. ענף ישן אינו מקור אמת — תוכנו נבדק מול `main` העדכני.
- אין המשך אוטומטי של סשן, PR או ענף קודם. המשך מתבצע רק אם צוריאל ביקש אותו, ורק אחרי הבדיקות ב־0.1.
- **בלי אישור מפורש של צוריאל** אין: cherry-pick מענפים ישנים; מיזוג ענפים, PRs או קומיטים ישנים; מחיקה, שינוי או ״ניקוי״ של ענפים (כולל force-push ושינוי שם).
- ממצא שימושי בענף ישן — מדווחים (ענף, SHA, קבצים, מה הוא נותן, מה הסיכון) ושואלים החלטה; לא מייבאים בשקט.
- לפני סיווג לפרישה, ארכוב, הסרה או שינוי בתשתית משותפת חובה לקרוא את [הגנת התשתיות של 2029](#shared-infrastructure-2029).
- ניקוי ענפים אינו חלק ממשימה אחרת ואינו ״תיקון לוואי״; אין למחוק ענפים או ראיות כדי לאכוף כלל כלשהו.
- **מחזור ניהולי של 24 שעות לענף פעיל (ZURIEL, 8.12.2026).** ענף פעיל מושלם, משוחרר או נמסר תוך 24 שעות מהפעילות האחרונה בו (שורת יומן או קומיט). בחלוף המחזור השער מציג אותו לבעלים כהחלטה: להשלים, לשחרר או למסור בשורת יומן מתועדת (סיבה, בעלים, תנאי חזרה). אין בכך פקיעת בעלות, נטישה או מחיקה, ואין חסימה חדשה: עבודה של מי שמחזיק נמשכת, ועבודה של אחרים נעצרת רק בתחום חופף לפי הכללים הקיימים. תוקף אישורים וחריגות (72 שעות) ואופק הדיווח על טענה בלי שורה מאוחרת (72 שעות) נפרדים מהמחזור. החלפה אחרי squash מוכחת בראיית תוכן וראיית מיזוג, לא בהצהרה בלבד; השהיה מתועדת תקפה גם כשההיסטוריה אינה נקראת, עד שהבעלות נפתחת מחדש (מימוש: PR #1687; נוסח החוק המוצע: [docs/closure-policy-24h-20261208.md](docs/closure-policy-24h-20261208.md)).

### 0.3 מניעת עבודה כפולה

במשימה משמעותית ובהוראת המשך שמשנה היקף פועלים לפי [בדיקת היכולת, השימור והתלויות](docs/system-map-gate.md#capability-check) לפני כתיבה ובקבלה. מדווחים בעברית קצרה ללא פנייה בשם.

- לפני התחלה, ושוב לפני כתיבה, בודקים ב־`work_log_current` אם המשימה כבר הושלמה, ואם סשן אחר עובד באותו תחום (יומן, PRs פתוחים, ענפים פעילים). אם אי אפשר לקרוא את היומן — מדווחים `COORDINATION_UNVERIFIED` ואין טוענים שהתיאום נבדק.
- משתמשים בסיכום מאומת קיים (כזה שמצוין בו SHA וראיה) במקום למפות מחדש; מאמתים רק את מה שהשתנה מאז.
- לא פותחים מחדש משימה שהושלמה בלי ממצא חדש.
- כותב אחד לכל תחום רגיש וקובץ משותף (**ONE SCOPE — ONE ACTIVE WRITER**, §10). עבודה מקבילה מתואמת דרך היומן והדיווח לצוריאל, בלי מנגנון חדש.

**מנות סגורות ושחרור (ZURIEL, 1.1.2027).** כללי עבודה בתוך השערים והספים הקיימים, בלי שער, חוזה או סף חדשים:

1. **פתיחה:** היקף סגור, בדיקת חפיפות מול הבקשות הפתוחות, ושאלת הסדר מוצגת מיד.
2. **רעיון חדש** נרשם למנה הבאה.
3. **הקפאה:** מוציאים מטיוטה, מחכים לכל בדיקות החובה, ומריצים את שער המיזוג בהרצה יבשה. רק אז מבקשים אישור, והדבר היחיד שחסר הוא האישור עצמו.
4. **בקשה אחת:** כשיש כמה צעדים משתמשים באישור החבילה הקיים (§0.4 ב־CLAUDE.md).
5. **בדיקות:** לפני דחיפה מריצים מקומית את המשימות שהשינוי נוגע בהן. תוצאה קודמת תקפה רק לאותה גרסה, ומותרת ריצה חוזרת אחת.
6. **שאלה חוזרת** רק כשהגרסה, ההיקף או הסיכון השתנו.

**עיצוב (ZURIEL, 26.12.2026).** כל משימה שמשנה מה שרואים מתחילה ב[מיומנות Royal Design](docs/agent-workflows/royal-design.md) (`royal-design`), מיד ובלי לשאול. היא קובעת את הכלים לפי סוג המשימה והסביבה, את הספרייה המלכותית, את הביקורת ואת הבדיקות, ומחייבת שורת `DESIGN_2029` ב־PR. אין מתחילים דף חדש בלי כלי עיצוב. שבעת הכלים שאושרו (Frontend Design, ‏Design, ‏Superpowers, ‏Taste Skill, ‏Playwright, ‏exploded-view, ‏threejs-scene) אינם טעונים אישור חוזר (יומן `d0783eb7`). תוסף אחר, עלות או הרחבת הרשאות כן. הפריים הראשון של כל חדר הוא החדר עצמו (י27, Design V2 §14.19 סעיף 8).

### 0.4 הגנת Production — נדרש אישור מפורש של ZURIEL

לרישום פסיבי ביומן כבר ניתן אישור קבוע לכל הסשנים והתחנות לפי §10. אין לבקשו מחדש. שאר הפעולות בסעיף זה נשארות כפופות לאישור מדויק.

**אישור אחד לחבילה · החלטת 1bc01f3b-3dee-40dd-aee0-3a0b3af36e1e.** לכל סוכני ChatGPT, Work, Codex ו־Claude. מרגע ששתי הגרסאות `deploy_on_request` v7 ו־`inter_agent_coordination_law` v24 בלבד (נדרשת התאמה מלאה של שני הגיבובים שנבדקו. כל גרסה אחרת מחייבת בדיקה ואישור חדשים) פעילות יחד וההתאמה ב־main, מנהל יחיד מבצע את הפעולות המדויקות שאושרו בחבילה ללא שאלה חוזרת. [נוהל הבדיקה והראיות](docs/reviews/approval-337-20261214/README.md). לפני כל שלב מרעננים את היומן, ההרשאה, התוקף, הבעלות, ההיקף, גרסאות המקור, היעדים, התלויות, CI, האבטחה, הפרטיות, הקבלה והחזרה. מצמידים מזהה חדש אך ורק לתוצאה המאומתת של הצעד שאושר. SQL ו־Edge מחייבים יעד, גרסה, גיבוב, תאימות ונסיגה מפורשים לכל פעולה. אין הרחבה להוצאות, סודות, הרשאות, פגיעה בפרטיות או באבטחה, מחיקה בלתי הפיכה, הפצה שלא אושרה או שינויים מהותיים. שומרים אישורי פלטפורמה, מגבלות והשהיות. עוצרים את התלות שנכשלה. מרכזים רק החלטות חדשות. שער §95 נשמר לרבות תיאום טכני תחום למפה המחוללת לפי סדר התלויות.

מחוץ לחבילה תקפה, לרבות לפני הפעלת החוזים, אישור מפורש, לפעולה ולקומיט מדויקים, נדרש ל: merge ל־`main`; deployment ל־Production, promotion, rollback או שינוי alias; הגדרות דומיין או Production; DB, SQL ו־migrations; פריסת Edge Function (`deploy_edge_function`); הרשאות, policies, secrets והגדרות אבטחה; מחיקת ענפים, קבצים או נתונים; cherry-pick או שילוב מענפים ישנים; וכן שינוי דגל. לפי `deploy_on_request` v7, השומר את הוראות הפריוויו של v5, בקשת צוריאל לפריוויו פרטי מוגן כוללת עדכונים וניסיונות חוזרים באותו היקף מבודד. מאמתים כל ניסיון. אין הרשאה לייצור או לשינוי הרשאות מכוח הפריוויו. איסור פריסה במשימה מחייב תמיד.

- בתמלול בצ׳אט ישיר עם צוריאל, בעל ההרשאה לפעולות התוכן התחומות הוא `video_transcription_law` הפעיל (§2א). איסור מפורש במשימה גובר. מיזוג, פריסה, מיגרציה, הרשאות ומחיקה נשארים בשער זה.
- בדיקות קריאה בלבד מותרות כשהן נחוצות, ואינן היתר לשינוי.
- אישור שנצרך, אישור היסטורי (למשל המיזוג של `MAIN_2029_LIVE_STATE_RECONCILIATION_20261104`, שנצרך ב־PR #1191) ואישור מסשן אחר אינם מתחדשים; אישור אינו מורחב לפעולה אחרת.
- זמינות של כלי אינה אישור: רשימת ההיתרים ב־`.claude/settings.json` קובעת אילו כלים אינם מבקשים אישור טכני בלבד, ואינה אישור של צוריאל לשינוי.

### 0.5 דוח מסירה חובה בסוף כל משימה

הדוח נמסר TO=ZURIEL בשיחה. במסירה חומרית שומרים את שדות היומן שב־§10. הדוח מציין את החוזה שחל (מזהה · גרסה · סעיף, §1) · מה בוצע ומה לא בוצע · מאגר, ענף ו־SHA (בסיס וראש) · קבצים שהשתנו · קומיטים · בדיקות ותוצאות CI (לפי SHA; הרצה מקומית נפרדת מ־CI) · מצב ה־PR · האם Production שונה (כן/לא, ואם כן — מה) · חסמים, סיכונים והחלטות ממתינות · צעד הבא מומלץ.

אין לכתוב ״הושלם״, ״עבר״, ״מוזג״, ״נפרס״ או ״אומת״ בלי ראיה. מציינים במפורש מה לא בוצע ומה לא נבדק, ומשתמשים בסולם המצבים של §12 (DOCUMENTED ≠ IMPLEMENTED ≠ COMMITTED ≠ BRANCH-ONLY ≠ MERGED ≠ DEPLOYED ≠ LIVE ≠ VERIFIED).

### 0.6 בדיקות דפדפן מול האתר החי (ZURIEL, 26.11.2026) — הרחבה של 0.4, לא חוזה נוסף

לפני ביקורת, תיקון או דיווח על האתר החי מאמתים גרסה, נתיב, רכיב שנטען ודפדפן לפי [ארבעת האימותים](docs/site-check-2029.md#live-first). קוד היסטורי, ענף ופריוויו אינם האתר החי.

פקודת ״בדוק את האתר״ ובדיקת ההתחברות בסביבה מבודדת מתועדות ב־[נוהל בדיקה לפי בקשה](docs/site-check-2029.md).

1. **גישה לרשת.** סביבת הענן מגבילה דומיינים. לבדיקה חיה נדרשים ב־Allowed domains: `sod1820.co.il`, `www.sod1820.co.il`, `sod1820.vercel.app` (אושרו על ידי צוריאל ב־26.11.2026). הם נשמרים בסביבה ייעודית למאגר `zuriel337/sod1820` (Environment → Edit → Network access → Limited → Allowed domains, ו־Allow package managers מסומן) ולא בסביבת ה־Default של כל הפרויקטים; את הסביבה בוחרים בפתיחת סשן על המאגר. שינוי סביבה דורש אישור של צוריאל בכרטיס בממשק; סירוב אינו נשאל שוב באותו סשן.
2. **זיהוי מקור החסימה.** שורת `[agent-proxy] … connect_rejected, HTTP 403` בסוף פלט הפקודה = הפרוקסי של הסביבה, לא האתר. כשהפרוקסי כבר מעביר (`200 Connection Established`), `403 Access denied` עם `server: Vercel` הוא האתר עצמו: `BAD_BOT` ב־`middleware-core.js` חוסם כל לקוח אוטומטי בכוונה, ולכן בדיקה חיה רצה רק ב־GitHub (`/check-site`), לא ממכולת הסוכן (נבדק 29.11.2026). בקריאה של 26.11.2026 ב־Vercel Firewall: `bot_protection` ו־`ai_bots` במצב `log` בלבד, ללא כללים מותאמים וללא חסימת IP. אין לבטל, להחליש או לעקוף הגנת בוטים, אין לזייף User-Agent ואין לשנות Firewall, מהירות או SEO כדי להקל על בדיקה.
3. **ברירת מחדל קריאה בלבד.** אורח, ללא התחברות, בדפדפן רגיל; כשהסביבה חסומה — על runner של GitHub (`/check-site`). נייד נבדק באמולציה בשם מכשיר (ללא `deviceScaleFactor` ידני) וגם ב־390px, מחשב ב־1440px. אמולציה אינה מכשיר אמיתי; מדווחים בדיוק מה נבדק ואיפה.
4. **התחברות וכתיבה.** ברירת המחדל היא סביבה מבודדת וחד־פעמית (`site-qa-2029.yml`): Supabase מקומי וחשבונות סינתטיים שנוצרים בזמן ההרצה, בלי סוד, בלי סיסמה ובלי קוד בשיחה, ושום בקשה אינה מגיעה לייצור. כתיבה בייצור (שמירת צופן, מחיקה, פרסום) מחייבת אישור נפרד של צוריאל לפעולה ולקומיט המדויקים (0.4), בחשבון בדיקה ייעודי ובמסירת הסיסמה רק דרך `request_credential`: רשומה אחת, פרטית כשאפשר. מחיקת רשומת הבדיקה היא פעולה נפרדת שדורשת אישור משלה; מתעדים מזהה, שעה ותוצאת קריאה חוזרת.
5. **פקודה אחת: "בדוק את האתר"** (ZURIEL, 26.11.2026): לשינוי חזותי ולבדיקת אתר פותחים את הנוהל ומסירת הראיות של Design V2. חובה להשלים [מסירת צילום ובדיקת צפייה](docs/site-check-2029.md#visual-handoff). נוהל יחיד ב־[docs/site-check-2029.md](docs/site-check-2029.md) (`/check-site`: בדיקת אורח ב־GitHub Actions וריצה מבודדת מקצה לקצה, ודוח מרוכז אחד). אין סיסמה, קוד כניסה או סוד בשיחה; אין עקיפת 403 והחלשת הגנה.
6. **קבלה.** PASS של CI או של בדיקת fixture אינו הוכחת שימוש. קבלה = שמירה, רענון, פתיחה מחדש ושחזור בדפדפן מול האתר החי, בנייד ובמחשב, בשני מצבי הפרטיות. אחרת הסטטוס הוא UNVERIFIED.
7. **ביקורת עצמאית קבועה (ZURIEL, 27.12.2026, יומן `f7330a7e`).** לכל סשן ניתנת סמכות קבועה לבקר את האתר החי ביוזמתו, גם בלי שחרור ובלי בקשה, ולתת חוות דעת מקצועית: חוויה, עיצוב מלכותי, אינטראקטיביות, ניווט, מהירות, נגישות, הצגת המחקר, פרטיות ואבטחה, שימור יכולות, והתאמה למה שצוריאל אישר. קריאה ופעולות חשבון הבדיקה שאושרו אינן דורשות אישור נוסף. שינוי במוצר, הרשאות, כתיבה אחרת, מיזוג ופריסה נשארים ב־§0.4. לא מריצים שוב מה שכבר נבדק לאותה גרסה, ומביאים לצוריאל רק ממצאים חשובים והמלצות. הנוהל: [ביקורת עצמאית](docs/site-check-2029.md#independent-review).

## מצב חי וכללי שחרור — 2029 (יישור ZURIEL, ‏4.11.2026)

מצב חי מאמתים לפי שיוך הדומיינים, מקור הפריסה והתוצר המוגש ב־Vercel. מסירת עבר או מיזוג אינם אישור לפריסה. לבירור מעבר הייצור פותחים לפי צורך את [ראיות המעבר, סעיפים 12.53–12.56](docs/reviews/main-live-state-reconciliation-20261104/README.md). אישורי המעבר נוצלו.

**ספים קבועים גם עם תוספת יכולות (ZURIEL,4.11):** משתמשים בספים ובתקציבים הקיימים; אין עדכון אוטומטי של baseline או הגדלת סף כדי להעביר בדיקה. CLS נשאר≤0.1, ברירת מחדל לקנרית נשארת15,000ms, וספיWebVitals ותקציב גרף הפתיחה נשארים כפי שנקבעו בקוד הקנוני. שינוי מכוון בסף דורש החלטה מפורשת של צוריאל. התאמת ציפייה לממשק שאושר אינה שינוי סף ואינה פטור מבדיקת התנהגות.

- מסלול פרסום 2029 הוא `public-reading-deploy`, עם `sourceFilesOutsideRootDirectory=true` ובנייה מפורשת `node scripts/build-public-reading-production.mjs --public-production-candidate --review-source=<exact-main-SHA>`. שורש המאגר והמתג `CORE_PUBLIC_LAUNCH_2029=false` נשמרים כפי שהם (הדגל בשימוש בקוד 2029; Legacy פרש); אין להשתמש בבניית ברירת המחדל כתחליף לתוצר הציבורי. `git.deploymentEnabled=false` בשני השורשים מפריד את main מהפעלה אוטומטית; אין לשנות דגל משותף כדי לחקות Preview.
- בקשה כללית לפרסום, PASS של workflow שבתור ואישור מסירה ישנה אינם override לקנרית או לשער שנכשלו; חריגה דורשת אישור מפורש ומוגבל של ZURIEL (`deploy_on_request`) לקומיט ולפריסה מדויקים. אישור מסירה ישנה נשאר מוגבל לדלתה שנקבה בה, ובדיקות שלא עברו אינן פטורות.
- מיזוג קוד אינו פריסה. `main` יכול לכלול תיקונים מאושרים שטרם נפרסו; מדווחים במפורש את ההבדל ממקור הפריסה החיה. Production, דומיינים, שרת/מסד משותפים ודגלים — רק באישור מפורש לפי 0.4, ללא הרחבה מכוח מיזוג.
- שער Legacy הוחלף בשער ״Legacy פרש״ (`scripts/test-legacy-retired.mjs`; רץ גם ב־`prebuild`, וב־workflow `legacy-production-lock` ששמו נשמר בכוונה לשמות הבדיקות הנדרשות): הוא מוודא שאין מסמך Legacy, worker חזרה או catch-all ל־Legacy. מעבר שלו אינו הוכחה שתוצר 2029 התקבל. הדרישה לאישור נפרד של ZURIEL לשינוי השער נשארת בתוקף; אין להסיר או להחליש בדיקות. הצלחת workflow בשם G4 אינה סגירת G4 בתוכנית.
- חיבורי החשבונות שכבר התקבלו, H1, החלטות הסיכון והדחיות המאוחרות נשמרים. אין דרישה חדשה לבדיקות שכבר תקפות ללא שינוי רלוונטי.

## חוק נראות פעולה (Operation Visibility Law — ZURIEL, 6.11.2026)

כל פתיחה, חיפוש, אימות, סריקה, שמירה וטעינה מציגים חיווי קבוע ונראה גם בגלילה ובמעבר לשונית, עם השלב האמיתי והשניות שחלפו. בלי אחוז מדוד משתמשים במד לא־מוגדר ובשלב חי לפי `CanonicalProgress`. פעולה בלי חיווי אינה שלמה. ליישום בצפנים ראו `ElsOperationMeter2029` ו־`onEngineReady` ב־`TzofenEmbed`.

## חוק מהירות (Speed Law — ZURIEL, 16.11.2026)

**אף סשן לא מחמיר את מהירות האתר.** החוק חל על כל שינוי, בכל ענף ובכל סוכן. השערים שלמטה רצים ב־build וב־CI, וכשל שלהם נשאר כשל: לא עוקפים אותו, לא מחלישים בדיקה ולא מעלים סף כדי לעבור.

1. **קוד שכל עמוד טוען.**
   - הכניסה והמסגרת (`Sod2029Shell`, `SystemFrame2029.jsx`, ה־CSS שלה וכל מה שהן מייבאות סטטית) לא גדלות, ולא מקבלות ייבוא סטטי חדש.
   - השער הוא `scripts/test-2029-shell-budget.mjs`, ב־postbuild וב־`perf-contracts-2029`. ראו גם §9.
   - יכולת חדשה במסגרת נכנסת מאחורי טעינה עצלה: `React.lazy`, ‏`import()` ברגע הצורך, או טעינה למחובר בלבד.
   - העלאת baseline היא החלטת ZURIEL בלבד, רשומה בהיסטוריה של `scripts/2029-shell-budget-baseline.json`.
2. **לפני מסירה, מיזוג או שילוב בחבילה** מריצים `npm run build` על העץ הסופי, כי השער רץ ב־postbuild. בנייה ישנה לא מוכיחה כלום. ענף שאינו מבוסס על `main` העדכני ממזג אותו קודם, ורק אז מוסר.
3. **דף פוסט.** כלי מחקר, שיתוף, תגובות, ציר זמן, עורכים ותוספות יחידה נטענים בפתיחה או בהתקרבות (`toolOnOpen2029` / `toolOnApproach2029` ב־`Post2029Page.jsx`), לא בייבוא סטטי.
4. **"המאמר קודם"** (מאמר השרת בפוסט ותיק).
   - שינוי בגרף הייבוא של `postArticleDocument2029.js`, או ב־jsdom, מחייב להריץ `node scripts/build-article-first-proofs.mjs`.
   - עד שמריצים, ה־CI נכשל (`test/article-first-proof-fresh.test.mjs`) והבנייה לא מגישה מאמר.
   - המאמר במסמך חייב להיות זהה לדף: מסגרת, כותרת, גופנים וצבעים. אין קפיצת פסקה או עוגן, ו־CLS נשאר 0.
5. **גופנים.**
   - יש שני preload בלבד: `NotoSansHebrew-Regular.woff2` ו־`Rubik-Hebrew-Common.woff2`.
   - עברית ברוביק מגיעה מקובץ אחד, יחד עם הרווחים, הספרות והפיסוק שלה.
   - גופן חדש נכנס רק עם חלופה מקומית ממודדת (`docs/reviews/old-post-article-first-20261116/fonts/`), וב־`test/fonts-2029-faces.test.mjs`.
6. **תמונות פוסט.**
   - תמונות פוסט עוברות דרך `postImageRenditionSet2029`, עם הרוחב האמיתי של המקור (`public-reading-deploy/article-image-facts.json`). עותק מוצע רק כשהוא קטן מהמקור.
   - אחרי פוסטים ותמונות חדשים מריצים `scripts/scan-article-image-facts.mjs`.
   - חימום העותקים (`scripts/warm-article-image-renditions.mjs`) הוא צעד שחרור. יש לו עלות, ולכן רק באישור.
7. **מדידת מהירות** משווה רק בין בניות זהות: אותם משתני סביבה (גם מזהי אנליטיקס), זרועות משולבות, n ו־p. מדידה לא הוגנת מסומנת ככזו ואינה ראיה.
8. **אנליטיקס** לא משתנים בלי החלטת ZURIEL, אבל ההשפעה שלהם על המהירות מדווחת.
9. לפני כתיבה יצהיר כל מפתח וכל סוכן ברישום §95 הקיים על מסכי היעד, התוכן המרכזי והפעולה הראשונה, מקורות הנתונים ומפתחות המטמון, מה יידחה ומה יימדד מול בסיס המיזוג. החובה חלה גם על קוד משותף, דף המספר, ההיכל, העולם, המחשבון ורזיאל.
10. קריאות קריאה שקולות ישתפו בקשה פעילה ותוצאה טרייה רק במסלול שהקורא הקיים מתיר. זהות כוללת מקור, פרמטרים, שפה, גרסה, קהל והרשאות. יש לכבד תפוגה, ביטול ורענון, לפסול מידע לאחר עריכה, הסתרה, יציאה או החלפת חשבון ולמנוע החזרת שגיאה כהצלחה. אין להכניס מידע אישי למטמון ציבורי, לאחד כתיבות או ליצור מטמון מקביל.
11. התוכן המרכזי והפעולה הראשית יקבלו קדימות. יש לשמור מראש מקום בגודל הנדרש. אנימציות, תלת־ממד, AI וכלי מחקר משניים ייטענו לפי התקרבות או פעולה במנגנון הקיים. המחשה מרכזית תופיע במועד המאושר. יש להשהות עבודה מחוץ לתצוגה, לכבד הפחתת תנועה ולשמר תזמון, עיצוב ויכולות.
12. תמונות יקבלו מידות, גדלים מותאמים ונגזרת קיימת קטנה מתאימה. תמונת LCP תקבל קדימות. מדיה משנית תיטען בהדרגה. וידאו יוצג עם כרזה, ללא הורדת הסרטון לפני הפעלה, וינגן נגזרת צפייה מתאימה תוך שימור המקור והקרדיט.
13. מעבר וחזרה ישמרו באמצעות מנגנון ההמשכיות הקיים את היעד, הביטוי, הבחירה, המיון, העימוד, הפריטים שנפתחו, המיקוד והגלילה לפי העניין. טרם הצגה חוזרת ייבדקו הזכאות והתוקף. אין לשמור מידע פרטי בכתובת או בטלמטריה.

### אכיפה בשערי §95, הבנייה והשחרור הקיימים · 87a82b07

1. הצהרת ההשפעה תיבדק מול השינוי בפועל בכל PR ובשילוב הסופי, לכל כותב ולכל סוכן. שינוי משותף מחייב את מסלולי הצרכנים. פטור ממדידת דפדפן יינתן רק כשמוכח אוטומטית שאין השפעת ריצה. השפעה לא מסווגת מחייבת בדיקה מלאה.
2. perf-contracts-2029 ו־content-first-2029 יבדקו את גרף הטעינה, תקציבי הכניסה והמסגרת, בקשות כפולות, שימוש חוזר, קדימות תוכן, מדיה ושחזור מצב. שער הקבלה החזותית והקנרית יישארו מחייבים. אין להגדיל תקציב, להחליש מבחן, לדלג על שער או לקזז נסיגה במסך אחד בשיפור באחר.
3. בדיקות הדפדפן הקיימות ישוו את בסיס המיזוג ואת המועמד לסירוגין באותה סביבה, רשת, CPU, נתונים, הרשאות ואנליטיקה. לכל מסלול בנייד ובמחשב יימדדו בנפרד פתיחה קרה בפרופיל נקי ומעבר חוזר באותה לשונית, לפחות חמש חזרות לכל זרוע. יש לדווח n, חציון, p75, זמן לתוכן שימושי ולפעולה, מספר בקשות ובייטים שהועברו בפועל לפי סוג ובסך הכול, עד מוכנות ובחלון זמן זהה לאחריה. יש לדווח LCP ו־CLS למסמך וזמן מעבר ושינויי פריסה בניווט פנימי. זמן תגובה לפעולה במעבדה ידווח בנפרד מ־INP בשטח.
4. עדות חסרה שנדרשת בשלב הנוכחי, חריגה מתקציב, כפילות מוכחת או נסיגה שחזרה בשני סבבים בני השוואה בחציון או ב־p75 של זמני הפעולה או בתעבורה יעצרו את הקבלה. חשד בסבב הראשון מחייב אימות נוסף ודיווח שני הסבבים. סף מחמיר קיים גובר, לרבות CLS אפס במאמר השרת.
5. בקבלה החיה ייבדקו במדידה הקיימת בלבד ערכי p75 בנפרד לנייד ולמחשב לפי הפילוחים המותרים. היעדים הם LCP עד 2,500 מ״ש, INP עד 200 מ״ש ו־CLS עד 0.1. בהיעדר מדגם תקף יירשם מעקב פתוח עם בעלים ותנאי סגירה. אין להסיק הצלחה מנתון חסר או להרחיב איסוף. חריגה תטופל בנוהל השחרור והחזרה הקיים.

### מדיניות בדיקות בתקופת פיתוח (ZURIEL, 18.12.2026 · [פירוט, מדידה והוכחה](docs/dev-period-test-policy-20261218.md))

מנגנון אחד לכל הסוכנים: `scripts/select-checks-2029.mjs`, הנטען מה־commit של הבסיס. הבדיקות הכבדות מדולגות רק כשכל הקבצים ברשימת המותר (תצוגה, מסמכי md, בדיקות) ואין בשורות שנוספו API רגיש; כל מה שאינו מסווג, משותף, רגיש או בלתי קריא מריץ אותן.

1. **נשאר חוסם בכל PR:** תקציבים מוחלטים ומדרגה, ספירת קבצים מדויקת, גרף טעינה, "המאמר קודם", CLS, סריקת סודות, `legacy-production-lock`, `release-contracts`, `public-core`, `Mobile + Accessibility`, והקנרית. סובלנות בייטים בהשוואה לבסיס: `max(64B, 0.1%)` (בייטים בלבד); אין אישור חריגה על סטייה בתוכה. העלאת baseline או תקציב היא החלטת ZURIEL בלבד.
2. **לפי רלוונטיות (step-level, בלי דילוג על ה־job):** `auth-browser`, `marketing-browser`, `hard-isolation`, `isolated-acceptance`, `security-sql-contracts`. הקבלה המלאה רצה יומית (`schedule`), בהפעלה ידנית ובתווית `full-ci`.
3. **השוואת מהירות מפורטת (דפדפן, קרה/חוזרת):** שבועית (`perf-drift-2029`) או בתווית `perf-compare`; לא חוסמת PR.
4. **פריסה:** אין דרישת `full-ci`. פריסה "משמעותית" = המסנן (`BASE_SHA=<נפרס> EVENT=pull_request node scripts/select-checks-2029.mjs`) מחזיר `heavy=true` מול ה־SHA הנפרס; אז מריצים לפני הפריסה ריצה מלאה אחת (workflow_dispatch) על ה־SHA. אחרת הבדיקות של ה־PR והקנרית מספיקות.
5. **הצהרות:** שורת `SPEED_2029` בגוף ה־PR היא ההצהרה היחידה (אין לשכפל לרישום נפרד); שינוי שאינו נשלח (`docs/*.md`, ‏`test/`, ‏`.github/`, ‏`*.md`) פטור ממנה. אין מנגנון חריגות לפי PR.

### תקופת הארמון המלכותי הפתוח — הפרדה בין פיתוח עיצובי, אופטימיזציה וקבלה (ZURIEL, 18.12.2026; הארמון הפתוח 21.12.2026 · [פירוט](docs/royal-design-phase-policy-20261218.md))

הסעיף חל על כל הסוכנים, לרבות Codex וסשנים קיימים לאחר התיישרות ל־`main`. הוא משתמש במנגנונים הקיימים בלבד, ומרחיב את סעיף 14 שבחוק המהירות, ואינו חוזה נוסף.

1. **שלושה שלבים נפרדים:** (א) פיתוח עיצובי בפריוויו מבודד על קוד המוצר המקורי; (ב) אחרי אישור העיצוב על ידי ZURIEL, שלב אופטימיזציה מרוכז אחד; (ג) רק אחריו בדיקות קבלה לשחרור במלואן. אין לערבב ביניהם.
2. **בשלב א׳ אין חסימה על:** תקציבי משקל, השוואות מהירות וחריגות ביצועים רגילות. פריוויו כזה הוא ענף מבודד שאינו ניתן למיזוג, ושמו מופיע גם ב־`REVIEW_BRANCHES` וגם ב־`PREVIEW_BUDGET_REPORT_ONLY_BRANCHES` (ריקה ב־`main`; הרשומה נוספת רק בענף הפריוויו עצמו). שער תקציב המעטפת רץ שם **במצב דיווח** (`SHELL_BUDGET_PREVIEW_REPORT_ONLY`); הוא מסרב לכל ייצור, מועמד לשחרור או ארטיפקט לא חד־משמעי. אין מנגנון מקביל.
3. **בלי הטרדה:** אין בקשות אישור או התראות לבעלים על חריגה בשלב א׳. הסוכן מרכז את דוחות הדיווח, את מדידות המהירות ואת הממצאים בקובץ אחד ב־`docs/reviews/` של הפריוויו, ומציג אותם **פעם אחת** בסיום שלב העיצוב.
4. **נשמר גם בשלב א׳ (אינו נדחה):** ארכיטקטורה נכונה, מניעת כפילויות (בעלים קיימים ו־`EXTEND_EXISTING`), טעינה מדורגת במקום ייבוא סטטי למסגרת, אבטחה, פרטיות, הרשאות ושימור יכולות. שערי אבטחה, פרטיות ושימור יכולות נשארים חוסמים; ‏`royal-parity` ממשיך להגן על היכולות.
5. **התערבות רק בבעיה מהותית:** כשמתגלה בעיה שעלולה לחייב בנייה מחדש, או למנוע שימוש תקין במוצר (פגיעה ביכולת, אבטחה, פרטיות, התנהגות שבורה). רק אז מדווחים מיד.
6. **אין מה שמוצג כשחרור:** כל שורת דיווח היא חוסם שחרור למועמד ממוזג. מיזוג, פריסה, ‏DB, דגלים והרשאות נשארים באישור מפורש לפי 0.4. אין פריסה לאתר החי מכוח הסעיף. ‏baseline ותקציבים מוחלטים אינם משתנים.
7. **הארמון הפתוח (ZURIEL, 21.12.2026 · [Design V2 §14.17](SOD1820_DESIGN_CONTRACT_V2.md)):** ברירת המחדל בכל האתר היא מרחב אמנותי פתוח וחופש יצירתי רחב לכל הסוכנים. מותר להמציא צורות הצגה, עומק, תאורה, תנועה, תלת־ממד ואינטראקטיביות. לכל חדר מותר אופי אמנותי משלו במסגרת Royal Foundation. אחידות נדרשת במשמעות, בשם, בהתנהגות ובנגישות של פעולות ומצבים, ולא בצורה החזותית. קופסה משמשת רק כשיש לה תפקיד. הרצפה הקבועה מפורטת ב־§14.17 סעיף 6.

## חוק שורה מלאה (Dense Row Law — ZURIEL, 21.11.2026)

**במחשב אין שורה רחבה שרובה ריקה, ואין "קומות" נמוכות שכל אחת מחזיקה פריט אחד.**

1. רכיב שתוכנו קצר (שורת סטטיסטיקה, חיווי, תגית, קישור "עוד") רחב כתוכנו: `inline-flex` + `max-width: 100%`, לא `display:block`/`flex` שנמתח לרוחב המסך עם חלל ריק באמצע.
2. פריטים קצרים סמוכים יושבים **באותה שורה** (flex עם wrap), לא אחד מתחת לשני. דוגמה: שורת הסטטיסטיקה של המחשבון יושבת ליד "מילה של היום".
3. אין קופסה גבוהה סביב פריט אחד. אם יש רק פריט אחד, הקופסה מתכווצת אליו.
4. בטלפון מותרת שורה נפרדת כשאין מקום, אבל עדיין דקה (עד 44px).
5. שמירה על CLS: מקום קבוע לפני הטעינה נשמר, והפריט שנטען אחרון בשורה (בלי אחים אחריו שיזוזו).
6. רכיב חדש או שינוי פריסה שמפר את החוק לא נחשב גמור; בודקים צילום מסך ב־1440px לפני מסירה.
7. החוק חל על פריטים קצרים ואינו מחייב קופסה. המרחב האמנותי הפתוח (Design V2 §14.17) אינו שורה ריקה.

## חוק דבר המערכת (System Voice Law — ZURIEL, 25.12.2026)

**האתר מדבר בקול אחד: דבר המערכת. לא בקול הבעלים, ולא על הבעלים.**

1. בכל טקסט שמוצג לציבור (כותרות, תוויות, כפתורים, הודעות, מצבי ריקות, הסברים, `aria-label`, כותרות ותיאורי שיתוף ו־SEO) לא כותבים ״בעלים״, ״בעל האתר״, ״מסר של הבעלים״, ״בנוסח הבעלים״, ״הבעלים בחר״ או את שמו. מנסחים בקול המערכת: ״דבר המערכת״, ״כפי שפורסם״, ״עודכן באתר״.
2. אין רושמים באתר מסר כאילו נאמר בפי הבעלים. תוכן שהבעלים קבע (נעיצה, בחירה, החלטה) מוצג כתוכן האתר; הקרדיט ציבורי רק דרך `src/lib/publicIdentity.js` (״מערכת כי לה׳ המלוכה״), כבחוק הזהות הציבורית.
3. החוק חל גם על טקסט דוגמה, הדמיות, צילומי מסך ותכני פריוויו שמוצגים לבעלים: דוגמה נכתבת בקול המערכת, לא בקול הבעלים.
4. מותר להזכיר ״בעלים״ רק בטקסט פנימי שאינו ציבורי (מסוף הניהול `/2029/control`, היומן, דוחות לצוריאל, קוד והערות). טקסט ציבורי קיים שמפר את החוק מדווחים ומתקנים בבעלות הקובץ, ולא ״מנקים״ בשינוי כללי.
5. מקור הכלל: ZURIEL, 25.12.2026, בצ׳אט ישיר: ״לא רושמים מסר של בעלים, לא מדברים בשפה הזאת באתר, מדברים דבר המערכת״. העתק קנוני כשורת `rule` ב־`public.nodes` נעשה רק באישור מפורש (§0.4).

## חוק אינדוקס פתוח (Open Index Law — ZURIEL, 24.11.2026)

**כל תוכן ציבורי באתר פתוח לאינדוקס. הדבר הפרטי היחיד הוא מסע החיים.**

1. **התוכן הציבורי פתוח לאינדוקס.** פוסט, דף מספר עם חומר, ביטוי, נושא, כותב, ממצא, צופן, גלריה, סרטון, אור הגאולה וערוצים ציבוריים מקבלים `index`, נכנסים ל־sitemap ומקבלים כותרת ותיאור משלהם.
2. **כותרת חסרה משלימים, לא סוגרים.** פריט ציבורי בלי כותרת אינו נשאר מחוץ לגוגל. האוטומציה משלימה לו כותרת לפי הסדר:
   1. כותרת המקור (כותרת קיימת, כותרת YouTube הרשמית, הכיתוב, ‏og:title של קישור).
   2. בלי מקור: כותרת שה־AI גוזר ממה שהמדיה מראה (תמונה או תמונה ממוזערת). לתמלול פונים ל־`video_transcription_law` הפעיל, סעיפי מקור השמע והרשאת התמלול (§2 ו־§2א). בסשן ישיר עם צוריאל פועלים בתחום ההרשאה המפורש שם. לאוטומציה שצורכת טוקנים חיצוניים חל הסייג שבחוזה.

   `noindex` הוא מצב ביניים עד ההשלמה. פריט שנשאר בו יותר מיום הוא באג.
   כותרת ותיאור שה־AI גוזר הם מטא־דאטה להצגה בלבד. הם אינם ממצא, טענה או החלטה (§11).
3. **מה שנשאר סגור, ולמה:**
   - מסע החיים;
   - מה שאינו תוכן: כניסה, אזור אישי (`/2029/me/*`), מסוף ניהול (`/2029/control`), כתובות Preview ובדיקה, ותגובות API;
   - כתובת כפולה שה־canonical שלה פתוח (למשל `/video/<id>` של סרטון שמקורו בפוסט).

   כל סגירה אחרת היא סתירה לחוק, ומדווחים עליה לצוריאל.
4. **דפי מספר נפתחים רק כשיש בהם חומר** (החלטת צוריאל, 24.11.2026). דף מספר נפתח מעצמו כשנכנס אליו חומר. דף ריק אינו "תוכן ציבורי" לעניין סעיף 1.
5. **השרשרת נבדקת מקצה לקצה:** קליטה, כותרת, דף, תצוגת שיתוף, sitemap ו־robots. שינוי שסוגר תוכן ציבורי, או משאיר פריט חדש בלי כותרת, אינו נחשב גמור.

<a id="shared-infrastructure-2029"></a>

## Legacy פרש — שימור ושחרור (החלטת ZURIEL, 5.11.2026)

2029 משרתת את כל הנתיבים. אין להחזיר סביבת הרצה, ממשק, נתיב, יעד בנייה, שכבת תאימות או מנגנון חזרה של Legacy. נתיב לא מוכר מסתיים ב־404 של 2029. חזרה תפעולית דורשת אישור לפריסת 2029 קודמת ומאומתת. שחזור מידע או מדיה דורש טיפול נפרד.

אין למחוק תשתית משותפת ש־2029 או מסוף הניהול צריכים. ההגנה חלה על הרכיבים הבאים.

- ב־Supabase שומרים על functions, RPC, RLS, Storage ו־TUS.
- באימות ובניהול שומרים על `AuthContext`, ‏`isAdmin`, ‏`/2029/control` ו־`/2029/me/*`.
- בעבודת המחקר והמדיה שומרים על `researchViewerProjection.js`, ‏`useUniversalWorkspace.js` וספריות העלאת המדיה.
- שומרים על [מפרט מסוף הניהול](docs/admin-command-blue-slice-v1.md) ועל [ראיות הרשאות המנהל](docs/reviews/admin-full-access-auth-20261103/).
- שומרים תוכן ציבורי, מדיה, כתובות, SEO, נתוני ארכיון, שדות כמו `legacy_id` והיסטוריית Git. סיווג לפרישה מחייב ראיות על שימוש וצרכנים גם כאשר השם מכיל “legacy”.

את דרך האיתור ב־Git והחלטות המעבר בודקים לפי צורך ב[דוח הפרישה](docs/reviews/2029-legacy-removal-20261105/REMOVAL.md). [נעילת אוקטובר](docs/legacy-production-lock-20261022.md) היא ראיה היסטורית. שער הפרישה הפעיל וכללי אישורו מפורטים למעלה.

## נוהל פריסה ל־Production מסשן ענן — בלי CLI, בלי טוקן

1. **יצירה:** Vercel MCP `create_deployment` עם הבקשה המתועדת ב־[executed-production-request.json](docs/reviews/main-live-state-reconciliation-20261104/live-969-release/executed-production-request.json), עם ה־SHA המדויק שאושר: `gitSource` (github, `zuriel337/sod1820`, `ref: main`, `sha`), `target: production`, ו־`projectSettings` (`rootDirectory: public-reading-deploy`, `sourceFilesOutsideRootDirectory: true`, `installCommand`, `buildCommand` עם `--public-production-candidate --review-source=<SHA>`, `outputDirectory: dist`, ו־`commandForIgnoringBuildStep` שמתיר רק `VERCEL_ENV=production` עם ה־SHA המדויק ושומר `main → exit 0` בכל מקרה אחר). לא שולחים PATCH להגדרות הפרויקט.
2. **המתנה ל־READY:** בודקים `get_deployment` אחרי ~40 שניות. `CANCELED` = ה־Ignored Build Step; לא ממשיכים ולא מנסים שוב באותה צורה.
3. **דומיינים:** `assign_alias` של `sod1820.co.il`, `www.sod1820.co.il` ו־`sod1820.vercel.app` לפריסה החדשה. READY לבדו לא מזיז דומיינים. חזרה אחורה היא אותו `assign_alias` לפריסה הקודמת (לקרוא אותה מ־`get_alias` לפני ההזזה ולדווח).
4. **אימות:** מורידים את `/code` מהדומיין החי, מוצאים את ה־chunk הרלוונטי דרך `/assets/2029-*.js` ומוודאים מחרוזת חדשה מהשינוי; אחר כך קנרית (`post-deploy-canary`). HIT חם של ה־sitemap אינו הוכחה לזמן קר; כשל קנרית (או ניסיון ראשון שנכשל) נשמר ומדווח ואינו מוצג כ־PASS, ואין override לסף 15,000ms בלי אישור לפי 0.4. מדווחים מה לא נבדק.

האישור אינו עובר מסשן לסשן. אישור חבילה תקפה חל רק על צעדיה לפי §0.4. שינוי DB (`apply_migration`, `execute_sql` שכותב, `deploy_edge_function`) דורש אישור מפורש של ZURIEL לפי 0.4: הודעת האישור של שרת Supabase חלה על `apply_migration` ואישור בצ'אט אינו מגיע אליה, ואילו `execute_sql` מופיע ברשימת ההיתרים ב־`.claude/settings.json` ורץ בלי הודעה טכנית — ההגנה עליו היא האישור המפורש בלבד. שינוי DB מוחל לפני הפריסה שתלויה בו.

לפני דיווח על פריסה קוראים מחדש את ה־alias גם אחרי מיזוג. מאמתים את מקור הבנייה ביומן Vercel ואת הגבלת הבנייה ל־SHA המדויק. מאמתים באירועים את זהות היוצר ודרך הפריסה וביומן הבנייה את פקודת הסינון ל־SHA. מצטטים את התווית בפועל, לרבות via ChatGPT או via Vercel MCP. אין להסיק מהתווית לבדה באיזה כלי בוצעה הפעולה. כשקריאת Activity חסומה פועלים לפי החוזה הפעיל. לאחר הפעלת §0.4 לחבילות מחייבים ראיות מצטלבות לפי נוהל הבדיקה גם בלי תווית. סתירה או מקור שלא אומת עוצרים את הניתוב. מקור חריג מדווח לצוריאל. בודקים הגנת כתובות פריסה ופתיחות הדומיינים הציבוריים לפי ההגדרה המאושרת `ssoProtection=all_except_custom_domains`. דוגמת הבקשה המקושרת היא ראיה בלבד. מיזוג ופריסה דורשים פירוט נפרד. בחבילה תקפה ניתן לאשר את שניהם באותה החלטה לפי §0.4.

## דיווח לצוריאל בלבד · inter_agent_coordination_law

**אין לשלוח הודעות ל-GPT. אין להמתין ל-ACK מ-GPT.**
החוק הפעיל `inter_agent_coordination_law` מחליף כל הוראת מסירה סותרת בהמשך מסמך זה ובמסמכי תיאום ישנים.
All agents report to ZURIEL in their active user conversation and write passive work_log records with to_actor=ZURIEL and dispatch_kind/state=NULL. No GPT-directed assignments, RESULT_WAKE, ACK waits or delivery retries. A reporting requirement never activates another agent. Delegation of independent work to specialists and existing sessions is governed by the owner authorization in §13 (ZURIEL, 5.12.2026, journal `a753f9e9-ebd9-477e-a03a-bcb042a7f0d0`), which replaces the earlier blanket prohibition.
**ONE FILE / SCOPE — ONE ACTIVE WRITER remains mandatory.** Read relevant current ownership before editing; use isolated branches/worktrees. Do not overwrite overlapping work or treat branch isolation as ownership transfer. A real conflict is reported to ZURIEL; independent work continues. Record scope, exact base/head, files, outcome and tests in one bounded BEFORE/AFTER batch. No per-step message chatter.

> **STATUS:** runtime adapter / pointer only. This file is **not** project truth, a domain contract, a context database, or a second owner map.
> Canonical coordination owner: current active `inter_agent_coordination_law` in Supabase.
> Canonical routing index: `SOD1820_MASTER_OWNER_INDEX.md` on current `origin/main`.
> Canonical Supabase project: `linswmnnkjxvweumprav`.

## 1. Task start — pointers, not a rule dump

In a PR or handoff cite the governing law by id, version and section. Publication uses `publishing_conventions` and its relevant child. Measurement uses `traffic_intelligence_law`. Load only that owner plus the **smallest direct dependency set** required by the task. If authority is missing or conflicts, use §0.1 and §7.

Do **not** automatically read all rules, all `project_codex`, full Master State, full Roadmap, `AGENT_HANDOFF.md`, broad branch history, or unrelated contracts. Load them only when the resolved task genuinely requires them or when reconciling DRIFT/provenance.

## 2. Fixed operating pointers

LIVE-FIRST · ONE TREE / OWNER-FIRST · FOUNDATION-FIRST · TRUTH + HUMAN GATE · COORDINATION + RELEASE SAFETY.

## 3. Read budget

- **L1 default:** owner + direct dependency only.
- **L2:** cross-domain work, current-state reconciliation, implementation context, or specialist challenge that can change the decision.
- **L3:** WRITE, architecture/foundation, security/RLS, merge/deploy/release, material DRIFT, or high-impact cross-system work.

ב־L2 יעד מנחה הוא 8–10 מקורות. מרחיבים כשמקור נוסף יכול לשנות את ההחלטה או נדרש לאימות, לבטיחות או לפרטיות. בעל תצוגה נקרא כשהתצוגה, הניווט או התנהגות הממשק נוגעים לשאלה. עוצרים כשבעל התחום והתלויות הישירות מספיקים.

## 4. Foundation-maximal product walkthrough standard

בתכנון משטח פותחים אצל בעלי הסמכות החיים ומגדירים תחילה את צורת המוצר השלמה שהבסיס הנוכחי מאפשר. בודקים זהות, מקור, אמת, זמן, פרטיות, שחזור, הרשאה והרכבה. מבנה ישן משמש ראיה ליכולות. פער יסודי חדש מדווח לבעל G2, והכרעות תצוגה עוברות לבעל החוויה. פתרון מעבר מתואר אחרי היעד. בפוסט בודקים תחילה את תפקיד הפרסום ביחס לממצאים, לזהויות ולזמן. כל תוספת יכולת מצריכה הצדקה מהבסיס.

## 5. Authority split — never collapse these

- **live DB + `origin/main` + relevant Production behavior** = live reality / implementation evidence.
- **current domain owner** = domain semantics / contract authority.
- **`SOD1820_MASTER_STATE.md`** = documented state.
- **`SOD1820_MASTER_ROADMAP.md`** = navigation / priority.
- **`work_log`** = coordination / provenance, not product SSOT.
- **Owner Index** = routing map only.
- **`AGENT_HANDOFF.md`, `project_codex` pointers, this file, prompts, memory, conversation history** = routing/context only.

If these conflict, report **DRIFT** and resolve from live owner/state. Never repair current truth from memory or stale documentation.

## 6. Map language

When ZURIEL says “המפה”, “התוכנית”, “Roadmap”, or “איפה אנחנו בתוכנית”, route to `SOD1820_MASTER_ROADMAP.md` and resolve its current version from `origin/main`; never pin a version in this adapter.

“מצב המערכת” / “מה חי” requires live verification, not Master State alone.

## 7. Owner-first / one tree

Before proposing a new Contract / Law / System / Store / Engine / Registry / Graph / Tree / Context system / Agent system / Ranking system / Research system / global UI owner:

- resolve existing owners live;
- default to `EXTEND_EXISTING`;
- use `SUPERSEDE_EXISTING` or `GENUINELY_NEW_DOMAIN` only with live evidence and preserved history.

Do not create parallel systems to solve local ambiguity.

## 8. Domain work

Do not copy domain semantics into this adapter. Route through the Owner Index and read the current owner.

Examples of routing aliases only:

- `publish_post`, `draft_post`, `post_visual`, `gallery_work`
- `gematria_research`, `els_research`, `source_scan`
- `roadmap_status`, `live_state_check`, `release_gate`
- `ui_experience_work`, `db_write`

For UI / UX / media / visual work, resolve the current Product Visual Language owner before changing presentation. For legacy post/gallery work, also load `legacy_content_protocol` when relevant.

For Gematria / numeric verification, use canonical registered engines/functions/method registry. General-model calculation is never authoritative project output.

## 9. Claude-specific live mechanics

For the Git checks in §0.1, use `git fetch origin --prune`, `git rev-parse origin/main`, `git status --porcelain` and `git rev-list --left-right --count HEAD...origin/main`. Recheck a feature branch's base before merge. Preserve unknown or dirty worktrees. Run `npm run build` unless the scope defines a narrower or stronger test. For shell or frame edits use the Speed Law above. For live browser work use §0.6.

## 10. Work log / coordination

**Standing authorization from ZURIEL, 11 December 2026, for all sessions and workstations on this project.** Write routine passive journal entries, including BEFORE and AFTER, without asking again. This includes the SQL INSERT into `public.work_log` needed to record the entry in the canonical project. If the read-only connection cannot write, use an available authorized write connection for this insert. Keep `to_actor=ZURIEL`, `dispatch_kind=NULL` and `dispatch_state=NULL`. Check for an existing receipt before retrying and verify the result. Report missing technical access instead of requesting the same permission again. This authorization covers appending journal entries only. It grants no dispatch, edits to history, other database writes, merge, publication, deployment or rollback. A later explicit restriction on journal writing takes precedence.

Use §0.1 and §0.3 at entry and before WRITE, and §0.5 at handoff. Before becoming idle after material work, check recent current assignments addressed to CLAUDE and relevant active scopes. READ_ONLY challenge may proceed in parallel. A log entry is information and activates no session: no dispatch, RESULT_WAKE or ACK is created from the journal. Delegation follows §13.

Use one task key for the claim and passive AFTER. Preserve `actor · from/to · task_key · owner · scope · status · facts_changed · decisions · branch/PR/commit · blockers · open_threads · handoff_to`. For every passive AFTER include `השפעה על התיעוד הקנוני` using the two outcomes in the [handoff closing protocol](AGENT_HANDOFF.md#closing-protocol). Read that section for an actual handoff. Report to ZURIEL in the active conversation.

## 11. Truth / Human Gate

Preserve distinctions between Input, Extraction, Calculation, Discovery, Finding, Claim, Evidence, Fact, Interpretation, Recommendation, Decision, Canonical, Published, Visible, and Accessible.

AI may research, calculate through canonical engines, rank and recommend. AI does not independently canonicalize or publish. ZURIEL remains Human Gate.

**חופש הגילוי (ZURIEL, 1.1.2027).** בכל מחקר, פרשנות או הסבר ממצא חל [סעיף 12 ב־Prompt Master](docs/agent-workflows/prompt-master.md): מדע וסטטיסטיקה משרתים את הגילוי ואינם הסמכות הבלעדית למשמעות רוחנית, ודיוק, מקורות, פרטיות וההבחנה בין עובדה לפרשנות נשמרים. **״שמור״** פירושו שימור פרטי מלא לפי [סעיף 13](docs/agent-workflows/prompt-master.md), לא תקציר ולא פרסום. **כל גילוי** נרשם גם לפי השיטות המעורבות בו, בהפניה ובלי העתק ([סעיף 14](docs/agent-workflows/prompt-master.md)).

## 12. WRITE / release safety

Any WRITE requires current live verification, owner resolution, relevant schema/code verification, parallel-writer scan, and an isolated scope.

Keep states distinct:

`DOCUMENTED ≠ IMPLEMENTED ≠ COMMITTED ≠ BRANCH-ONLY ≠ MERGED ≠ DEPLOYED ≠ LIVE ≠ VERIFIED`

Do not merge/deploy/push `main` merely because work is implemented. Release only after explicit ZURIEL authorization (such as `תעלה`) under §0.4 and active `deploy_on_request` for the exact action or a verified step of the approved release package, and re-run release gates immediately before the action.

## 13. Specialist escalation

When Claude is the specialist/challenger, default to READ_ONLY. A specialist report is evidence, not truth; the primary owner must reconcile it live.

When Claude is primary, delegate to a specialist when it gives a material benefit (the result can materially change architecture, safety, release, or confidence). Avoid redundant audits.

**Owner authorization (ZURIEL, 5.12.2026; journal `a753f9e9-ebd9-477e-a03a-bcb042a7f0d0`).** The earlier blanket prohibition on additional agents is cancelled. Claude is the default execution agent and the single release manager while the appointment (`cb627aa1-8ecc-4ad1-b5e8-6bd856865b7d`) is valid; GPT supervises and advises; Codex is not required by default, and an existing Codex ownership does not lapse through disuse (age, silence and subscription are not proof of abandonment). Uniform wording for AGENTS.md, CLAUDE.md, Prompt Master and the v21 draft:

> מנהל ביצוע אחד מול ZURIEL. כאשר ZURIEL הסמיך מנהל ראשי לעבוד עם מומחים וסשנים קיימים, הוא רשאי לחלק בדיקות ועבודה בלתי חופפת למומחים לפי תועלת מהותית, במסגרת ההרשאות הקיימות, ללא אישור נפרד לכל משימת משנה. קרא את היומן ואת תוצרי הבעלים הקיימים לפני הפעלה. ברירת מחדל למומחה היא READ_ONLY; כתיבה רק לאחר הכרזה והכרעת חפיפות. המנהל הראשי מכריע בחלוקת עבודה, בסדרי עדיפויות ובהעברת בעלות בין הסשנים שבניהולו, בלי אישור בעל האתר לכל תיאום, ובלבד שיש ראיה לחלוקה, העבודה נשמרת (ענף וראש מדויקים), ההעברה מתועדת ביומן ואין כתיבה מקבילה אחריה; כשהבעלות או הזהות אינן ניתנות לאימות לא נוטלים בעלות בכוח אלא ממשיכים בתחומים עצמאיים, ובעלות של בעל אחר שאינו בניהולו (Codex, GPT, ZURIEL) אינה כלולה. אין להפעיל מנהל שחרור נוסף או dispatch אוטומטי. הצג לבעלים רק החלטה, חסם מהותי או צורך אמיתי במשאב נוסף. אין שינוי ל-deploy_on_request v4.

How this works in practice: prefer an existing product, continuing with the existing owner, and a READ_ONLY specialist; use a writer in an isolated scope only when needed and only after the gates (owner scan, `--declare`, isolated branch). No second writer on the same scope and no competing release manager. When a scope owner is unavailable do not wait automatically: work independently in non-overlapping scopes and propose or perform an ownership transfer only through an authorized, verified route. Coordinate directly with an existing session only if the capability is technically available and authorized; no ACK to GPT, no RESULT_WAKE, no automatic dispatch from the journal. Starting a paid service not already in use, or replacing the primary session by Claude alone, is not covered. Reports remain passive, TO=ZURIEL; the owner is not a routine intermediary. The approved wording above names `deploy_on_request` v4, the version active on its date; the active version is read from `public.nodes` (v7 since 14.12.2026), and every approval, security, freeze and ownership gate stays in force.

### 13.1 Session continuity — proactive recommendation

> בסיום יחידת עבודה משמעותית, הערך אם עדיף להמשיך בסשן Claude הקיים או להמליץ על חדש. אותות: דחיסת הקשר חוזרת/שכחת החלטות, חזרתיות וטעינה מחדש, מעבר משמעותי לשלב חדש או סגירת חבילה, עלות/זמן חריגים או חסם סביבתי. אותות v21 הקיימים (compaction, שתי אצוות AFTER, שש שעות, תחום חדש) הם אינדיקציות ניסוי בלבד; אין סף אוטומטי ואין החלפה לפי שעון בלבד. המלץ רק כשיש תועלת מהותית. לפני ההמלצה שמור נקודת המשך מאומתת: משימה, בעלות, ענף וראש מדויק, תוצאות, חסמים, אישורים פתוחים, עבודה לא דחופה שנשמרה כדין והודעת המשך קצרה. ציין מנוע מדויק ומאמץ רק אם ידועים וזמינים. המשתמש בוחר אם לפתוח סשן ראשי חדש. אין להעביר אישור שחרור בין סשנים ואין להפעיל חכירה/G15 שאינם פעילים.

## 14. Fresh-agent acceptance

This adapter is G1-compliant only if a fresh Claude session, without relying on prior conversation memory, can from a natural-language task:

- resolve the current owner;
- load only minimum dependencies;
- discover relevant work_log context;
- verify the proper live source;
- report stale-pointer conflicts instead of trusting them;
- avoid unrelated bulk reads;
- avoid inventing a parallel owner/system.

For a 2029 product/surface walkthrough, fresh-agent acceptance additionally requires that the agent starts from the **Foundation-maximal North Star**, not from incremental modernization of the legacy surface.

בבדיקת סשן חדש מתעדים את גרסת Claude, הגדרות הפרויקט וההוראות שנטענו בפועל, ואת הקבצים שנפתחו בעקבות הבקשה. משווים אותו תרחיש, מודל והגדרות לפני ואחרי אם מודדים טוקנים. ספירת בתים ובדיקה סטטית מתועדות בנפרד.

A prompt containing the right words is not proof; G1 closure requires an actual fresh-agent replay recorded in `work_log`/audit evidence.

## 15. Active-tree documentation discipline

עובדים לפי המקור הפעיל שאליו מנווטת מפת הבעלים. ב־docs יש גם מקורות פעילים וגם היסטוריה. תכנון מחייב רק לאחר אימוץ מפורש. ביקורות, מחקר, טיוטות, גיבויים וענפים ישנים נקראים לשאלת מקור מסוימת. שומרים ראיות ב־Git ובמסד. אין לסרוק את כל העץ בפתיחה או ליצור מאסטר, מפת בעלים או חוזה מקבילים.

## 16. Closing rule

Reconciliation before construction · Provenance before recovery · Evidence before interpretation.

Preserve history in git/DB provenance. Do not keep stale domain semantics alive inside the active adapter merely because they once lived here.
