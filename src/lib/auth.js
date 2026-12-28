import { supabase } from './supabase.js';
import { PUBLIC_READING_RELEASE } from './publicReadingRelease2029.js';
import { signupAttribution, visitorId } from './acquisition.js';
import { providerOAuthRequest, rememberPreviewOAuthReturn, emailLinkRedirect } from './oauthReturn.js';
import { classifyAuthError, reportAuthFailure } from './authDiagnostics.js';

const SITE_URL = typeof window !== 'undefined' ? window.location.origin : '';
// 🌱 עץ אחד: כלכלה (credits/xp/level) נקראת מ-profiles הקנונית (getMyProfile), לא מ-users.
// כאן רק שדות-זהות: users נשאר מקור-הזהות (username/display_name/avatar/role/tier-member).
const PROFILE_COLS = 'id, username, display_name, avatar_url, tier, role, community_moderator, created_at';

// ── מערכת המשתמשים (Google + Magic Link + פרופילים) ──
export function signInWithGoogle({ returnTo = '/' } = {}) {
  return signInWithConfiguredProvider('google', {returnTo});
}

export function signInWithFacebook({returnTo='/'}={}) {
  return signInWithConfiguredProvider('facebook', {returnTo});
}

// Shared 2029 entry: provider availability comes from the existing Auth server.
// All federated methods consume the same trusted-origin and exact-return policy.
export function signInWithConfiguredProvider(provider, { returnTo = '/' } = {}) {
  const request=providerOAuthRequest({ provider, origin: SITE_URL, returnTo, integratedPreview: import.meta.env.VITE_INTEGRATED_PREVIEW === 'true' });
  // The remembered return path is a convenience: a storage failure must never stop the sign-in from opening.
  if(PUBLIC_READING_RELEASE || import.meta.env.VITE_FUNCTIONAL_UNIFIED_PREVIEW === 'true'){ try { rememberPreviewOAuthReturn(returnTo); } catch { /* best effort */ } }
  return supabase.auth.signInWithOAuth(request);
}

// כניסה ישירה עם סיסמה (אדמין) — ללא מייל/הפניה, עובד בכל דומיין
export async function signInWithPassword(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: (email || '').trim(), password: password || '',
  });
  if (error) { reportAuthFailure(error, 'password'); throw error; }
  return data;
}

// The profile of the account that is open on this page (AuthContext is the only caller). Its display choices follow it (displayAccount.js), once the page is quiet.
export async function fetchProfile(userId) {
  if (!userId) return null;
  if (import.meta.env.VITE_INTEGRATED_PREVIEW !== 'true') setTimeout(() => import('../components/experience2029/DisplayKept.jsx').then(m => m.followSignedIn(supabase, userId)).catch(() => {}), 1200);
  const { data } = await supabase
    .from('users').select(PROFILE_COLS).eq('id', userId).maybeSingle();
  return data || null;
}

export async function updateProfile(userId, fields) {
  if (!userId) throw new Error('no user');
  const allowed = {};
  for (const k of ['username', 'display_name', 'avatar_url']) {
    if (k in fields) allowed[k] = fields[k];
  }
  const { data, error } = await supabase
    .from('users').update(allowed).eq('id', userId).select(PROFILE_COLS).maybeSingle();
  if (error) throw error;
  if (data?.id !== userId) throw new Error('PROFILE_UPDATE_NOT_CONFIRMED');
  return data;
}

// ── שער החידושים: אימות OTP במייל (בית המדרש) ──
export async function requestEmailOtp(email, { shouldCreateUser = true } = {}) {
  // WIRING: מצרפים את תצלום-הייחוס ל-user_metadata כדי ש-handle_new_user (טריגר auth signup)
  // יוכל לשמור אותו ב-subscribers.acquisition — זה המסלול הדומיננטי (שער-האימות), שאין לו
  // גישה ל-localStorage בצד-השרת. אם הלכידה נכשלת — ההרשמה ממשיכה כרגיל (data ריק).
  let data = {};
  // Reuse canonical Auth and its existing default signup policy. Public2029
  // never supplies visitor/acquisition metadata, even for a newly created account.
  const createUser = shouldCreateUser;
  if (createUser && !PUBLIC_READING_RELEASE) {
    try { data = { acquisition: signupAttribution(), visitor_id: visitorId() }; } catch { data = {}; }
  }
  const linkRedirect = emailLinkRedirect(SITE_URL, { integratedPreview: import.meta.env.VITE_INTEGRATED_PREVIEW === 'true' });
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    // The link in the e-mail returns to the exact callback; the code stays valid either way. The worker admits only this parameter.
    options: { shouldCreateUser: createUser, data, ...(linkRedirect ? { emailRedirectTo: linkRedirect } : {}) },
  });
  if (error) { reportAuthFailure(error, 'request'); throw error; }
  return { ok: true };
}

// One canonical verifier. A code emailed to an account whose address is not confirmed yet is a signup confirmation code,
// which Auth accepts as type 'signup'; a confirmed account's code is type 'email'. The person cannot tell them apart, so try
// 'email' first and, only for an invalid/expired answer, 'signup' with the same code. Both types are admitted by the worker.
// Repeated identical submissions (double click, Enter + click) share one request, because a code is single use.
const verifyInFlight = new Map();
export function verifyEmailOtp(email, token, client = supabase) {
  const params = { email: email.trim(), token: token.trim() };
  const key = `${params.email.toLowerCase()}|${params.token}`;
  const pending = verifyInFlight.get(client)?.get(key);
  if (pending) return pending;
  const run = verifyEmailOtpOnce(params, client).finally(() => { verifyInFlight.get(client)?.delete(key); });
  if (!verifyInFlight.has(client)) verifyInFlight.set(client, new Map());
  verifyInFlight.get(client).set(key, run);
  return run;
}
async function verifyEmailOtpOnce(params, client) {
  let { data, error } = await client.auth.verifyOtp({ ...params, type: 'email' });
  if (error && classifyAuthError(error) === 'otp_expired') {
    const retry = await client.auth.verifyOtp({ ...params, type: 'signup' });
    if (!retry.error) { data = retry.data; error = null; }
    else if (classifyAuthError(retry.error) === 'blocked_by_worker') error = retry.error;   // do not mask a stale-worker block as a bad code
  }
  if (error) {
    // The code may already have been consumed by an earlier submission that signed this person in. Treat that as success.
    try {
      const { data: current } = (await client.auth.getSession?.()) || {};
      if (current?.session?.user?.email?.toLowerCase() === params.email.toLowerCase()) return { session: current.session, user: current.session.user };
    } catch { /* fall through to the original error */ }
    reportAuthFailure(error, 'verify');
    throw error;
  }
  return data;
}

// ── שחזור סיסמה (גם הגדרת סיסמה ראשונה לחשבון שנוצר דרך Google) ──
// The same account, the same user_id: Auth sends a single-use link to the address on the account, the link returns to the exact
// /auth/callback (PKCE: the verifier stays in the requesting tab), and the page then sets the password with updateUser for the
// session that link created. Auth answers identically for an address with and without an account, so neither does this module.
export async function requestPasswordReset(email) {
  const address = (email || '').trim();
  const redirectTo = emailLinkRedirect(SITE_URL, { integratedPreview: import.meta.env.VITE_INTEGRATED_PREVIEW === 'true' });
  if (!redirectTo) {
    // An unverified preview origin has no allowed return address: Auth would send the link to the production site root instead.
    const error = Object.assign(new Error('RECOVERY_ORIGIN_UNVERIFIED'), { code: 'RECOVERY_ORIGIN_UNVERIFIED' });
    reportAuthFailure(error, 'recover'); throw error;
  }
  const { error } = await supabase.auth.resetPasswordForEmail(address, { redirectTo });
  if (error) { reportAuthFailure(error, 'recover'); throw error; }
  return { ok: true };
}

// Applies the new password to the account of the current (verified) session only, and confirms that Auth answered for that same user.
export async function updatePassword(password, client = supabase) {
  const { data: current } = (await client.auth.getSession?.()) || {};
  const expected = current?.session?.user?.id;
  if (!expected) { const error = Object.assign(new Error('Auth session missing!'), { name: 'AuthSessionMissingError', status: 400 }); reportAuthFailure(error, 'password_update'); throw error; }
  const { data, error } = await client.auth.updateUser({ password });
  if (error) { reportAuthFailure(error, 'password_update'); throw error; }
  if (data?.user?.id !== expected) throw new Error('PASSWORD_UPDATE_NOT_CONFIRMED');
  return data;
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data?.session ?? null;
}

export function signOut(options) {
  return supabase.auth.signOut(options);
}

// 🎯 המרה (research funnel שלב 6): בעת התחברות, לתבוע את ליד-המחקר של המשתמש
// (לפי מייל או visitor_id) ולסמן converted. RPC security-definer. שקט בכשל.
export async function claimResearchLead(visitorId) {
  try { await supabase.rpc('claim_research_lead', { p_visitor: visitorId || null }); } catch { /* noop */ }
}

// ── פנקס-מחקר בענן (user_notes) — סנכרון בין מכשירים למשתמש מחובר ──
export async function getCloudNotes(userId, { strict = false, signal } = {}) {
  if (!userId) return null;
  if (strict) await assertResearchPrincipal(userId);
  const query = supabase.from('user_notes').select('content').eq('user_id', userId);
  if (signal) query.abortSignal(signal);
  const { data, error } = await query.maybeSingle();
  if (strict) { if (error) throw error; if (signal?.aborted) throw new Error('NOTES_CANCELLED'); await assertResearchPrincipal(userId); }
  return data?.content ?? null;
}
export async function saveCloudNotes(userId, content, { strict = false, signal } = {}) {
  if (!userId) return;
  if (strict) await assertResearchPrincipal(userId);
  const query = supabase.from('user_notes').upsert(
    { user_id: userId, content: content || '', updated_at: new Date().toISOString() },
    { onConflict: 'user_id' }
  );
  if (signal) query.abortSignal(signal);
  if (!strict) { await query; return; }
  const { data, error } = await query.select('user_id,content,updated_at').single();
  if (error) throw error;
  await assertResearchPrincipal(userId);
  if (signal?.aborted || data?.user_id !== userId || data.content !== content) throw new Error('NOTES_SAVE_NOT_CONFIRMED');
  return data;
}

// ── עולם-המשתמש בענן (עץ אחד) ──
// פריטים (cart/saved/pinned) = research_items (שורה-לפריט, מחובר-לגרף, קנוני).
// collections/journeys/history/context = user_research (בלוב מצב-משתמש), דרך שתי RPC
// (security definer) בלבד: אותו Research OS, אותן שתי טבלאות — לא Store חדש.
// auth.uid() בשרת הוא מקור-הסמכות; expected-id דוחה בקשה עם JWT-מתחלף של B תחת A.
async function assertResearchPrincipal(userId) {
  const expected = String(userId || '').trim();
  if (!expected) throw new Error('RESEARCH_PRINCIPAL_REQUIRED');
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (data?.session?.user?.id !== expected) throw new Error('RESEARCH_PRINCIPAL_MISMATCH');
  return expected;
}
function validResearchSnapshot(data) {
  if (!data || ['cart', 'saved', 'pinned', 'history', 'collections', 'journeys'].some((k) => !Array.isArray(data[k])) ||
    !Number.isSafeInteger(data.revision) || data.revision < 0) throw new Error('RESEARCH_SNAPSHOT_INVALID');
  return data;
}
export async function getCloudResearch(userId) {
  const expected = await assertResearchPrincipal(userId);
  const { data, error } = await supabase.rpc('research_state_snapshot_v1', { p_expected_user_id: expected });
  if (error) throw error;
  return validResearchSnapshot(data);
}
export async function applyCloudResearchOps(userId, ops, { batchId, expectedRevision } = {}) {
  if (!Array.isArray(ops) || !ops.length || ops.length > 100 || !batchId ||
    !Number.isSafeInteger(expectedRevision) || expectedRevision < 0) throw new Error('RESEARCH_BATCH_INVALID');
  const expected = await assertResearchPrincipal(userId);
  const { data, error } = await supabase.rpc('research_state_apply_ops_v1', {
    p_expected_user_id: expected, p_ops: ops, p_batch_id: batchId, p_expected_revision: expectedRevision,
  });
  if (error) throw error;
  if (!data?.ok || data.batch_id !== batchId || !Number.isSafeInteger(data.applied_revision)) throw new Error('RESEARCH_ACK_INVALID');
  validResearchSnapshot(data.snapshot);
  return data;
}
