// Bound only inside the ELS review components. No site identity, admin, tokens,
// cloud writes, publication or persistence beyond this isolated page session.
const owner = "local-review";
const identity = { user: { id: owner, is_anonymous: false }, verified: true, isAdmin: false,
  loading: false, profile: { display_name: "בדיקה מקומית" } };
export const useAuth = () => identity;
export const useResearch = () => ({});
export const track = () => {};
export const getVisitorId = () => null;
export const addContribution = async () => {};
export const captureElsUi = () => {};
export const startElsTelemetry = () => ({ update() {}, cancel() {} });
const workspace = { findings: [], savedFindings: [], pinnedFindings: [], upsertFinding() {} };
export const useUniversalWorkspace = () => workspace;

const rows = new Map();
const notify = () => window.dispatchEvent(new Event("els-review-saved"));
export const getSavedMatrices = async () => structuredClone([...rows.values()]);
export const getMyStrongCiphers = async () => [];
export const getMatrixLibraryPage = async () => ({ rows: await getSavedMatrices(), more: false });
export const getMatrixById = async id => structuredClone(rows.get(id) || null);
export async function saveMatrix(p) {
  if (p.isPublic || p.libraryConsent) throw new Error("private_review_only");
  const existing = [...rows.values()].find(r => r.search_term === p.term && r.scope === p.scope
    && r.skip_distance === p.skip && r.direction === p.direction && r.start_index === p.startIndex);
  const id = existing?.id || crypto.randomUUID();
  rows.set(id, structuredClone({ id, visibility: "private", status: "draft", owner_user_id: owner,
    title: p.title, description: p.note, scope: p.scope, search_term: p.term,
    skip_distance: p.skip, start_index: p.startIndex, direction: p.direction, positions: p.positions,
    corpus_id: p.scope === "tanakh" ? "0b022e8eef6f9c16a20c3836c11e652e5cac45469016766f7f4fc670c9f84e1b" : "0b022e8eef6f9c16",
    engine_detail: p.engineDetail, created_at: existing?.created_at || new Date().toISOString() }));
  notify();
  return id;
}
const unavailable = async () => { throw new Error("private_review_only"); };
export { unavailable as deleteMyMatrix, unavailable as moderateMatrix, unavailable as renameMyMatrix,
  unavailable as requestLibraryReview, unavailable as selfPublishMatrix, unavailable as saveMatrixAnon };

let worker;
const pending = new Map();
function invoke(name, {body, signal}) {
  if (name !== "els-search-bridge" || signal?.aborted) return Promise.resolve({error: new Error("unavailable")});
  if (!worker) {
    worker = new Worker(new URL("./elsReliabilityWorker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({data}) => pending.get(data.id)?.(data.result);
    worker.onerror = () => {
      worker.terminate(); worker = null;
      for (const finish of pending.values()) finish(null);
    };
  }
  const {op, ...payload} = body;
  const id = crypto.randomUUID();
  return new Promise(resolve => {
    const abort = () => finish(null);
    const finish = result => {
      signal?.removeEventListener("abort", abort);
      pending.delete(id);
      resolve(result?.ok ? {data: result} : {error: new Error("fixture_failed")});
    };
    signal?.addEventListener("abort", abort, {once: true});
    pending.set(id, finish);
    worker.postMessage({id, op, payload});
  });
}
export const supabase = {
  functions: { invoke },
  rpc: async (name, p) => {
    const row = rows.get(p.p_id);
    if (!row || name !== "update_els_matrix") return { error: new Error("private_review_only") };
    row.positions = structuredClone(p.p_positions);
    row.description = p.p_description;
    row.engine_detail = structuredClone(p.p_engine_detail);
    notify();
    return { error: null };
  },
};
