// One live reading of the products (productLifecycle2029.js), shared by the menu, the palace news, the library and the guide.
// It reads what already exists: the flags through their one reader (getSiteFlags) and the counted preparation of the books.
// `registrations` lets the menu carry the halls alone, without the books' data.
import { useEffect, useMemo, useState } from "react";
import { siteLinkById } from "../../supabase/functions/_shared/siteLinkRegistry.js";
import { projectProducts } from "./productLifecycle2029.js";
import { getSiteFlags } from "./supabase.js";

export const loadBookPreparation = async signal => {
  const response = await fetch("/book-data/books.preparation.json", { signal }), value = response.ok ? await response.json() : null;
  return value?.schema === "books-preparation-projection.v1" ? value : null;
};
export function useProducts2029(registrations, { books = false, flags: given = null } = {}) {
  const [live, setLive] = useState({ flags: null, preparation: null, loading: true });
  useEffect(() => {
    const abort = new AbortController();
    Promise.all([given || getSiteFlags({ pendingScope: "products" }).catch(() => null), books ? loadBookPreparation(abort.signal).catch(() => null) : null])
      .then(([flags, preparation]) => { if (!abort.signal.aborted) setLive({ flags, preparation, loading: false }); });
    return () => abort.abort();
  }, [books, given]);
  // Until the flags answer, the registered fallback is used: it is today's released state, never a guess that something has opened.
  return useMemo(() => ({ ...projectProducts(registrations, live, siteLinkById), loading: live.loading }), [registrations, live]);
}
