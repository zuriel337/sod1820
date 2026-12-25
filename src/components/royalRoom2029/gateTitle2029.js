/** השם בלי המספר שכבר עומד לידו במדליון. השם השמור אינו משתנה, ושם אינו מתרוקן. */
export const gateTitle2029 = (title, number) => (number == null ? title
  : String(title).replace(new RegExp(`^\\s*${number}\\s*[—–-]\\s*|\\s+[—–-]\\s*${number}\\s*$`), "").trim() || title);
