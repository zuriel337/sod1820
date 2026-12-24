// Second, blind reading of the 1905 print (pp.35–42, hebrewbooks:5635), 23 December 2026. Two readers saw only the scan and a list of
// cells: no Torah count, no sum and no earlier reading. 60 control cells were mixed in; both readers returned all 60 unchanged.
// Additive: the first readings in ahavatTorahLetters2029.js and ahavatTorahParashaCounts2029.js stay as they are. This file only names what
// changed, beside the printed numeral, so a reader can compare both. It is a reading of the book, not a corpus count and not a finding.
// [form, parasha, first reading, second reading, printed numeral, confidence, alternative]
export const AHAVAT_SECOND_LETTER_CELLS = Object.freeze([
  ["א","יתרו",346,366,"שס״ו","high"],
  ["א","ויקהל",485,465,"תס״ה","high"],
  ["ב","בהעלותך",348,368,"שס״ח","high"],
  ["ב","קרח",262,242,"רמ״ב","high"],
  ["ב","כי תבוא",343,363,"שס״ג","high"],
  ["ו","תולדות",604,605,"תר״ה","high"],
  ["ו","וישב",753,752,"תשנ״ב","high"],
  ["ו","וארא",609,619,"תרי״ט","high"],
  ["ו","ויקהל",557,547,"תקמ״ז","medium",546],
  ["ו","צו",525,505,"תק״ה","high"],
  ["ו","שמיני",454,474,"תע״ד","high"],
  ["ו","בהעלותך",722,742,"תשמ״ב","high"],
  ["ו","בלק",566,546,"תקמ״ו","high"],
  ["ז","כי תצא",36,35,"ל״ה","high"],
  ["ז","האזינו",null,26,"כ״ו","high"],
  ["ט","אמור",26,27,"כ״ז","high"],
  ["י","ויחי",612,620,"תר״כ","high"],
  ["י","וארא",709,740,"תש״מ","high"],
  ["י","בהעלותך",703,750,"תש״נ","medium",703],
  ["י","שופטים",404,600,"ת״ר","medium",404],
  ["י","כי תבוא",640,660,"תר״ס","high"],
  ["י","האזינו",249,289,"רפ״ט","high"],
  ["ל","וארא",456,457,"תנ״ז","high"],
  ["ל","דברים",406,407,"ת״ז","high"],
  ["ם","ויצא",null,215,"רט״ו","high"],
  ["ם","וישב",null,160,"ק״ס","medium",140],
  ["ם","תצוה",null,141,"קמ״א","high"],
  ["ם","במדבר",null,273,"רע״ג","high"],
  ["ם","חקת",null,141,"קמ״א","high"],
  ["נ","ויחי",null,147,"קמ״ז","high"],
  ["נ","ויקהל",null,160,"ק״ס","low",140],
  ["נ","במדבר",null,255,"רנ״ה","high"],
  ["ס","ראה",null,49,"מ״ט","high"],
  ["ע","בהעלותך",null,325,"שכ״ה","high"],
  ["פ","כי תשא",96,97,"צ״ז","low",96],
  ["פ","ניצבים",34,35,"ל״ה","high"],
  ["ף","תזריע",null,20,"כ׳","medium",2],
  ["צ","פנחס",63,43,"מ״ג","high"],
  ["צ","מסעי",null,94,"צ״ד","high"],
  ["ק","תצוה",null,103,"ק״ג","medium",150],
  ["ק","צו",null,120,"ק״כ","medium",102],
  ["ר","וירא",519,516,"תקט״ז","high"],
  ["ר","חיי שרה",null,340,"ש״מ","medium",360],
  ["ר","בהר",null,150,"ק״נ","medium",103],
  ["ר","קרח",null,309,"ש״ט","high"],
  ["ר","דברים",440,460,"ת״ס","medium",440],
  ["שׁ","ויקהל",null,317,"שי״ז","high"],
  ["שׂ","ראה",null,77,"ע״ז","high"],
  ["ת","וישלח",null,406,"ת״ו","high"],
  ["ת","בא",null,317,"שי״ז","high"],
  ["ת","פקודי",null,410,"ת״י","high"],
  ["ת","צו",null,343,"שמ״ג","high"],
].map(Object.freeze));
// Cumulative totals inside the letter table: [form, book index, first reading, second reading, printed numeral]
export const AHAVAT_SECOND_LETTER_TOTALS = Object.freeze([["י",3,null,25898,"כ״ה אלף תתצ״ח"],["ל",1,9566,9567,"ט׳ אלף תקס״ז"],["נ",1,4583,5583,"ה׳ אלף תקפ״ג"],["צ",3,2376,2377,"ב׳ אלף שע״ז"],["ת",4,null,17950,"י״ז אלף תתק״נ"]].map(Object.freeze));
// Per-parasha tables of pp.41–42: [table, parasha, first reading, second reading, printed numeral]
export const AHAVAT_SECOND_PARASHA_CELLS = Object.freeze([["words","בראשית",1831,1931,"אלף תתקל״א"],["letters","מקץ",null,7915,"ז׳ אלף תתקט״ו"],["letters","בא",null,6149,"ו׳ אלף קמ״ט"],["letters","מצורע",null,4697,"ד׳ אלף תרצ״ז"],["letters","בהר",null,2817,"ב׳ אלף תתי״ז"],["letters","פנחס",null,7854,"ז׳ אלף תתנ״ד"]].map(Object.freeze));
export const AHAVAT_SECOND_PARASHA_TOTALS = Object.freeze([["words",1,37324,37325,"ל״ז אלף שכ״ה"],["letters",1,141596,141597,"קמ״א אלף תקצ״ז"],["letters",2,186386,186387,"קפ״ו אלף שפ״ז"]].map(Object.freeze));
