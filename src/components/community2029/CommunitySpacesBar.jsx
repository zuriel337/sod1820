// The one gate of the community (337, 29.12.2026): a single thin royal line at the head of the main chat and of the stream. Folded it says only where the reader is, with a quiet
// point of light when something new came in; opened it lists every space. No boxes: the spaces are words, the current one is marked by gold and a line.
// The main chat is the chat space itself (the same link as the old "to the chat" button, so nothing leads twice to one place). Nothing is read here: `fresh` is handed in.
import React from "react";
import { Link } from "react-router-dom";
import { SPACES, spaceLink } from "../../lib/community/communitySpaces.js";
import "./communitySpaces.css";

export default function CommunitySpacesBar({ current = "chat", fresh = false, onChat }) {
  const here = SPACES.find(space => space.id === current) || SPACES[1];
  return <details className="cs-bar" data-fresh={fresh ? "true" : "false"}>
    <summary data-action-id="talk.spaces" aria-label={`מרחבי הקהילה, כאן: ${here.name}${fresh ? ", יש פעילות חדשה" : ""}`}>
      <span className="cs-dot" aria-hidden="true" />
      <span className="cs-title">מרחבי הקהילה</span>
      <span className="cs-here" aria-hidden="true">{here.name}</span>
      <span className="cs-chev" aria-hidden="true" />
    </summary>
    <nav className="cs-panel" aria-label="מרחבי הקהילה">
      <ul>{SPACES.map(space => <li key={space.id}>
        <Link to={spaceLink(space.id)} data-action-id="talk.space" data-space={space.id} aria-current={space.id === current ? "page" : undefined} onClick={space.id === "chat" ? onChat : undefined}>{space.name}</Link>
      </li>)}</ul>
      <p className="cs-hint">{here.hint}</p>
    </nav>
  </details>;
}
