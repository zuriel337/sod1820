type Outcome = "accepted" | "throttled" | "rejected" | "uncertain";
type Client = {
  rpc: (
    name: string,
    args: Record<string, unknown>,
  ) => PromiseLike<{ data: any; error: any }>;
};
export const centerUrl = "https://sod1820.co.il/2029/me/notifications";
export async function runPersonalDigest(
  db: Client,
  channel: string,
  dry: boolean,
  deliver: (message: any, batch: string) => Promise<Outcome>,
  reserve?: () => Promise<boolean>,
) {
  const rpc = async (name: string, args: Record<string, unknown>) => {
    const { data, error } = await db.rpc("personal_digest_" + name + "_337", {
      p_ch: channel,
      ...args,
    });
    if (error) throw Error(name);
    return data;
  };
  let accepted = 0;
  try {
    const started = Date.now();
    for (let i = 0; i < 25 && Date.now() - started < 65000; i++) {
      const claim = await rpc("claim", { p_dry: dry });
      if (dry) return Response.json({ dry_run: true, available: !!claim });
      if (!claim) break;
      const finish = (state: string) =>
        rpc("finish", { p_batch: claim.batch, p_state: state });
      if (reserve && !(await reserve())) {
        await finish("deferred");
        break;
      }
      const ready = await rpc("prepare", { p_batch: claim.batch });
      if (!ready) continue;
      let outcome: Outcome = "uncertain";
      try {
        outcome = await deliver(ready, claim.batch);
      } catch {
        /* never repeat an ambiguous provider attempt */
      }
      await finish(outcome);
      if (outcome !== "accepted") break;
      accepted++;
    }
    return Response.json({ accepted });
  } catch {
    return Response.json(
      { error: "digest_processing_failed", accepted },
      { status: 503 },
    );
  }
}
export function summaryText(groups: Record<string, number>) {
  const n = Object.values(groups).reduce((a, b) => a + b, 0);
  return `יש לך ${n} עדכונים אישיים במרכז העדכונים`;
}
export function trustedPushEndpoint(endpoint: string) {
  try {
    const u = new URL(endpoint);
    return (
      u.protocol === "https:" &&
      !u.port &&
      !u.username &&
      !u.password &&
      !u.hash &&
      (u.hostname === "fcm.googleapis.com" ||
        u.hostname === "updates.push.services.mozilla.com" ||
        u.hostname === "web.push.apple.com" ||
        u.hostname.endsWith(".push.apple.com") ||
        u.hostname.endsWith(".notify.windows.com"))
    );
  } catch {
    return false;
  }
}
