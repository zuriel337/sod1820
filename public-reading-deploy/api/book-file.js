import { allowedBookFileQuery, createBookFileHandler } from "../book-files.js";
import { publicReadingAdminApi } from "../read-only-api.js";

// The files of the books that are still being prepared (scripts/build-public-reading-production.mjs keeps them out of the public output).
export default publicReadingAdminApi(createBookFileHandler(new URL("../.generated/closed-books/", import.meta.url)), { allowQuery: allowedBookFileQuery });
