// The row of the open subject, in every space of the one research and in the walk. What of it is worth keeping is decided in one place, kept.js.
// The saved line comes back to the same subject in the same space.
import React from "react";
import HallKeep2029 from "../HallKeep2029.jsx";
import { hallLink, subjectThing } from "./kept.js";

/** `still`: the subject is only the example of an empty room. It is not told as the reader's research, and what is shared is the laboratory. */
export default function Keep({ said, q, at, calc, still }) {
  const link = hallLink({ v: "one", q, in: at });
  return <HallKeep2029 {...subjectThing({ said, calc, link })} link={link} still={still} title={still ? "מעבדת הגילוי · היכל המחקר" : `${q} · היכל המחקר`} />;
}
