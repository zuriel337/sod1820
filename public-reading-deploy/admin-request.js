// Deployment admission only. This verifies the caller against the canonical
// Auth server and its own RLS-bound identity row. It never grants a DB role,
// substitutes credentials, caches a private identity or overrides endpoint policy.
// Kept self-contained so the exact same verifier is emitted into the worker.
export async function verifyReadingPrincipal({ token, apiKey, signal, fetchImpl = fetch, registeredOnly = false }) {
  try {
    if (signal?.aborted || typeof token !== "string" || token.length > 8192 || !apiKey
      || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) return null;
    // A negative filter avoids probing Auth for the publishable anon token.
    // Claims NEVER positively authorize; both server reads below must agree.
    const encoded = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(encoded));
    if (claims.role !== "authenticated" || typeof claims.sub !== "string") return null;
    const origin = "https://linswmnnkjxvweumprav.supabase.co";
    const options = { headers: { apikey: apiKey, Authorization: `Bearer ${token}` }, credentials: "omit", cache: "no-store", redirect: "error", signal };
    const auth = await fetchImpl(origin + "/auth/v1/user", options);
    if (!auth.ok || signal?.aborted) return null;
    const user = await auth.json();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user?.id || "") || user.id !== claims.sub) return null;
    // A genuine signed-in account, not a Supabase anonymous-auth user with a real JWT.
    if (registeredOnly && user.is_anonymous !== false) return null;
    return user.id;
  } catch { return null; }
}

export async function verifyReadingAdmin({ token, apiKey, signal, fetchImpl = fetch }) {
  try {
    const uid = await verifyReadingPrincipal({ token, apiKey, signal, fetchImpl });
    if (!uid || signal?.aborted) return null;
    const origin = "https://linswmnnkjxvweumprav.supabase.co";
    const options = { headers: { apikey: apiKey, Authorization: `Bearer ${token}` }, credentials: "omit", cache: "no-store", redirect: "error", signal };
    const role = await fetchImpl(origin + "/rest/v1/users?select=id%2Crole&id=eq." + encodeURIComponent(uid) + "&limit=2", options);
    if (!role.ok || signal?.aborted) return null;
    const rows = await role.json();
    return Array.isArray(rows) && rows.length === 1 && rows[0]?.id === uid && rows[0].role === "admin" ? uid : null;
  } catch { return null; }
}

// The ONE public AI shape (ZURIEL 18.12.2026): a name reading ("name-reading-v1") from the community calculator, for a guest, a registered account or an
// admin alike. Exact keys, closed kinds and domains, bounded sizes; the server (ai-analyze) still owns the quota tier, budget and entitlement checks and
// reads every value itself, so nothing here carries facts or free prompts. Any other ai-analyze body (Raziel, voice Raziel, research kinds) is not this shape.
// Self-contained on purpose: the worker inlines this function by toString(), so it may not reference anything outside its own body.
export function isPublicNameReadingBody(body) {
  const kinds = ["name_lab", "name_destiny", "name_domain"], domains = ["זוגיות", "דרך ופרנסה"], methods = ["רגיל", "מילוי", "מסתתר", "גדול"]; // methods = COMMUNITY_CALCULATOR_METHODS (pinned by test)
  const exact = (value, keys, optional) => !!value && typeof value === "object" && !Array.isArray(value)
    && Object.keys(value).every(key => keys.includes(key)) && keys.every(key => key in value || optional.includes(key));
  if (!exact(body, ["kind", "again", "contract", "subject", "visitor_id", "name_request", "interaction_id", "surface"], ["visitor_id", "interaction_id"])) return false;
  const request = body.name_request;
  if (!kinds.includes(body.kind) || body.contract !== "name-reading-v1" || typeof body.again !== "boolean") return false;
  if (body.surface !== "community-calculator:name-reading") return false;
  if (!exact(request, ["expression", "methodKey", "domain"], [])) return false;
  if (typeof request.expression !== "string" || !request.expression.trim() || request.expression.length > 500 || body.subject !== request.expression) return false;
  if (!methods.includes(request.methodKey)) return false;
  if (body.kind === "name_domain" ? !domains.includes(request.domain) : request.domain !== "") return false;
  for (const id of [body.visitor_id, body.interaction_id]) if (id != null && (typeof id !== "string" || id.length > 80)) return false;
  return true;
}
