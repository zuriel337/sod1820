// One backup attempt on a second provider (ZURIEL 25.12.2026: "a backup when the provider fails"). Shared, so every reader-facing model surface can use
// the same rule. It runs only when the first provider failed as a provider (outage, overload, rate, its account) and the reader has seen nothing yet.
// Never for a refusal, a rejected request (400, ours to fix), a budget that said no, or an answer that was merely not good enough. No chain, no second try.
const PB_FAILED = /^(?:anthropic|gemini)_(?:401|403|408|429|5\d\d)$|^provider_(?:stream|network)$/;
export const providerFailed = (error) => PB_FAILED.test(String(error || ""));

export async function withProviderBackup({ primary, backup, shown = () => false }) {
  let first;
  try { first = await primary(); } catch { first = { error: "provider_network" }; }
  if (!backup || !providerFailed(first?.error) || shown()) return first;
  let second;
  try { second = await backup(); } catch { return first; }
  return second?.error || !second?.text ? first : { ...second, backupFor: first.error };
}
