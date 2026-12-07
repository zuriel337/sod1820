// The first Home card (ZURIEL 8.11.2026): the featured Post — its video, title and link — with the message beside it and the reality-tree note beneath;
// the numbers and connections are NOT on Home, they live inside the Post. The language follows public_language_revelation_geula_law (discovery/hint voice;
// arithmetic stays arithmetic, interpretation is labelled). A reserved-height skeleton while it loads; nothing at all when there is no Post.
import React, { useEffect, useState } from "react";
import { GemValue2029 } from "./GemOperand2029.jsx";
import { Link } from "react-router-dom";
import { useApproach2029 } from "./useApproach2029.js";
import { getHomeFeaturedPost2029 } from "../../lib/research/homeFeaturedPost2029.js";
import { numberExpressionFocusHref } from "../../lib/research/numberExpressionFocus.js";

export function useHomeFeaturedPost(enabled = true) {
  const [state, setState] = useState({ post: null, loading: true });
  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    getHomeFeaturedPost2029({ signal: controller.signal })
      .then(post => { if (!controller.signal.aborted) setState({ post, loading: false }); })
      .catch(() => { if (!controller.signal.aborted) setState({ post: null, loading: false }); });
    return () => controller.abort();
  }, [enabled]);
  return state;
}

// hideHighlights (ZURIEL 11.11.2026): while the same message is pinned in "עכשיו · המרכז" above, its numbers are shown there only (one appearance on Home).
export default function HomeFeaturedPost2029({ state, hideHighlights = false, mediaFor }) {
  const { post, loading } = state;
  const poster = mediaFor(post?.video?.poster || post?.poster, "poster");
  // The card sits far below the Home's opening screen: its video poster (a video's poster is never lazy by itself) is asked for only as the
  // reader approaches it, so it does not compete with the pinned lead's image (ZURIEL 17.11.2026). The video box keeps its size meanwhile.
  const [ref, near] = useApproach2029(true, { rootMargin: "600px 0px" });
  if (loading) return <section ref={ref} className="h29-launch-card h29-featured h29-skel" aria-hidden="true" data-home-featured="loading" />;
  if (!post) return null;
  return <section ref={ref} className="h29-launch-card h29-featured" aria-label="תיעוד מוצג" data-home-featured={post.id}>
    {post.video
      ? <video className="h29-featured-poster is-video" controls preload="none" playsInline poster={near ? poster.src : undefined} width="480" height="800" aria-label={`${post.title}. ${post.video.credit}`}>
        <source src={post.video.src} type="video/mp4" />
      </video>
      : post.poster ? <img className="h29-featured-poster" {...poster} data-home-media="poster" alt="" width="640" height="360" loading="lazy" decoding="async" /> : <span className="h29-featured-poster is-empty" aria-hidden="true">▶</span>}
    <div className="h29-featured-head">
      <Link className="h29-featured-title" to={post.href}>{post.title}</Link>
      {post.video ? <small className="h29-featured-credit">{post.video.credit}</small> : null}
      <div className="h29-featured-message" data-home-featured-message="true">
        <b>{post.messageTitle}</b>
        {post.message.map(line => <p key={line}>{line}</p>)}
      </div>
    </div>
    {hideHighlights ? (post.statement ? <p className="h29-featured-statement" data-home-featured-statement="true">{post.statement}</p> : null) : <div className="h29-featured-spots">
    {post.highlights.map(group => {
      // The number opens its own number window (the same address the rest of the site uses for a number); each phrase opens it focused on that phrase.
      const method = group.method || "רגיל";
      const numberHref = numberExpressionFocusHref(group.value, { method });
      return <div className="h29-featured-spot" data-home-featured-spot={group.value} key={group.value}>
        {numberHref ? <Link className="h29-featured-spot-value" to={numberHref} aria-label={`פתח את המספר ${group.value}`} data-home-featured-spot-link="number">{group.value}</Link>
          : <b className="h29-featured-spot-value">{group.value}</b>}
        <ul className="h29-featured-rows">{group.phrases.map(phrase => {
          const href = (group.numberOnly || []).includes(phrase) ? null : numberExpressionFocusHref(group.value, { expression: (group.expressions && group.expressions[phrase]) || phrase, method });
          return <li key={phrase}><span className="h29-featured-row-text">{href ? <Link to={href} data-home-featured-spot-link="phrase">{phrase}</Link> : phrase}</span><b className="h29-featured-row-eq">= <GemValue2029 value={group.value} phrase={(group.numberOnly || []).includes(phrase) ? null : ((group.expressions && group.expressions[phrase]) || phrase)} method={method} /></b></li>;
        })}</ul>
      </div>;
    })}
    {post.statement ? <p className="h29-featured-statement" data-home-featured-statement="true">{post.statement}</p> : null}
    </div>}
    <p className="h29-featured-note" data-home-featured-note="true">{post.note} <Link to={post.href}>{post.noteLink}</Link></p>
  </section>;
}
