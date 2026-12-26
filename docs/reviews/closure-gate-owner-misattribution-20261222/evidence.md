# ראיות להצעת התיקון (נשמר 22.12.2026)

בסיס: `origin/main` @`115f3a96f`. הקוד והבדיקות החדשות נמצאים ב־[fix.patch](fix.patch). ייצוא היומן עצמו לא נשמר כאן, כי הוא תוכן היומן; מפיקים אותו מחדש עם `--worklog-query`.

## תוצאות

- `node --test test/closure-gate*.test.mjs` בעותק זמני עם ה־patch: 92 עברו, 0 נכשלו.
- השוואת בעלים על 50 עבודות פתוחות (לפני צמצום אחרון של המשפטים המיוצאים, ולא הורצה שוב):

```
items 50 same 47 changed 3
#1706 :: GPT/number-expression-design-337-s1  =>  CLAUDE/royal-integration-337-20261217 (mention)
#1701 :: GPT/royal-integration-337-20261217-ci1765  =>  GPT/royal-integration-337-20261217-ci1765 (mention)
#1700 :: GPT/number-expression-design-337-s1  =>  CLAUDE/POST_1687_PILOT_PREVIEW_337_20261209
```

- אימות השאילתה במסד (קריאה בלבד, אחרי הצמצום): 573 שורות, 173 עם משפטים, 853,692 תווים ב־`what_we_did`, מהם 674,651 משפטים.

## סקריפט ההשוואה

להרצה חוזרת: `fix` מצביע על עותק עם ה־patch, `rows` על ייצוא טרי בשאילתה המתוקנת, ו־`items` על `.git/closure-gate/board.json`.

```js
import { readFileSync } from "node:fs";
const now = await import(CURRENT_GATE), fix = await import(PATCHED_GATE);
const rows = fix.readWorklog(EXPORT_FILE).rows;
const items = JSON.parse(readFileSync(".git/closure-gate/board.json", "utf8")).items;
const show = o => o ? `${o.actor}/${o.taskKey}${o.claim ? "" : " (mention)"}` : "—";
let same = 0; const changed = [];
for (const it of items) {
  const a = show(now.ownerRecord(it, rows)), b = show(fix.ownerRecord(it, rows));
  if (a === b) same++; else changed.push(`${it.label || it.branch} :: ${a}  =>  ${b}`);
}
console.log("items", items.length, "same", same, "changed", changed.length);
console.log(changed.join("\n"));
```
