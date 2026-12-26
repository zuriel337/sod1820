import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useKeptList337, useLeave337 } from "./calculatorLeave337.js";
import "./richNumbers337.css";

// One thin button beside the calculator's statistics. Nothing is read, and no code of the reader is loaded, until it is pressed.
export default function RichNumbers337({ point }) {
  const leave = useLeave337(point);
  const [open, setOpen] = useKeptList337("rich");
  const [state, setState] = useState({ status: "idle", list: [] });

  const load = () => {
    setState({ status: "loading", list: [] });
    Promise.all([import("../../lib/richNumbers2029.js"), import("../../lib/supabase.js")])
      .then(([rich, db]) => rich.readRichNumbers2029(db.supabase))
      .then(list => setState({ status: "ready", list }), () => setState({ status: "error", list: [] }));
  };
  // An open list stays open when the reader comes back to this address.
  useEffect(() => { if (open && state.status === "idle") { load(); } }, []);
  const toggle = () => {
    if (!open && (state.status === "idle" || state.status === "error")) load();
    setOpen(!open);
  };

  return (
    <div className="rich337" dir="rtl">
      <button type="button" className="rich337-toggle" aria-expanded={open} onClick={toggle}>המספרים העשירים</button>
      {open ? (
        <div className="rich337-panel">
          {state.status === "loading" ? <p role="status">סופר את המילים במאגר…</p> : null}
          {state.status === "error" ? <p role="alert">לא הצלחנו לקרוא את המאגר. לחצו שוב כדי לנסות.</p> : null}
          {state.status === "ready" ? (
            <ol aria-label="הערכים עם הכי הרבה מילים במאגר">
              {state.list.map(item => (
                <li key={item.n}><Link to={"/number/" + item.n} onClick={event => leave(event, "/number/" + item.n)}><b>{item.n.toLocaleString("he-IL")}</b><small>{item.words.toLocaleString("he-IL")} מילים</small></Link></li>
              ))}
            </ol>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
