import { publicPageShareUrl } from "../publicPostUrls.js";
import { canonicalMethodPublicLabel } from "../presentation/canonicalPresentation.js";
import { buildCalculatorNumberNavigation } from "./calculator2029Model.js";

// Address/state adaptation for the existing community calculator. Calculation
// stays in CommunityCalculatorPage and its existing gematria/date engines.
const text = value => String(value ?? "");
const enabled = value => /^(?:1|true|yes)$/i.test(text(value));
const first = (params, keys) => keys.map(key => params.get(key)).find(value => value != null) ?? "";

export function validCommunityCalculatorDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text(value))) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  return year > 0 && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function parseCommunityCalculatorState(search = "") {
  const params = new URLSearchParams(search);
  const mode = params.get("mode");
  const name1 = first(params, ["w", "q", "calc", "name1"]);
  const name2 = first(params, ["w2", "name2", "compareWith"]);
  const rawDate = first(params, ["date", "gDate"]);
  const rawBirthDate = first(params, ["birthDate", "bDate"]);
  const family = first(params, ["family", "surname"]);
  const babyMode = mode === "baby" || enabled(params.get("babyMode"));
  const names = params.getAll("babyName");
  const oldNames = params.getAll("names");
  const babyNames = names.length ? names : oldNames.length ? oldNames : [babyMode ? name1 : ""];
  const resultRaw = first(params, ["result", "v"]);
  return {
    name1, name2,
    compare: params.has("compare") ? enabled(params.get("compare")) : mode === "compare" || Boolean(name2),
    babyMode,
    dateMode: params.has("dateMode") ? enabled(params.get("dateMode")) : mode === "date" || Boolean(rawDate),
    gDate: validCommunityCalculatorDate(rawDate) ? rawDate : "",
    afterSunset: enabled(params.get("afterSunset")),
    method: first(params, ["method", "m"]) || "רגיל",
    resultRaw,
    invalidDate: Boolean(rawDate && !validCommunityCalculatorDate(rawDate)),
    invalidBirthDate: Boolean(rawBirthDate && !validCommunityCalculatorDate(rawBirthDate)),
    baby: {
      names: babyNames.slice(0, 3), family,
      bDate: validCommunityCalculatorDate(rawBirthDate) ? rawBirthDate : "",
      afterSunset: enabled(params.get("babyAfterSunset")) || (babyMode && enabled(params.get("afterSunset"))),
      showCtx: enabled(params.get("context")) || Boolean(family || rawBirthDate),
    },
  };
}

export function selectCommunityCalculatorResult(rows = [], method = "רגיל", resultRaw = "") {
  // A requested method is identity, not a hint to fall back to Regular.
  const row = rows.find(item => item.key === method || canonicalMethodPublicLabel(item.key) === method) || null;
  const expected = /^\d+$/.test(text(resultRaw)) && Number.isSafeInteger(Number(resultRaw)) ? Number(resultRaw) : null;
  const hasClaim = text(resultRaw) !== "";
  return {
    row,
    unavailable: rows.length > 0 && !row,
    mismatch: Boolean(row && hasClaim && (expected == null || expected !== row.value)),
  };
}

export function communityCalculatorHref(location = {}, state = {}, resultValue) {
  const safe = publicPageShareUrl(location, "https://sod1820.co.il/community/calculator");
  const url = new URL(safe || "https://sod1820.co.il/community/calculator");
  const p = url.searchParams;
  const set = (key, value, aliases = []) => {
    const next = text(value);
    if (next) p.set(key, next); else p.delete(key);
    for (const alias of aliases) if (p.has(alias)) {
      if (next) p.set(alias, next); else p.delete(alias);
    }
  };
  set("w", state.name1, ["q", "calc", "name1"]);
  set("w2", state.name2, ["name2", "compareWith"]);
  set("method", state.method || "רגיל", ["m"]);
  if (resultValue !== undefined) set("result", resultValue, ["v"]);
  set("mode", state.babyMode ? "baby" : state.dateMode ? "date" : state.compare ? "compare" : "");
  set("compare", state.compare ? "1" : state.name2 ? "0" : "");
  set("babyMode", state.babyMode ? "1" : "");
  set("dateMode", state.dateMode ? "1" : state.gDate ? "0" : "");
  set("date", state.gDate, ["gDate"]);
  set("afterSunset", state.afterSunset ? "1" : "");
  const baby = state.baby || {};
  p.delete("babyName");
  const names = baby.names || [""];
  if (names.some(Boolean) || names.length > 1) names.forEach(name => p.append("babyName", text(name)));
  if (p.has("names")) { p.delete("names"); names.forEach(name => p.append("names", text(name))); }
  set("family", baby.family, ["surname"]);
  set("birthDate", baby.bDate, ["bDate"]);
  set("babyAfterSunset", baby.afterSunset ? "1" : "");
  set("context", baby.showCtx ? "1" : "");
  return url.pathname + url.search + url.hash;
}

// The exact way back is kept on the device: in this tab's history entry, and under a random key for a return that opens a new entry.
// The address bar and the return address carry none of the form. Both kept copies name who typed them: the account, or "" for a guest.
const ADDRESS = "/community/calculator";
const PASSING = /^(?:utm_\w+|fbclid|gclid|source)$/;
const FORM_KEY = "sod2029-community-form:";

export function communityCalculatorCleanSearch(search = "") {
  const kept = new URLSearchParams([...new URLSearchParams(search)].filter(([key]) => PASSING.test(key))).toString();
  return kept ? "?" + kept : "";
}

// `owner` is who looks now: the account id, "" for a guest, undefined while the account is still being recognised. It has no default here
// or below: not knowing who it is must never read as a guest.
export function communityCalculatorArrival(location, entry, store, owner) {
  const link = entry?.communityLink ?? text(location?.search);
  const params = new URLSearchParams(link);
  const fromLink = [...params.keys()].some(key => !PASSING.test(key) && key !== "back");
  const back = entry?.communityBack || params.get("back") || "";
  let kept = entry?.communityForm ? { form: entry.communityForm, owner: entry.communityOwner } : null;
  if (!kept && params.has("back")) { try { kept = JSON.parse(store?.getItem(FORM_KEY + back) || "null"); } catch { kept = null; } }
  // What an account typed is shown to that account only. What a guest typed stays with the guest, also after signing in.
  const form = kept && (!kept.owner || kept.owner === owner) ? kept.form || null : null;
  return { state: form || parseCommunityCalculatorState(link), back: /^[a-z0-9]{6,20}$/.test(back) ? back : "",
    search: communityCalculatorCleanSearch(link), fromLink: form ? Boolean(entry?.communityFromLink) : fromLink, restored: Boolean(form), owner };
}

export function communityCalculatorKeep(win, back, form, fromLink, address, owner) {
  if (typeof owner !== "string") return;
  try { win.sessionStorage.setItem(FORM_KEY + back, JSON.stringify({ form, owner })); } catch { /* the history entry still keeps it */ }
  try {
    const { communityLink, ...entry } = win.history.state || {};
    win.history.replaceState({ ...entry, communityForm: form, communityOwner: owner, communityBack: back, communityFromLink: fromLink }, "", address);
  } catch { /* the form stays on screen */ }
}

export const communityCalculatorReturnHref = back => ADDRESS + "?back=" + back;

export function communityCalculatorNumberNavigation({ value, expression, method = "רגיל", returnHref, current = {} }) {
  const origin = new URL(returnHref, "https://sod1820.co.il");
  // A first anonymous visit has no ResearchProvider context yet. The canonical
  // navigation builder expects an object, not that legitimate null state.
  const destination = buildCalculatorNumberNavigation({ expression, methodKey: method, resultValue: value }, origin, current || {});
  if (destination) destination.context.returnTo.label = "מחשבון הקהילה";
  return destination;
}
