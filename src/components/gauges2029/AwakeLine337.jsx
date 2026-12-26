// The own line of a number on its page: when it came up in reality. A number that is not on the list says only that: the reader does not tell that it never came up.
import React from "react";
import { useGaugeFacts } from "./useGaugeFacts2029.js";
import { AwakeOwn } from "./Awake2029.jsx";
import "./royalGauges2029.css";
export default function AwakeLine337({ screen, value, readers }) {
  const { facts } = useGaugeFacts(screen, { readers, value });
  if (!facts?.awake) return null;
  return facts.ownAwake ? <AwakeOwn x={facts.ownAwake} span={facts.awake.span} /> : <p className="aw337-quiet">המספר אינו בין המתעוררים עכשיו במציאות</p>;
}
