// One quiet check: to follow knowledge that is renewed (ZURIEL 29.12.2026) and not a page. A number, a subject, a writer, a series or the new ciphers, in the topics the
// follow engine already has. No bell, no push and no list. The one follow component over the one shared read (WatchButton, sharedFollowIO); it brings no look and no place
// of its own. A category, a writer and a series are already open to the public under the source of the Post's panel; a number and the ciphers have theirs.
import React from "react";
import WatchButton from "../WatchButton.jsx";
import { sharedFollowIO } from "./postFollowShared2029.js";

export default function KnowledgeFollow2029({ topic, name }) {
  const source = /^(?:cat|author|series):/.test(topic) ? "post_follow_panel_2029" : "knowledge_follow_2029";
  return <WatchButton variant="check2029" topic={topic} source={source} noPush followIO={sharedFollowIO} label={`לעקוב אחרי ${name}`} />;
}
