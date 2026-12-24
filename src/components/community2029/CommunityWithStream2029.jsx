// The community page around the existing chat: the entry menu renders with the chat; the Remez stream loads only when it is opened.
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Sod2029Shell from "../experience2029/Sod2029Shell.jsx";
import Icon from "../experience2029/NavigationIcon2029.jsx";
import { GROUP_REVIEW_ENTRY, groupReviewLocation } from "../../lib/community/communityStreamLocation2029.js";
import { communityStreamStyle as style } from "./communityStreamStyle2029.js";
import "../experience2029/royal2029.css";
import "./communityGroupStream2029.css";

const Stream = React.lazy(() => import("./CommunityGroupStream2029.jsx"));

export function CommunityEntry({groups = false, pathname, chatHref = pathname}) {
  const [menu, setMenu] = useState(false);
  const button = useRef(null);
  const navigate = useNavigate();
  const stream = pathname + GROUP_REVIEW_ENTRY;
  const links = [
    [chatHref, "conversation", "צ׳אט הקהילה"],
    [stream, "layers", "קהילת הרמז"],
    ["/codes", "cipher", "צפני הקהילה"],
    ["/community/researchers", "books", "הכתבים"],
  ];
  return <div className="r29 group-tabs" style={style} dir="rtl"
    onKeyDown={event => {
      if (menu && event.key === "Escape") { setMenu(false); button.current.focus(); }
    }}>
    <div className="r29-btn-group group-entry">
      <button type="button" className="r29-btn is-quiet group-toggle" aria-expanded={groups}
        onClick={() => { setMenu(false); navigate(groups ? chatHref : stream); }}>
        <Icon name="layers" size={21}/>קהילת הרמז<span aria-hidden="true"/>
      </button>
      <button type="button" className="r29-btn is-quiet group-menu" ref={button} aria-expanded={menu}
        onClick={() => setMenu(!menu)}>תפריט הקהילה</button>
    </div>
    {menu && <nav aria-label="אזורי הקהילה">
      {links.map(([href, icon, label]) => <Link className="r29-btn" key={href} to={href}
        aria-current={href === (groups ? stream : chatHref) ? "page" : undefined}
        onClick={() => setMenu(false)}><Icon name={icon} size={19}/>{label}</Link>)}
    </nav>}
  </div>;
}

export default function CommunityWithStream({Chat}) {
  const {hash, search, pathname} = useLocation();
  const navigate = useNavigate();
  const {groups, showTabs, restoreHash, streamHash} = groupReviewLocation({search, hash});
  useEffect(() => {
    if (restoreHash) navigate({pathname, search, hash:streamHash}, {replace:true, preventScrollReset:true});
  }, [restoreHash, streamHash, pathname, search, navigate]);
  // Keep the current chat search and ordering when collapsing the review.
  // Only remember an in-app chat location; never accept a return URL from a query.
  const lastChat = useRef(pathname);
  useEffect(() => {
    if (!groups && showTabs) lastChat.current = pathname + search;
  }, [groups, showTabs, pathname, search]);
  const [seen, setSeen] = useState(groups);
  const [chatSeen, setChatSeen] = useState(!groups);
  useEffect(() => { if (groups) setSeen(true); else setChatSeen(true); }, [groups]);
  return <>
    {(chatSeen || !groups) && <React.Activity mode={groups ? "hidden" : "visible"}>
      <Chat leadingContent={showTabs ? <CommunityEntry pathname={pathname} /> : null} />
    </React.Activity>}
    {(seen || groups) && <React.Activity mode={groups ? "visible" : "hidden"}>
      <Sod2029Shell surface="community" title="קהילה" introVariant="none" pageOwnsEmblem>
        <React.Suspense fallback={<p role="status">טוען את קהילת הרמז…</p>}>
          <Stream hash={streamHash} pathname={pathname} chatHref={lastChat.current}/>
        </React.Suspense>
      </Sod2029Shell>
    </React.Activity>}
  </>;
}
