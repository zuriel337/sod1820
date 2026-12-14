import React, { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../../lib/AuthContext.jsx";
import { PERSONAL_ATTENTION_REFRESH_EVENT } from "../../lib/notifications.js";
import { followCenterIO } from "../../lib/userCenter/followCenter2029.js";
import { includesFollowSubject } from "../../lib/followIdentity.js";
import { buildChannelPanel } from "../../lib/userCenter/channelConsent2029.js";
import { buildFollowCenterModel } from "./followCenterModel2029.js";
import ChannelSettings from "./ChannelSettings.jsx";
import FollowCenter2029 from "./FollowCenter2029.jsx";

async function request(run) {
  let timer;
  try {
    return await Promise.race([Promise.resolve().then(run), new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("Follow center request timed out")), 12000);
    })]);
  } finally { clearTimeout(timer); }
}

export default function FollowCenterController2029({ returnHref, onSignIn, io = followCenterIO }) {
  const { user, loading } = useAuth();
  const key = loading ? "loading" : user?.id || "guest";
  return <AccountCenter key={key} userId={loading ? null : user?.id} authLoading={loading}
    io={io} returnHref={returnHref} onSignIn={onSignIn} />;
}

function AccountCenter({ userId, authLoading, io, returnHref, onSignIn }) {
  const [updates, setUpdates] = useState({ state: "loading", items: [] });
  const [follows, setFollows] = useState({ state: "loading", topics: [], links: {}, pending: {} });
  const [whatsApp, setWhatsApp] = useState({ state: "loading" });
  const [bindingAttempt, setBindingAttempt] = useState(0);
  const [consent, setConsent] = useState({ state: "loading" });
  const [sample, setSample] = useState({ state: "loading" });
  const [sending, setSending] = useState({ state: "loading" });
  const [device, setDevice] = useState({ supported: false, configured: false, subscribed: false });
  const [phoneChoice,setPhoneChoice]=useState("");
  const [confirming, setConfirming] = useState(null);
  const [pendingChannel, setPendingChannel] = useState({});
  const [consentAttempt, setConsentAttempt] = useState(0);
  const consentLock = useRef(false);
  const [readChange, setReadChange] = useState("idle");
  const alive = useRef(false), versions = useRef({ updates: 0, following: 0 });
  const readLock = useRef(false), followLock = useRef(false);
  // Also invalidate in render: an old adapter/account response must not reach a new scope.
  const scope = useRef({ userId, io });
  if (scope.current.userId !== userId || scope.current.io !== io) scope.current = { userId, io };
  const current = scope.current;
  const active = () => alive.current && scope.current === current;

  const load = useCallback(async (section) => {
    const version = ++versions.current[section];
    const valid = () => active() && version === versions.current[section];
    if (!userId) return null;
    const isUpdates = section === "updates";
    if (isUpdates) setUpdates({ state: "loading", items: [] });
    else setFollows({ state: "loading", topics: [], links: {}, pending: {} });
    try {
      const value = await request(() => isUpdates ? io.readUpdates(userId) : io.readFollows(userId));
      if (!valid()) return null;
      if (isUpdates) {
        if (!Array.isArray(value)) throw new Error("Invalid inbox");
        setUpdates({ state: "ready", items: value });
      } else {
        if (!Array.isArray(value?.topics)) throw new Error("Invalid follows");
        setFollows({ state: "ready", topics: value.topics, links: value.links || {}, pending: {},
          channels: value.channels, intensity:value.intensity, channelState: value.channelState });
      }
      return value;
    } catch {
      if (valid()) {
        if (isUpdates) setUpdates({ state: "unavailable", items: [] });
        else setFollows({ state: "unavailable", topics: [], links: {}, pending: {} });
      }
      return null;
    }
  }, [userId, io]);

  useEffect(() => {
    alive.current = true;
    setReadChange("idle"); readLock.current = false; followLock.current = false;
    if (userId) { load("updates"); load("following"); }
    return () => { alive.current = false; versions.current.updates++; versions.current.following++; };
  }, [load]);

  useEffect(() => {
    const abort = new AbortController();
    let current = true;
    setWhatsApp({ state: userId ? "loading" : "access_filtered" });
    if (!userId) return () => abort.abort();
    const timer = setTimeout(() => { abort.abort(); if (current) setWhatsApp({ state: "failed" }); }, 12000);
    Promise.resolve().then(() => io.readWhatsApp(userId, { signal: abort.signal }))
      .then(value => { if (current && active() && !abort.signal.aborted) setWhatsApp(value); })
      .catch(() => { if (current && active() && !abort.signal.aborted) setWhatsApp({ state: "failed" }); })
      .finally(() => clearTimeout(timer));
    return () => { current = false; clearTimeout(timer); abort.abort(); };
  }, [userId, io, bindingAttempt]);

  // PA2: the channel evidence. Each read is separate and bounded; a failed read is "not checked", never "nothing".
  useEffect(() => {
    let current = true;
    setConsent({ state: userId ? "loading" : "unavailable" }); setSample({ state: userId ? "loading" : "unavailable" }); setSending({ state: userId ? "loading" : "unavailable" });
    if (!userId) return () => { current = false; };
    const guard = fn => value => { if (current && active()) fn(value); };
    const failed = fn => () => { if (current && active()) fn({ state: "failed" }); };
    Promise.resolve().then(() => request(() => io.readConsent(userId))).then(guard(setConsent)).catch(failed(setConsent));
    Promise.resolve().then(() => request(() => io.readSample(userId))).then(guard(setSample)).catch(failed(setSample));
    Promise.resolve().then(() => request(() => io.readSending(userId))).then(guard(setSending)).catch(failed(setSending));
    Promise.resolve().then(() => io.pushStatus?.()).then(guard(value => setDevice(value || { supported: false, configured: false, subscribed: false }))).catch(() => {});
    return () => { current = false; };
  }, [userId, io, consentAttempt]);

  async function changeChannel(channel, on) {
    if (!active() || !userId || consentLock.current || consent.state !== "ready") return;
    // No push consent before the server has a delivery path for member events (the panel does not offer it; this is the second lock).
    if (on && channel === "push" && !(sending.state === "ready" && sending.push.deliveryPath === true)) return;
    consentLock.current = true;
    setPendingChannel({ [channel]: on ? "granting" : "revoking" });
    let ok = false;
    try {
      // Browser push needs this device's subscription first; the consent is recorded only after it exists.
      let deviceKey;
      const phones=sending.whatsapp?.destinations || [];
      if(on && channel==="whatsapp" && phones.length>1) {
        if(!phones.some(x=>x.id===phoneChoice)) throw Error("בחרו מספר מאומת");
        deviceKey=phoneChoice;
      }
      if (on && channel === "push") {
        const sub = await request(() => io.pushEnable({userId,topics:["personal-digest"]}));
        if (!sub?.ok || !sub.deviceKey || !active()) throw new Error("Push not enabled");
        deviceKey = sub.deviceKey;
      }
      const ack = await request(() => io.setConsent(userId, channel, on, deviceKey ? {deviceKey} : undefined));
      ok = ack?.ok === true;
      if (ok && !on && channel === "push") { try { await io.pushDisable?.(); } catch { /* the consent is already revoked */ } }
    } catch { ok = false; }
    if (!active()) return;
    setPendingChannel(ok ? {} : { [channel]: "failed" });
    setConfirming(null);
    consentLock.current = false;
    if (ok) setConsentAttempt(value => value + 1); // The authoritative state is read back; the screen never trusts its own click.
  }

  async function unfollow(topic) {
    if (!active() || !userId || followLock.current || follows.state !== "ready" || !includesFollowSubject(follows.topics, topic)) return;
    const entry = model.following.groups.flatMap(group => group.items).find(item => item.topic === topic);
    const targets = entry?.topics || [topic];
    followLock.current = true;
    versions.current.following++;
    setFollows(value => ({ ...value, pending: Object.fromEntries(targets.map(target => [target, "pending"])) }));
    for (const target of targets) {
      if (!active()) return;
      try { await request(() => io.unfollow(userId, target)); } catch { /* Readback owns the final state, including partial cancellation. */ }
    }
    if (!active()) return;
    const result = await load("following");
    if (active()) {
      // Only a fresh authoritative read can justify saying the follow is still active.
      const remaining = result ? targets.filter(target => includesFollowSubject(result.topics, target)) : [];
      if (remaining.length) setFollows(value => ({ ...value, pending: Object.fromEntries(remaining.map(target => [target, "failed"])) }));
      followLock.current = false;
    }
  }

  async function mark(id = null) {
    if (!active() || !userId || readLock.current || updates.state !== "ready") return;
    readLock.current = true;
    versions.current.updates++;
    setReadChange("pending");
    try {
      const ack = await request(() => id ? io.markOne(userId, id) : io.markAll(userId));
      if (!active()) return;
      if (ack?.ok !== true || !Array.isArray(ack.markedIds)) throw new Error("Unconfirmed update");
      const ids = new Set(ack.markedIds);
      // Only acknowledged IDs in this account snapshot change; partial/empty acks never clear everything.
      setUpdates(value => ({ ...value, items: value.items.map(item => ids.has(item.id) ? { ...item, read_at: item.read_at || new Date().toISOString() } : item) }));
      setReadChange("idle");
      // The unread mark on the profile picture reads once per event: tell it that something was read here (found by the end-to-end run: it stayed until a reload).
      window.dispatchEvent(new Event(PERSONAL_ATTENTION_REFRESH_EVENT));
    } catch { if (active()) setReadChange("failed"); }
    finally { if (active()) readLock.current = false; }
  }

  const retry = section => {
    // Recovery reads only. It never repeats a write or races an in-flight mutation.
    if (section === "updates" && !readLock.current) { setReadChange("idle"); load(section); }
    if (section === "following" && !followLock.current) load(section);
    if (section === "whatsapp") setBindingAttempt(value => value + 1);
  };
  const model = buildFollowCenterModel({ principal: authLoading ? "loading" : userId ? "registered" : "guest",
    notifications: updates, follows, whatsApp,
    channelReadState: follows.state === "ready" && follows.channelState === "ready" ? "ready" : "unavailable",
    deliveryReadState: "unavailable" });
  const unreadCount = updates.state === "ready" ? updates.items.filter(item => !item.read_at).length : null;
  const channelPanel = buildChannelPanel({ principal: model.principal, prefsChannels: follows.state === "ready" && follows.channelState === "ready" ? follows.channels : null,
    server: consent, sending, sample, wa: whatsApp, device, unread: unreadCount, pending: pendingChannel, confirming });
  return <FollowCenter2029 model={model} channelPanel={channelPanel}
    settings={userId && consent.state==="ready" ? <ChannelSettings choices={sending.whatsapp?.destinations || []} phoneChoice={phoneChoice} setPhoneChoice={setPhoneChoice} key={userId} userId={userId} intensity={follows.intensity}
      linkPhone={whatsApp.state==="measured_empty" && sending.whatsapp?.canStart!==false} onLinked={()=>{setBindingAttempt(n=>n+1);setConsentAttempt(n=>n+1);}}
      saveCadence={async level=>{if(!active())return false; const ok=await io.saveCadence(userId,level); if(ok && active())await load("following"); return ok;}}/> : null} returnHref={returnHref} readChange={readChange} loadedPage
    onChannelStart={channel => { if (!consentLock.current) { setPendingChannel({}); setConfirming(channel); } }} onChannelCancel={() => setConfirming(null)}
    onChannelConfirm={channel => changeChannel(channel, true)} onChannelRevoke={channel => changeChannel(channel, false)}
    onRetry={retry} onUnfollow={unfollow} onMarkAllRead={() => mark()}
    onOpenUpdate={async (item, event, href) => {
      if (!item.unread || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (readLock.current) return;
      await mark(item.id);
      if (active()) window.location.assign(href);
    }}
    onSignIn={onSignIn} onVerifyIdentity={onSignIn} />;
}
