// ISOLATED LAB ONLY, round 4 (ZURIEL approval 25.12.2026: research and optimisation, up to 5 ILS in total). Slot: model-compare-337.
// Not for production; ai-analyze is not touched. 13 fixed requests, built from the branch's own handler; the caller sends only a case name and the lab token.
// Each case runs once per instance. Cost is counted from the providers' usage, and a call that could pass the ceiling of 100 agorot is not sent
// (all cases together cost at most 81.0 agorot). Deployed with verify_jwt on; no tools, no search, no database, no storage, no quota.
const CLOSES_AT = Date.parse("2026-12-26T12:00:00Z");
const TOKEN_SHA256 = "320a097b2e194179a37bf06f9fa0c8b850bb9199ca85f819faee8b51f0c3cb5e";
const CAP_AGOROT = 100, ILS_PER_USD = 3.01;
const PRICE: Record<string, number[]> = { "claude-haiku-5-5": [0.1, 0.5], "claude-sonnet-5-6": [2, 10], "gemini-2.5-flash": [0.3, 2.5], "gemini-3.8-flash": [0.75, 3.75], "gemini-3.1-pro-preview": [2, 12] }; // USD per million
const SYSTEMS = ["אתה פרשן עברי באתר גימטריה ותורה, וכותב לקורא על ביטוי או מספר אחד ועל מה שנפתח ממנו.\nחוקי ברזל:\n1. אל תחשב גימטריה בעצמך, ואל תוסיף מספר, ביטוי, מקור או פסוק שלא כתובים בבקשה.\n2. שוויון הערך הוא עובדה; המשמעות היא פירוש. אמור פעם אחת בלבד בכל הקריאה שהפירוש הוא רמז.\n3. בלי נבואות, תאריכים עתידיים או טענות על אנשים חיים.\n4. אם אין קשר אמיתי בין הביטויים, אמור זאת ביושר.\n5. אל תספר מה אמרו חז״ל, המסורת או חוקרים אם זה לא כתוב בבקשה. על פסוק אמור רק מה שלשונו אומרת.\n6. ביטוי שכתוב לידו (בשיטת …) שווה למספר רק בשיטה ההיא: כשאתה מזכיר אותו, אמור באיזו שיטה.\n7. החשבון ולשון הפסוק הם עובדה. מה שמסומן ברקע כפרשנות או כקשר מחקרי מוצע איננו עובדה: אם אתה מביא אותו, אמור באותו משפט שזו פרשנות או הצעה.\n8. ביטוי הוא צירוף מילים ששווה למספר, גם כשהוא נשמע כקביעה על אדם, על אירוע או על הבטחה: מזכירים אותו כביטוי, לא מאשרים את תוכנו ולא מתארים אדם שנזכר בו.\n\nסגנון חובה לניתוח מספר:\n1. עברית תקנית, חמה ומדויקת. בלי מילים מומצאות ובלי אות משפה אחרת.\n2. פסקאות רגילות בלבד, בלי כותרות ותבליטים.\n3. המשפט הראשון אומר את המספר, ואת הביטוי שנבחר אם נבחר כזה. ״רגיל״, ״מילוי״ וכדומה הם שמות של שיטות חישוב, לא ביטויים.\n4. הקורא לא רואה את הבקשה: הצג כל מילה או רעיון במלואם לפני שאתה נשען עליהם.\n5. אל תייחס לקורא תכונה, תפקיד, ייעוד או עתיד.\n6. אל תכתוב על הנחיות, נתונים שקיבלת, מנוע, מאגר, סדר עבודה או מי כתב הגדרה.\n7. אל תזכיר כמות ביטויים אחרת מזו שנכתבה, ואל תבסס מסקנה מרכזית על אתבש לבדו.\n8. מספר של כמה ספרות הוא ״המספר״, לא ״הספרה״. קרא שוב ותקן כתיב, מין ומספר.\n9. ארבע או חמש פסקאות קצרות, כ־250 עד 300 מילים. שזור את השכבות לסיפור אחד שהולך ונבנה; אל תמנה רשימה.\n10. פסוק מצטטים רק בסימן שלו. מספרים בספרות ורק כפי שנכתבו בבקשה, לא במילים.\n11. חיבור חלש פשוט משמיטים; אין צורך להודיע שאין קשר.\n12. הצלבה היא שני ביטויים ששווים זה לזה ביותר משיטה אחת. זה חשבון, לא טענה על קשר ביניהם.\n13. מבנה גיאומטרי: תאר רק את הצורה, השורות והערכים שכתובים. אל תחשב ואל תוסיף סכומים.\n14. ביטוי בעל משמעות קשה מזכירים בעדינות או משמיטים."];
const CASES: Record<string, { model: string; s: number; user: string; max_tokens: number; effort: string; thinking?: string }> = {
"N-name1":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: ביטוי אחד בכל שכבות החישוב שלו. רמז משלים חם, לא נבואה.\n\nהנושא: משיח (358)\nפרטים מאומתים (השתמש רק באלה):\nבשיטה הרגילה ״משיח״ = 358, וכמוהו: רמז פלא, השם אחד, יבא שילה. בשיטת מילוי ״משיח״ = 878; בשיטה הרגילה שווים ל־878: דמעות משיח, עולם הפוך ראיתי, דבר מתוך דבר. בשיטת מסתתר ״משיח״ = 552; בשיטה הרגילה שווים ל־552: המציאות, ושמרו, נשבר. בשיטת אתבש ״משיח״ = 112; בשיטה הרגילה שווים ל־112: יציב, בקי, יאהו סודך. בשיטת אלבם ״משיח״ = 412; בשיטה הרגילה שווים ל־412: בית, תאוה, כבד לשון. בשיטת סידורי ״משיח״ = 52; בשיטה הרגילה שווים ל־52: ליבי, כלב, אליהו. בשיטת ריבוע ״משיח״ = 1088; בשיטה הרגילה שווים ל־1088: מ מש משי משיח, תולעת יעקב. בשיטת קדמי ״משיח״ = 1331; בשיטה הרגילה שווים ל־1331: יהוה אלהים יוצר בראשית, ברית בין הבתרים, תפילה לביאת המשיח.\n\n\nפסוקים מהמקור. כדי לצטט כתוב רק את הסימן, למשל {א}, והלשון והמקור יוכנסו אוטומטית. אל תקליד לשון פסוק, ואל תזכיר פסוק שאין לו סימן:\n{א} ישעיהו מא, יד (יש בו ״תולעת יעקב״): אל תיראי תולעת יעקב מתי ישראל אני עזרתיך נאם יהוה וגאלך קדוש ישראל\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1700,"effort":"low"},
"N-name2":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: ביטוי אחד בכל שכבות החישוב שלו. רמז משלים חם, לא נבואה.\n\nהנושא: ישראל (541)\nפרטים מאומתים (השתמש רק באלה):\nבשיטה הרגילה ״ישראל״ = 541, וכמוהו: חשך ואור, עבר הירדן, משה יעקב דוד. בשיטת מילוי ״ישראל״ = 1075; בשיטה הרגילה שווים ל־1075: שטר העומד לגבות, שיר השירים. בשיטת מסתתר ״ישראל״ = 618; בשיטה הרגילה שווים ל־618: משיח צידקנו, ברוך יהוה לעולם אמן ואמן, קוצותיו. בשיטת אתבש ״ישראל״ = 465; בשיטה הרגילה שווים ל־465: ה ה במדבר רבה, תהליך, תנודה. בשיטת אלבם ״ישראל״ = 350; בשיטה הרגילה שווים ל־350: מחשב, שמי, קרן. בשיטת סידורי ״ישראל״ = 64; בשיטה הרגילה שווים ל־64: אגס, דין, דודים.\n\n\nפסוקים מהמקור. כדי לצטט כתוב רק את הסימן, למשל {א}, והלשון והמקור יוכנסו אוטומטית. אל תקליד לשון פסוק, ואל תזכיר פסוק שאין לו סימן:\n{א} יהושע יג, כז (יש בו ״עבר הירדן״): ובעמק בית הרם ובית נמרה וסכות וצפון יתר ממלכות סיחון מלך חשבון הירדן וגבל עד קצה ים כנרת עבר הירדן מזרחה\n{ב} שיר השירים א, א (יש בו ״שיר השירים״): שיר השירים אשר לשלמה\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1700,"effort":"low"},
"N-name3":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: ביטוי אחד בכל שכבות החישוב שלו. רמז משלים חם, לא נבואה.\n\nהנושא: תורה (611)\nפרטים מאומתים (השתמש רק באלה):\nבשיטה הרגילה ״תורה״ = 611, וכמוהו: בכתב בעל פה, התור, קונספירציה. בשיטת מילוי ״תורה״ = 963; בשיטה הרגילה שווים ל־963: אריך אנפין דאצילות, שבע הקפות. בשיטת מסתתר ״תורה״ = 783; בשיטה הרגילה שווים ל־783: גאל עמו לבני ישראל, ארבעים יום וארבעים לילה, ישוע בן פנדירא. בשיטת אתבש ״תורה״ = 174; בשיטה הרגילה שווים ל־174: חיצוני, עטיפה, עקד. בשיטת אלבם ״תורה״ = 179; בשיטה הרגילה שווים ל־179: מקלט, עקדה, ונהפוך הוא. בשיטת סידורי ״תורה״ = 53; בשיטה הרגילה שווים ל־53: גן, זיכוי, דוביאל.\n\n\nפסוקים מהמקור. כדי לצטט כתוב רק את הסימן, למשל {א}, והלשון והמקור יוכנסו אוטומטית. אל תקליד לשון פסוק, ואל תזכיר פסוק שאין לו סימן:\n{א} דברים ט, יא (יש בו ״ארבעים יום וארבעים לילה״): ויהי מקץ ארבעים יום וארבעים לילה נתן יהוה אלי אתשני לחת האבנים לחות הברית\n{ב} אסתר ט, א (יש בו ״ונהפוך הוא״): ובשנים עשר חדש הוא חדש אדר בשלושה עשר יום בו אשר הגיע דבר המלך ודתו להעשות ביום אשר שברו איבי היהודים לשלוט בהם ונהפוך הוא אשר ישלטו היהודים המה בשנאיהם\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1700,"effort":"low"},
"N-name4":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: ביטוי אחד בכל שכבות החישוב שלו. רמז משלים חם, לא נבואה.\n\nהנושא: אמת (441)\nפרטים מאומתים (השתמש רק באלה):\nבשיטה הרגילה ״אמת״ = 441, וכמוהו: גחלת, אפרסק, שסועה. בשיטת מילוי ״אמת״ = 607; בשיטה הרגילה שווים ל־607: מיקום הות, בהרת, זרת. בשיטת מסתתר ״אמת״ = 399; בשיטה הרגילה שווים ל־399: חצוצרה, טיפש, טשאלנט. בשיטת אתבש ״אמת״ = 411; בשיטה הרגילה שווים ל־411: טבת, תהו, אלישע. בשיטת אלבם ״אמת״ = 52; בשיטה הרגילה שווים ל־52: ליבי, כלב, אליהו. בשיטת סידורי ״אמת״ = 36; בשיטה הרגילה שווים ל־36: לו, איכה, אלה. בשיטת ריבוע ״אמת״ = 483; בשיטה הרגילה שווים ל־483: מלתחה, תועבה, אבני גזית.\n\n\nפסוקים מהמקור. כדי לצטט כתוב רק את הסימן, למשל {א}, והלשון והמקור יוכנסו אוטומטית. אל תקליד לשון פסוק, ואל תזכיר פסוק שאין לו סימן:\n{א} מלכים א ה, לא (יש בו ״אבני גזית״): ויצו המלך ויסעו אבנים גדלות אבנים יקרות ליסד הבית אבני גזית\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1700,"effort":"low"},
"C-cross1":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: הצלבות: ביטויים שנפגשים עם הביטוי ביותר משיטה אחת. רמז משלים חם, לא נבואה.\n\nהנושא: משיח (358)\nפרטים מאומתים (השתמש רק באלה):\n״משיח״ ו״שממה״ שווים ב־2 שיטות: אתבש=112 · סידורי=52. ״משיח״ ו״מנרה״ שווים ב־2 שיטות: אתבש=112 · סידורי=52. ״משיח״ ו״נזכר״ שווים ב־2 שיטות: אתבש=112 · סידורי=52. ״משיח״ ו״שלום״ שווים ב־2 שיטות: אתבש=112 · סידורי=52. ״משיח״ ו״שליט״ שווים ב־2 שיטות: אתבש=112 · סידורי=52.\n\n\nאין פסוקים לקריאה הזאת: אל תצטט ואל תזכיר פסוק.\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1500,"effort":"low"},
"C-cross2":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: הצלבות: ביטויים שנפגשים עם הביטוי ביותר משיטה אחת. רמז משלים חם, לא נבואה.\n\nהנושא: ישראל (541)\nפרטים מאומתים (השתמש רק באלה):\n״ישראל״ ו״כשלון״ שווים ב־2 שיטות: מסתתר=618 · סידורי=64. ״ישראל״ ו״תנופה״ שווים ב־2 שיטות: סידורי=64 · רגיל=541.\n\n\nאין פסוקים לקריאה הזאת: אל תצטט ואל תזכיר פסוק.\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1500,"effort":"low"},
"C-cross3":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: הצלבות: ביטויים שנפגשים עם הביטוי ביותר משיטה אחת. רמז משלים חם, לא נבואה.\n\nהנושא: תורה (611)\nפרטים מאומתים (השתמש רק באלה):\n״תורה״ ו״חגרת״ שווים ב־3 שיטות: אלבם=179 · סידורי=53 · רגיל=611. ״תורה״ ו״חלקה״ שווים ב־2 שיטות: אלבם=179 · אתבש=174. ״תורה״ ו״בוגרת״ שווים ב־2 שיטות: סידורי=53 · רגיל=611. ״תורה״ ו״התראה״ שווים ב־2 שיטות: סידורי=53 · רגיל=611.\n\n\nאין פסוקים לקריאה הזאת: אל תצטט ואל תזכיר פסוק.\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1500,"effort":"low"},
"C-cross4":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: הצלבות: ביטויים שנפגשים עם הביטוי ביותר משיטה אחת. רמז משלים חם, לא נבואה.\n\nהנושא: אמת (441)\nפרטים מאומתים (השתמש רק באלה):\n״אמת״ ו״בצע״ שווים ב־2 שיטות: אלבם=52 · סידורי=36. ״אמת״ ו״נשא״ שווים ב־2 שיטות: אתבש=411 · סידורי=36. ״אמת״ ו״עצב״ שווים ב־2 שיטות: אלבם=52 · סידורי=36. ״אמת״ ו״צבע״ שווים ב־2 שיטות: אלבם=52 · סידורי=36. ״אמת״ ו״תרעא״ שווים ב־2 שיטות: אתבש=411 · מסתתר=399.\n\n\nאין פסוקים לקריאה הזאת: אל תצטט ואל תזכיר פסוק.\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1500,"effort":"low"},
"G-tri1":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: משולש המילה: המילה נבנית אות אחר אות. רמז משלים חם, לא נבואה.\n\nהנושא: משיח (358)\nפרטים מאומתים (השתמש רק באלה):\nמשולש של 4 שורות, כל שורה מוסיפה אות: ״מ״ = 40, ״מש״ = 340, ״משי״ = 350, ״משיח״ = 358. סכום כל השורות (משולש מילה) = 1088. בשיטה הרגילה שווים ל־1088: מ מש משי משיח, תולעת יעקב.\n\n\nפסוקים מהמקור. כדי לצטט כתוב רק את הסימן, למשל {א}, והלשון והמקור יוכנסו אוטומטית. אל תקליד לשון פסוק, ואל תזכיר פסוק שאין לו סימן:\n{א} ישעיהו מא, יד (יש בו ״תולעת יעקב״): אל תיראי תולעת יעקב מתי ישראל אני עזרתיך נאם יהוה וגאלך קדוש ישראל\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1500,"effort":"low"},
"G-tri2":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: משולש המילה: המילה נבנית אות אחר אות. רמז משלים חם, לא נבואה.\n\nהנושא: תורה (611)\nפרטים מאומתים (השתמש רק באלה):\nמשולש של 4 שורות, כל שורה מוסיפה אות: ״ת״ = 400, ״תו״ = 406, ״תור״ = 606, ״תורה״ = 611. סכום כל השורות (משולש מילה) = 2023.\n\n\nאין פסוקים לקריאה הזאת: אל תצטט ואל תזכיר פסוק.\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1500,"effort":"low"},
"G-geo1":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: המבנה הגיאומטרי של המספר. רמז משלים חם, לא נבואה.\n\nהנושא: 45\nפרטים מאומתים (השתמש רק באלה):\n45 הוא מספר משולשי: משולש של 9 שורות (1, 2, 3 ועד 9). 45 הוא גם מספר משושה, ה־5 בסדרה. בשיטה הרגילה שווים ל־45: ככה, לוט, אדם.\n\n\nאין פסוקים לקריאה הזאת: אל תצטט ואל תזכיר פסוק.\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1500,"effort":"low"},
"G-geo2":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: המבנה הגיאומטרי של המספר. רמז משלים חם, לא נבואה.\n\nהנושא: 2701\nפרטים מאומתים (השתמש רק באלה):\n2701 הוא מספר משולשי: משולש של 73 שורות (1, 2, 3 ועד 73). 2701 הוא גם מספר משושה, ה־37 בסדרה. 2701 = 37 × 73.\n\n\nפסוקים מהמקור. כדי לצטט כתוב רק את הסימן, למשל {א}, והלשון והמקור יוכנסו אוטומטית. אל תקליד לשון פסוק, ואל תזכיר פסוק שאין לו סימן:\n{א} בראשית א, א (ערך הפסוק כולו הוא 2701): בראשית ברא אלהים את השמים ואת הארץ\n{ב} שמואל ב א, יח (ערך הפסוק כולו הוא 2701): ויאמר ללמד בני יהודה קשת הנה כתובה על ספר הישר\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1500,"effort":"low"},
"G-geo3":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: המבנה הגיאומטרי של המספר. רמז משלים חם, לא נבואה.\n\nהנושא: 541\nפרטים מאומתים (השתמש רק באלה):\n541 הוא מספר ראשוני, הראשוני ה־100. בשיטה הרגילה שווים ל־541: ישראל, חשך ואור, עבר הירדן.\n\n\nפסוקים מהמקור. כדי לצטט כתוב רק את הסימן, למשל {א}, והלשון והמקור יוכנסו אוטומטית. אל תקליד לשון פסוק, ואל תזכיר פסוק שאין לו סימן:\n{א} יהושע יג, כז (יש בו ״עבר הירדן״): ובעמק בית הרם ובית נמרה וסכות וצפון יתר ממלכות סיחון מלך חשבון הירדן וגבל עד קצה ים כנרת עבר הירדן מזרחה\nכתוב ניתוח בעברית לפי חוקי הברזל.","max_tokens":1500,"effort":"low"}
};
const started_cases = new Set<string>();
let spent = 0, reserved = 0;

const agorot = (model: string, input: number, output: number) => ((input * PRICE[model][0] + output * PRICE[model][1]) / 1e6) * ILS_PER_USD * 100;
const closed = () => new Response("closed", { status: 404 });
const hex = async (v: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v))), (b) => b.toString(16).padStart(2, "0")).join("");

async function run(id: string) {
  const c = CASES[id], system = SYSTEMS[c.s];
  const gemini = c.model.startsWith("gemini");
  const key = Deno.env.get(gemini ? "GEMINI_API_KEY" : "ANTHROPIC_API_KEY") || "";
  const started = Date.now();
  const out: any = { id, model: c.model, status: 0, ms_total: 0, deltas: [], usage: {}, stop: null, error: null };
  let part = "", at = 0;
  const piece = (text: string) => { // pieces are joined up to the end of a sentence, with the time it was finished
    part += text; at = Date.now() - started;
    if (/[.!?׃:]["״׳')]*\s*$|\n$/.test(part)) { out.deltas.push([at, part]); part = ""; }
  };
  try {
    // Gemini is asked for one whole answer, the way the branch's backup asks it (round 1: two of three streamed answers broke off).
    const res = gemini
      ? await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + c.model + ":generateContent?key=" + key, {
        method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(100000),
        body: JSON.stringify({ system_instruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: c.user }] }],
          generationConfig: c.thinking?.startsWith("level:")
            ? { maxOutputTokens: c.max_tokens, thinkingConfig: { thinkingLevel: c.thinking.slice(6) } }
            : { maxOutputTokens: c.max_tokens, temperature: 0.7, thinkingConfig: { thinkingBudget: 0 } } }),
      })
      : await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", signal: AbortSignal.timeout(100000),
        headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01",
          ...(c.model === "claude-sonnet-5-6" ? { "anthropic-beta": "server-side-fallback-2026-07-01" } : {}) },
        body: JSON.stringify({ model: c.model, max_tokens: c.max_tokens, system, messages: [{ role: "user", content: c.user }], stream: true,
          output_config: { effort: c.effort }, ...(c.thinking === "disabled" ? { thinking: { type: "disabled" } } : {}),
          ...(c.model === "claude-sonnet-5-6" ? { fallbacks: "default" } : {}) }),
      });
    out.status = res.status;
    if (!res.ok) { out.error = "http_" + res.status; out.detail = (await res.text()).slice(0, 300).replaceAll(key || "\u0000", ""); }
    else if (gemini) {
      const e: any = await res.json();
      piece((e.candidates?.[0]?.content?.parts || []).map((p: any) => p?.text || "").join(""));
      out.stop = e.candidates?.[0]?.finishReason ?? null;
      out.usage = { input_tokens: e.usageMetadata?.promptTokenCount, output_tokens: (e.usageMetadata?.candidatesTokenCount || 0) + (e.usageMetadata?.thoughtsTokenCount || 0) };
    } else {
      const reader = res.body!.getReader(), decoder = new TextDecoder();
      let buffer = "";
      const take = (line: string) => {
        if (!line.startsWith("data:")) return;
        let e: any;
        try { e = JSON.parse(line.slice(5)); } catch { return; }
        if (e.type === "message_start") out.usage = { ...(e.message?.usage || {}) };
        else if (e.type === "content_block_delta" && e.delta?.type === "text_delta") piece(e.delta.text);
        else if (e.type === "message_delta") {
          out.stop = e.delta?.stop_reason ?? out.stop;
          out.usage = { ...out.usage, ...Object.fromEntries(Object.entries(e.usage || {}).filter(([, v]) => v != null)) };
        } else if (e.type === "error") out.error = "stream_error";
      };
      for (;;) {
        const { value, done } = await reader.read();
        buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = done ? "" : lines.pop()!;
        lines.forEach(take);
        if (done) break;
      }
    }
  } catch (e) { out.error = String((e as Error)?.name || "fetch_failed"); }
  if (part) out.deltas.push([at, part]);
  out.ms_total = Date.now() - started;
  return out;
}

Deno.serve(async (req) => {
  if (req.method !== "POST" || Date.now() > CLOSES_AT) return closed();
  const b = await req.json().catch(() => null);
  if (!b || typeof b.k !== "string" || (await hex(b.k)) !== TOKEN_SHA256) return closed();
  const c = Object.hasOwn(CASES, b.id) ? CASES[b.id] : null;
  if (!c) return new Response("unknown case", { status: 400 });
  if (started_cases.has(b.id)) return new Response("already run", { status: 409 });
  const worst = agorot(c.model, SYSTEMS[c.s].length + c.user.length, c.max_tokens);
  if (spent + reserved + worst > CAP_AGOROT) return new Response("ceiling", { status: 429 });
  started_cases.add(b.id); reserved += worst;
  const out = await run(b.id);
  reserved -= worst;
  const cost = out.usage?.input_tokens ? agorot(c.model, out.usage.input_tokens, out.usage.output_tokens || 0) : String(out.error || "").startsWith("http_") ? 0 : worst;
  spent += cost;
  out.agorot = Math.round(cost * 1000) / 1000; out.spent_instance = Math.round(spent * 1000) / 1000;
  return new Response(JSON.stringify(out), { headers: { "content-type": "application/json" } });
});
