import { useSyncExternalStore } from "react";
import { displayAccountStatus, watchDisplayAccount } from "../../lib/displayAccount.js";

// Where the display choices are kept right now, in words ("הארמון שלי"). "Saved" is written only after the server confirmed.
// The account opens this module too (src/lib/auth.js): with the screen and the carrier in one place the entry of every page stays as it was.
export { followSignedIn } from "../../lib/displayAccount.js";

const KEPT = Object.freeze({ device: "הבחירות נשמרות במכשיר הזה", saving: "שומר בחשבון…", saved: "הבחירות נשמרו בחשבון ויופיעו גם במכשירים האחרים",
  failed: "הבחירה פעילה כאן. היא עוד לא נשמרה בחשבון, וננסה שוב בביקור הבא" });

export function DisplayKept() {
  return <>{KEPT[useSyncExternalStore(watchDisplayAccount, displayAccountStatus, displayAccountStatus)]}</>;
}
