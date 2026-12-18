import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import vm from "node:vm";
import { webcrypto } from "node:crypto";
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, "../..") + "/";
const sender = path.resolve(
  here,
  "../../../functions/notify-reply-email/index.ts",
);
try {
  const db = new PGlite();
  const raw = (s) => db.exec(s);
  const val = async (s) => (await db.query(s)).rows[0]?.v;
  const apply = async (file) => raw(fs.readFileSync(file, "utf8"));
  await apply(here + "/fixture.sql");
  await apply(here + "/canonical.sql");
  await raw(
    "create table notification_events(entity_type text,stable_id text,kind text,source_ref text,topics text[],recipients int); create unique index on user_notifications(dedupe_key) where dedupe_key is not null;",
  );
  await raw(
    "create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean default false,phone_confirmed_at timestamptz);create table research_contributions(id uuid,parent_id uuid,author_user_id uuid,author_contributor_id uuid,origin text,status text);create table contributors(id uuid,user_id uuid);create table newsletter_sends(campaign text,email text,status text,error text,queued_at timestamptz,sent_at timestamptz,unique(campaign,email));",
  );
  await apply(base + "personal-follow-337/C1-channel-consent.sql");
  await apply(
    base + "personal-follow-337/AC2-admin-member-channel-evidence-v1.sql",
  );
  const uid = "00000000-0000-4000-8000-000000000001",
    email = "member@example.invalid";
  await raw(
    `insert into public.users(id,email) values('${uid}','${email}');insert into auth.users values('${uid}','${email}',now());insert into notification_prefs(user_id,topics,channels) values('${uid}',array['codes:new','number:73'],array['email']);`,
  );
  const event = (kind, topic, days) =>
    raw(
      `insert into user_notifications(user_id,email,kind,source_topic,title,created_at,channels_sent) values('${uid}','${email}','${kind}','${topic}','fixture',now()-interval '${days} days',array['in_app'])`,
    );
  await event("code_new", "codes:new", 2);
  await apply(base + "newsletter-auto-337/budget.sql");
  await apply(base + "personal-follow-337/digest.sql");
  await apply(base + "personal-follow-337/arm-future.sql");
  assert.ok(
    await val(
      "select public.personal_mail_active_since_337() > now()-interval '5 minutes' v",
    ),
  );
  await raw(
    "create or replace function personal_mail_active_since_337() returns timestamptz language sql stable as $$select now()-interval '30 days'$$",
  );
  let checks = 0;
  const equal = (a, b, label) => {
    assert.deepEqual(a, b, label);
    checks++;
    console.log("PASS", label);
  };
  equal(
    await val(
      "select count(*)::int v from user_notifications where mail_state='pending'",
    ),
    0,
    "old rows untouched",
  );
  await event("post_new", "codes:new", 2);
  const checkClaim = () =>
    val("select personal_digest_claim_337('email',true) v");
  equal(await checkClaim(), null, "preference alone is insufficient");
  await raw(
    `set request.jwt.claim.sub='${uid}';insert into notification_channel_consent(user_id,channel,action,created_at) values('${uid}','email','grant',now()-interval '12 days')`,
  );
  await event("code_new", "codes:new", 1.2);
  await event("reality_new", "number:73", 1.2);
  await event("post_new", "series:other", 1.2);
  equal(
    await checkClaim(),
    { available: true },
    "confirmed address, topic and consent",
  );
  const negative = async (sql, rev, label) => {
    await raw(sql);
    equal(await checkClaim(), null, label);
    await raw(rev);
  };
  await negative(
    "update notification_prefs set muted_until=now()+interval '1 hour'",
    "update notification_prefs set muted_until=null",
    "mute",
  );
  await negative(
    "update notification_prefs set intensity='low'",
    "update notification_prefs set intensity='normal'",
    "weekly cadence",
  );
  await negative(
    "update notification_prefs set topics='{}'",
    "update notification_prefs set topics=array['codes:new','number:73']",
    "unfollow",
  );
  await negative(
    "update auth.users set email='changed@example.invalid'",
    "update auth.users set email='" + email + "'",
    "identity disagreement",
  );
  await negative(
    "update auth.users set email_confirmed_at=null",
    "update auth.users set email_confirmed_at=now()",
    "unconfirmed address",
  );
  await negative(
    `insert into subscribers(email,active) values('${email}',false)`,
    "delete from subscribers",
    "unsubscription suppression",
  );
  const batch = (await val("select personal_digest_claim_337('email',false) v"))
    .batch;
  equal(await checkClaim(), null, "second pulse excluded");
  await raw("update notification_prefs set topics=array['number:73']");
  const msg = await val(
    `select personal_digest_prepare_337('email','${batch}') v`,
  );
  equal(
    msg,
    { email, groups: { reality_new: 1 } },
    "last moment unfollow, only remaining group",
  );
  equal(
    await val(`select personal_digest_prepare_337('email','${batch}') v`),
    null,
    "no second provider call",
  );
  await raw(`select personal_digest_finish_337('email','${batch}','accepted')`);
  equal(
    await val(
      "select count(*)::int v from user_notifications where channels_sent @> array['email','in_app']",
    ),
    1,
    "acceptance appends email only to sent items",
  );
  await raw(
    `select notification_channel_set_v1('email',false,'personal-area')`,
  );
  equal(
    await val("select count(*)::int v from personal_mail_member_337"),
    0,
    "explicit revoke",
  );
  const u = JSON.stringify({
    daily: {
      used: 0,
      limit: 100,
      resets_at: new Date(Date.now() + 6 * 3600e3).toISOString(),
    },
    monthly: {
      used: 20,
      limit: 3000,
      resets_at: new Date(Date.now() + 6 * 86400e3).toISOString(),
    },
  });
  equal(
    await val(
      `select count(*) filter(where reserve_mail_slot_337('newsletter','${u}'))::int v from generate_series(1,85)`,
    ),
    80,
    "80 shared reservations maximum",
  );
  equal(
    await val(`select reserve_mail_slot_337('personal','${u}') v`),
    false,
    "20 slots preserved across lanes",
  );
  equal(
    await val(
      "select has_function_privilege('authenticated','personal_digest_prepare_337(text,uuid)','execute') v",
    ),
    false,
    "members cannot claim or prepare",
  );
  equal(
    await val(
      "select has_function_privilege('anon','admin_member_channel_evidence_v1()','execute') v",
    ),
    false,
    "no anonymous admin evidence",
  );
  // Run the deployed endpoint source against these same SQL functions and a completely offline provider.
  await raw("truncate newsletter_sends;");
  const uid2 = "00000000-0000-4000-8000-000000000002",
    sink = "digest@example.invalid";
  await raw(`insert into public.users(id,email) values('${uid2}','${sink}');insert into auth.users values('${uid2}','${sink}',now());
 insert into notification_prefs(user_id,topics,channels) values('${uid2}',array['els','num_73'],array['email']);
 insert into notification_channel_consent(user_id,channel,action,created_at) values('${uid2}','email','grant',now()-interval '10 days');`);
  equal(
    await val(
      "select dispatch('cipher_feed','all','code_new','cipher1','private fixture title','private fixture body','/codes/x') v",
    ),
    1,
    "canonical cipher feed legacy alias",
  );
  equal(
    await val(
      "select dispatch('cipher_feed','all','code_new','cipher1','duplicate',null,null) v",
    ),
    0,
    "same event once across calls",
  );
  equal(
    (await val(
      "select dispatch('number','73','reality_new','num1','number',null,null) v",
    )) >= 1,
    true,
    "canonical number alias",
  );
  await raw(
    `update user_notifications set created_at=now()-interval '2 days' where user_id='${uid2}'`,
  );
  const stub = {
    rpc: async (name, args) => {
      const allowed = {
        personal_digest_claim_337: ["p_ch", "p_dry"],
        personal_digest_finish_337: ["p_ch", "p_batch", "p_state"],
        personal_digest_prepare_337: ["p_ch", "p_batch"],
        reserve_mail_slot_337: ["p_kind", "p_usage"],
      };
      const keys = allowed[name];
      if (!keys) throw Error("unrecognized rpc");
      const params = keys.map((k) => args[k]);
      const sql =
        "select " +
        name +
        "(" +
        params.map((_, i) => "$" + (i + 1)).join(",") +
        ") v";
      return { data: (await db.query(sql, params)).rows[0].v, error: null };
    },
  };
  const bundled = await build({
    entryPoints: [sender],
    bundle: true,
    format: "iife",
    write: false,
    plugins: [
      {
        name: "mock",
        setup(b) {
          b.onResolve({ filter: /^jsr:/ }, () => ({
            path: "sdk",
            namespace: "mock",
          }));
          b.onLoad({ filter: /.*/, namespace: "mock" }, () => ({
            contents: "export const createClient=()=>globalThis.db;",
          }));
        },
      },
    ],
  });
  const outgoing = [];
  let handler;
  const env = { FB_ADMIN_KEY: "test", RESEND_API_KEY: "offline" };
  vm.runInNewContext(bundled.outputFiles[0].text, {
    db: stub,
    crypto: webcrypto,
    URL,
    Response,
    AbortSignal,
    Deno: { env: { get: (k) => env[k] }, serve: (h) => (handler = h) },
    fetch: async (url, options) => {
      if (url === "https://api.resend.com/usage")
        return Response.json({ emails: JSON.parse(u) });
      assert.equal(url, "https://api.resend.com/emails");
      outgoing.push(JSON.parse(options.body));
      return Response.json({ id: "synthetic-provider-receipt" });
    },
  });
  const req = async (suffix = "", key = "test") =>
    handler(
      new Request("https://offline.invalid/" + suffix, {
        method: "POST",
        headers: { "x-fb-admin-key": key },
      }),
    );
  equal((await req("", "wrong")).status, 403, "worker authorization");
  equal(
    (await (await req("?dry=1")).json()).available,
    true,
    "dry checks eligibility",
  );
  equal(outgoing.length, 0, "dry sends nothing");
  equal(
    (await (await req()).json()).accepted,
    1,
    "digest passes provider acceptance",
  );
  equal(
    outgoing.map((m) => m.to),
    [sink],
    "one message for multiple topics",
  );
  equal(
    /private fixture/.test(outgoing[0].html),
    false,
    "no private source text in email",
  );
  equal((await (await req()).json()).accepted, 0, "pulse replay sends nothing");
  equal(
    await val(
      `select count(*)::int v from user_notifications where user_id='${uid2}' and mail_state='accepted'`,
    ),
    2,
    "accepted notification evidence",
  );
  const account = async (id, sql) => {
    await raw("set role authenticated");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
    try {
      return await val(sql);
    } finally {
      await raw("reset role");
    }
  };
  equal(
    (
      await account(
        uid,
        "select notification_channel_set_v1('email',true,'personal-area') v",
      )
    ).ok,
    true,
    "member records own email consent via original RPC",
  );
  equal(
    (await account(uid, "select notification_channel_sending_v1() v")).email
      .allowed,
    true,
    "member sees verified eligibility",
  );
  equal(
    (
      await account(
        uid,
        "select notification_channel_set_v1('whatsapp',true,'personal-area') v",
      )
    ).ok,
    false,
    "WhatsApp requires a verified destination",
  );
  await assert.rejects(
    account(uid, "select admin_member_channel_evidence_v1() v"),
    /admin only/,
  );
  checks++;
  await raw(`update public.users set role='admin' where id='${uid}'`);
  const report = await account(
    uid,
    "select admin_member_channel_evidence_v1() v",
  );
  equal(
    report.channels.email.digest.accepted_30d,
    2,
    "admin sees two digests across both test members",
  );
  equal(
    report.channels.email.delivery_confirmed.count,
    null,
    "admin does not report mailbox delivery",
  );
  equal(
    JSON.stringify(report).includes(sink),
    false,
    "no destination appears in admin aggregates",
  );
  await raw(
    `update notification_prefs set channels='{}' where user_id='${uid}';`,
  );
  await raw(
    `update notification_prefs set channels=array['email'] where user_id='${uid}';`,
  );
  equal(
    (await account(uid, "select notification_channel_sending_v1() v")).email
      .allowed,
    false,
    "legacy preference change cannot restore revoked consent",
  );
  const id3 = "00000000-0000-4000-8000-000000000003",
    phone = "15555550999";
  const ep = "https://fcm.googleapis.com/fcm/send/synthetic-fixture";
  const device = Buffer.from(
    await webcrypto.subtle.digest("SHA-256", Buffer.from(ep)),
  ).toString("hex");
  await raw(`insert into public.users(id,email) values('${id3}','test3@example.invalid');insert into auth.users(id,email,email_confirmed_at) values('${id3}','test3@example.invalid',now());
    insert into notification_prefs(user_id,topics,channels) values('${id3}',array['codes:new','num_73'],array[]::text[]);
    insert into push_subscriptions(user_id,endpoint,p256dh,auth,topics) values('${id3}','${ep}','fake-p256dh','fake-auth',array['personal-digest']);
    insert into wa_account_links(user_id,phone) values('${id3}','${phone}');`);
  equal(
    await val(
      `select count(*)::int v from personal_members_337 where user_id='${id3}'`,
    ),
    0,
    "linked phone and browser registration do not provide consent",
  );
  equal(
    (
      await account(
        id3,
        `select notification_channel_set_v1('push',true,'personal-area','wrong') v`,
      )
    ).ok,
    false,
    "reject mismatched device",
  );
  equal(
    (
      await account(
        id3,
        `select notification_channel_set_v1('push',true,'personal-area','${device}') v`,
      )
    ).ok,
    true,
    "member confirms this device",
  );
  equal(
    (
      await account(
        id3,
        "select notification_channel_set_v1('whatsapp',true,'personal-area') v",
      )
    ).ok,
    true,
    "member separately confirms linked phone",
  );
  // Shift simulated time only in the synthetic ledger. Production grants are append-only.
  await raw(`alter table notification_channel_consent disable trigger trg_notification_consent_append_only_v1;
    update notification_channel_consent set created_at=now()-interval '3 days' where user_id='${id3}';
    alter table notification_channel_consent enable trigger trg_notification_consent_append_only_v1;
    select dispatch('cipher_feed','all','code_new','four-channel-cipher','private title','private body',null);
    select dispatch('number','73','reality_new','four-channel-number','private number',null,null);
    update user_notifications set created_at=now()-interval '2 days' where user_id='${id3}';`);
  let phoneMessages = [],
    pushMessages = [];
  async function channelHandler(entry) {
    let handle;
    const code = await build({
      entryPoints: [
        path.resolve(path.dirname(sender), "../" + entry + "/index.ts"),
      ],
      bundle: true,
      format: "iife",
      write: false,
      plugins: [
        {
          name: "offline-channel",
          setup(b) {
            b.onResolve({ filter: /^(jsr:|npm:)/ }, (args) => ({
              path: args.path.includes("web-push") ? "webpush" : "db",
              namespace: "mock",
            }));
            b.onLoad({ filter: /.*/, namespace: "mock" }, (args) => ({
              contents:
                args.path === "db"
                  ? "export const createClient=()=>globalThis.db;"
                  : "export default globalThis.webpush;",
            }));
          },
        },
      ],
    });
    vm.runInNewContext(code.outputFiles[0].text, {
      URL,
      Response,
      Request,
      AbortSignal,
      AbortController,
      setTimeout,
      clearTimeout,
      db: {
        ...stub,
        rpc: async (name, args) =>
          name === "wa_green_config"
            ? {
                data: {
                  id: "test",
                  token: "fake",
                  base: "https://mock.invalid",
                },
              }
            : stub.rpc(name, args),
      },
      Deno: {
        env: {
          get: (k) =>
            ({
              FB_ADMIN_KEY: "test",
              VAPID_PUBLIC_KEY: "dummy",
              VAPID_PRIVATE_KEY: "dummy",
            })[k],
        },
        serve: (fn) => (handle = fn),
      },
      webpush: {
        setVapidDetails() {},
        async sendNotification(subscription, body) {
          pushMessages.push({ subscription, body });
        },
      },
      fetch: async (url, options) => {
        assert.ok(url.startsWith("https://mock.invalid/"));
        phoneMessages.push(JSON.parse(options.body));
        return Response.json({ idMessage: "synthetic" });
      },
    });
    return (key) =>
      handle(
        new Request("https://localhost/?personal=1", {
          method: "POST",
          headers: { "x-fb-admin-key": key },
        }),
      );
  }
  const wa = await channelHandler("wa-system-outbox"),
    push = await channelHandler("send-push");
  equal((await push("wrong")).status, 403, "Push service gate");
  equal((await wa("wrong")).status, 403, "WhatsApp service gate");
  await raw(
    `update notification_prefs set muted_until=now()+interval '1 day' where user_id='${id3}'`,
  );
  equal((await (await wa("test")).json()).accepted, 0, "muted WhatsApp");
  equal((await (await push("test")).json()).accepted, 0, "muted Push");
  await raw(
    `update notification_prefs set muted_until=null,intensity='low' where user_id='${id3}'`,
  );
  equal((await (await push("test")).json()).accepted, 0, "weekly Push window");
  await raw(
    `update notification_prefs set intensity='normal' where user_id='${id3}'`,
  );
  equal(
    (await (await push("test")).json()).accepted,
    1,
    "two events become one browser notification",
  );
  equal(
    (await (await wa("test")).json()).accepted,
    1,
    "two events become one WhatsApp message",
  );
  equal(pushMessages.length, 1, "one explicitly bound browser");
  equal(
    pushMessages[0].subscription.endpoint,
    ep,
    "device is the confirmed one",
  );
  equal(phoneMessages.length, 1, "one verified phone");
  equal(
    phoneMessages[0].chatId,
    phone + "@c.us",
    "correct verified destination",
  );
  equal(
    JSON.stringify([...pushMessages, ...phoneMessages]).includes("private"),
    false,
    "messages contain no private source text",
  );
  equal(
    (await (await push("test")).json()).accepted,
    0,
    "replaying Push pulse is safe",
  );
  equal(
    (await (await wa("test")).json()).accepted,
    0,
    "replaying WhatsApp pulse is safe",
  );
  equal(
    await val(
      `select count(*)::int v from user_notifications where user_id='${id3}' and channels_sent @> array['in_app','whatsapp','push']`,
    ),
    2,
    "in-app history and both external acceptance markers",
  );
  await raw(
    `update wa_account_links set verified_at=now(),phone='15555550000' where user_id='${id3}'; update push_subscriptions set auth='rotated' where user_id='${id3}'`,
  );
  equal(
    await val(
      `select count(*)::int v from personal_members_337 where user_id='${id3}'`,
    ),
    0,
    "phone relink and rotated device require new grants",
  );
  equal(
    (
      await account(
        id3,
        "select notification_channel_set_v1('push',false,'personal-area') v",
      )
    ).ok,
    true,
    "push opt out",
  );
  equal(
    (
      await account(
        id3,
        "select notification_channel_set_v1('whatsapp',false,'personal-area') v",
      )
    ).ok,
    true,
    "WhatsApp opt out",
  );

  await raw(
    `insert into wa_account_links(user_id,phone) values('${id3}','15555550011')`,
  );
  equal(
    (
      await account(
        id3,
        "select notification_channel_set_v1('whatsapp',true,'personal-area') v",
      )
    ).ok,
    false,
    "two verified phone numbers require a choice",
  );
  const selectedPhone = await val(
    `select binding v from personal_channel_dest_337 where user_id='${id3}' and dest->>'phone'='15555550011'`,
  );
  equal(
    (
      await account(
        id3,
        `select notification_channel_set_v1('whatsapp',true,'personal-area','${selectedPhone}') v`,
      )
    ).ok,
    true,
    "grant limited to selected phone",
  );

  const listeners = {},
    notifications = [],
    windows = [];
  const origin = "https://sod1820.co.il";
  vm.runInNewContext(
    fs.readFileSync(
      path.resolve(here, "../../../../public/sod-push-events.js"),
      "utf8",
    ),
    {
      URL,
      self: {
        location: { origin },
        addEventListener: (name, fn) => (listeners[name] = fn),
        registration: {
          showNotification: (title, options) =>
            notifications.push([title, options]),
        },
        clients: {
          matchAll: async () => [],
          openWindow: (url) => windows.push(url),
        },
      },
    },
  );
  let wait;
  listeners.push({
    data: { json: () => JSON.parse(pushMessages[0].body) },
    waitUntil: (promise) => (wait = promise),
  });
  await wait;
  equal(
    notifications[0][1].dir,
    "rtl",
    "server Push payload displays in Hebrew direction",
  );
  for (const url of [
    notifications[0][1].data.url,
    "https://example.invalid/",
  ]) {
    listeners.notificationclick({
      notification: { close() {}, data: { url } },
      waitUntil: (promise) => (wait = promise),
    });
    await wait;
  }
  equal(
    windows,
    [origin + "/2029/me/notifications", origin + "/"],
    "Push click opens the member center and confines navigation to the site",
  );

  if (process.env.APPROVED_337_BODY) {
    const content = fs
      .readFileSync(process.env.APPROVED_337_BODY, "utf8")
      .trim();
    const k = "etat-hazot-20261212-1a26c091";
    await raw(`alter table newsletter_sends add column id uuid default gen_random_uuid();
      create table work_log(id uuid primary key,what_we_did text);
      insert into newsletter_sends(campaign,email,status,error) values('${k}','~campaign-lock','released','h:3632b234a3959d5e;n:375;s:1;c:3065');
      insert into newsletter_sends(campaign,email,status,error,sent_at)
        select '${k}','fixture'||i||'@example.invalid',case when i<=204 then 'sent' when i=375 then 'failed' else 'planned' end,
        case when i=375 then 'not_sent:attempt:1:quota' end,case when i<=204 then now() end from generate_series(1,375)i;`);
    await db.query(
      "insert into work_log values('7a0a871f-0a49-4388-96b8-4f39ae95180f',$1)",
      ["frozen campaign " + content],
    );
    const file = base + "newsletter-auto-337/resume-etat-hazot.sql";
    await apply(file);
    await apply(file);
    equal(
      await val(
        `select auto_payload->>'html' v from newsletter_sends where campaign='${k}' and email='~campaign-lock'`,
      ),
      content,
      "the exact approved campaign and body can be armed twice without resending",
    );
    equal(
      await val(
        `select count(*)::int v from newsletter_sends where campaign='${k}' and email<>'~campaign-lock' and sent_at is null`,
      ),
      171,
      "snapshot of 204 accepted and 171 waiting is preserved",
    );
  }
  console.log(checks, "assertions passed");
  await db.close();
} catch (e) {
  console.error(e);
  process.exit(1);
}
