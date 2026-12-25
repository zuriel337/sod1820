// The row of the open subject, in every space of the one research and in the walk. What of it is worth keeping is decided in one place, kept.js.
// The saved line comes back to the same subject in the same space.
import React from "react";
import HallKeep2029 from "../HallKeep2029.jsx";
import { hallLink, subjectThing } from "./kept.js";

export default function Keep({ said, q, at, calc }) {
  const link = hallLink({ v: "one", q, in: at });
  return <HallKeep2029 {...subjectThing({ said, calc, link })} link={link} title={`${q} · היכל המחקר`} />;
}
