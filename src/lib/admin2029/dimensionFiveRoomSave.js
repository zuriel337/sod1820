// Keeps or removes the manual room of a "מימד חמש" Post, through the existing save of a Post (adminSavePost: the server checks the administrator). No writer of its own.
import { dimensionFiveRoomOf, withDimensionFiveRoomMark } from "../research/dimensionFiveRooms.js";

/** key: a room, or null for the computed one. The row is read right before the save, so only its tags change, and "modified" stays so the Post does not move in the updates list.
    The answer is what the Post says after the save; anything else is a failure and is told as one. */
export async function saveDimensionFiveRoom(id, key, { client, save }) {
  const read = columns => client.from("posts").select(columns).eq("id", id).maybeSingle();
  const { data: row, error } = await read("id,title,slug,content,excerpt,categories,tags,author,image_url,source,ai_touched");
  if (error || !row) throw error || new Error("not_found");
  await save({ ...row, tags: withDimensionFiveRoomMark(row.tags, key), keepModified: true });
  const { data: after, error: failed } = await read("id,title,excerpt,tags");
  const now = after && dimensionFiveRoomOf(after);
  if (failed || !now || (key ? now.room !== key || now.by !== "manual" : now.by === "manual")) throw failed || new Error("not_kept");
  return now;
}
