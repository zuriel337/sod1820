// Private EXP-27 lab only. No sign-in, credentials, new endpoint or start operation.
// Pass the existing authenticated site SDK and the untouched private action.json.
// One attempt per origin/profile. Reconcile any ambiguous delivery before another run.
const project = "https://linswmnnkjxvweumprav.supabase.co";
const hash = "55f3dbf5c246f45b0873215ad11eab62179fcccaed240f0b05052ae29730236c";
const lock = "968e3a3fed687deb23f74f34211d38bc106d618e593b70e898f9afb87aaf6a46";
const context = {
  "kind": "research",
  "persona": "raziel",
  "subject": "בדיקת הרשאה",
  "facts": "",
  "research_contract": "public-number-research-run-v1",
  "surface_semantic": {
    "surface": "els"
  },
  "els_matrix_context": {
    "contract": "els_matrix_presentation_context_v1",
    "axis": {
      "term": "אזנקוט",
      "scope": "torah",
      "skip": 12369,
      "dir": -1,
      "start": 278555,
      "corpusId": "0b022e8eef6f9c16",
      "hitId": "12369_-1_278555"
    },
    "matrix": {
      "width": 12369,
      "rowStart": 22,
      "colStart": 6437,
      "rows": [
        "אואלהשפט"
      ]
    },
    "trust": {
      "axis": "client_reported_match_replay_required",
      "matrix": "unverified_presentation",
      "interpretation": "not_evidence"
    }
  }
};
function check(value,code) { if(!value) throw new Error(code); }
export async function countOnce(client, actionText, principal) {
  check(principal && navigator.locks?.request, "secure_browser_required");
  check(client?.supabaseUrl === project, "wrong_project");
  const bytes = new TextEncoder().encode(actionText);
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)), b=>b.toString(16).padStart(2,"0")).join("");
  check(digest === hash, "unapproved_action");
  const action = JSON.parse(actionText);
  check(action.op==="preview", "preview_only");
  const {data:user,error} = await client.auth.getUser();
  check(!error && user?.user?.id === principal, "login_required");
  const profile = await client.from("users").select("role").eq("id",user.user.id).maybeSingle();
  check(!profile.error && profile.data?.role==="admin", "admin_required");
  const key = "exp27-count-"+hash;
  return navigator.locks.request(key,async()=>{
    const current = await client.auth.getUser();
    check(!current.error && current.data?.user?.id === principal, "login_required");
    check(localStorage.getItem(key)===null,"already_attempted");
    localStorage.setItem(key,"attempted");
    const {data,error} = await client.functions.invoke("ai-analyze",{
      body:{...structuredClone(context),els_matrix_reading_action:action},
      timeout:120000
    });
    if(error || data?.error) {
      let code = data?.error;
      try { code ??= (await error.context.json()).error; } catch {}
      // These denials precede model lookup in v95. Timeouts and partial counts stay locked.
      if (["availability","admin_only","selection_disabled"].includes(code)) localStorage.removeItem(key);
      throw Error(["availability","admin_only","selection_disabled","verification_failed","model_capability","token_limit","reading_job_storage_unavailable"].includes(code)?code:"check_delivery");
    }
    const after = await client.auth.getUser();
    check(!after.error && after.data?.user?.id === principal, "check_delivery");
    const r = data?.els_selection;
    check(r?.mode==="PREFLIGHT_ONLY" && r.model==="claude-haiku-5-5" && r.manifestSha256===lock &&
      r.modelLookup===true && r.batchPermissionVerified===false && r.dispatchAllowed===false &&
      typeof r.ticket==="string" && r.ticket.length>0 && typeof r.verifiedAt==="string" && Number.isFinite(Date.parse(r.verifiedAt)), "invalid_preview");
    const slots=JSON.parse(action.selection.manifest);
    check(Array.isArray(r.inputTokens) && r.inputTokens.length===8 && slots.every((s,i)=>
      Number.isSafeInteger(r.inputTokens[i]) && r.inputTokens[i]>0 && r.inputTokens[i]<=s.input_limit), "invalid_counts");
    // The server checks the signature and owner again. Never log/export the ticket.
    return {report:{model:r.model,manifestSha256:lock,verifiedAt:new Date(r.verifiedAt).toISOString(),inputTokens:[...r.inputTokens],
      total:r.inputTokens.reduce((a,b)=>a+b,0),dispatchAllowed:false,batchPermissionVerified:false},
      inMemoryTicket:()=>r.ticket};
  });
}
