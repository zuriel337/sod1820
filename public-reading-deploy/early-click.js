// Early click on a stated gematria value in an article-first Post (E1, ZURIEL 8.12.2026; finding d72738c6).
// The first document carries the article before the app has started: its value buttons have no handler until the Post page adopts the
// article. A click in that gap did nothing. This inline script (classic, runs while the document is parsed) remembers the LAST such click and
// nothing else: no network, no storage, no measurement. The Post page takes it once, in the layout effect that adopts the article
// (src/lib/research/earlyArticleClick2029.js), checks that it is still the same place, the same value and recent, and replays it as one click.
// What is remembered: only a trusted primary click without modifiers, on a button (or role=button) with a numeric data-gem inside the first
// document's article; links are never captured (they navigate on their own). The page that never adopts the article leaves it unused.
export const EARLY_CLICK_GLOBAL = "__sodEarlyClick";
export function earlyArticleClickScript2029() {
  return `<script>(function(d,w){var q=w.${EARLY_CLICK_GLOBAL}={c:null,done:false};d.addEventListener("click",function(e){try{if(q.done||!e.isTrusted||e.button||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;var t=e.target&&e.target.closest&&e.target.closest("#sod29-ssr-article [data-gem]");if(!t||!(t.tagName==="BUTTON"||t.getAttribute("role")==="button"))return;var g=t.getAttribute("data-gem")||"";if(!/^\\d[\\d,]*$/.test(g))return;var a=d.querySelectorAll("#sod29-ssr-article [data-gem]"),i=0;for(var k=0;k<a.length&&a[k]!==t;k++)if(a[k].getAttribute("data-gem")===g)i++;q.c={n:t,g:g,i:i,x:(t.textContent||"").trim().slice(0,60),p:location.pathname+location.search,t:Date.now()}}catch(_){}},true)})(document,window)</script>`;
}
