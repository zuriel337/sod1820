import React, { useEffect, useRef, useState } from "react";
import { createTower } from "./towerScene2029.js";
import { number } from "./torahRoom2029.js";
import { label, nearest } from "./museumModel2029.js";

export default function RoyalTower2029({ room, marks, at, parasha, go, calm }) {
  const canvas = useRef(null), scene = useRef(null), turned = useRef(false), move = useRef(go), [rings, setRings] = useState(false);
  move.current = go;
  const index = Math.max(0, nearest(marks, at));
  useEffect(() => {
    scene.current = createTower(canvas.current, { room, marks, onPick: i => { turned.current = true; move.current({ at: marks.at[i] }); }, still: calm, arranged: rings, selected: index });
    return () => { scene.current.destroy(); scene.current = null; };
  }, [room, marks, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { scene.current?.arrange(rings); }, [rings]);
  useEffect(() => { scene.current?.select(index, { face: !turned.current }); turned.current = false; if (marks.parasha[index] !== parasha) scene.current?.light(parasha); }, [index, parasha, marks, rings]);
  const courses = Math.floor(marks.at.length / 26), rest = marks.at.length % 26;
  const each = marks.per > 1 ? ` כל אבן עומדת במקום ${marks.per} מופעים.` : "";
  return <div className="arb29-tower">
    <canvas ref={canvas} role="img" aria-label={rings ? `${number(marks.at.length)} אבנים בטבעות, טבעת לכל פרשה` : `מגדל של ${number(marks.at.length)} אבנים, 26 בנדבך`} />
    <div className="arb29-aside">
      <p>{rings ? `כל טבעת היא פרשה, ורוחבה הוא מספר המופעים של ${label(marks.subject)} בה.` : rest ? `${number(marks.at.length)} אבנים: ${courses} נדבכים של 26, ועוד ${rest}.` : `${number(marks.at.length)} אבנים הן בדיוק ${courses} נדבכים של 26, כמניין השם.`}{each}</p>
      <div className="arb29-switch" role="group" aria-label="סידור האבנים">
        <button type="button" className="r29-btn" aria-pressed={!rings} onClick={() => setRings(false)}>כ״ו בנדבך</button>
        <button type="button" className="r29-btn" aria-pressed={rings} onClick={() => setRings(true)}>טבעת לפרשה</button>
      </div>
    </div>
  </div>;
}
