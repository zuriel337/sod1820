import React, { useContext, useMemo } from "react";
import { SystemFeedContext2029 } from "./systemFeedContext2029.js";
import { postLatestModels2029 } from "./PostLatestUpdates2029.jsx";
import { externalIntakeModels2029 } from "../../lib/homeExternalIntake2029.js";
import { HomeUpdateItem } from "./NowRow2029.jsx";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import "./royal2029.css";
import "./nowRoyalCenter2029.css";
import "./postLatestUpdates2029.css";

// One compact hall of what arrived from outside the site (lib/homeExternalIntake2029.js owns the rule and the de-duplication). It draws the SAME rows as "עדכונים אחרונים"
// (HomeUpdateItem), shows nothing while there is nothing to show (it sits low on the Home, so it never reserves empty space), and opens "עכשיו" for all sources.
export default function HomeExternalIntake2029({ postsOnly = false, media, onOpenNow }) {
  const feed = useContext(SystemFeedContext2029);
  const models = useMemo(() => {
    if (!feed || feed.loading) return [];
    const siteUpdates = postLatestModels2029(feed, null, { postsOnly, galleryInHome: true });
    return externalIntakeModels2029(feed, { exclude: siteUpdates });
  }, [feed, postsOnly]);
  if (!models.length) return null;
  return <section className="rc29 r29 r29-hall is-compact h29-live sod29-home-latest sod29-home-external" aria-label="נכנס לאתר מבחוץ" data-home-external-intake="true">
    <header className="rc29-head h29-live-head"><span className="rc29-medal r29-medal" aria-hidden="true"><NavigationIcon2029 name="signal" size={18} /></span>
      <h2>נכנס לאתר מבחוץ</h2></header>
    <ul className="h29-live-list rc29-list" aria-label="נכנס לאתר מבחוץ">
      {models.map(model => <HomeUpdateItem key={model.id} model={model.thumb || !model.logo ? model : { ...model, logo: null }} updates={feed} timeMode="relative" media={media} />)}
    </ul>
    {onOpenNow ? <button type="button" className="rc29-btn r29-btn is-quiet rc29-more" data-home-open-now="source" onClick={onOpenNow}>לכל המקורות ב״עכשיו״ ←</button> : null}
  </section>;
}
