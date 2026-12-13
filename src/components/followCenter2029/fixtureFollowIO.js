// Isolated preview data only. Never falls through to a real account.
export function createFixtureFollowIO(scenario) {
  const topics = new Set();
  return {
    read: async () => {
      if (scenario === "unavailable") throw new Error("Fixture preference read unavailable");
      return { topics: [...topics], channels: [] };
    },
    // The partial specimen intentionally has no writer: the controller must not fall back to live I/O.
    ...(scenario === "partial" ? {} : { toggle: async (topic, source, on) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      if (on) topics.add(topic); else topics.delete(topic);
      return { ok: true, fixture: true, topic, following: topics.has(topic) };
    } }),
    track: () => {},
  };
}
