// A presentation projection only. An action points at an existing preview handler, never a feature flag.
// The name, the sentence and the open / closed state of a room come from its registration (hallRegistrations2029.js). What a room holds is written here,
// also for a room that is still being built and is shown nowhere in the Hall: `parts` is what can be done in it, `extra` is what is planned for later, and
// `hint` is the few words under a small sign of it.
// Five families, in the order of the Hall (ZURIEL 25.12.2026): the royal calculators (`royal`), with the two that work on every word under a crown (`crown`);
// the research laboratories (`lab`), which look for a connection and do not only calculate; the gates of the sources; the personal space; and, in a quieter
// place of their own, the experimental methods of Ahavat Torah (`trial`), never among the royal ones. A tool that is still being built stands in its family too.
import {families} from './plan.js'
import capabilities from './capabilities.json'
import {HALL_ROOMS} from '../../../data/hallRegistrations2029.js'
function room(id,icon,parts,action='',cta='',extra=[],more={}){
 return {id,title:HALL_ROOMS[id].title,summary:HALL_ROOMS[id].line,badge:HALL_ROOMS[id].badge,icon,parts,action,cta,extra,note:'',...more}
}
const inquiries=['הצלבה נסתרת','הצלבת מבנים','מפגש בין שיטות','הצלבה מתגלגלת','מעגלים סגורים','הצלבת מקורות','בדיקת נדירות']
export const wings=[
 {id:'calc',title:'המחשבונים המלכותיים',icon:'calculator',royal:true,items:[
 room('calculator','calculator',['הערך של כל מילה ומשפט, בכל השיטות יחד','פירוט החישוב, אות אחר אות','ביטויים עם אותו ערך, והשוואה בין ביטויים','ממשיכים מכאן לדף המספר, לשמירה ולשיתוף'],'','',[],{crown:true,hint:'כל השיטות, לכל מילה'}),
 room('gematria','letters',['כל שיטות הגימטריה לביטוי אחד','מילוי, מילוי דמילוי ונוסחי מילוי','ריבועים, משולשים, מסתתר והמרות','חתכים: כל הביטוי, פנים, קצוות או בחירה חופשית','השוואה בין ביטויים וחיפוש לפי ערך'],'letters','פתיחת מעבדת האותיות',['המשך אימות נוסחי מקור','בדיקת שיטת אטב״ח'],{hint:'מילוי, פנים וקצוות'}),
 room('gatam','layers',['משולשים וריבועים','מגיני דוד ומעגלים','קוביות, פאות ומבנים מקוננים','חתכים, פירוק והרכבה','בונה מבנים אישיים'],'space','פתיחת גת״ם',['סריקת מבנים מורכבים בכל המאגר','בדיקת מבני כדור, פירמידה וספירלה','פסוקי שם וסריקה בגבולות הקורא'],{crown:true,hint:'משולש, ריבוע ומגן דוד'}),
 room('math','number',['פירוק לגורמים ומחלקים','משפחות ותכונות של המספר','פאי, פיבונאצ׳י ולוקאס','יחסים בין מספרים'],'math','פתיחת חקר המספר',['בונה פעולות מספריות','סריקת דפוסים','גן האותיות, מכרה המספרים ומפעל הצירופים'],
  {hint:'גורמים, משפחות ויחסים'}),
 ]},
 {id:'labs',title:'מעבדות המחקר',icon:'research',lab:true,items:[
 room('methods','discovery',['כותבים מילה, ביטוי, פרק או מספר','עוברים עם אותו נושא בין האותיות, הגת״ם, ההצלבות, המתמטיקה והתנ״ך','נכנסים כמסע תלת־ממדי או בדרך הרגילה, ומחליפים באמצע','מנסים על הנושא גם את 16 השיטות הניסיוניות מאהבת תורה, וכל תוצאה עוברת שבעה שלבי אימות','רואים גם מה לא נמצא'],'methods','להתחיל לחקור'),
 room('cross','graph',['בדיקה ב־12 שיטות','ביטויים ששווים ביותר משיטה אחת','מעבר מכל ביטוי שנמצא אל החישוב שלו'],'cross','פתיחת ההצלבות',['מטריצה רב־ממדית','עץ ראיות וביקורת','קשרים מתפתחים והחקירות האוטומטיות'],
  {hint:'ביטויים עם אותו ערך',note:'ההשוואה נעשית מול 1,265 ביטויים, ושוויון לבדו אינו מוכיח קשר.'}),
 room('cipher','els',['הצופן התנ״כי: חיפוש מילה או כמה מילים יחד','המטריצה, הדילוג והמקום בפסוק','ממצא מוכן לעיון: מגלתאסתר, דילוג 424'],'cipher','לממצא המוכן',['סימון רצף וחתכים','השוואת מטריצות ומתכונים','פענוח מונחה ובדיקת נדירות'],{hint:'דילוגי אותיות'}),
 room('mirrors','world',['עברית ואנגלית','גשרי שפה ותעתיק','מראה, כיוון והמרה','מנסרת שפות','פירוק והרכבת מילים','שבילי שפה']),
 room('builder','settings',['הרכבת פעולות וענפים','ספריית השיטות שלי וגרסאות','מחשבון מחקר אישי','השוואה רב־ממדית','גילויים באוסף פרטי','הצעת שיטה לבדיקת אדם','מתכון מתוכנן לדוגמה: מילוי דמילוי ← אות אחרונה בכל ענף ← מילוי']),
 room('automatic','graph',inquiries,'','',['לפני הרצה תידרש בחירה מפורשת של תנאי, מקורות, גבולות ועלות']),
 room('intelligence','discovery',['Claude מהיר','Claude עומק','השוואת Gemini','ניתוח בחירה וניסויים','הצעת כיווני מחקר'],'intel','מפת היכולות'),
 room('raziel','privacy',['הסבר והדרכה','המשך מסע','ליווי קולי לפי הרשאה']),
 ]},
 {id:'sources',title:'שערי המקורות',icon:'books',items:[
 room('tanakh','books',['כותבים מילה, ו־929 חלונות הארמון נדלקים לפי הפרקים שלה','מוסיפים שיטה מאהבת תורה ורואים איפה הן נפגשות','פותחים פרק לפסוקים, למילים ולאותיות, וממשיכים לגימטריה ולגת״ם','בחירת טווח פסוקים וחיפוש לפי ערך'],'tanakh','פתיחת הארמון'),
 room('yetzirah','layers',['רל״א שערים','י״ב מבנים','נוסח הגר״א והגוף המשולב','ארבעה קולות בעמ׳ 53'],'yetzirah','פתיחת גלגל השערים',['תעתיק מלא של הלוחות והפירושים']),
 room('ahavat','study',['השער, הפרקים והעמודים הסרוקים','אותיות התורה לפי פרשה','1,820 פעמים השם','מוזיאון של שיטות, ממצאים ומסעות']),
 room('zvi','shapes',['עשרימון הכתר','מבני אותיות ופאות','המשך מהמודל אל החישוב בגת״ם'],'zvi','בחירת מודל'),
 room('families','posts',['שמונה ספרי מקור על מדף אחד','מה כל ספר נותן, ומה כבר נבדק','חיפוש בתוך הספרים'],'','',families.map(x=>x[0])),
 ]},
 {id:'personal',title:'המרחב האישי',icon:'personal',personal:true,items:[
 room('me','personal',['המחקרים והפריטים ששמרתם','הצפנים ששמרתם ויצרתם','הפנקס הפרטי, הדף שלי והעדכונים'],'journey','פתיחת האזור האישי',[],{note:'נכנסים עם חשבון. חלק מהכרטיסים שם עדיין סגורים, וליד כל אחד כתוב מה חסר.'}),
 room('journeys','journey',['כל התחנות של החקירה הנוכחית','חזרה לביטוי, לשיטה ולמקום בעמוד'],'','',['מסעות גילוי אמנותיים ומסעות מונחים','שנים לבריאה, חוקרים, חדשות ואירועים','המשך מסע בין מכשירים'],{note:'המסלול זמני, ואינו נשמר בחשבון.'}),
 room('atlas','map',['עוגן, ממצא ומקור','שאלה חופשית ופענוח ראשון','מחקר מונחה','עץ אחד · שכבות, זמן ומרחב','חדר חי ואולפן']),
 room('treasury','journal',['מחקר שמור והצמדה','פנקס ואוספים','דיון בקהילה','הוספת רמז לעץ ובדיקת ראיות']),
 room('library','books',['מקורות שמורים','הערות וסימניות','חיפוש באוסף מורשה']),
 room('life','garden',['מסע השם','אדם וקשרי משפחה','ניתוח ציר אירועים']),
 room('return','world',['העולם','דף המספר והחלונית','מחשבון גימטריה','כאן','בית המדרש','קהילה','ספרים וצופן'],'site','מפת האתר',capabilities)
 ]},
 {id:'trials',title:'שיטות ניסיוניות מאהבת תורה',icon:'study',trial:true,items:[
 room('trials','study',['12 שיטות לחיפוש ולמחקר בתורה, ו־4 לחישוב על המספרים שיצאו ממנה','בוחרים שיטה, נותנים לה נושא, ורואים מה יוצא ומה היה יוצא סתם כך','משלבים כמה שיטות על אותו נושא','רואים מאיזה עמוד בספר השיטה הגיעה'],'','',[],{note:'כל שיטה כאן היא מועמדת לבדיקה, ואינה כלל של האתר.'}),
 ]}
]
export const allRooms=wings.flatMap(w=>w.items)
export const matchRooms=(q,clean)=>allRooms.filter(r=>clean([r.title,r.summary,...r.parts].join(' ')).includes(clean(q)))
