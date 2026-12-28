// The follow of one book: the book, its author, the library and the book's subjects. The one follow component and the one follow engine (WatchButton over the
// shared read), so every room that shows a book can offer the same choices. Loads only when a reader asks to follow.
import React from "react";
import WatchButton from "../WatchButton.jsx";
import { sharedFollowIO } from "./postFollowShared2029.js";
import { bookSubjects } from "../../lib/bookNews2029.js";

const NAMES = { book: name => `הספר: ${name}`, author: name => `המחבר: ${name}`, books: () => "כל ספר חדש בספרייה", subject: name => `הנושא: ${name}` };
export default function BookFollow2029({ slug }) {
  return <div className="r29-check-group" role="group" aria-label="אחרי מה לעקוב">{bookSubjects(slug).map(([topic, name]) =>
    <WatchButton key={topic} variant="check2029" topic={topic} source="book_follow_2029" noPush followIO={sharedFollowIO} label={NAMES[topic.split(":")[0]](name)} />)}</div>;
}
