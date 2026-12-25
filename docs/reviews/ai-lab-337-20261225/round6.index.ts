// ISOLATED LAB ONLY, round 6 (ZURIEL approval 25.12.2026: research and optimisation, up to 5 ILS in total). Slot: model-compare-337.
// Not for production; ai-analyze is not touched. 2 fixed requests, built from the branch's own handler; the caller sends only a case name and the lab token.
// Each case runs once per instance. Cost is counted from the providers' usage, and a call that could pass the ceiling of 40 agorot is not sent
// (both cases together cost at most 19 agorot). Deployed with verify_jwt on; no tools, no search, no database, no storage, no quota.
const CLOSES_AT = Date.parse("2026-12-26T12:00:00Z");
const TOKEN_SHA256 = "320a097b2e194179a37bf06f9fa0c8b850bb9199ca85f819faee8b51f0c3cb5e";
const CAP_AGOROT = 40, ILS_PER_USD = 3.01;
const PRICE: Record<string, number[]> = { "claude-haiku-5-5": [0.1, 0.5], "claude-sonnet-5-6": [2, 10], "gemini-2.5-flash": [0.3, 2.5], "gemini-3.8-flash": [0.75, 3.75], "gemini-3.1-pro-preview": [2, 12] }; // USD per million
const SYSTEMS = ["אתה פרשן עברי באתר גימטריה ותורה, וכותב לקורא על ביטוי אחד ועל המבנה של מילותיו.\nחוקי ברזל:\n1. אל תחשב גימטריה בעצמך, ואל תוסיף מספר, ביטוי, מקור או פסוק שלא כתובים בבקשה.\n2. שוויון הערך הוא עובדה; המשמעות היא פירוש. אמור פעם אחת בלבד בכל הקריאה שהפירוש הוא רמז.\n3. בלי נבואות, תאריכים עתידיים או טענות על אנשים חיים.\n4. אם אין במבנה דבר מעניין, אמור זאת ביושר.\n5. אל תספר מה אמרו חז״ל, המסורת או חוקרים אם זה לא כתוב בבקשה. על פסוק אמור רק מה שלשונו אומרת.\n6. החשבון ולשון הפסוק הם עובדה; כל קשר ביניהם הוא פירוש.\n\nסגנון חובה:\n1. עברית תקנית, חמה ומדויקת. בלי מילים מומצאות ובלי אות משפה אחרת.\n2. פסקאות רגילות בלבד, בלי כותרות ותבליטים.\n3. המשפט הראשון אומר את הביטוי ואת ערכו.\n4. הקורא לא רואה את הבקשה: הצג כל מילה או רעיון במלואם לפני שאתה נשען עליהם.\n5. אל תייחס לקורא תכונה, תפקיד, ייעוד או עתיד.\n6. אל תכתוב על הנחיות, נתונים שקיבלת, מנוע, מאגר או סדר עבודה.\n7. פסוק מצטטים רק בסימן שלו. מספרים בספרות ורק כפי שנכתבו בבקשה, לא במילים.\n8. תאר רק את הצורה, השורות והערכים שכתובים. אל תחשב ואל תוסיף סכומים.\n9. קרא שוב ותקן כתיב, מין ומספר.\n10. ארבע או חמש פסקאות קצרות, כ־250 עד 300 מילים. שזור את השכבות לסיפור אחד שהולך ונבנה; אל תמנה רשימה.","אתה פרשן עברי באתר גימטריה ותורה, וכותב לקורא על ביטוי אחד ועל המבנה של מילותיו.\nחוקי ברזל:\n1. אל תחשב גימטריה בעצמך, ואל תוסיף מספר, ביטוי, מקור או פסוק שלא כתובים בבקשה.\n2. שוויון הערך הוא עובדה; המשמעות היא פירוש. אמור פעם אחת בלבד בכל הקריאה שהפירוש הוא רמז.\n3. בלי נבואות, תאריכים עתידיים או טענות על אנשים חיים.\n4. אם אין במבנה דבר מעניין, אמור זאת ביושר.\n5. אל תספר מה אמרו חז״ל, המסורת או חוקרים אם זה לא כתוב בבקשה. על פסוק אמור רק מה שלשונו אומרת.\n6. החשבון ולשון הפסוק הם עובדה; כל קשר ביניהם הוא פירוש.\n\nסגנון חובה:\n1. עברית תקנית, חמה ומדויקת. בלי מילים מומצאות ובלי אות משפה אחרת.\n2. פסקאות רגילות בלבד, בלי כותרות ותבליטים.\n3. המשפט הראשון אומר את הביטוי ואת ערכו.\n4. הקורא לא רואה את הבקשה: הצג כל מילה או רעיון במלואם לפני שאתה נשען עליהם.\n5. אל תייחס לקורא תכונה, תפקיד, ייעוד או עתיד.\n6. אל תכתוב על הנחיות, נתונים שקיבלת, מנוע, מאגר או סדר עבודה.\n7. פסוק מצטטים רק בסימן שלו. מספרים בספרות ורק כפי שנכתבו בבקשה, לא במילים.\n8. תאר רק את הצורה, השורות והערכים שכתובים. אל תחשב ואל תוסיף סכומים.\n9. קרא שוב ותקן כתיב, מין ומספר.\n10. שבע עד תשע פסקאות, כ־450 עד 600 מילים. בנה מהלך אחד: הלשון, המבנה, המשולש, ומה אפשר ללמוד מהם."];
const CASES: Record<string, { model: string; s: number; user: string; max_tokens: number; effort: string; thinking?: string }> = {
"S-reg":{"model":"claude-sonnet-5-6","s":0,"user":"סוג הניתוח: מבנה המילים כמשולש: מה בצלעות ומה בשאר. רמז משלים חם, לא נבואה.\n\nהנושא: יברכך יהוה וישמרך יאר יהוה פניו אליך ויחנך ישא יהוה פניו אליך וישם לך שלום\nפרטים מאומתים (השתמש רק באלה):\nכל הערכים בשיטה הרגילה.\n15 מילות הביטוי מסודרות לפי סדרן כמשולש של 5 שורות (1, 2, 3, 4, 5 מילים).\nהמילים שבשתי הצלעות המשופעות (9): יברכך, יהוה, וישמרך, יאר, פניו, אליך, יהוה, פניו, שלום. ערכן 1820. 1820 = 70 × 26, ו־26 הוא ערך השם יהוה.\nהמילים האחרות (6): יהוה, ויחנך, ישא, אליך, וישם, לך. ערכן 898.\nביחד 2718.\nערכי השורות מלמעלה למטה: 252, 602, 383, 492, 989.\nהמילה הראשונה ״יברכך״ = 252, והאחרונה ״שלום״ = 376.\nהשם יהוה כתוב בביטוי 3 פעמים.\nהביטוי הוא 3 פסוקים רצופים.\nהפסוק {א}: 3 מילים ו־15 אותיות, וערכו 854.\nהפסוק {ב}: 5 מילים ו־20 אותיות, וערכו 538.\nהפסוק {ג}: 7 מילים ו־25 אותיות, וערכו 1326.\n\n\nפסוקים מהמקור. כדי לצטט כתוב רק את הסימן, למשל {א}, והלשון והמקור יוכנסו אוטומטית. אל תקליד לשון פסוק, ואל תזכיר פסוק שאין לו סימן:\n{א} במדבר ו, כד (חלק מהביטוי): יברכך יהוה וישמרך\n{ב} במדבר ו, כה (חלק מהביטוי): יאר יהוה פניו אליך ויחנך\n{ג} במדבר ו, כו (חלק מהביטוי): ישא יהוה פניו אליך וישם לך שלום\nכתוב ניתוח בעברית לפי חוקי הברזל. כתוב באורך שנקבע.","max_tokens":2200,"effort":"low"},
"S-deep":{"model":"claude-sonnet-5-6","s":1,"user":"סוג הניתוח: מבנה המילים כמשולש: מה בצלעות ומה בשאר. רמז משלים חם, לא נבואה.\n\nהנושא: יברכך יהוה וישמרך יאר יהוה פניו אליך ויחנך ישא יהוה פניו אליך וישם לך שלום\nפרטים מאומתים (השתמש רק באלה):\nכל הערכים בשיטה הרגילה.\n15 מילות הביטוי מסודרות לפי סדרן כמשולש של 5 שורות (1, 2, 3, 4, 5 מילים).\nהמילים שבשתי הצלעות המשופעות (9): יברכך, יהוה, וישמרך, יאר, פניו, אליך, יהוה, פניו, שלום. ערכן 1820. 1820 = 70 × 26, ו־26 הוא ערך השם יהוה.\nהמילים האחרות (6): יהוה, ויחנך, ישא, אליך, וישם, לך. ערכן 898.\nביחד 2718.\nערכי השורות מלמעלה למטה: 252, 602, 383, 492, 989.\nהמילה הראשונה ״יברכך״ = 252, והאחרונה ״שלום״ = 376.\nהשם יהוה כתוב בביטוי 3 פעמים.\nהביטוי הוא 3 פסוקים רצופים.\nהפסוק {א}: 3 מילים ו־15 אותיות, וערכו 854.\nהפסוק {ב}: 5 מילים ו־20 אותיות, וערכו 538.\nהפסוק {ג}: 7 מילים ו־25 אותיות, וערכו 1326.\n\n\nפסוקים מהמקור. כדי לצטט כתוב רק את הסימן, למשל {א}, והלשון והמקור יוכנסו אוטומטית. אל תקליד לשון פסוק, ואל תזכיר פסוק שאין לו סימן:\n{א} במדבר ו, כד (חלק מהביטוי): יברכך יהוה וישמרך\n{ב} במדבר ו, כה (חלק מהביטוי): יאר יהוה פניו אליך ויחנך\n{ג} במדבר ו, כו (חלק מהביטוי): ישא יהוה פניו אליך וישם לך שלום\nכתוב ניתוח בעברית לפי חוקי הברזל. כתוב באורך שנקבע.","max_tokens":3200,"effort":"low"},
};
const started_cases = new Set<string>();
let spent = 0, reserved = 0;

const agorot = (model: string, input: number, output: number) => ((input * PRICE[model][0] + output * PRICE[model][1]) / 1e6) * ILS_PER_USD * 100;
const closed = () => new Response("closed", { status: 404 });
const hex = async (v: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v))), (b) => b.toString(16).padStart(2, "0")).join("");

async function run(id: string) {
  const c = CASES[id], system = SYSTEMS[c.s];
  const gemini = c.model.startsWith("gemini");
  const key = Deno.env.get(gemini ? "GEMINI_API_KEY" : "ANTHROPIC_API_KEY") || "";
  const started = Date.now();
  const out: any = { id, model: c.model, status: 0, ms_total: 0, deltas: [], usage: {}, stop: null, error: null };
  let part = "", at = 0;
  const piece = (text: string) => { // pieces are joined up to the end of a sentence, with the time it was finished
    part += text; at = Date.now() - started;
    if (/[.!?׃:]["״׳')]*\s*$|\n$/.test(part)) { out.deltas.push([at, part]); part = ""; }
  };
  try {
    // Gemini is asked for one whole answer, the way the branch's backup asks it (round 1: two of three streamed answers broke off).
    const res = gemini
      ? await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + c.model + ":generateContent?key=" + key, {
        method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(100000),
        body: JSON.stringify({ system_instruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: c.user }] }],
          generationConfig: c.thinking?.startsWith("level:")
            ? { maxOutputTokens: c.max_tokens, thinkingConfig: { thinkingLevel: c.thinking.slice(6) } }
            : { maxOutputTokens: c.max_tokens, temperature: 0.7, thinkingConfig: { thinkingBudget: 0 } } }),
      })
      : await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", signal: AbortSignal.timeout(100000),
        headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01",
          ...(c.model === "claude-sonnet-5-6" ? { "anthropic-beta": "server-side-fallback-2026-07-01" } : {}) },
        body: JSON.stringify({ model: c.model, max_tokens: c.max_tokens, system, messages: [{ role: "user", content: c.user }], stream: true,
          output_config: { effort: c.effort }, ...(c.thinking === "disabled" ? { thinking: { type: "disabled" } } : {}),
          ...(c.model === "claude-sonnet-5-6" ? { fallbacks: "default" } : {}) }),
      });
    out.status = res.status;
    if (!res.ok) { out.error = "http_" + res.status; out.detail = (await res.text()).slice(0, 300).replaceAll(key || "\u0000", ""); }
    else if (gemini) {
      const e: any = await res.json();
      piece((e.candidates?.[0]?.content?.parts || []).map((p: any) => p?.text || "").join(""));
      out.stop = e.candidates?.[0]?.finishReason ?? null;
      out.usage = { input_tokens: e.usageMetadata?.promptTokenCount, output_tokens: (e.usageMetadata?.candidatesTokenCount || 0) + (e.usageMetadata?.thoughtsTokenCount || 0) };
    } else {
      const reader = res.body!.getReader(), decoder = new TextDecoder();
      let buffer = "";
      const take = (line: string) => {
        if (!line.startsWith("data:")) return;
        let e: any;
        try { e = JSON.parse(line.slice(5)); } catch { return; }
        if (e.type === "message_start") out.usage = { ...(e.message?.usage || {}) };
        else if (e.type === "content_block_delta" && e.delta?.type === "text_delta") piece(e.delta.text);
        else if (e.type === "message_delta") {
          out.stop = e.delta?.stop_reason ?? out.stop;
          out.usage = { ...out.usage, ...Object.fromEntries(Object.entries(e.usage || {}).filter(([, v]) => v != null)) };
        } else if (e.type === "error") out.error = "stream_error";
      };
      for (;;) {
        const { value, done } = await reader.read();
        buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = done ? "" : lines.pop()!;
        lines.forEach(take);
        if (done) break;
      }
    }
  } catch (e) { out.error = String((e as Error)?.name || "fetch_failed"); }
  if (part) out.deltas.push([at, part]);
  out.ms_total = Date.now() - started;
  return out;
}

Deno.serve(async (req) => {
  if (req.method !== "POST" || Date.now() > CLOSES_AT) return closed();
  const b = await req.json().catch(() => null);
  if (!b || typeof b.k !== "string" || (await hex(b.k)) !== TOKEN_SHA256) return closed();
  const c = Object.hasOwn(CASES, b.id) ? CASES[b.id] : null;
  if (!c) return new Response("unknown case", { status: 400 });
  if (started_cases.has(b.id)) return new Response("already run", { status: 409 });
  const worst = agorot(c.model, SYSTEMS[c.s].length + c.user.length, c.max_tokens);
  if (spent + reserved + worst > CAP_AGOROT) return new Response("ceiling", { status: 429 });
  started_cases.add(b.id); reserved += worst;
  const out = await run(b.id);
  reserved -= worst;
  const cost = out.usage?.input_tokens ? agorot(c.model, out.usage.input_tokens, out.usage.output_tokens || 0) : String(out.error || "").startsWith("http_") ? 0 : worst;
  spent += cost;
  out.agorot = Math.round(cost * 1000) / 1000; out.spent_instance = Math.round(spent * 1000) / 1000;
  return new Response(JSON.stringify(out), { headers: { "content-type": "application/json" } });
});
