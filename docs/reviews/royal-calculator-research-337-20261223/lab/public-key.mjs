// The site's own public browser key, read from the product source so it is never copied.
import fs from "node:fs";
const text = fs.readFileSync(new URL("../../../../src/lib/supabase.js", import.meta.url), "utf8");
export const SUPABASE_URL = text.match(/SUPABASE_URL = '([^']+)'/)[1];
export const SUPABASE_ANON = text.match(/SUPABASE_ANON = '([^']+)'/)[1];
