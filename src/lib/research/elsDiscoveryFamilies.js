// EXP-27 selection-families, promoted from the frozen experiment. The detailed
// path keeps its historical output order. Projecting just the component and
// maximal ancestors avoids allocating every transitive containment edge.
export function project(keys, options) {
  const stepped = options?.stepped === true,
    compact = options?.maximalParentsOnly === true;
  const limits = { operations: 8000000, keys: 20000, links: 100000 };
  if (stepped)
    for (const k of Object.keys(limits)) {
      const n = options[k] ?? limits[k];
      if (!Number.isSafeInteger(n) || n < 0 || n > limits[k]) throw RangeError(k);
      limits[k] = n;
    }
  function* run() {
    const buckets = new Map(),
      links = [],
      families = [],
      seen = new Set(),
      children = new Set();
    for (const id of keys) {
      yield;
      if (seen.has(id)) continue;
      if (stepped && seen.size >= limits.keys) return { stop: "KEY_LIMIT" };
      seen.add(id);
      const [, c, w, s, t, p] = id.split(":"),
        step = Number(s),
        start = Number(p),
        end = start + (w.length - 1) * step * Number(t);
      if (!step || !Number.isSafeInteger(end) || Math.abs(+t) !== 1) throw Error("bad vector");
      const k = [c, step, t, start % step].join("/");
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push({ a: Math.min(start, end), b: Math.max(start, end), id });
    }
    const parent = new Map();
    function* root(k) {
      let r = k;
      while (parent.has(r)) {
        yield;
        r = parent.get(r);
      }
      if (k !== r) parent.set(k, r);
      return r;
    }
    // Stable merging keeps even a single oversized line interruptible.
    function* order(a) {
      const cmp = (x, y) => x.a - y.a || y.b - x.b || x.id.localeCompare(y.id);
      let tmp = [];
      for (let span = 1; span < a.length; span *= 2) {
        for (let left = 0; left < a.length; left += 2 * span) {
          const mid = Math.min(left + span, a.length),
            end = Math.min(mid + span, a.length);
          let i = left,
            j = mid;
          for (let k = left; k < end; k++) {
            yield;
            tmp[k] = j >= end || (i < mid && cmp(a[i], a[j]) <= 0) ? a[i++] : a[j++];
          }
        }
        [a, tmp] = [tmp, a];
      }
      return a;
    }
    let blocks = 0;
    for (const arr of buckets.values()) {
      let active = [],
        last = -Infinity;
      for (const x of yield* order(arr)) {
        yield;
        if (x.a > last) blocks++;
        last = Math.max(last, x.b);
        let count = 0;
        for (const y of active) {
          yield;
          if (y.b < x.a) continue;
          active[count++] = y;
          if (y.b < x.b) continue;
          if (stepped && links.length >= limits.links) return { stop: "LINK_LIMIT" };
          links.push([y.id, x.id]);
          children.add(x.id);
          const r = yield* root(x.id),
            q = yield* root(y.id);
          if (r !== q) parent.set(r, q);
        }
        active.length = count;
        // Every later child of x is also contained by its already active parent.
        // Keep all maximal parents, including incomparable spans sharing a child.
        if (!compact || !children.has(x.id)) active.push(x);
      }
    }
    const index = new Map();
    for (const k of seen) {
      yield;
      const r = yield* root(k);
      if (!index.has(r)) {
        index.set(r, []);
        families.push(index.get(r));
      }
      index.get(r).push(k);
    }
    // A shorter reading can belong to multiple maximal spans, with no new vote.
    const present = new Set(),
      views = [],
      references = [];
    for (const id of seen) {
      yield;
      if (!children.has(id)) views.push(id);
      const [, c, w, s, t, p] = id.split(":"),
        lo = Math.min(+p, +p + s * t * (w.length - 1));
      present.add([c, s, lo, w.length].join("/"));
    }
    for (const pair of links) {
      yield;
      if (!children.has(pair[0])) references.push(pair);
    }
    return { families, links, blocks, views, references, physical: present.size };
  }
  const it = run();
  if (!stepped) {
    let item;
    do {
      item = it.next();
    } while (!item.done);
    return item.value;
  }
  let total = 0,
    finished = false;
  return {
    advance(quota = 384, cancelled = false) {
      if (finished) throw Error("closed");
      if (!Number.isSafeInteger(quota) || quota < 1 || quota > 384) throw RangeError("quota");
      let used = 0;
      function close(stop, value) {
        finished = true;
        it.return();
        return { stop, used, total, complete: stop === "COMPLETE", value };
      }
      if (cancelled) return close("CANCELLED");
      while (used < quota) {
        if (total >= limits.operations) return close("WORK_LIMIT");
        used++;
        total++;
        const item = it.next();
        if (item.done) return item.value.stop ? close(item.value.stop) : close("COMPLETE", item.value);
      }
      return { stop: "PAUSED", complete: false, used, total };
    },
  };
}
