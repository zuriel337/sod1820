import React, { useState, useMemo, useRef, useEffect } from "react";
import { elsLexiconWindowKey } from "../../lib/research/elsLexiconResearch.js";
import { nextFindingColor } from "./elsFindingColors2029.js";
import "./elsDiscoveryProfiles2029.css";
import { prepareElsLexiconAdditions } from "../../lib/research/elsLexiconResearch.js";
import { captureElsDiscoverySource, elsDiscoveryResponseMatches } from "../../lib/research/elsSavedDiscovery.js";
const displayWord = (s) => s.slice(0, -1) + ({ כ: "ך", מ: "ם", נ: "ן", פ: "ף", צ: "ץ" }[s.at(-1)] || s.at(-1));
const displayLabel = (x) =>
  x.label || x.view?.readings(x.occurrenceId).next().value?.map(displayWord).join(" ") || displayWord(x.term);
function DiscoveryChoices({ rows, axis, busy, pick, normalize }) {
  const modal = useRef(),
    [q, search] = useState(""),
    [kind, filter] = useState(""),
    [family, group] = useState(null),
    [n, more] = useState(16);
  const query = normalize(q);
  const items = useMemo(
    () =>
      rows.filter(
        (x) =>
          (!family || x.familyId === family) &&
          (!query || x.term.includes(query)) &&
          (!kind ||
            {
              long: x.term.length >= 8,
              parallel: x.skip === axis.skip,
              other: x.skip > 1,
              source: x.skip === 1,
              year: x.years?.length,
              alt: x.readingCount > 1,
            }[kind]),
      ),
    [rows, query, kind, family, axis.skip],
  );
  return (
    <>
      <button className="r29-btn is-quiet" type="button" onClick={() => modal.current.showModal()}>
        כל הגילויים · {rows.length.toLocaleString("en-US")}
      </button>
      <dialog ref={modal} className="els29-profile-list" aria-label="כל הגילויים">
        <div className="els29-profile-bar">
          <strong>מועמדים בחלון · {items.length.toLocaleString("en-US")}</strong>
          <button className="r29-btn is-quiet" type="button" onClick={() => modal.current.close()}>
            סגור
          </button>
        </div>
        <div className="els29-profile-bar">
          <input
            className="r29-input"
            placeholder="סינון בתוצאות"
            type="search"
            aria-label="סינון בתוצאות"
            value={q}
            onChange={(e) => {
              search(e.target.value);
              more(16);
            }}
          />
          <select
            className="r29-input"
            aria-label="סוג ממצא"
            value={kind}
            onChange={(e) => {
              filter(e.target.value);
              more(16);
            }}
          >
            <option value="">הכול</option>
            <option value="parallel">מקבילים</option>
            <option value="long">מ־8 אותיות</option>
            <option value="other">דילוגים</option>
            <option value="source">רצפי מקור</option>
            {rows.some((x) => x.view) && (
              <>
                <option value="alt">חלוקות נוספות</option>
                <option value="year">שנים אפשריות</option>
              </>
            )}
          </select>
        </div>
        <p>לחיצה מוסיפה את המיקום המדויק למטריצה לאחר אימות. החלוקה למילים היא הצעה.</p>
        {family && (
          <button className="r29-btn is-quiet" type="button" onClick={() => group(null)}>
            חזרה לכל המשפחות
          </button>
        )}
        {items.slice(0, n).map((x) => (
          <div key={x.term + x.hitId} className="els29-profile-row">
            <button
              className="r29-btn is-quiet"
              type="button"
              disabled={busy}
              onClick={() => {
                modal.current.close();
                pick(x);
              }}
            >
              <b>{displayLabel(x)}</b>{" "}
              <small>
                {x.skip === axis.skip ? "מקביל · " : ""}
                <bdi>{x.dir * x.skip}</bdi> · {x.start}
              </small>
            </button>
            {x.years?.map((z) => (
              <span key={z.occurrenceId}>שנה אפשרית {z.year} </span>
            ))}
            {x.view && (
              <details>
                <summary>חלוקות ({x.readingCount}) וקשרים</summary>
                <DiscoveryReadings row={x} />
                {x.familyId && (
                  <button
                    className="r29-btn is-quiet"
                    type="button"
                    onClick={() => {
                      search("");
                      filter("");
                      group(x.familyId);
                      more(16);
                      modal.current.scrollTop = 0;
                    }}
                  >
                    ביטויים קשורים
                  </button>
                )}
              </details>
            )}
          </div>
        ))}
        {items.length > n && (
          <button className="r29-btn is-quiet" type="button" onClick={() => more(n + 24)}>
            עוד תוצאות
          </button>
        )}
      </dialog>
    </>
  );
}
function DiscoveryReadings({ row }) {
  const [limit, more] = useState(8);
  const labels = [];
  for (const tokens of row.view.readings(row.occurrenceId)) {
    labels.push(tokens.map(displayWord).join(" "));
    if (labels.length >= limit) break;
  }
  return (
    <p>
      {labels.join(" · ")}{" "}
      {limit < row.readingCount && (
        <button className="r29-btn is-quiet" type="button" onClick={() => more(limit + 12)}>
          עוד חלוקות
        </button>
      )}
    </p>
  );
}

// A discovery belongs to a single verified axis and window. The engine
// still owns letter verification, changes to findings and persistence.
export function useElsDiscoveryProfiles({
  engineState,
  discoveryWindow,
  foldScanWindow,
  searchRequest,
  researchWorkspace,
  setLensRequest,
  focusEngineDiscovery,
  requestFindingsChange,
  palette,
  discoveryDisabled,
  resetPresentation,
  matrixBusy,
  normalize,
  active,
  userId,
}) {
  const [profileId, setProfileId] = useState("old");
  const [result, setResult] = useState(null),
    [waiting, setWaiting] = useState(false);
  const [note, setNote] = useState(""),
    [focused, setFocused] = useState(null);
  const currentJob = useRef(null),
    reply = useRef(null),
    latest = useRef(null);
  const windowKey = elsLexiconWindowKey(discoveryWindow);
  const currentResult = result?.key === windowKey && result?.profile === profileId ? result : null;
  const stop = () => {
    const job = currentJob.current;
    job?.abort();
    if (reply.current) {
      const { id, reject } = reply.current;
      reply.current = null;
      setLensRequest({ lens: "matrix-lexicon", target: { scanId: id, cancel: true } });
      reject(Error("cancel"));
    }
    currentJob.current = null;
    setWaiting(false);
  };
  const clear = () => {
    stop();
    setResult(null);
    setFocused(null);
    setNote("");
  };
  useEffect(() => {
    clear();
  }, [windowKey, searchRequest?.seq, researchWorkspace, active, userId]);
  useEffect(
    () => () => {
      currentJob.current?.abort();
      reply.current?.reject(Error("unmounted"));
      reply.current = null;
    },
    [],
  );
  const receive = (msg) => {
    const pending = reply.current;
    if (typeof msg.target?.scanId !== "string" || !msg.target.scanId.startsWith("profile-")) return false;
    if (!pending || pending.id !== msg.target.scanId) return true;
    if (msg.pending) {
      const c = msg.coverage;
      if (c?.totalSegments) setNote("נסרקו " + c.completedSegments + " מתוך " + c.totalSegments + " מקטעים");
      return true;
    }
    reply.current = null;
    if (msg.ok && msg.target.profile === pending.profile && elsDiscoveryResponseMatches(pending.source, msg))
      pending.resolve(msg);
    else pending.reject(Error(msg.reason || "stale"));
    return true;
  };
  const isShown = (state, x) => {
    if (!x?.term) return false;
    const word = state?.findings?.find((w) => w.t === x.term);
    return [...(word?.hits || []), ...(word?.sourceHits || [])].some(
      (h) => h.hitId === x.hitId && h.selected && (h.verified || h.kind === "source-sequence"),
    );
  };
  const addFinding = (item, data) => {
    const state = latest.current;
    if (!state || !elsDiscoveryResponseMatches(captureElsDiscoverySource(state, state), data)) return;
    const x = {
      ...item,
      positions: item.positions || Array.from(item.term, (_, i) => item.start + i * item.dir * item.skip),
    };
    if (isShown(state, x)) {
      setFocused(x);
      return;
    }
    if (item.view && !item.language) {
      const match = item.view.get(item.occurrenceId);
      if (
        !match ||
        item.hitId !== [item.skip, item.dir, item.start].join("_") ||
        match.term !== item.term ||
        match.start !== item.start ||
        match.skip !== item.skip ||
        match.dir !== item.dir
      )
        return;
      const findings = state.findings.map((w) => ({ t: w.t, color: w.color }));
      let word = findings.find((w) => w.t === item.term);
      if (!word) {
        if (findings.length >= 24) {
          setNote("כבר מסומנים 24 ממצאים. הסירו ממצא לפני הוספה.");
          return;
        }
        word = { t: item.term, color: nextFindingColor(findings, palette) };
        findings.push(word);
      }
      word.addShown = [item.hitId];
      requestFindingsChange(findings, { preserveRead: true, pending: true });
    } else {
      const prepared = prepareElsLexiconAdditions(
        state,
        { ...data, plan: item.language ? data.plan : { mode: "words" }, items: [item] },
        [item],
        (words) => nextFindingColor(words, palette),
      );
      if (!prepared.findings) {
        setNote(prepared.error === "limit" ? "כבר מסומנים 24 ממצאים." : "המיקום השתנה. הפעילו גילוי מחדש.");
        return;
      }
      requestFindingsChange(prepared.findings, { preserveRead: true, pending: true });
    }
    setFocused(x);
  };
  latest.current = discoveryWindow;
  useEffect(() => {
    if (!currentResult || !focused || !isShown(engineState, focused)) return;
    focusEngineDiscovery(focused);
  }, [focused, isShown(engineState, focused || {})]);
  const start = async () => {
    if (!active || discoveryDisabled || currentJob.current || !windowKey) return;
    const source = captureElsDiscoverySource(engineState, discoveryWindow);
    if (!source || !["old", "blend", "lab", "clean", "site"].includes(profileId)) return;
    resetPresentation();
    clear();
    const job = (currentJob.current = new AbortController()),
      signal = job.signal;
    const run = (profile) =>
      new Promise((resolve, reject) => {
        signal.throwIfAborted();
        const id = "profile-" + crypto.randomUUID();
        reply.current = { id, source, profile, resolve, reject };
        setLensRequest({
          lens: "matrix-lexicon",
          target: {
            scanId: id,
            profile,
            hitId: engineState.axis.hitId,
            scope: engineState.scope,
            plan: { mode: "language", clean: profile === "clean", maxDistance: 120 },
            finishWindow: profile !== "old",
            ...(foldScanWindow ? { foldWindowId: foldScanWindow.id } : {}),
            ...(["lab", "blend"].includes(profile) ? { research: "els-matrix-research-v1" } : {}),
          },
        });
      });
    const present = (rows, data) => {
      signal.throwIfAborted();
      setResult({
        key: windowKey,
        profile: profileId,
        rows,
        data: { ok: true, origin: data.origin, box: data.box, plan: data.plan },
      });
    };
    setWaiting(true);
    setNote("קורא את אותיות החלון…");
    const timer = setTimeout(() => {
      if (currentJob.current === job) {
        stop();
        setNote("הסריקה נעצרה במגבלת הזמן. אפשר להקטין את החלון.");
      }
    }, 120000);
    try {
      let head = [];
      if (profileId === "old" || profileId === "blend") {
        const sample = await run("old");
        head = sample.items;
        present(head, sample);
        const first = head.find((x) => !isShown(engineState, x)) || head[0];
        if (first) addFinding(first, sample);
        setNote(head.length ? "" : "אין ביטוי מתאים בדגימה המקורית.");
        if (profileId === "old") return;
      }
      setNote("מכין סריקה מורחבת…");
      const data = await run(profileId);
      signal.throwIfAborted();
      if (profileId === "site" || profileId === "clean") {
        present(data.items.concat(data.words || []), data);
        const first = data.items.find((x) => !isShown(engineState, x)) || data.items[0];
        if (first) addFinding(first, data);
        setNote(
          !data.coverage.complete || data.wordsComplete === false
            ? "כיסוי חלקי"
            : data.items.length
              ? ""
              : "אין הצעות בחלון זה.",
        );
        return;
      }
      const { projectDiscoveryWindow } = await import("../../lib/research/elsDiscoveryProfiles.js");
      signal.throwIfAborted();
      const { rows, complete } = await projectDiscoveryWindow(
        { source, data, scanId: data.target.scanId },
        head,
        signal,
        (i, n) => setNote("עיבוד קווים " + i + " / " + n),
      );
      present(rows, data);
      if (!head.length && rows.length) addFinding(rows[0], data);
      setNote(!complete ? "כיסוי חלקי" : rows.length ? "" : "לא נמצאו ממצאים בחלון.");
    } catch (e) {
      if (signal.aborted) return;
      setNote(
        e.message === "window-too-large" ? "החלון גדול מדי. הקטינו אותו." : "הסריקה לא הושלמה. בדקו את החלון ונסו שוב.",
      );
    } finally {
      clearTimeout(timer);
      if (currentJob.current === job) {
        currentJob.current = null;
        setWaiting(false);
      }
    }
  };

  const selector = (
    <select
      className="els29-profile-picker r29-input"
      disabled={discoveryDisabled && !waiting}
      value={profileId}
      aria-label="שיטת הגילוי"
      onChange={(e) => {
        clear();
        resetPresentation();
        setProfileId(e.target.value);
      }}
    >
      <option value="old">גילוי מקורי</option>
      <option value="blend">משולב</option>
      <option value="lab">מעבדה</option>
      <option value="clean">גילוי נקי</option>
      <option value="site">פרופיל האתר</option>
    </select>
  );
  const outcome = (waiting || note || currentResult) && (
    <div className="els29-profile-status" role="status">
      {focused && currentResult && (
        <strong>
          {displayLabel(focused)} · {isShown(engineState, focused) ? "מסומן" : matrixBusy ? "באימות" : "טרם אומת"}
        </strong>
      )}
      {note && <span>{note}</span>}
      {waiting && (
        <button
          className="r29-btn is-quiet"
          type="button"
          onClick={() => {
            stop();
            setNote("הסריקה נעצרה");
          }}
        >
          עצור
        </button>
      )}
      {currentResult?.rows.length > 0 && (
        <DiscoveryChoices
          key={windowKey + profileId}
          rows={currentResult.rows}
          axis={engineState.axis}
          busy={matrixBusy}
          normalize={normalize}
          pick={(item) => addFinding(item, currentResult.data)}
        />
      )}
    </div>
  );
  return { selector, outcome, start, receive, waiting, site: profileId === "site", clear };
}
