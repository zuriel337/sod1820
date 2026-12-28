import { onThemeChange, setThemePreset, storedTheme } from "./themePreset2029.js";
import { onDisplayChange, setCrownPlacement, setDisplayPreference, setExperienceMode, storedDisplay } from "./experiencePreset2029.js";

// The person's display choices follow the account (foundation 21, ZURIEL 337). The two stores above stay the only owners of the display;
// this carries their choices to and from the account's own private profile row. It loads for a signed-in account only, after the page.
//  - a new device takes the account's choices; an account that has none takes this device's;
//  - a choice made here is sent alone, so two devices that change two different things both keep theirs;
//  - what depends on the device itself (page layout, pinned bars, drawing quality) never leaves it;
//  - what was not confirmed by the server is kept here and sent on the next visit. Nothing is called saved before the server answered.
const KEY = "sod2029:display-account", READ = "sod2029:display-read";
const TRAVELS = ["theme", "experience", "crown", "text", "contrast", "motion", "opaque", "reading"];
const DEFAULTS = { theme: "dark", experience: "royal", crown: 3, text: "normal", contrast: false, motion: false, opaque: false, reading: false };

const choices = () => { const all = { theme: storedTheme(), ...storedDisplay() }; return Object.fromEntries(TRAVELS.map(key => [key, all[key]])); };
const pick = (all, keys) => Object.fromEntries(keys.map(key => [key, all[key]]));
const readNote = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const writeNote = note => { try { localStorage.setItem(KEY, JSON.stringify(note)); } catch { /* this visit only */ } };

// Each store checks a value again before it uses it, so an unknown or damaged one changes nothing.
export function applyChoices(saved, skip = []) {
  const now = choices();
  for (const key of TRAVELS) {
    if (skip.includes(key) || !Object.hasOwn(saved, key) || saved[key] === now[key]) continue;
    if (key === "theme") { if (["light", "parchment", "dark"].includes(saved.theme)) setThemePreset(saved.theme); }
    else if (key === "experience") { if (["royal", "observatory"].includes(saved.experience)) setExperienceMode(saved.experience); }
    else if (key === "crown") { if ([1, 2, 3].includes(saved.crown)) setCrownPlacement(saved.crown); }
    else setDisplayPreference(key, saved[key]);
  }
}

let status = "device";
const watchers = new Set();
const say = next => { if (status !== next) { status = next; watchers.forEach(fn => fn()); } };
// "device" (a guest, or the account cannot keep choices yet) · "saving" · "saved" (the server confirmed) · "failed"
export const watchDisplayAccount = fn => { watchers.add(fn); return () => watchers.delete(fn); };
export const displayAccountStatus = () => status;

// read() -> the account's saved choices; write(changed) -> all of them after the save. Both throw when the server did not answer well.
export function followAccount(userId, { read, write, wait = 900 }) {
  let live = true, timer = null, busy = false, applying = false, able = false, last = choices();
  const note = readNote(), mine = note.user === userId;
  // Not confirmed yet, or chosen here while this was not running (a slow first moment, a visit as a guest).
  let pending = mine ? TRAVELS.filter(key => (note.pending || []).includes(key) || Object.hasOwn(note.seen || {}, key) && note.seen[key] !== last[key]) : [];
  const keep = () => writeNote({ user: userId, pending, seen: last });
  const take = saved => { applying = true; try { applyChoices(saved, pending); } finally { applying = false; last = choices(); } };

  async function send() {
    clearTimeout(timer);
    if (!live || busy || !able || !pending.length) return;
    busy = true; say("saving");
    const sent = pick(choices(), pending);
    try {
      const saved = await write(sent);
      if (!live) return;
      const now = choices();
      pending = pending.filter(key => !Object.hasOwn(sent, key) || sent[key] !== now[key]);   // changed again while it was on its way
      take(saved || {}); keep(); busy = false;
      if (pending.length) { void send(); return; }
      say("saved");
    } catch (error) {
      busy = false;
      if (error?.code === "PGRST202") able = false;   // the database step is not applied: the device keeps the choices, as it always did
      if (live) say(able ? "failed" : "device");
    }
  }
  function changed() {
    if (applying) return;
    const now = choices(), keys = TRAVELS.filter(key => now[key] !== last[key]);
    last = now;
    if (!keys.length) return;
    pending = [...new Set([...pending, ...keys])];
    if (mine || able) keep();
    if (!able) return;   // the account cannot keep choices now; they stay on the device and go with the next visit
    say("saving");
    clearTimeout(timer); timer = setTimeout(send, wait);
  }
  const stops = [onThemeChange(changed), onDisplayChange(changed)];

  async function start() {
    let fresh = true;
    try { fresh = sessionStorage.getItem(READ) !== userId; } catch { /* read it again */ }
    if (mine && !fresh) { able = true; if (pending.length) void send(); else say("saved"); return; }
    try {
      const saved = await read();
      if (!live) return;
      able = true;
      try { sessionStorage.setItem(READ, userId); } catch { /* read it again next time */ }
      take(saved);
      // First time here for an account that has no choices yet: what this person already chose on this device becomes the account's.
      // Choices that another account left on a shared device are not taken over.
      if (!note.user && !Object.keys(saved).length) pending = [...new Set([...pending, ...TRAVELS.filter(key => last[key] !== DEFAULTS[key])])];
      keep();
      if (pending.length) void send(); else say("saved");
    } catch { if (live) say("device"); }
  }
  void start();
  return () => { live = false; clearTimeout(timer); stops.forEach(stop => stop()); say("device"); };
}

// The account's own row, through the one client of the site.
export const accountRow = (client, userId) => ({
  async read() {
    const { data, error } = await client.from("profiles").select("display").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    return data?.display || {};
  },
  async write(changed) {
    const { data, error } = await client.rpc("set_my_display_v1", { p_display: changed });
    if (error) throw error;
    return data;
  },
});

// One account at a time. It stops by itself when that account leaves, in this tab or in another.
let following = null;
export async function followSignedIn(client, userId) {
  const { data } = await client.auth.getSession();
  if (following?.userId === userId || data?.session?.user?.id !== userId) return;
  following?.end();
  const stop = followAccount(userId, accountRow(client, userId));
  const { data: sub } = client.auth.onAuthStateChange((_event, session) => { if (session?.user?.id !== userId && following?.userId === userId) following.end(); });
  following = { userId, end() { following = null; stop(); sub.subscription.unsubscribe(); } };
}
