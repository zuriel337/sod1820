// Personal attribution in the system context that reaches a Raziel prompt.
//
// Live definitions and rules (researcher_definitions, metatron_context) label system content with the name of the
// person who recorded it ("הגדרת <name> — …", "כלל-הצגה (<name>)"), and the model repeats that as if the person
// said it to the visitor. The content is system content: it stays, in the system voice.
//
// Only attribution constructions change. The same name studied as a word ("<name> = 337") is left as it is, and so
// are the credits of sources, books and other researchers. Nothing in the database is edited.

const NAME = "(?:צוריאל|ZURIEL|Zuriel)";
const END = "(?![א-תA-Za-z])";
const START = "(?<![א-תA-Za-z])";
const DATE = "\\d{1,2}[./]\\d{1,2}[./]\\d{2,4}";
const ATTRIBUTED_NOUNS = "הגדרות|הגדרת|ההגדרה|הגדרה|פרשנות|הפרשנות|פירוש|הפירוש|תורת|שיטת|השיטה|שיטה|משנת|תפיסת|גישת|תובנת|כלל";
const OWNER_ACTIONS = "עורך|עורכת|מכתיב|מאשר|אישר|קבע|קובע|בחר|מבקש|ביקש";

const RULES = [
  // "(<name> 23.7.2026)" keeps the date; "(<name>)" goes.
  [new RegExp(`\\(\\s*${NAME}\\s*,?\\s+(${DATE})\\s*\\)`, "gu"), "($1)"],
  [new RegExp(`[ \\t]*\\(\\s*${NAME}\\s*\\)`, "gu"), ""],
  // "פירוש (<name>): …" is handled above; here the noun carries the name: "הגדרת <name>", "הגדרות-<name>".
  [new RegExp(`${START}(${ATTRIBUTED_NOUNS})([ \\t-])${NAME}${END}`, "gu"), "$1$2המערכת"],
  // "ההגדרה הנעולה של <name>". Without an attribution noun "של <name>" may speak of the name itself and stays.
  [new RegExp(`${START}((?:${ATTRIBUTED_NOUNS})(?:[ \\t]+ה[א-ת]+)?)[ \\t]+של[ \\t]+${NAME}${END}`, "gu"), "$1 של המערכת"],
  [new RegExp(`${START}(ע["״]י|על[ \\t-]ידי|מאת|לפי|בשם)([ \\t]+)${NAME}${END}`, "gu"), "$1$2המערכת"],
  [new RegExp(`${START}מ-?${NAME}(?=[ \\t]*[:,])`, "gu"), "מהמערכת"],
  [new RegExp(`${START}([ושכ]?)${NAME}(?=[ \\t]+(?:${OWNER_ACTIONS})${END})`, "gu"), "$1המנהל"],
  // A speaker label opening a line ("<name>: words"), never a value breakdown ("<name>: 337", "<name>: צ=90").
  [new RegExp(`(^|\\n)([ \\t]*(?:•[ \\t]*)?)${NAME}:[ \\t]*(?=[א-ת]{2,}(?![ \\t]*=))`, "gu"), "$1$2"],
  [/(HUMAN[- ]GATE)[ \t]+(?:ZURIEL|צוריאל)/giu, "$1"],
];

export function neutralizeOwnerAttribution(text) {
  let out = String(text ?? "");
  for (const [pattern, replacement] of RULES) out = out.replace(pattern, replacement);
  return out;
}

// One line for every Raziel system prompt: the model must not re-create the attribution from memory or history.
export const RAZIEL_NO_PERSONAL_ATTRIBUTION_RULE =
  "• אל תייחס פרשנות, שיטה, הגדרה או אמירה לאדם בשמו, אלא כשהשם מופיע כקרדיט מקור של אותו פריט בראיות שסופקו. הגדרות המערכת נאמרות כדבר המערכת.";
