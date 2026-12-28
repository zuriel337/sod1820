// One table for who may use each action (package 7a; site_flags_lock_law v3 §NO LOCAL STATUS).
// Availability of a whole area stays with featureState.js. This table answers the next question: the area is open, may this viewer act?
// Every level delegates to the existing owners. A screen asks actionAccess2029("research.add", auth)
// instead of writing its own rule, and shows `next` instead of a dead button.
// The server decides in the end: `server` names the operation that must admit the same people (test/action-access-337.test.mjs compares them).
import { publicReadingActionsLocked } from "./publicReadingRelease2029.js";
import { communityActionsLocked, personalActionsLocked, publicLaunchActionsLocked } from "./publicLaunch2029.js";

const admin = auth => auth.isAdmin === true;
const LEVELS = Object.freeze({
  everyone: () => false,
  account: auth => personalActionsLocked(auth),
  community: auth => communityActionsLocked(admin(auth)),
  launch: auth => publicLaunchActionsLocked(admin(auth)),
  administrator: auth => publicReadingActionsLocked(admin(auth)),
});

// level: who may act today. approved: ZURIEL's decision of 23.12.2026 (53c696ac, decision 2) where it is still closed.
const action = (level, server, approved = level) => Object.freeze({ level, server, approved });
export const ACTION_ACCESS_2029 = Object.freeze({
  "personal.save": action("account", "research_state_apply_ops_v1"),
  "personal.pin": action("account", "research_state_apply_ops_v1"),
  "personal.notes": action("account", "user_notes"),
  "personal.profile": action("account", "users"),
  "books.save": action("account", "research_state_apply_ops_v1"),
  "research.add": action("account", "research_state_apply_ops_v1"),
  "research.collection": action("account", "research_state_apply_ops_v1"),
  "research.path": action("account", "fn_research_path_append_v1"),
  // ZURIEL, 27.12.2026: "מי שרוצה לחפש בצופן התנכי חייב להירשם לאתר". Published ciphers stay open to every reader.
  "els.search": action("account", "els-search-bridge"),
  "research.engine": action("administrator", "els-search-bridge"),
  "els.workspace": action("administrator", "els-search-bridge"),
  "heichal.workspace": action("administrator", "research-run"),
  "follow.other": action("administrator", "watch_toggle", "account"),
  "hint.send": action("launch", "community_hints"),
  "profile.avatar": action("launch", "/api/contributor-self"),
  "contributor.save": action("launch", "research_state_apply_ops_v1"),
  "contributor.message": action("launch", "/api/contributor-interactions"),
  "calculator.assist": action("launch", "ai-analyze"),
  // Saving a finding and the AI analysis beside it are two questions: a member saves (53c696ac, decision 2), the analysis stays closed.
  "calculator.save": action("account", "research_state_apply_ops_v1"),
  "content.react": action("launch", "toggle_contribution_reaction"),
  "community.archive": action("launch", "add_contribution"),
  "community.write": action("community", "add_contribution"),
  "community.react": action("community", "toggle_contribution_reaction"),
});

const NEXT = Object.freeze({
  loading: { state: "loading", next: null, message: "בודקים את החשבון…" },
  signIn: { state: "sign_in", next: "sign_in", message: "כדי להמשיך, התחברו או הירשמו. ההרשמה חינם." },
  closed: { state: "closed", next: null, message: "הפעולה עוד לא נפתחה." },
  open: { state: "open", next: null, message: "" },
});

export function actionAccess2029(id, auth = {}) {
  const entry = Object.hasOwn(ACTION_ACCESS_2029, id) ? ACTION_ACCESS_2029[id] : null;
  // An action nobody registered is closed, to the administrator too: the same rule as a feature flag that does not exist.
  if (!entry) return { allowed: false, ...NEXT.closed };
  if (!LEVELS[entry.level](auth)) return { allowed: true, ...NEXT.open };
  if (auth.loading === true) return { allowed: false, ...NEXT.loading };
  return { allowed: false, ...(entry.level === "account" ? NEXT.signIn : NEXT.closed) };
}
