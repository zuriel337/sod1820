// "גימטריות חדשות" on the Home (ZURIEL 24.12.2026): the newest gematria, each on a line of its own, in one short row before the reality stream.
// It owns no data and no window: the public lines are the existing discovery reader's (one shared request with /stats), and every number and phrase is the
// shared control that opens the one Number window. For the owner it is also the one place where every gematria that entered the register appears by itself,
// with its state, through the existing admin reader; nobody else is asked for it or sees it. Read only when the row comes near the screen.
import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import { readDiscoveryFeed, writerHref } from "../../lib/research/discoveryCenter2029.js";
import { HOME_NEW_GEMATRIA_ADMIN_SHOWN, HOME_NEW_GEMATRIA_SHOWN, newestGematria, ownerGematria, readOwnerRegister } from "../../lib/research/homeNewGematria2029.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { useApproach2029 } from "./useApproach2029.js";
import { GemExpression2029, GemValue2029 } from "./GemOperand2029.jsx";
import "./homeNewGematria2029.css";

const STATE = { public: "פורסמה", waiting: "ממתינה לפרסום, רק אתה רואה", private: "אומתה ולא פורסמה, רק אתה רואה" };

function Waiting() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => { const timer = setInterval(() => setSeconds(value => value + 1), 1000); return () => clearInterval(timer); }, []);
  return <p className="hng29-note" role="status">טוען את הגימטריות החדשות{seconds > 0 ? <span aria-hidden="true"> · {seconds} שנ׳</span> : null}</p>;
}

function Finding({ item }) {
  const writer = writerHref(item.creditSlug);
  return <li data-new-gematria={item.value} data-state={item.state}>
    <span className="r29-medal" dir="ltr" data-long={item.value > 999 || undefined} data-huge={item.value > 99999 || undefined}><GemValue2029 className="hng29-num" value={item.value} phrase={item.phrase} method={item.method} /></span>
    <div className="hng29-words">
      <strong><GemExpression2029 phrase={item.phrase} value={item.value} method={item.method} />{item.methodLabel ? <i> · {item.methodLabel}</i> : null}</strong>
      {item.creditName ? <small>מאת {writer ? <Link to={writer}>{item.creditName}</Link> : item.creditName}</small> : null}
      <small>{recordTimeLabel(item.createdAt, "relative")}</small>
      {item.state ? <small className="hng29-state">{STATE[item.state]}{item.methodUnstated ? " · לא נרשמה שיטה" : ""}</small> : null}
    </div>
  </li>;
}

const LOADING = { status: "loading", items: [], register: null };

export default function HomeNewGematria2029() {
  const { isAdmin } = useAuth();
  const [ref, near] = useApproach2029(true, { rootMargin: "480px 0px" });
  const [state, setState] = useState(LOADING);
  const [turn, setTurn] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!near) return undefined;
    let live = true;
    Promise.all([readDiscoveryFeed(), isAdmin ? readOwnerRegister().catch(() => null) : undefined]).then(([feed, register]) => {
      if (!live) return;
      const listed = newestGematria(feed);
      setState(register ? { status: "ready", register: "ready", items: ownerGematria(listed, register.rows, register.publishedIds, register.engine) }
        : { status: feed ? "ready" : "failed", register: isAdmin ? "failed" : null, items: listed });
    });
    return () => { live = false; };
  }, [near, turn, isAdmin]);
  const again = useCallback(() => { setState(LOADING); setTurn(value => value + 1); }, []);
  const { status, items, register } = state;
  const first = register === "ready" ? HOME_NEW_GEMATRIA_ADMIN_SHOWN : HOME_NEW_GEMATRIA_SHOWN;
  const waiting = items.filter(item => item.state === "waiting").length;
  return <section ref={ref} className="hng29 r29" aria-labelledby="hng29-title" data-home-new-gematria={status}>
    <h2 id="hng29-title">גימטריות חדשות</h2>
    {waiting ? <p className="hng29-note hng29-state">{waiting === 1 ? "אחת ממתינה" : `${waiting} ממתינות`} לפרסום</p> : null}
    {status === "loading" ? <Waiting /> : null}
    {status === "failed" ? <p className="hng29-note" role="status">הגימטריות החדשות לא נטענו. <button type="button" onClick={again}>לנסות שוב</button></p> : null}
    {status === "ready" && register === "failed" ? <p className="hng29-note" role="status">הגימטריות שממתינות לפרסום לא נטענו. <button type="button" onClick={again}>לנסות שוב</button></p> : null}
    {status === "ready" && !items.length ? <p className="hng29-note">אין כרגע גימטריות חדשות להצגה.</p> : null}
    {items.length ? <ul>{(open ? items : items.slice(0, first)).map(item => <Finding key={`${item.id}:${item.method}`} item={item} />)}</ul> : null}
    {items.length > first ? <button type="button" className="hng29-more" aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? "רק האחרונות" : "עוד גימטריות חדשות"}</button> : null}
  </section>;
}
