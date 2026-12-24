import { useEffect } from "react";
import { learnSiteFlags } from "./featureState.js";
import { liveLocks } from "./liveLocks2029.js";
import { getSiteFlags } from "./supabase.js";

// A tab that comes back after more than a minute asks again, once for all consumers; navigation already asks. The footer, which every page
// mounts, carries it, so the code every page waits for does not.
function refreshStaleLocks() {
  if (document.visibilityState !== "visible" || !liveLocks.at || Date.now() - liveLocks.at < 60000) return;
  liveLocks.at = Date.now();
  getSiteFlags({ pendingScope: "tab-return" }).then(flags => learnSiteFlags(flags)).catch(() => {});
}
export function useLockRefreshOnReturn() {
  useEffect(() => {
    document.addEventListener("visibilitychange", refreshStaleLocks);
    return () => document.removeEventListener("visibilitychange", refreshStaleLocks);
  }, []);
}
