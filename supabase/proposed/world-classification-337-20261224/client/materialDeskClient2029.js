// PROPOSAL, not wired. Target: src/lib/admin2029/materialDesk2029.js. Client of the two admin-only functions of 03-desk.sql.
// It decides nothing and computes nothing: the queue, the counts, the refusals and the receipts all come from the server.
export const STATES = { waiting: "ממתין לעיבוד", processed: "עובד", candidate: "ממתין לאישור", approved: "אושר למחקר", canonical: "קנוני", rejected: "נדחה", draft: "טיוטה", hidden: "מוסתר מהספרייה", raw: "טרם נאצר", curated: "נאצר" };
export const ACCESS = { open: "גלוי לציבור", closed: "טרם נפתח", private: "פרטי" };
export const REASONS = { personal: "מידע אישי", life_journey: "מסע החיים", confidential_source: "מקור חסוי", private_conversation: "שיחה פרטית", hide_request: "בקשת הסתרה" };
export const TYPES = { message: "הודעות", finding: "ממצאים", image: "תמונות", cipher: "צפנים" };
export const CHANNELS = { "torat-haremez": "תורת הרמז", "gilui-yomi": "גילוי יומי", "blaze-888": "Blaze 888", "ki-la-hamelucha-gematria": "כי לה׳ המלוכה", "sfot-vheker": "שפות וחקר", "reality-code": "קוד המציאות", "sod-hachashmal": "סוד החשמל", gallery: "הגלריה הישנה", ciphers: "הצופן", posts: "פוסטים", "private-chat": "שיחה פרטית" };
export const UNDECIDED_GROUPS = new Set(["blaze-888", "ki-la-hamelucha-gematria", "sfot-vheker"]);
// What can be done, and to which rows. The server checks every row again.
export const ACTIONS = [
  { id: "process", label: "לעבד לממצאים", on: "message" },
  { id: "approve", label: "לאשר למחקר", on: "finding" },
  { id: "canonicalize", label: "לאשר כמאומת", on: "finding", args: { verification: "match" }, note: "רק לממצא שכבר אושר, אחרי שבדקת את החישוב." },
  { id: "place", label: "לשייך למספר בעץ", on: "finding", note: "למספר של הממצא עצמו. דורש ממצא מאומת וגלוי." },
  { id: "topic", label: "לשייך לטופיק", on: "finding", ask: "topic" },
  { id: "open", label: "לפתוח לציבור", on: "finding" },
  { id: "close", label: "לסגור מהציבור", on: "finding" },
  { id: "reject", label: "לדחות", on: "finding" },
  { id: "withhold", label: "לסמן כפרטי", on: "both", ask: "reason" },
  { id: "release", label: "להסיר סימון פרטי", on: "both" },
];
export const REFUSALS = {
  private_reason: "מסומנים פרטיים", person_only: "ממצאים אישיים", belongs_to_a_person: "שייכים לאדם מסוים", group_not_decided: "מקבוצה שטרם החלטת לפתוח", already_open: "כבר גלויים", already_closed: "כבר סגורים",
  already_processed: "כבר עובדו", already_reviewed: "כבר אושרו", invalid_transition: "אינם בשלב המתאים", canonical_required: "טרם אומתו", public_source_required: "טרם נפתחו לציבור", verified_connection_required: "אין אימות חישובי",
  number_not_in_tree: "המספר אינו בעץ", another_number: "הממצא על מספר אחר", existing_tree_target_conflict: "כבר משויכים למקום אחר", extraction_incomplete: "החילוץ חלקי", partial_extraction_blocked: "החילוץ חלקי", action_is_for_findings: "הודעות שטרם עובדו",
  action_is_for_messages: "ממצאים ולא הודעות", not_withheld: "אינם מסומנים פרטיים", rejected: "נדחו", not_found: "לא נמצאו", changed_later: "השתנו אחר כך", refused_by_the_database: "נחסמו במסד",
};
const call = async (supabase, name, args) => { const { data, error } = await supabase.rpc(name, args); if (error) throw error; return data; };
export const readQueue = (supabase, filter, after = null, limit = 40) => call(supabase, "admin_material_queue_v1", { p_filter: filter, p_limit: limit, p_after: after });
export const readIds = (supabase, filter) => call(supabase, "admin_material_queue_v1", { p_filter: { ...filter, ids_only: "true" }, p_limit: 500 });
export const decide = (supabase, action, ids, args = {}, code = null) => call(supabase, "admin_material_bulk_v1", { p_action: action, p_ids: ids, p_args: args, p_code: code });
