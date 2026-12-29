import WaitingLine from "../WaitingLine.jsx";
import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { use2029Shell } from "../experience2029/Sod2029Shell.jsx";
import { numberWorldHref } from "../../lib/research/numberWorldMaterial2029.js";
import { returnDecision, worldReturnLinkState } from "../../lib/historyEntryMemory2029.js";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";

const Actions = lazy(() => import("./WorldReaderActions2029.jsx"));

function textTarget(label, element, end = element) {
  if (!label || label.length > 120 || !/[\p{L}\d]/u.test(label)) return null;
  const number = /^\d+$/.test(label) && Number.isSafeInteger(Number(label));
  const source = element.closest("[data-world-reader-source]");
  const carrier = source?.contains(end) ? source : null;
  const known = element.closest("[data-world-reader-expression]");
  const exact = known?.dataset.worldReaderExpression === label;
  const value = number ? Number(label) : exact && known.dataset.worldReaderValue ? Number(known.dataset.worldReaderValue) : null;
  return {
    id: number ? String(value) : label, label, type: number ? "number" : "phrase",
    expression: number ? null : label, resultValue: value,
    method: exact ? known.dataset.worldReaderMethod : null,
    locator: (element.closest("[id]")?.id || carrier?.id) ?? null,
    sourceRef: carrier?.dataset.worldReaderSource || null,
    sourceHref: carrier?.dataset.worldReaderHref || null,
    findingId: carrier?.dataset.worldReaderFinding || null,
    followTopic: carrier?.dataset.worldReaderTopic || null,
  };
}

const elementOf = (node) => node?.nodeType === 1 ? node : node?.parentElement;

export default function WorldReadingSelection2029() {
  const location = useLocation();
  const navigate = useNavigate();
  const shell = use2029Shell(), research = useResearch();
  const openNumber = useRef(null);
  // Gem operands are spans. The common scroll restorer can see their
  // row, but a keyboard selection is not a link click. Keep the exact
  // member only for the entry that opened it, without storing content.
  const seriesPress = useRef(null);
  // מספר או ביטוי עם ערך פותחים ישר את חלונית המספר הקנונית, עם המקור והמקום. שאר פעולות הקריאה נשארות תחת "בחרת", מיד אחריה.
  openNumber.current = shell?.openNumber && ((target) => {
    const href = `${location.pathname}${location.search}${target.locator ? `#${target.locator}` : location.hash}`;
    research.updateResearchContext?.((current) => ({ returnTo: { href, label: "חזרה למקום הקריאה בעולם", subject: current?.subject, selection: current?.selection, lens: current?.lens, dimensions: current?.dimensions, journey: current?.journey } }));
    const value = String(target.resultValue);
    shell.openNumber({ type: "number", id: value, label: value, resultValue: target.resultValue, expression: target.expression, method: target.method, locator: target.locator && `#${target.locator}`, source: target.sourceRef || "world", href: target.sourceHref });
  });
  const [selection, setSelection] = useState(null);
  const [opened, setOpened] = useState(null);
  const cue = useRef(null);
  useEffect(() => {
    function readSelection() {
      // A native modal can collapse the range. Keep its actual opener mounted
      // until focus has returned, without keeping a selection across entries.
      if (opened?.route === location.key && opened.trigger === cue.current) return;
      const active = window.getSelection();
      const start = elementOf(active?.anchorNode);
      const end = elementOf(active?.focusNode);
      const main = start?.closest(".sod29-main");
      const excluded = "input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=dialog],#world-all-research,[data-world-reader-private]";
      const crossesRestricted = main && active?.rangeCount && !active.isCollapsed &&
        Array.from(main.querySelectorAll("#world-all-research,[data-world-reader-private]"))
          .some(node => active.getRangeAt(0).intersectsNode(node));
      const label = !crossesRestricted && !active?.isCollapsed && main?.contains(end) && !start.closest(excluded) && !end.closest(excluded)
        ? active.toString().trim() : "";
      const target = label ? textTarget(label, start, end) : null;
      setSelection(target ? { target, route: location.key } : null);
    }
    // Series members are navigation inside the World, including when the
    // series is shown on the full tree. Leave all other gem controls alone.
    function openSeriesMember(event) {
      const key = event.type === "keydown";
      if (event.defaultPrevented || (key ? !["Enter", " "].includes(event.key) : event.button !== 0)) return false;
      const operand = event.target.closest?.('[data-gem-operand="value"][data-gem]');
      const row = operand?.closest('#world-room-series li[id^="world-series-"]');
      if (!row) return false;
      const href = new URL(numberWorldHref({ value: operand.dataset.gem, kind: "findings" }), window.location.origin);
      href.searchParams.set("sequence", row.id.slice("world-series-".length));
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return true;
      seriesPress.current = { entry: location.key, row: row.id, value: operand.dataset.gem };
      navigate(href.pathname + href.search + href.hash, {
        state: worldReturnLinkState(location.pathname + location.search + "#" + row.id),
      });
      return true;
    }
    function openTerm(event) {
      if (openSeriesMember(event)) return;
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const term = event.target.closest?.("[data-world-reader-term]");
      if (!term?.closest(".sod29-main") || term.closest("#world-all-research,[data-world-reader-private]")) return;
      const target = textTarget(term.dataset.worldReaderTerm, term);
      if (!target) return;
      event.preventDefault();
      if (target.resultValue != null && openNumber.current) {
        event.stopPropagation();
        openNumber.current(target);
        setSelection({ target, route: location.key });
        return;
      }
      setOpened({ target, trigger: term, route: location.key });
    }
    document.addEventListener("selectionchange", readSelection);
    document.addEventListener("click", openTerm, true);
    document.addEventListener("keydown", openSeriesMember, true);
    return () => {
      document.removeEventListener("selectionchange", readSelection);
      document.removeEventListener("click", openTerm, true);
      document.removeEventListener("keydown", openSeriesMember, true);
    };
  }, [opened, location.key, location.pathname, location.search, navigate]);

  useEffect(() => {
    const pressed = seriesPress.current?.entry === location.key ? seriesPress.current : null;
    const saved = returnDecision().anchor;
    const series = saved?.id?.startsWith("world-series-") ? saved : null;
    const locator = pressed?.row || series?.id || (location.state?.sodEntryArrival === "exact_return" ? location.hash.slice(1) : null);
    if (!locator) return;
    let frame;
    const reveal = () => {
      const item = document.getElementById(locator);
      // The series may arrive after the normal locator timeout. Observe
      // only this history entry, until its room resolves (even if the
      // row is no longer available), or until the reader moves away.
      if (!item?.getClientRects().length) {
        if (pressed && document.querySelector('.wr29[aria-busy="false"] #world-room-series')) {
          seriesPress.current = null;
          observer.disconnect();
        }
        return;
      }
      const member = pressed && Array.from(item.querySelectorAll('[data-gem-operand="value"]'))
        .find(el => el.dataset.gem === pressed.value);
      observer.disconnect();
      if (pressed && !member) {
        seriesPress.current = null;
        return;
      }
      frame = requestAnimationFrame(() => {
        if (pressed) seriesPress.current = null;
        if (pressed || series) {
          const target = member || series?.path?.reduce((node, index) => node?.children[index], item);
          if (document.activeElement === document.body) target?.focus({ preventScroll: true });
          return;
        }
        item.scrollIntoView({ block: "center" });
        item.focus({ preventScroll: true });
      });
    };
    const observer = new MutationObserver(reveal);
    observer.observe(document.querySelector(".sod29-main") || document.body, { childList: true, subtree: true });
    reveal();
    const timeout = pressed ? undefined : setTimeout(() => observer.disconnect(), 5000);
    return () => { observer.disconnect(); clearTimeout(timeout); cancelAnimationFrame(frame); };
  }, [location.key, location.state]);

  const current = opened?.route === location.key ? opened : null;
  const picked = selection?.route === location.key ? selection.target : null;
  return <>
    {picked ? <button data-action-id="world.selection" ref={cue} hidden={Boolean(current)} className="sod29-selection-cue" type="button" aria-haspopup="dialog"
      onPointerDown={(event) => event.preventDefault()}
      onClick={(event) => setOpened({ target: picked, trigger: event.currentTarget, route: location.key })}>
      <small>בחרת</small><strong>{picked.label}</strong><span>פעולות</span>
    </button> : null}
    {current ? <Suspense fallback={<WaitingLine className="sod29-selection-cue">פותח פעולות…</WaitingLine>}>
      <Actions {...current} onClose={() => setOpened(null)} />
    </Suspense> : null}
  </>;
}
