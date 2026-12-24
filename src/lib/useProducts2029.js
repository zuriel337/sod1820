// One live reading of the products (productLifecycle2029.js), shared by the menu, the palace news, the library and the guide.
// It reads what already exists: the flags through their one reader (getSiteFlags) and the counted preparation of the books.
// What it reads teaches the one live copy of the locks (package 7), and a later reading anywhere on the site reaches it from there.
// `registrations` lets the menu carry the halls alone, without the books' data.
import { useEffect, useMemo, useState } from "react";
import { siteLinkById } from "../../supabase/functions/_shared/siteLinkRegistry.js";
import { projectProducts } from "./productLifecycle2029.js";
import { getSiteFlags } from "./supabase.js";
import { useFeatureState, useLiveLocks } from "./featureState.js";
import { publicReleaseLock } from "./closedAreas2029.js";
import { PUBLIC_READING_RELEASE } from "./publicReadingRelease2029.js";

export const loadBookPreparation = async signal => {
  const response = await fetch("/book-data/books.preparation.json", { signal }), value = response.ok ? await response.json() : null;
  return value?.schema === "books-preparation-projection.v1" ? value : null;
};
// An area is said to be open exactly where its page is open: in the public release both follow publicReleaseLock. A book's own row (lock_book_*) is not an area.
const asReleased = flags => !PUBLIC_READING_RELEASE || !flags ? flags
  : Object.fromEntries(Object.entries(flags).map(([key, row]) => [key, key.startsWith("lock_book_") ? row : { ...row, ...publicReleaseLock(key, row) }]));
// In the public release the flags arrive through the one live copy of the locks. When this tab has none yet, the reader of the Hall's switch is asked:
// it is the lock reader that a visitor may use, and it shares one request with every other reader of the same page. Elsewhere the hook reads by itself.
export function useProducts2029(registrations, { books = false, flags: given = null } = {}) {
  const [live, setLive] = useState({ flags: null, preparation: null, loading: true }), locks = useLiveLocks(), known = Boolean(given || locks);
  const lock = useFeatureState("lock_heichal", { readPublic: true, active: PUBLIC_READING_RELEASE && !known }), waiting = PUBLIC_READING_RELEASE && !known && lock.loading;
  useEffect(() => {
    const abort = new AbortController();
    Promise.all([given || (PUBLIC_READING_RELEASE ? null : getSiteFlags({ pendingScope: "products" }).catch(() => null)), books ? loadBookPreparation(abort.signal).catch(() => null) : null])
      .then(([flags, preparation]) => { if (!abort.signal.aborted) setLive({ flags, preparation, loading: false }); });
    return () => abort.abort();
  }, [books, given]);
  // Until the flags answer, the registered fallback is used: it is today's released state, never a guess that something has opened.
  return useMemo(() => ({ ...projectProducts(registrations, { ...live, flags: given ? live.flags : asReleased(locks || live.flags) }, siteLinkById), loading: live.loading || waiting }), [registrations, live, locks, given, waiting]);
}
