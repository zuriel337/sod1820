// CONNECTION POINTS OF THE NEW ART (ZURIEL 26.12.2026, journal e0926fe2). The one list of where the art kit is worn. EMPTY = the site looks exactly as it did.
//
// Every approved room, the frame (menu, upper bar, lower bar, crown, ticker, the windows), Home and the entrance of the Hall keep their own look. Nothing here reaches the frame:
// the layer (components/experience2029/royalArt2029.css) paints only inside the content of a room that is listed.
//
//   rooms   one line for a room, after ZURIEL saw it and approved it: { room, parts, kit, approved }
//             room      the frame's own data-room ("world", "number", "books" …)
//             parts     "material" the finish of medallions, buttons, rules, faces (a room that stands today keeps its sizes and order) · "loading" waiting, empty, error and closed · "scene" the picture and the light behind the room
//             kit       the name of the approved kit ("essence"); without it the first kit
//             approved  the id of the journal row that holds the approval
//   pages   the first part of the address of a page that is NEW in the palace ("/trial" → "trial"). It wears material and loading from its first day.
//           test/royal-art-kit-337.test.mjs stops a new address that is in neither list.
export const ROYAL_ART_CONNECTED_2029 = Object.freeze({ rooms: Object.freeze([]), pages: Object.freeze(["glossary"]) });

/** Which parts of the art this address wears: "" for every room that is not connected. `review` = the search of a private review build: ?art=<kit> shows a kit in any room, &scene=yes adds its pictures behind the rooms. */
export function royalArtFor2029(path, room, review, connected = ROYAL_ART_CONNECTED_2029) {
  const asked = new URLSearchParams(review || ""), shown = asked.get("art");
  if (shown) return { parts: `material loading${asked.get("scene") ? " scene" : ""}`, kit: shown };
  const at = connected.rooms.find(one => one.room === room) || { parts: connected.pages.includes(path.split("/")[1]) ? ["material", "loading", "page"] : [] };
  return { parts: at.parts.join(" "), kit: at.kit || null };
}
