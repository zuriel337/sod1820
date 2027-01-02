// A book in its own binding: the leather in its own colour, its name and its drawn sign. One cover for the shelf of the Hall and for the entrance of a
// book. The gold and the grain are one picture, and the leather under them is dyed in the colour of the book (`coat`, royalLibrary2029.js).
import React from "react";
import RoyalBookSign2029 from "./RoyalBookSign2029.jsx";
import binding from "../../../heichal/royal20/art/binding.webp";
import "./royalLibrary2029.css";
import "./bookCover.css";

export default function BookCover({ name, nature, chapters, signs }) {
  return <span className="src-cover" style={{ "--coat": `rgb(${nature.coat})`, "--binding": `url("${binding}")` }}><b>{name}</b><span aria-hidden="true">{signs && <RoyalBookSign2029 sign={nature.sign} signs={signs} chapters={chapters} label="" />}</span></span>;
}
