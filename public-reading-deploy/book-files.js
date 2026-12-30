import { readdir, readFile, mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { isPublicBookFile } from "../src/data/bookFiles2029.js";

// One function answers with one whole file, and the platform allows it 4.5 MB.
const LARGEST = 4_400_000;
const NAME = /^[a-z0-9][\w-]*(?:[./-][\w-]+)*$/;

/** After the build: every file of a book without an approval is taken out of the public output, to a folder that only the function below can read. */
export async function closeBookFiles(output, closed) {
  const from = resolve(output, "book-data"), names = (await readdir(from, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile())
    .map(entry => resolve(entry.parentPath, entry.name).slice(from.length + 1)).filter(name => !isPublicBookFile(name)).sort();
  await rm(closed, { recursive: true, force: true }); await mkdir(closed, { recursive: true });
  for (const name of names) {
    if ((await stat(resolve(from, name))).size > LARGEST) throw new Error(`closed_book_file_too_large: ${name}`);
    await mkdir(dirname(resolve(closed, name)), { recursive: true }); await rename(resolve(from, name), resolve(closed, name));
  }
  await writeFile(resolve(closed, "files.json"), JSON.stringify(names));
  return names;
}

export const allowedBookFileQuery = params => [...params.keys()].join() === "name" && params.get("name").length < 200 && NAME.test(params.get("name"));
const TYPES = { json: "application/json; charset=utf-8", txt: "text/plain; charset=utf-8", webp: "image/webp", jpg: "image/jpeg", png: "image/png" };

/** Only a name that the build wrote down is read, so that no request can lead to another file. The caller was verified as an admin before this runs. */
export const createBookFileHandler = closed => async (req, res) => {
  const name = new URL(req.url, "https://sod1820.co.il").searchParams.get("name");
  try {
    if (!JSON.parse(await readFile(new URL("files.json", closed), "utf8")).includes(name)) return res.status(404).json({ state: "not_found" });
    const body = await readFile(new URL(name, closed));
    res.setHeader("Content-Type", TYPES[name.split(".").pop()] || "application/octet-stream");
    return res.status(200).send(body);
  } catch { return res.status(503).json({ state: "unavailable" }); }
};
