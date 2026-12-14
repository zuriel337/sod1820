// A provider sample plus a serialized local reservation covers overlapping campaigns and delayed usage reporting.
export async function reserveMailSlot(client, kind, key) {
  try {
    const response = await fetch("https://api.resend.com/usage", {
      headers: {
        Authorization:
          "Bearer " + (Deno.env.get("RESEND_USAGE_API_KEY") || key),
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return false;
    const { emails } = await response.json();
    if (!emails?.daily || !emails.monthly) return false;
    const { data, error } = await client.rpc("reserve_mail_slot_337", {
      p_kind: kind,
      p_usage: emails,
    });
    return !error && data === true;
  } catch {
    return false;
  }
}
