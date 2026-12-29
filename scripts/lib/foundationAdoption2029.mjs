// WHERE EVERY SHARED PART REALLY STANDS (ZURIEL 28.12.2026, journal 3d99741b): "I do not want a new foundation part to stay in the library or in a preview while the rooms go on with the old one".
// Read from the code, never declared by hand: the parts are royalFoundationRegistry2029.js, the rooms are ROOM_OPENINGS, a use is an import of the owner (or its shared class), and an old
// version is what royalSurfaceRules2029.mjs already calls "own button", "own dialog", "own field", "own loading". No second registry and no second gate.
//   planned    named, no file yet · preview  its file is on a branch only · waiting  on main, no room uses it, and the reason is written in WAITING
//   merged     on main and used · deployed  the owner and the users are the same files in the deployed commit · seen live  the live review met it in a room (site-review/review.json)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { judgeJsx } from "./royalSurfaceRules2029.mjs";

// Parts whose owner is a stylesheet are used through a class; the others through an import of the owner.
const CLASSES = { button: "r29-btn", chip: "r29-chip", badge: "r29-badge", medal: "r29-medal", coin: "r29-coin", field: "r29-(?:input|field|check)" };
const EVERYWHERE = { color: "the values reach every room as CSS variables", "room-light": "the frame lays it", materials: "the frame lays them" };
const OLD = { button: ["own button"], sheet: ["own dialog", "browser dialog"], field: ["own field"], waitingLine: ["own loading"] };
// How the live review recognises a part on the screen. A part without a line here is not claimed as seen.
export const SEEN = Object.freeze({
  button: ".r29-btn", chip: ".r29-chip", badge: ".r29-badge", medal: ".r29-medal", coin: ".r29-coin", field: ".r29-input, .r29-field, .r29-check", waitingLine: ".waiting-line",
  progress: ".sod-canonical-progress", share: "[data-share-actions], .share-actions", learn: "[data-room-help], .learn-mark", save: "[data-personal-save]", sheet: ".r29-sheet",
});
// On main and in no room. The reason is for the owner of the site to read; the list may only get shorter.
export const WAITING = Object.freeze({});
// A room that stopped using a part on purpose: [part, room, the reason, the decision]. Without a line the change is refused.
export const LEFT = Object.freeze([]);
// Accepted or prepared, and not yet in the rooms: what it is, where it is kept, and what closes it. A line leaves when the part is merged and used.
export const NOT_YET = Object.freeze([
  ["royal-art", "השכבה האמנותית החדשה", "merged, no room connected", "src/lib/royalArtRooms2029.js", "החלטת בעלים לכל חדר (הודעות 236, 238)"],
  ["sapphire-medallions", "מדליוני הספיר", "preview", "46d91bb4", "שלב ב׳, אחרי חידוש העולם והצופן (3d99741b)"],
  ["smart-shell", "המעטפת החכמה", "planned", "3d99741b", "שלב ב׳, אחרי חידוש העולם והצופן"],
  ["top-bar-line", "הסרגל העליון המיושר", "preview", "caa0ceb1", "קבלת בעלים לפריוויו"],
  ["private-switch", "מתג המחקר הפרטי", "preview", "#1878", "קבלת בעלים למראה, ואז מיזוג"],
].map(([id, name, state, where, closes]) => Object.freeze({ id, name, state, where, closes })));

/** The registry and the rooms, for a report. A tool, never part of a product build. */
export const lists = async () => ({
  parts: (await import("../../src/components/experience2029/royalFoundationRegistry2029.js")).FOUNDATION_PARTS,
  rooms: (await import("../../public-reading-deploy/room-opening.js")).ROOM_OPENINGS,
});

const FILE = /^(?:src|public-reading-deploy)\/.*\.(?:jsx?|mjs|css)$/;
/** Every source file of a commit, or of the working tree, as path → text. */
export function readTree(ref = null, cwd = process.cwd()) {
  const git = (args, input) => execFileSync("git", args, { cwd, input, maxBuffer: 1 << 30, stdio: ["pipe", "pipe", "ignore"] });
  const tree = new Map();
  if (!ref) {
    for (const path of git(["ls-files", "-co", "--exclude-standard", "src", "public-reading-deploy"]).toString().split("\n")) if (FILE.test(path) && existsSync(posix.join(cwd, path))) tree.set(path, readFileSync(posix.join(cwd, path), "utf8"));
    return tree;
  }
  const paths = git(["ls-tree", "-r", "--name-only", ref, "src", "public-reading-deploy"]).toString().split("\n").filter(path => FILE.test(path));
  const out = git(["cat-file", "--batch"], paths.map(path => `${ref}:${path}`).join("\n") + "\n");
  let at = 0;
  for (const path of paths) { const end = out.indexOf(10, at), size = Number(out.subarray(at, end).toString().split(" ")[2]); tree.set(path, out.subarray(end + 1, end + 1 + size).toString()); at = end + size + 2; }
  return tree;
}

const IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["']([^"']+)["']/g;
const bare = text => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
function graph(tree) {
  const links = new Map();
  for (const [path, text] of tree) {
    if (path.endsWith(".css")) { links.set(path, []); continue; }
    const out = [];
    for (const [, name] of bare(text).matchAll(IMPORT)) {
      const from = name.startsWith("@/") ? `src/${name.slice(2)}` : name.startsWith(".") ? posix.join(posix.dirname(path), name) : null;
      const hit = from && [from, `${from}.jsx`, `${from}.js`, `${from}.mjs`, `${from}/index.js`, `${from}/index.jsx`].find(file => tree.has(file));
      if (hit) out.push(hit);
    }
    links.set(path, out);
  }
  return links;
}
function reach(links, start) { const seen = new Set(), todo = [start]; while (todo.length) { const at = todo.pop(); if (!links.has(at) || seen.has(at)) continue; seen.add(at); todo.push(...links.get(at)); } return seen; }

const FRAME = "src/components/experience2029/Sod2029Shell.jsx";
const MORE = [["home", "src/pages/Home2029Page.jsx"], ["post", "src/pages/Post2029Page.jsx"], ["login", "src/pages/Auth2029Page.jsx"], ["me", "src/pages/WriterPersonal2029Page.jsx"], ["control", "src/pages/ControlPlane2029Page.jsx"]];

/** The table: for every shared part, its files, its rooms, and the rooms that still draw their own. */
export function adoption({ tree, parts, rooms }) {
  const links = graph(tree), frame = reach(links, FRAME), missing = [];
  const pages = new Map();
  for (const [name, page] of [...rooms.map(room => [room.name, room.page]), ...MORE]) { if (!tree.has(page)) { missing.push(page); continue; } pages.set(page, [...(pages.get(page) ?? []), name]); }
  const own = new Map([...pages].map(([page, names]) => [names.join("+"), new Set([...reach(links, page)].filter(file => !frame.has(file)))]));
  const old = new Map();
  for (const [path, text] of tree) if (path.startsWith("src/") && path.endsWith(".jsx")) { const found = judgeJsx(text).map(item => item.rule); if (found.length) old.set(path, found); }
  const table = parts.filter(part => part.kind === "shared").map(part => {
    const mark = CLASSES[part.id] && new RegExp(`["'\`\\s]${CLASSES[part.id]}(?![\\w])`);
    const users = [...tree].filter(([path, text]) => path !== part.owner && path.startsWith("src/") && !path.startsWith("src/components/foundation2029/") && !path.endsWith(".css")
      && (mark ? mark.test(bare(text)) : links.get(path).includes(part.owner))).map(([path]) => path);
    const used = new Set(users), oldFiles = [...old].filter(([, found]) => (OLD[part.id] ?? []).some(rule => found.includes(rule))).map(([path]) => path), oldSet = new Set(oldFiles);
    const inRooms = [...own].filter(([, files]) => [...files].some(file => used.has(file))).map(([name]) => name);
    return { id: part.id, name: part.name, owner: part.owner, everywhere: EVERYWHERE[part.id] ?? null, users, inFrame: users.some(file => frame.has(file)), rooms: inRooms, oldFiles,
      oldRooms: [...own].filter(([, files]) => [...files].some(file => oldSet.has(file))).map(([name]) => name), oldInFrame: oldFiles.some(file => frame.has(file)) };
  });
  return { rooms: [...own.keys()], missing, table };
}

/** The step a part has really reached. `deployed` is the tree of the deployed commit, `review` the rows of the live review. */
export function stand(row, { tree, deployed = null, review = null }) {
  if (!tree.has(row.owner)) return "planned";
  if (!row.users.length && !row.everywhere) return "waiting";
  if (!deployed) return "merged";
  if ([row.owner, ...row.users].some(file => deployed.get(file) !== tree.get(file))) return deployed.has(row.owner) ? "merged, an earlier form is deployed" : "merged";
  return review?.some(page => page.parts?.[row.id]) ? "seen live" : "deployed";
}

/** What a change takes away: a room that used a shared part and no longer does, or a room that starts to draw its own beside it. */
export function lost(before, after, left = LEFT) {
  const was = new Map(before.table.map(row => [row.id, row])), out = [];
  for (const row of after.table) {
    const old = was.get(row.id); if (!old) continue;
    for (const room of old.rooms) if (after.rooms.includes(room) && !row.rooms.includes(room)) out.push({ part: row.id, room, what: "the room no longer uses it" });
    if (old.inFrame && !row.inFrame) out.push({ part: row.id, room: "the frame", what: "the frame no longer uses it" });
  }
  return out.filter(item => !left.some(([part, room, why, decision]) => part === item.part && room === item.room && why && decision));
}
