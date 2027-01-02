// The one running bar of the whole site (ZURIEL 28.12.2026): the greeting, the owner's lines, the verses of these days and the book.
// It does not open. A press holds it so a line can be read, and a second press lets it run again. The stream it used to open keeps its own address (/#river16).
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { TICKER_PROMO, tickerGreeting, versesForPeriod, versesSeconds } from "./tickerVerses2029.js";
import { useFeatureState, useLiveLocks } from "../../lib/featureState.js";
import { readTickerMessages2029 } from "../../lib/tickerMessages2029.js";
import "./river16Story2029.css";

// The line is far longer than the bar, so two copies make a seamless loop. It holds under the mouse or keyboard focus, after a press, in a hidden tab
// and off screen. With reduced motion nothing moves: the line stands and can be scrolled by hand.
export function TickerLine({ hold, still, messages = [] }) {
  const [now] = useState(() => new Date());
  const [away, setAway] = useState(false);
  const books = useFeatureState("lock_books", { requireFlag: true }), shut = useLiveLocks(flags => flags?.lock_book_ahavat_torah?.enabled);
  const box = React.useRef(null);
  React.useEffect(() => {
    if (still || !box.current || typeof IntersectionObserver === "undefined") return undefined;
    const watch = new IntersectionObserver(entries => setAway(!entries[entries.length - 1].isIntersecting));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [still]);
  const greeting = tickerGreeting(now.getHours()), verses = versesForPeriod(now);
  const promo = !books.loading && books.allowed && !shut ? <span key="promo" className="r16-verse r16-promo">{TICKER_PROMO.text} <b>{TICKER_PROMO.ref}</b></span> : null;
  const lead = [
    <span key="greeting" className="r16-verse r16-greet">{greeting}</span>,
    ...messages.map(message => <span key={`m${message.id}`} className="r16-verse r16-word">{message.text}
      {message.to ? <> <b className="r16-go" data-ticker-to={message.to}>לדף ←</b></> : null}</span>),
  ];
  const lines = verses.map(verse => <span key={verse.ref} className="r16-verse">{verse.text} <cite>{verse.ref}</cite></span>);
  const all = [...lead, ...lines.slice(0, TICKER_PROMO.after), promo, ...lines.slice(TICKER_PROMO.after)];
  const seconds = versesSeconds([{ text: greeting, ref: "" }, ...messages.map(m => ({ text: m.text, ref: "" })), ...verses, ...(promo ? [TICKER_PROMO] : [])]);
  return <span ref={box} className={still ? "r16-verses still" : "r16-verses"} lang="he" dir="rtl" aria-hidden="true">
    {still ? all : <span key={messages.map(m => m.id).join("-")} className="r16-run" dir="ltr" style={{ animationDuration: `${seconds}s`, animationPlayState: hold || away ? "paused" : "running" }}>
      {[0, 1].map(copy => <span key={copy} dir="rtl">{all}</span>)}
    </span>}
  </span>;
}

export default function RunningTicker2029({ hidden, still = false }) {
  const [messages, setMessages] = useState([]);
  const [held, setHeld] = useState(false);
  const [over, setOver] = useState(false);
  const [focus, setFocus] = useState(false);
  const navigate = useNavigate();
  React.useEffect(() => {
    let live = true;
    readTickerMessages2029().then(found => { if (live) setMessages(found); });
    return () => { live = false; };
  }, []);
  function press(event) {
    const to = event?.target?.closest?.(".r16-go")?.getAttribute("data-ticker-to");
    if (to) return navigate(to);
    if (event?.target?.closest?.(".r16-promo")) {
      const row = document.getElementById(TICKER_PROMO.anchor);
      return row ? row.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }) : navigate(TICKER_PROMO.to);
    }
    if (!still) return setHeld(!held);
    // Reduced motion: a press (also from the keyboard) steps along the standing line, and starts again at its end.
    const line = event?.currentTarget?.querySelector?.(".r16-verses");
    if (!line) return undefined;
    const atEnd = Math.abs(line.scrollLeft) + line.clientWidth >= line.scrollWidth - 2;
    return line.scrollTo({ left: atEnd ? 0 : line.scrollLeft - line.clientWidth * 0.8 });
  }
  return <section className="river16-story" data-discovery-ticker="running" data-fold="true" lang="he" dir="rtl" aria-label="הפס הרץ">
    <div className="r16-fold is-running">
    <button type="button" aria-pressed={still ? undefined : held} data-action-id="ticker.hold"
      aria-label={[still ? "המשך קריאה בפס" : held ? "המשך הפס הרץ" : "עצירת הפס הרץ", ...messages.map(m => m.text)].join(". ")}
      onClick={press} onPointerEnter={e => setOver(e.pointerType === "mouse")} onPointerLeave={() => setOver(false)}
      onFocus={e => setFocus(e.target.matches(":focus-visible"))} onBlur={() => setFocus(false)}>
      <TickerLine hold={held || over || focus || hidden} still={still} messages={messages} />
      {still ? null : <em aria-hidden="true">{held ? "▶" : "Ⅱ"}</em>}
    </button>
    </div>
  </section>;
}
