// The six studies of the gates, inside the one preview, with the recommended walk standing first in every comparison.
import React from "react";
import { Link } from "react-router-dom";
import Gallery from "../gates/Gallery.jsx";
import { Dock, to } from "./frame.jsx";
const STOP = { hall: [0, "ההיכל והשער שבקצהו"], section: [2, "החומה, ואחריה הספרים"], book: [4, "הספר נפתח לעמוד 40"], research: [5, "נכנסים למחקר דרך האות החסרה"] };
const Lead = ({ gate }) => <section className="rg-row rw-lead"><h2>המומלץ: המעבר הרציף</h2><Link to={to("walk", `stop=${STOP[gate][0]}`)}><img src={`./shots/walk-${gate}.webp`} alt="" width="390" height="500" /><span><b>{STOP[gate][1]}</b>לפתוח את המעבר במקום הזה</span></Link></section>;
export default function Gates({ light, setLight, search }) { return <Gallery key={search} search={search} lights={[light, setLight]} base={`${window.location.pathname}?surface=books-royal-hall`} lead={gate => <Lead gate={gate} />} dock={<Dock now="gates" inside />} />; }
