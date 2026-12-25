// Traffic Intelligence v11 extension. No text, identities, queue or alternate writer.
import { captureMeasurement, measurementBody, sendMeasurement } from './measurement2029.js';
import { isBot } from './botVerdict.js';
import { isAnon } from './privacy.js';

// Sections a component may state explicitly; anything else is attributed by the measured page path.
// Same list as admin_2029_analytics (site_activity.sections). Content-free tokens only.
export const SECTIONS = new Set(['now','personal','raziel','calculator','calculator_advanced','calculator_community','site_search']);

// A typed text is never collected. `number` is sent only by recordResearchTrend of searchLog2029.js (traffic_intelligence_law v16, public research trends); every other action carries no value.
// Private research (ZURIEL 25.12.2026): the counting goes on, without the word and without the number.
export function startSiteActivity(action, { method, wordId, number, section, expectedUserId, expectedPath } = {}) {
  if (isBot()) return () => false;
  const context = captureMeasurement() || (section === 'personal' ? captureMeasurement('/personal') : null);
  const id = globalThis.crypto?.randomUUID?.();
  if (!context || !id || expectedUserId !== undefined && context.auth.userId !== expectedUserId
    || expectedPath !== undefined && globalThis.location?.pathname !== expectedPath) return () => false;
  const props = { action_version: 1, operation_id: id };
  if (SECTIONS.has(section)) props.section = section;
  if (typeof method === 'string' && /^[a-z0-9_:-]{1,48}$/i.test(method)) props.method = method.toLowerCase();
  if (typeof wordId === 'string' && /^[0-9a-f-]{36}$/i.test(wordId)) props.word_id = wordId;
  if (action === 'select' && Number.isSafeInteger(number) && number > 0 && number < 100000) props.number = number;
  const hiddenAtStart = isAnon();
  const build = hidden => { const out = { ...props }; if (hidden) { delete out.word_id; delete out.number; } return measurementBody(context, 'activity_2029', action, out); };
  if (!build(hiddenAtStart)) return () => false;
  let sent = false;
  return () => {
    if (sent || isBot()) return false;
    const body = build(hiddenAtStart || isAnon());
    if (!body) return false;
    sent = true;
    return sendMeasurement(context, body);
  };
}

export function recordSiteActivity(action, props) { return startSiteActivity(action, props)(); }
