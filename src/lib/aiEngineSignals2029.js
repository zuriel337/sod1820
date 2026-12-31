// AI engines, told apart by what each signal can prove (ZURIEL 29.12.2026, ANALYTICS_337_20261129). Two separate signals, never summed:
//   1. a crawler's self-declared user agent -> engine and PURPOSE (training, search index, on-demand fetch for a user's question, link preview);
//   2. the visit of a person who arrived from an engine's answer -> engine only (a referrer host or the engine's own utm_source).
// A declared agent is a claim, not proof of who sent the request; an unknown value stays null ("—"), it is never guessed. The existing
// middleware-core botName (crawl_daily keys) is deliberately NOT changed here: this module is the vocabulary a later, approved storage can use.
const CRAWLERS = [
  [/oai-searchbot/i, "chatgpt", "search"], [/chatgpt-user/i, "chatgpt", "user_fetch"], [/gptbot/i, "chatgpt", "training"],
  [/claude-searchbot/i, "claude", "search"], [/claude-user/i, "claude", "user_fetch"], [/claudebot|anthropic-ai/i, "claude", "training"],
  [/perplexity-user/i, "perplexity", "user_fetch"], [/perplexitybot/i, "perplexity", "search"],
  [/meta-externalfetcher/i, "meta_ai", "user_fetch"], [/meta-externalagent|meta-webindexer/i, "meta_ai", "training_or_search"],
  [/facebookexternalhit|facebot/i, "meta", "preview"],
  [/google-extended/i, "gemini", "training"], [/googlebot/i, "google", "search"], [/bingbot/i, "bing", "search"],
];
export const AI_ENGINE_PURPOSES_2029 = Object.freeze(["training", "search", "user_fetch", "preview", "training_or_search"]);
export function classifyCrawlerAgent2029(userAgent) {
  const ua = String(userAgent ?? "");
  for (const [pattern, engine, purpose] of CRAWLERS) if (pattern.test(ua)) return { engine, purpose };
  return null;
}

// A person's arrival from an engine's answer. Gemini's host is under google.com, so engines are tested before the generic "google" source.
const REFERRERS = [
  ["chatgpt", /(^|\.)(chatgpt\.com|chat\.openai\.com)$/i, /^(chatgpt\.com|chatgpt|openai)$/i],
  ["gemini", /(^|\.)(gemini\.google\.com|bard\.google\.com)$/i, /^(gemini|gemini\.google\.com)$/i],
  ["claude", /(^|\.)claude\.ai$/i, /^(claude|claude\.ai)$/i],
  ["perplexity", /(^|\.)perplexity\.ai$/i, /^(perplexity|perplexity\.ai)$/i],
  ["copilot", /(^|\.)copilot\.microsoft\.com$/i, /^(copilot|copilot\.microsoft\.com)$/i],
  ["meta_ai", /(^|\.)meta\.ai$/i, /^(meta\.ai|meta_ai)$/i],
];
export function aiReferralEngine2029(host, utmSource) {
  const h = String(host ?? ""), u = String(utmSource ?? "").trim();
  for (const [engine, hostPattern, tagPattern] of REFERRERS) if ((h && hostPattern.test(h)) || (u && tagPattern.test(u))) return engine;
  return null;
}
