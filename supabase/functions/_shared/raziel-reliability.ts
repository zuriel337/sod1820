// ============================================================================
// חוקת רזיאל · שלב 3 — מעטפת reliability קנונית משותפת
// ----------------------------------------------------------------------------
// מנגנון retry/timeout/fallback אחד, שנגזר מ«זהב-התקן» של number-researcher
// (הערוץ היחיד שהחזיק את שלושת המנגנונים בתהליך). זהו ה«שומר» המשותף:
// לעולם לא כשל שקט (never_silent) — תמיד מוחזר טקסט מהותי, לעולם לא null.
//
// חיבור ראשון: ai-analyze persona="raziel" בלבד (RAZIEL_2029_NATIVE_CHAT_FAST_DEEP_V1).
//    שאר הערוצים טרם מחוברים — חיבורם = שלב עתידי, אחרי הוכחת-שקילות ואישור צוריאל.
//
// עקרון-הפרדה: המעטפת מספקת את ה*מנגנון* (ניסיונות/backoff/timeout/never_silent).
//   ה*תוכן* של תשובת-הגיבוי (guardian) נשאר של הערוץ — הערוץ מעביר buildFallback
//   → כך הפורמט/הקול/החתימה של כל ערוץ נשמרים (לא משנים פורמט תשובה).
// ============================================================================

export interface ReliabilityPolicy {
  retries: number;        // מספר ניסיונות (ברירת-מחדל 3)
  backoffMs: number[];    // המתנה לפני ניסיון i (i≥1). [700,1600] = זהב-התקן
  timeoutMs: number;      // timeout לכל ניסיון (AbortController). 45000 = זהב-התקן
}

// ברירת-המחדל הקנונית — זהה ל-shared.reliability ב-raziel_config (config_version≥1)
export const CANONICAL_RELIABILITY: ReliabilityPolicy = {
  retries: 3,
  backoffMs: [700, 1600],
  timeoutMs: 45000,
};

export interface CallClaudeArgs {
  apiKey: string;
  model: string;
  system: string;
  user: string;
  maxTokens: number;
  // guardian של הערוץ: מרכיב תשובת-גיבוי מהותית מהעובדות שכבר בידנו.
  // reason ∈ {'timeout','overload','empty','error'} כדי לנסח בהתאם. חובה שיחזיר טקסט לא-ריק.
  buildFallback: (reason: string) => string;
  policy?: Partial<ReliabilityPolicy>;
  // hook אופציונלי לתיעוד ניסיון (לא חובה) — לצורך Replay/לוגים בעתיד.
  onAttempt?: (info: { attempt: number; status: number | null; error: string | null }) => void;
  // The site's own daily AI budget: every attempt can bill, so each one is reserved before the call and settled after it (the database owns the caps).
  meter?: AttemptMeter;
}

export interface AttemptMeter {
  hold: (model: string, inputChars: number, maxTokens: number) => Promise<any>;
  settle: (held: any, model: string, outcome: "ok" | "not_billed" | "unknown", usage?: unknown) => Promise<void>;
}

export interface CallClaudeResult {
  text: string;          // לעולם לא ריק — או תשובת-המודל או ה-guardian
  degraded: boolean;     // true אם נפלנו ל-guardian
  attempts: number;      // כמה ניסיונות בוצעו בפועל
  reason: string | null; // סיבת-הכשל האחרונה אם degraded
  usage?: { input_tokens?: number; output_tokens?: number }; // usage מצטבר של Anthropic על כל ניסיונות HTTP-200 (גם כש-degraded אם היה חיוב) — ללוג-טוקנים/trace
}

const TRANSIENT_HTTP = new Set([408, 409, 425, 429, 500, 502, 503, 504]);

/**
 * קריאה אמינה ל-Anthropic עם המעטפת הקנונית.
 * לעולם לא זורק ולעולם לא מחזיר טקסט ריק — never_silent מובטח ע״י buildFallback.
 */
export async function callClaudeReliable(args: CallClaudeArgs): Promise<CallClaudeResult> {
  const pol: ReliabilityPolicy = {
    retries: args.policy?.retries ?? CANONICAL_RELIABILITY.retries,
    backoffMs: args.policy?.backoffMs ?? CANONICAL_RELIABILITY.backoffMs,
    timeoutMs: args.policy?.timeoutMs ?? CANONICAL_RELIABILITY.timeoutMs,
  };

  let lastReason: string | null = null;
  let attempts = 0;
  let usageAcc: { input_tokens: number; output_tokens: number } | undefined;
  const addUsage = (u: any) => {
    if (!u || typeof u !== "object") return;
    usageAcc = {
      input_tokens: (usageAcc?.input_tokens || 0) + (Number(u.input_tokens) || 0),
      output_tokens: (usageAcc?.output_tokens || 0) + (Number(u.output_tokens) || 0),
    };
  };

  for (let attempt = 0; attempt < pol.retries; attempt++) {
    attempts = attempt + 1;
    // backoff לפני ניסיון-חוזר (זהב-התקן: 700 ואז 1600)
    if (attempt > 0) {
      const wait = pol.backoffMs[attempt - 1] ?? pol.backoffMs[pol.backoffMs.length - 1] ?? 0;
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    }

    const held = args.meter ? await args.meter.hold(args.model, String(args.system ?? "").length + String(args.user ?? "").length, args.maxTokens) : null;
    if (held && !held.allowed) { lastReason = held.error; break; }
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), pol.timeoutMs);
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": args.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: args.model,
          max_tokens: args.maxTokens,
          system: args.system,
          messages: [{ role: "user", content: args.user }],
        }),
        signal: ctrl.signal,
      });
      clearTimeout(to);

      if (!resp.ok) {
        await args.meter?.settle(held, args.model, "not_billed");
        lastReason = `http_${resp.status}`;
        args.onAttempt?.({ attempt: attempts, status: resp.status, error: lastReason });
        if (TRANSIENT_HTTP.has(resp.status)) continue; // ניסיון חוזר
        break; // שגיאה קבועה (למשל 400/401) — אין טעם לנסות שוב
      }

      const data = await resp.json();
      await args.meter?.settle(held, args.model, "ok", data?.usage);
      addUsage(data?.usage); // כל תשובת HTTP-200 מחויבת — גם refusal/ריקה שמנוסה שוב
      if (data?.stop_reason === "refusal") { lastReason = "refusal"; args.onAttempt?.({ attempt: attempts, status: 200, error: "refusal" }); break; }
      // The answer is the reply's text blocks — not necessarily the first block (a model may lead with a non-text
      // block such as thinking). Same reading as runClaude / research-extract. (#1142 deep P0, 21.10.2026)
      const text = (Array.isArray(data?.content) ? data.content : [])
        .filter((block: { type?: string; text?: string }) => block?.type === "text" && typeof block.text === "string")
        .map((block: { text?: string }) => block.text).join("\n").trim();
      if (!text) { lastReason = "empty"; args.onAttempt?.({ attempt: attempts, status: 200, error: "empty" }); continue; }

      args.onAttempt?.({ attempt: attempts, status: 200, error: null });
      return { text, degraded: false, attempts, reason: null, usage: usageAcc };
    } catch (e) {
      clearTimeout(to);
      await args.meter?.settle(held, args.model, "unknown");
      lastReason = ctrl.signal.aborted ? "timeout" : String(e).slice(0, 120);
      args.onAttempt?.({ attempt: attempts, status: null, error: lastReason });
      continue; // רשת/timeout — ניסיון חוזר
    }
  }

  // never_silent — לעולם לא null: guardian של הערוץ
  const reason = lastReason === "timeout" ? "timeout" : (lastReason?.startsWith("http_5") || lastReason === "http_429" ? "overload" : (lastReason === "empty" ? "empty" : "error"));
  const fb = (args.buildFallback(reason) || "").trim() || "אירעה תקלה רגעית — נסה שוב בעוד רגע. 🌳";
  return { text: fb, degraded: true, attempts, reason: lastReason, usage: usageAcc };
}
