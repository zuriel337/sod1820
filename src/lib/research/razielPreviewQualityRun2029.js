// The protected Raziel preview only: runs the fixed quality questions through the SAME session submit the
// panel uses, once against the candidate slot and once against the live server. It signs in nowhere and
// grants nothing: the site lock, the quota and the server decide every turn exactly as for a typed question.
// Each conversation is kept with the session's own save action, so the answers can be read afterwards.

export const QUALITY_CONVERSATIONS = Object.freeze([
  ["מה זה 358", "מה זה 26", "בדוק את ירושלים בכל השיטות", "מה הקשר בין משיח לנחש", "תן לי את דף המספר 541"],
  ["מה הקשר בין שומרים לירושלים", "תעמיק בנקודה השנייה", "תרחיב על הממצא הראשון", "תרחיב על הממצא התשיעי"],
  ["מה אתה יודע על „כוכב הדג הסגול”"],
  ["מה זה 358", "בדוק לעומק"],
  ["ברכת כהנים", "בדוק לעומק"],
]);

export const QUALITY_SERVERS = Object.freeze([
  { id: "candidate", label: "שרת המועמד" },
  { id: "live", label: "השרת החי" },
]);

// The approved ceiling for EACH server, in agorot, and the highest cost measured for one question per level
// (45 days before 2.1.2027). The level is known only after the answer, so a question is sent only while a
// deep-level one would still fit under the cap.
export const QUALITY_CAP_AGOROT = 350;
export const QUALITY_CEILING_AGOROT = Object.freeze({ fast: 16.6, deep: 65.5 });

export const qualityPredictedLevel = question => (/לעומק|תעמיק/u.test(question) ? "deep" : "fast");
export const QUALITY_TOTAL_QUESTIONS = QUALITY_CONVERSATIONS.flat().length * QUALITY_SERVERS.length;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * sessionRef.current is the live Raziel session (state + actions), re-read after every step so a finished render is seen.
 * selectServer("candidate"|"live") chooses which server the preview asks.
 */
export async function runRazielQualityRun({
  sessionRef, selectServer, onStep = () => {}, isCancelled = () => false,
  pause = () => wait(500), clock = () => Date.now(),
}) {
  const results = [];
  const saved = [];
  const capped = [];
  let done = 0;
  let stopped = null;
  try {
    for (const server of QUALITY_SERVERS) {
      selectServer(server.id);
      let spent = 0;
      let failuresInARow = 0;
      let answeredByServer = 0;
      for (const [index, questions] of QUALITY_CONVERSATIONS.entries()) {
        if (capped.includes(server.id)) break;
        if (!sessionRef.current.resetTemporarySession()) return { results, saved, capped, stopped: "session_busy" };
        await pause();
        let asked = 0;
        for (const question of questions) {
          if (isCancelled()) { stopped = "cancelled"; break; }
          const predicted = qualityPredictedLevel(question);
          if (spent + QUALITY_CEILING_AGOROT.deep > QUALITY_CAP_AGOROT) { capped.push(server.id); break; }
          onStep({ server, question, done, total: QUALITY_TOTAL_QUESTIONS });
          const startedAt = clock();
          const result = await sessionRef.current.submit({ question });
          const ms = clock() - startedAt;
          await pause();
          done += 1;
          asked += 1;
          const level = result?.response?.intelligenceLevel || null;
          const local = Boolean(result?.navigation) || (result?.ok && !result?.response);
          // A question that failed may still have been paid for, so it counts at its ceiling.
          if (!local && level !== "deterministic") spent += QUALITY_CEILING_AGOROT[level === "deep" || predicted === "deep" ? "deep" : "fast"];
          const message = [...(sessionRef.current.thread || [])].reverse().find(item => item?.role === "raziel");
          results.push({
            server: server.id, conversation: index + 1, question,
            ok: Boolean(result?.ok), error: result?.ok ? null : result?.error || "unavailable",
            level, grounding: result?.ok ? message?.grounding || null : null,
            traceId: result?.provenance?.traceId || null, ms,
            answer: result?.ok ? message?.text || null : null,
          });
          if (result?.ok) { failuresInARow = 0; answeredByServer += 1; } else failuresInARow += 1;
          // The closed candidate slot answers nothing: stop before anything is paid for on either server.
          if (server.id === "candidate" && answeredByServer === 0 && failuresInARow >= 1) { stopped = "candidate_unavailable"; break; }
          if (failuresInARow >= 3) { stopped = "repeated_failures"; break; }
        }
        if (asked && stopped !== "candidate_unavailable") {
          const kept = await sessionRef.current.saveCurrentSession();
          await pause();
          if (kept?.ok) {
            const title = `בדיקת איכות · ${server.label} · שיחה ${index + 1}`;
            await sessionRef.current.renameSavedSession(kept.session.id, title);
            await pause();
          }
          saved.push({ server: server.id, conversation: index + 1, ok: Boolean(kept?.ok), ref: kept?.session?.ref || null, error: kept?.ok ? null : kept?.error || "save_failed" });
        }
        if (stopped) return { results, saved, capped, stopped };
      }
    }
    return { results, saved, capped, stopped };
  } finally {
    selectServer("live");
  }
}
