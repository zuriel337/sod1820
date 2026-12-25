// Number reading shown while it is written (ZURIEL 25.12.2026). Opt-in by the request header `Accept: text/event-stream`; without it the answer is the same
// single JSON as before, so a client or a public worker that does not know the header keeps working. The stream carries `event: text` (the already cleaned
// text so far) and ends with `event: done`, whose data is exactly the JSON answer: that envelope, not the preview, is the reading. No I/O of its own.
import { filterNumberReading } from "./numberReading.js";

export const NUMBER_STREAM_TYPE = "text/event-stream";
export const wantsNumberStream = (req) => req.method === "POST" && String(req.headers.get("accept") || "").includes(NUMBER_STREAM_TYPE);

// The part of a growing answer whose sentences are finished: up to the last line break, or the last sentence end that is already followed by a space.
export function finishedLength(raw) {
  const text = String(raw ?? "");
  let end = text.lastIndexOf("\n") + 1;
  const mark = /[.!?׃](?=\s)/gu;
  for (let m = mark.exec(text); m; m = mark.exec(text)) end = Math.max(end, m.index + 1);
  return end;
}

// Turns the raw deltas of the model into the text the reader may see: only finished sentences, each already through the number reading's own rules.
// `push` returns the event to send ({add} continues the shown text, {text} replaces it) or null when nothing new may be shown.
export function numberPreview(rules) {
  let raw = "", done = 0, shown = "";
  return {
    push(delta) {
      raw += String(delta ?? "");
      const end = finishedLength(raw);
      if (end <= done) return null;
      done = end;
      const next = filterNumberReading(raw.slice(0, end), rules).text;
      if (!next || next === shown) return null;
      const event = next.startsWith(shown) ? { add: next.slice(shown.length) } : { text: next };
      shown = next;
      return event;
    },
  };
}

// Reads one streamed Messages API answer into the same {text, usage, stop_reason} a single answer gives. A broken stream is `provider_stream` (tokens may
// have been billed, so it is never reported as an unbilled HTTP failure).
export async function readModelStream(response, onDelta) {
  let text = "", usage, stop, buffer = "", complete = false, failed = false;
  const take = (line) => {
    if (!line.startsWith("data:")) return;
    let event;
    try { event = JSON.parse(line.slice(5)); } catch { return; }
    if (event.type === "message_start") usage = { ...(event.message?.usage || {}) };
    else if (event.type === "content_block_delta" && event.delta?.type === "text_delta") { text += event.delta.text; onDelta?.(event.delta.text); }
    else if (event.type === "message_delta") {
      stop = event.delta?.stop_reason ?? stop;
      // Only real counts replace earlier ones: a null must not erase the input count of message_start.
      usage = { ...(usage || {}), ...Object.fromEntries(Object.entries(event.usage || {}).filter(([, v]) => v != null)) };
    }
    else if (event.type === "message_stop") complete = true;
    else if (event.type === "error") failed = true;
  };
  try {
    const reader = response.body.getReader(), decoder = new TextDecoder();
    for (;;) {
      const { value, done } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = done ? "" : lines.pop();
      lines.forEach(take);
      if (done) break;
    }
  } catch { failed = true; }
  if (failed || !complete) return { error: "provider_stream" };
  return { text: text.trim() || null, usage, stop_reason: stop };
}

// Runs the ordinary handler and delivers its JSON answer as the last event of a stream. A visitor who leaves stops receiving, not the handler: the budget
// settlement and the quota hold are finished exactly as for a single answer.
export function streamNumberAnswer(run, headers, keepAlive = (work) => work) {
  const encoder = new TextEncoder();
  let open = true;
  const body = new ReadableStream({
    start(controller) {
      const send = (event, data) => {
        if (!open) return;
        try { controller.enqueue(encoder.encode(`event: ${event}\ndata: ${typeof data === "string" ? data : JSON.stringify(data)}\n\n`)); } catch { open = false; }
      };
      keepAlive((async () => {
        try {
          const answer = await run((data) => send("text", data));
          send("done", (await answer.text()).replace(/[\r\n]+/g, " "));
        } catch {
          send("done", { analysis: null, error: "provider_unavailable" });
        }
        if (open) { open = false; try { controller.close(); } catch { /* already closed */ } }
      })());
    },
    cancel() { open = false; },
  });
  return new Response(body, { headers: { ...headers, "Content-Type": `${NUMBER_STREAM_TYPE}; charset=utf-8`, "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
