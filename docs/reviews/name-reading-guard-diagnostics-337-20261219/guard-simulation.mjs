import { nameReadingViolations, nameReadingLabels } from "../../../supabase/functions/_shared/nameReading.js";
const words = ["מתוך","מתאים","מתחבר","מתבונן","מתנה","מתמודד","מתחיל","מתאר","משקל","נגזר","נגזרת","חולשה","חולשות","מתנדב","ההתמדה","אריכות","בעתיד","כספית","מתקשר","מתוק","התמת","בנים","הבנים","מותר","ימותו","סיבות","מספר"];
for (const w of words) {
  const t = `יש בשם רמז לכוח שמגיע ${w} ומחבר בין הביטויים. מי שנושא אותו עשוי לצמוח.`;
  console.log(w.padEnd(10), JSON.stringify(nameReadingViolations(t, { allowedQuotes: [], permittedNumbers: new Set(), labels: [] })));
}
// destiny structure with various dashes
const labels = nameReadingLabels({ kind: "name_destiny" });
const mk = d => `החוט המשותף ${d} אור וחיבור.\nאופי ${d} חם ונדיב.\nייעוד ${d} הובלה בערכים.\nמסר ${d} לצמוח.`;
for (const d of ["—","–","-",":","־"]) console.log("dash", d, JSON.stringify(nameReadingViolations(mk(d), { allowedQuotes: [], permittedNumbers: new Set(), labels })));
