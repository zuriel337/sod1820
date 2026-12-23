import React from "react";
// One drawn sign for each lens, made of the shapes the lens itself is made of.
const SIGNS = {
  tower: "M8 20V15H16V20M9 15V10H15V15M10 10V5H14V10M5 20H19",
  hall: "M4 20V11A8 7 0 0 1 20 11V20M9 20V13A3 3 0 0 1 15 13V20",
  sapphire: "M4 5H20V19H4ZM8 9h.01M13 8h.01M16.500 12h.01M10 13h.01M7 16h.01M15 16h.01",
  case: "M4 5H20V19H4ZM4 13H20M13 5V13M9 13V19M16 13V19",
  sieve: "M4 6H20L14 13V20L10 17.500V13ZM7 9.500H17",
  proof: "M12 4V20M8 20H16M5 8H19M5 8L2.500 14H7.500ZM19 8L16.500 14H21.500Z",
  builds: "M4 20V14H10V20ZM10 14V8H16V14ZM16 20V14M10 20H20V14H16",
  silence: "M3 19C6 19 6 16 8 16S10 5 13 5 15 17 17 17 19 19 21 19",
  voices: "M5 20V12M9 20V7M13 20V4M17 20V9M20.500 20V14",
  seals: "M12 3L15 7 20 8 18 12.500 20 17 15 17.500 12 21 9 17.500 4 17 6 12.500 4 8 9 7Z",
};
export default function RoyalEmblem2029({ id }) { return <svg className="arb29-emblem" viewBox="0 0 24 24" aria-hidden="true"><path d={SIGNS[id]} /></svg>; }
