import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { loadPublicOrGeulaCollection2029 } from "../../lib/publicContinuityReaders2029.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import WaitingLine from "../WaitingLine.jsx";

function usePublicStories() {
  const [state, setState] = useState({ status: "loading", items: [] });
  useEffect(() => {
    const controller = new AbortController();
    loadPublicOrGeulaCollection2029({ signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setState(result); })
      .catch(() => { if (!controller.signal.aborted) setState({ status: "failed", items: [] }); });
    return () => controller.abort();
  }, []);
  return state;
}

const ChatRail = React.lazy(() => import("./OrGeulaSourceShortcut2029.jsx").then(m => ({ default: m.ChatStoryRail2029 })));

export function ChatStories2029({ entry = "chat" } = {}) {
  const state = usePublicStories();
  const settled = state.status !== "loading";
  if (settled && !state.items.length && entry !== "chat") return <span data-none hidden />;
  return <ChatRail items={state.items} entry={entry} settled={settled} />;
}

export default function HomeOrGeulaStories2029() {
  const state = usePublicStories();
  if (!state.items.length) return <p className="h29-note" role="status">{state.status === "loading" ? <WaitingLine as="span" role={undefined}>פותחים את הפרקים…</WaitingLine> : state.status === "failed" ? "לא הצלחנו לטעון את הפרקים כרגע." : "אין פרקים להצגה כרגע."}</p>;
  return <ul className="h29-story-rail" aria-label="הפרקים האחרונים של אור הגאולה">
    {state.items.slice(0, 6).map(item => <li key={item.id}>
      <Link className="r29-card" to={item.href}>
        <span className="h29-story-poster">
          {item.posterHref ? <img src={item.posterHref} alt="" width="144" height="105" loading="lazy" decoding="async" /> : null}
          <span className="r29-medal" aria-hidden="true"><NavigationIcon2029 name="spark" size={15} /></span>
        </span>
        <strong>{item.title}</strong>
        {item.speaker || item.credit ? <small>{[item.speaker, item.credit].filter(Boolean).join(" · ")}</small> : null}
        {item.at ? <time dateTime={item.at}>{recordTimeLabel(item.at, "relative")}</time> : null}
      </Link>
    </li>)}
  </ul>;
}
