import { fetchPublicLibrary2029 } from "./research/publicLibraryContinuity2029.js";

// ONE read of the newest public saved ciphers for everything on the Home that shows them (the rolling window and the shelf): a minute of memory, never a failed read.
// Same reader, same boundary and same order as the cipher library's "latest" (fetchPublicLibrary2029 kind "codes", collection "latest").
const TTL_MS = 60 * 1000, LIMIT = 12;
let shared = null;
export function readLatestCiphersShared2029() {
  const now = Date.now();
  if (shared && now - shared.at < TTL_MS) return shared.promise;
  const entry = { at: now, promise: fetchPublicLibrary2029({ kind: "codes", collection: "latest", limit: LIMIT }).then(result => result.items || []) };
  shared = entry;
  entry.promise.catch(() => { if (shared === entry) shared = null; });
  return entry.promise;
}
export const resetLatestCiphersShared2029 = () => { shared = null; };
