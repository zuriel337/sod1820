// One way to read a file of a book. A book that was approved is a plain file of the site. The files of any other book are not on the site at all: the admin,
// who prepares it, is given them by the server after the sign-in is verified there, and nobody else asks for them. A local or a review build has no such server
// and is not the site: there every file is still a plain file.
import { PUBLIC_READING_RELEASE } from "./publicReadingRelease2029.js";
import { BOOK_FILES_PATH, isPublicBookFile } from "../data/bookFiles2029.js";

export async function fetchBookFile(url, { signal, released = PUBLIC_READING_RELEASE } = {}) {
  const name = url.startsWith(BOOK_FILES_PATH) ? url.slice(BOOK_FILES_PATH.length) : null;
  if (!released || name === null || isPublicBookFile(name)) return fetch(url, { credentials: "same-origin", signal });
  const { supabase } = await import("./supabase.js"), { data } = await supabase.auth.getSession(), token = data?.session?.access_token;
  signal?.throwIfAborted();
  if (!token) throw new Error("book_file_closed");
  return fetch(`/api/book-file?name=${encodeURIComponent(name)}`, { headers: { Authorization: `Bearer ${token}` }, credentials: "omit", cache: "no-store", signal });
}
