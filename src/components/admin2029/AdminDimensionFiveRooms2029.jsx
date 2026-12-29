// "מימד חמש: חדרי הסרטונים" (ZURIEL 29.12.2026): the room each video got by itself and why, the ones that wait for a decision first, and one control that keeps a manual
// decision. The rule lives in dimensionFiveRooms.js; nothing is decided here. A decision is stored in the Post's own tags through the existing save (adminSavePost, the
// server checks the administrator), and "modified" is kept so the Post does not move in the updates list. Going back to the computed room removes the mark.
import React, { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase.js";
import { adminSavePost } from "../../lib/supabaseApi2029.js";
import { DIMENSION_FIVE_ROOMS, dimensionFiveCounts, dimensionFiveRoom, fetchDimensionFiveVideos } from "../../lib/research/dimensionFiveRooms.js";
import { saveDimensionFiveRoom } from "../../lib/admin2029/dimensionFiveRoomSave.js";
import { ReadState, Reading, fmt, useAdminRead, when } from "./adminShared2029.jsx";

const nameOf = key => dimensionFiveRoom(key)?.name || "";
const reason = video => video.by === "manual" ? "נקבע ידנית" : video.by === "chapters" ? "לפי תת־הסדרה מעבר לכוכבים" : video.by === "words" ? `לפי המילים: ${video.words.slice(0, 5).join(", ")}`
  : video.near.length > 1 ? `לא ברור: ${video.near.map(nameOf).join(" או ")}` : "לא ברור: אין מספיק מילים";

function Row({ video, onSaved }) {
  const kept = video.by === "manual" ? video.room : "";
  const [choice, choose] = useState(kept), [state, setState] = useState("");
  const store = async () => {
    setState("saving");
    try { await saveDimensionFiveRoom(video.postId, choice || null, { client: supabase, save: adminSavePost }); setState(""); onSaved(); } catch { setState("failed"); }
  };
  return <li data-dimension-five-video={video.postId} data-room={video.room || "unclear"}>
    <span><Link className="adm29-link" style={{ display: "inline-flex", alignItems: "center" }} to={video.href}>{video.title}</Link><small>{when(video.date)} · {video.room ? `חדר ${nameOf(video.room)} · ` : ""}{reason(video)}</small>
      {state === "saving" ? <Reading label="שומר את החדר" /> : state === "failed" ? <small role="alert">החדר לא נשמר. אפשר לנסות שוב.</small> : null}</span>
    <span className="adm29-row adm29-form">
      <select aria-label={`החדר של ${video.title}`} value={choice} onChange={event => choose(event.target.value)} disabled={state === "saving"}>
        <option value="">לפי המערכת</option>{DIMENSION_FIVE_ROOMS.map(room => <option key={room.key} value={room.key}>{room.name}</option>)}
      </select>
      {choice !== kept ? <button type="button" className="r29-btn" data-action-id="dimension.assign" onClick={store} disabled={state === "saving"}>שמירה</button> : null}
    </span>
  </li>;
}

// Read as the signed-in administrator: an anonymous read is remembered for half a minute (readDedupe.js), and what was just saved would not be seen.
const readRooms = () => fetchDimensionFiveVideos({ client: supabase });
export default function AdminDimensionFiveRooms2029({ load = readRooms }) {
  const [turn, again] = useState(0);
  const saved = useCallback(() => again(value => value + 1), []);
  const videos = useAdminRead(() => load(), [turn]);
  return <ReadState state={videos} label="סרטוני מימד חמש">{items => {
    const posts = items.filter(video => !video.part), waiting = posts.filter(video => !video.room), counts = dimensionFiveCounts(items);
    const list = (rows, label) => <ul className="adm29-rows" aria-label={label}>{rows.map(video => <Row key={`${video.id}:${video.by}:${video.room}`} video={video} onSaved={saved} />)}</ul>;
    return <div data-admin-dimension-five="true" style={{ maxInlineSize: 860, marginInline: "auto" }}>
      <p className="adm29-note is-centred">{fmt(items.length)} סרטונים: {DIMENSION_FIVE_ROOMS.map(room => `${room.name} ${fmt(counts[room.key])}`).join(" · ")}</p>
      <h4>ממתינים לשיוך: {fmt(waiting.length)}</h4>
      {waiting.length ? list(waiting, "ממתינים לשיוך") : <p className="adm29-note is-centred">לכל סרטון יש חדר.</p>}
      <h4>כל הסרטונים</h4>
      {list(posts.filter(video => video.room), "כל הסרטונים")}
    </div>;
  }}</ReadState>;
}
