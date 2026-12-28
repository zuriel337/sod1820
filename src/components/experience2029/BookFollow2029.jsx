// The one follow of a book (ZURIEL 29.12.2026): a single quiet check, with no bell, no push and no list of choices. The one follow component over the one
// shared read (WatchButton, sharedFollowIO). A follow brings a new gate of the book to "עדכונים אחרונים"; corrections are not told.
// Where it stands in a room is the room's choice: this component brings no look and no place of its own.
import React from "react";
import WatchButton from "../WatchButton.jsx";
import { sharedFollowIO } from "./postFollowShared2029.js";

export default function BookFollow2029({ slug }) {
  return <WatchButton variant="check2029" topic={`book:${slug}`} source="book_follow_2029" noPush followIO={sharedFollowIO} label="לעקוב אחרי הספר" />;
}
