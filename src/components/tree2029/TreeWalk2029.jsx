// The walk of the one tree: where the reader stands, and one step to the right and one to the left, exactly as in the Hall (its own Steps2029). It stays under the header while
// the material below is read, and only then does it need something behind its words. The trunk that carries the material goes on down behind it.
import React, { useEffect, useRef, useState } from "react";
import Steps2029, { around } from "../heichal/Steps2029.jsx";

export default function TreeWalk2029({ label, walk, here, go }) {
  const mark = useRef(null), [stuck, setStuck] = useState(false), place = walk.find((wing) => wing.id === here) || walk[0];
  useEffect(() => { const watch = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 120), { rootMargin: "-76px 0px 0px" }); watch.observe(mark.current); return () => watch.disconnect(); }, []);
  return <><i className="tree-mark" ref={mark} aria-hidden="true" />
    <div className="tree-walk" data-stuck={stuck || undefined}><Steps2029 label={label} {...around(walk, place.id, go)} first="תחילת העץ" last="סוף העץ"><h2><span>{place.title}</span>{place.countText ? <bdi>{place.countText}</bdi> : null}</h2></Steps2029></div></>;
}
/** The trunk behind the material on wide screens, with the light that stays where the reader is. */
export const TreeTrunk2029 = () => <i className="tree-trunk" aria-hidden="true"><i /></i>;
