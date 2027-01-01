// One way for every room to get the facts of its gauge (ZURIEL 337, 25.12.2026: one shared infrastructure for the whole site, with freedom of design in every room).
// What a screen may show and what it reads stands in GAUGE_SCREENS; the reads are gaugeReaders2029; the floors are in gaugeModels2029. A room draws the facts as it likes, and never reads by itself.
import { useEffect, useMemo, useRef, useState } from "react";
import { GAUGE_SCREENS, gaugeFacts } from "./gaugeModels2029.js";

/** Every read stands alone: one that fails or is not applied is null, and its gauge is not drawn. */
export const readAll = async (readers, keys, scope, value) => Object.fromEntries(await Promise.all(keys.map(async key => [key, await Promise.resolve().then(() => readers[key]?.({ scope, value })).catch(() => null) ?? null])));

/** `open`: the depth is open, so what only the depth shows is read now. `prepare(parts, read)`: a drawing that needs one more read before its first frame (the stage draws its scene by lot). */
export function useGaugeFacts(screen, { readers, value = null, open = false, prepare = null } = {}) {
  const spec = GAUGE_SCREENS[screen], [parts, setParts] = useState(null), before = useRef(prepare);
  useEffect(() => {
    if (!spec || !readers) return undefined;
    let live = true; setParts(null);
    (async () => {
      const read = keys => readAll(readers, keys, spec.scope, value);
      // `later`: the slow answers of a wide board. They leave together with the first ones and join when they land, so a slow answer never holds a quick one.
      const later = (spec.later || []).map(key => read([key]));
      let got = { screen, value, now: new Date().toISOString().slice(0, 7), ...await read(spec.reads) };
      if (live && before.current) got = await before.current(got, read);
      if (live) setParts(got);
      for (const one of later) one.then(part => { if (live) setParts(now => now && { ...now, ...part }); });
    })();
    return () => { live = false; };
  }, [spec, readers, screen, value]);
  // What only the open panel shows is read when it is opened, so a closed gauge costs one round.
  const ready = Boolean(parts);
  useEffect(() => {
    if (!open || !ready || !spec?.more) return undefined;
    let live = true;
    readAll(readers, spec.more, spec.scope, value).then(got => { if (live) setParts(now => now && { ...now, ...got }); });
    return () => { live = false; };
  }, [open, ready, spec, readers, value]);
  // An open gauge follows its readers (ZURIEL 337, 29.12.2026): a newer answer takes the place of the one on the screen, and only that part changes.
  useEffect(() => {
    if (!ready || !spec || !readers?.watch) return undefined;
    const stops = [...spec.reads, ...(open ? spec.more || [] : [])].map(key => readers.watch(key, data => setParts(now => (now && now[key] !== data ? { ...now, [key]: data } : now))));
    return () => { for (const stop of stops) stop?.(); };
  }, [open, ready, spec, readers, value]);
  return { spec, waiting: parts ? (spec?.later || []).filter(key => !(key in parts)) : [], facts: useMemo(() => (parts ? gaugeFacts(parts) : null), [parts]) };
}
