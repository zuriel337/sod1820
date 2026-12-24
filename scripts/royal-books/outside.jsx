// A page of the site that the review does not carry: it names the page, opens it on the live site, and leads back to the exact place.
// The build of the review also puts it in place of the pages that need the live database (build-review.mjs).
import React, { useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

// What an address of the site is, in the reader's words.
const KINDS = [[/^\/(2029\/)?number\/([^/?#]+)/, m => `דף המספר ${Number(m[2]) ? Number(m[2]).toLocaleString("he-IL") : decodeURIComponent(m[2])}`], [/^\/topic\//, () => "עמוד הנושא"], [/^\/world/, () => "העולם"], [/^\/(codes?|cipher|els)\b/, () => "הצופן התנ״כי"], [/^\/gematria/, () => "המחשבון"], [/^\/community\/researcher\//, () => "עמוד החוקר"], [/^\/(post|2029\/post)/, () => "הפוסט"], [/^\/books\?.*q=/, () => "החיפוש בספרים ובמקורות"], [/^\/book/, () => "הספר"]];
const nameOf = path => { for (const [test, say] of KINDS) { const m = path.match(test); if (m) return say(m); } return null; };
// The page itself lives on the site. The way back is the exact place that was left, with everything that was open in it.
export default function Outside() {
  const go = useNavigate(), { pathname, search, key } = useLocation(), to = `${pathname}${search}`, kind = nameOf(to), title = useRef(null); useEffect(() => { title.current?.focus(); }, []);
  return <main dir="rtl" className="rw-out"><h1 ref={title} tabIndex={-1}>{kind ? `כאן נפתח ${kind}` : "מכאן ממשיכים באתר"}</h1><p>העמוד הזה כבר קיים ב־SOD1820. הוא אמיתי ולא הועתק לתצוגה הזו.</p>
    <a className="rw-out-go" href={`https://sod1820.co.il${to}`} target="_blank" rel="noreferrer">לפתוח באתר החי</a>
    {key !== "default" ? <button type="button" onClick={() => go(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L16 12L9 19" /></svg>חזרה למקום שיצאת ממנו</button> : <Link to="/books">להיכל הספרים</Link>}</main>;
}
