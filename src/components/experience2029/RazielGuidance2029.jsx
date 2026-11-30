import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { GUIDANCE, GUIDANCE_PARAM, guidanceHref, readGuidance } from "./razielGuidanceSteps2029.js";
import "./royal2029.css";
import "./razielGuidance2029.css";

export function RazielGuideMenu2029({ go }) {
  return <section className="r29 r29-hall sod29-guidance" aria-label="הדרכה חיה עם רזיאל">
    <b>הדרכה חיה</b>
    <p>בחרו פעולה ואכוון אתכם על המסך.</p>
    <div className="r29-btn-group">
      {Object.entries(GUIDANCE).map(([id, guide]) => <button key={id} className="r29-btn is-quiet" type="button"
        onClick={() => go(guidanceHref(guide.entry, id, 0))}>{guide.title}</button>)}
    </div>
  </section>;
}

function visible(selector) {
  if (!selector) return null;
  return [...document.querySelectorAll(selector)].find(node => node.getClientRects().length > 0) || null;
}

function observedResult(key) {
  if (key === "regular-result") {
    const result = visible("[aria-label='התוצאה הפעילה']");
    return result?.querySelector("strong")?.textContent.trim() === "376"
      && result?.querySelector("b")?.textContent.trim() === "רגיל"
      && result?.querySelector("span")?.textContent.trim() === "שלום";
  }
  if (key === "calculation") return Boolean(visible("[aria-label='התוצאה הפעילה']"));
  if (key === "matrix") return Boolean(visible("[aria-label^='מטריצת ELS עבור']"));
  return true;
}

function PracticeSave({ sample, term }) {
  const [description, setDescription] = useState("");
  const [saved, setSaved] = useState("");
  const [opened, setOpened] = useState(false);
  return <div className="sod29-guidance-practice">
    <p>{sample ? "מופע להמחשה בלבד · משיח" : `המונח שבחרתם · ${term}`}</p>
    <form onSubmit={event => {
      event.preventDefault();
      if (!description.trim()) return;
      setSaved(description.trim());
      setOpened(false);
    }}>
      <label className="r29-field">
        <span className="r29-field-label">מה ראיתם בצופן?</span>
        <input className="r29-input" required maxLength={140} value={description} onChange={event => setDescription(event.target.value)} />
      </label>
      <div className="r29-btn-group">
        <button className="r29-btn is-primary" type="submit" disabled={!description.trim()}>שמור בתרגול</button>
      </div>
    </form>
    {saved && <>
      <p className="r29-status" data-state="success" role="status">התרגול נשמר בלשונית.</p>
      <div className="r29-btn-group">
        <button className="r29-btn is-quiet" type="button" onClick={() => setOpened(value => !value)}
          aria-expanded={opened}>פתח את התרגול השמור</button>
      </div>
      {opened && <p>{saved}</p>}
    </>}
  </div>;
}

export default function RazielGuidance2029({ go }) {
  const location = useLocation();
  const active = readGuidance(location.search, location.pathname);
  const [sample, setSample] = useState(false);
  const [matrixTerm, setMatrixTerm] = useState("");
  const [cue, setCue] = useState({ target: null, ready: false });
  const card = useRef(null);
  const id = active?.id;
  const index = active?.index;
  const step = active?.guide.steps[index];
  const advance = href => go(guidanceHref(href, id, index + 1));
  const here = location.pathname + location.search + location.hash;
  const close = () => {
    const search = new URLSearchParams(location.search);
    search.delete(GUIDANCE_PARAM);
    go(location.pathname + (search.size ? "?" + search : "") + location.hash, { preserve: false });
  };

  useEffect(() => {
    if (!step?.target) return;
    let frame;
    let target;
    function inspect() {
      target?.removeAttribute("data-raziel-guide-target");
      target = visible(step.target);
      target?.setAttribute("data-raziel-guide-target", "");
      const ready = observedResult(step.ready);
      setCue(current => current.target === target && current.ready === ready ? current : { target, ready });
    }
    const content = card.current?.closest("main");
    if (!content) return;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(inspect);
    };
    const observer = new MutationObserver(update);
    observer.observe(content, { childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ["data-preview-state", "aria-label", "hidden", "data-calculation-selection", "disabled"] });
    content.addEventListener("input", update);
    inspect();
    return () => {
      observer.disconnect();
      content.removeEventListener("input", update);
      cancelAnimationFrame(frame);
      target?.removeAttribute("data-raziel-guide-target");
    };
  }, [id, index, step, location.key]);

  const selector = step?.target;
  const target = selector && cue.target?.matches(selector) && cue.target.isConnected ? cue.target : null;
  useEffect(() => {
    if (!target || (!step.route && !step.source)) return;
    const follow = event => {
      if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (step.source) {
        window.setTimeout(() => go(guidanceHref(here, id, index + 1)), 0);
      } else {
        event.preventDefault();
        go(guidanceHref(target.getAttribute("href"), id, index + 1));
      }
    };
    target.addEventListener("click", follow);
    return () => target.removeEventListener("click", follow);
  }, [go, here, id, index, step, target]);

  if (!active) return null;
  const practice = id === "cipher" && index === 2;
  const last = index === active.guide.steps.length - 1;
  const reveal = () => {
    target.scrollIntoView({ block: "center", behavior: "instant" });
    const rect = target.getBoundingClientRect();
    const guideBottom = card.current.getBoundingClientRect().bottom;
    const dock = document.querySelector("[data-raziel-anchor]");
    const dockTop = dock?.getBoundingClientRect().top || window.innerHeight;
    if (guideBottom < dockTop && (rect.top < guideBottom || rect.bottom > dockTop)) {
      const visibleCenter = (Math.max(0, guideBottom) + dockTop) / 2;
      window.scrollBy({ top: (rect.top + rect.bottom) / 2 - visibleCenter, behavior: "instant" });
    }
    target.focus?.({ preventScroll: true });
  };
  const next = () => {
    if (step.route) {
      const href = target?.getAttribute("href");
      if (href) advance(href);
    } else {
      if (id === "cipher" && index === 0) {
        setMatrixTerm(visible("#els29-query input")?.value || "");
      }
      advance(here);
    }
  };

  return <section ref={card} dir="rtl" className="r29 r29-hall sod29-guidance sod29-guidance-card" aria-label="הדרכה חיה עם רזיאל" data-raziel-guide={id} data-step={index}>
    <div className="sod29-guidance-heading"><strong>רזיאל · {active.guide.title}</strong>
      <small className="r29-hint">{index + 1} מתוך {active.guide.steps.length}</small>
    </div>
    <b role="status">{step.title}</b>
    <p>{step.detail}</p>
    {practice && <PracticeSave sample={sample || !matrixTerm} term={matrixTerm} />}
    <div className="r29-btn-group">
      {target && <button className="r29-btn is-quiet" type="button" onClick={reveal}>הצבע על הפעולה</button>}
      {step.source && target ? <a className="r29-btn is-primary" href={target.href} target="_blank" rel="noreferrer"
        onClick={() => window.setTimeout(() => advance(here), 0)}>פתח את המקור</a> : null}
      {!last && !step.source && <button className="r29-btn is-primary" type="button"
        disabled={step.route ? !target : Boolean(step.ready && !cue.ready)} onClick={next}>
        {id === "cipher" && index === 1 ? "לתרגול שמירה" : "להמשך"}</button>}
      {id === "cipher" && index === 0 && <button className="r29-btn is-quiet" type="button"
        onClick={() => { setSample(true); go(guidanceHref(here, id, 2)); }}>תרגל שמירה עם דוגמה</button>}
      <button className="r29-btn is-quiet" type="button" onClick={close}>{last ? "סיום ההדרכה" : "יציאה מההדרכה"}</button>
    </div>
  </section>;
}
