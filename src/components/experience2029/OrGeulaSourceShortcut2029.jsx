import React, { useEffect, useState } from "react";
import { nowModels } from "../../lib/nowPublications2029.js";
import { emit } from "../../lib/events.js";
import { registerStorySpec2029 } from "../../lib/publicReadingStorySpec2029.js";
import StoryViewerOnDemand2029 from "./StoryViewerOnDemand2029.jsx";

export default function OrGeulaSourceShortcut2029({ feed, entry, onOpen }) {
  const [selected, setSelected] = useState(null);
  const latest = nowModels(feed?.expandedRows || []).find(model =>
    model.item?.channel === "or-geula" && model.item.sourceKind === "channel_update"
    && model.item.publicState === "published_channel_update"
    && /^channel_updates:[0-9a-f-]{36}$/i.test(model.item.sourceRef || ""));
  const measure = (event, model) => {
    registerStorySpec2029();
    emit("story_2029", event, { props: { content_world: "or_geula", entry_surface: entry, item_ref: model.item.sourceRef.split(":")[1] } });
  };
  const ref = latest?.item.sourceRef;
  useEffect(() => {
    if (!latest) return;
    measure("impression", latest);
  }, [entry, ref]); // same canonical item across feed refreshes
  if (!latest && !selected) return null;
  const close = () => { measure("close", selected); setSelected(null); };
  return <>
    {latest ? <button className="sod29-action" type="button" onClick={() => {
      measure("viewer_open", latest);
      setSelected(latest);
    }}>סטורי אור הגאולה</button> : null}
    {selected ? <StoryViewerOnDemand2029 model={selected} feed={feed} entry={entry} onClose={close} onOpen={href => {
      close();
      onOpen?.(href);
    }} /> : null}
  </>;
}
