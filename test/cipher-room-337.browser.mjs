// Real CommunityDiscussion2029 on a published cipher, in Chromium, with intercepted responses only (no network, no database).
// Four states: hidden cipher, guest, member while writing is closed, member once the cipher entry is open. Run: CHROMIUM_PATH=… PLAYWRIGHT_MODULE=… node test/cipher-room-337.browser.mjs
import { build } from "esbuild";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : "playwright");
const CIPHER = "7a1d3c52-9b0e-4f6a-8c21-5d4e3f2a1b09", ME = "11111111-1111-4111-8111-111111111111";
const fixture = `
  import React from "react";
  import {createRoot} from "react-dom/client";
  import {MemoryRouter} from "react-router-dom";
  import Composer from "./src/components/experience2029/PostCommentComposer2029.jsx";
  import Discussion from "./src/components/community2029/CommunityDiscussion2029.jsx";
  import {resolve2029Palette} from "./src/lib/paletteTokens2029.js";
  const palette=resolve2029Palette("${process.env.THEME || "dark"}"), app=document.getElementById("app");
  for (const [key,field] of Object.entries({page:"pageBg",panel:"card","panel-soft":"cardSoft",line:"border","line-strong":"borderStrong",accent:"accent","accent-text":"accentText","brand-gold":"brandGold","brand-sapphire":"brandSapphire",ink:"ink",muted:"inkSoft","focus-ring":"focusRing"}))
    app.style.setProperty("--s29-"+key,palette[field]);
  app.style.setProperty("--s29-font-ui","Arial,sans-serif");
  createRoot(app).render(<MemoryRouter initialEntries={["/codes/sample"]}><React.Suspense fallback={null}>{window.__post ? <Composer postId="5147" onDone={()=>{}} onCancel={()=>{}}/> : <Discussion cipher={{id:"${CIPHER}",slug:"sample"}} expanded/>}</React.Suspense></MemoryRouter>);
`;
const states = [
  { name: "hidden cipher", auth: "member", open: false, library: [] },
  { name: "guest", auth: "guest", open: false, library: "public" },
  { name: "member, writing closed", auth: "member", open: false, library: "public" },
  { name: "post comment (default composer path)", auth: "member", open: false, library: "public", post: true },
  { name: "member, writing open", auth: "member", open: true, library: "public" },
];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] });
try {
  for (const st of states) {
    const bundle = await build({
      stdin: { contents: fixture, resolveDir: process.cwd(), loader: "jsx" }, bundle: true, write: false, outdir: "out", format: "iife", platform: "browser", logLevel: "silent", external: ["/royal337/*", "/book-data/*", "/fonts/*", "/assets/*"],
      loader: { ".css": "css", ".woff2": "empty", ".svg": "empty", ".png": "empty", ".webp": "empty", ".jpg": "empty" },
      define: { "process.env.NODE_ENV": '"production"', "__SOD_2029_BUILD__": "true", "import.meta.env": JSON.stringify({ VITE_PUBLIC_READING_RELEASE: "" }) },
      plugins: [{ name: "local-viewer-and-entry", setup(b) {
        b.onLoad({ filter: /\/AuthContext\.jsx$/ }, args => ({ loader: "jsx", contents: readFileSync(args.path, "utf8").replace("export const useAuth = () => useContext(AuthContext);",
          st.auth === "guest" ? "export const useAuth = () => ({verified:false,loading:false,isAdmin:false,user:null});"
            : `export const useAuth = () => ({verified:true,loading:false,isAdmin:false,user:{id:"${ME}",is_anonymous:false}});`) }));
        if (st.open) b.onLoad({ filter: /\/placeContributionPolicy2029\.js$/ }, args => ({ loader: "js", contents: readFileSync(args.path, "utf8").replace("cipher: Object.freeze({ write: false,", "cipher: Object.freeze({ write: true,") }));
      } }],
    });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    page.setDefaultTimeout(7000);
    const writes = [], errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", async route => {
      const req = route.request(), url = new URL(req.url()), api = url.pathname.split("/").at(-1);
      if (url.hostname === "localhost") return route.fulfill({ contentType: "text/html", body: '<!doctype html><html dir="rtl" lang="he"><body style="background:#101622;color:white"><div id="app" class="sod29-root native-frame"></div></body></html>' });
      if (!url.pathname.startsWith("/rest/v1/")) return route.abort();
      let data = [];
      if (api === "els_records" && st.library === "public") data = [{ id: CIPHER, status: "published", visibility: "public", title: "צופן לדוגמה", slug: "sample" }];
      if (api === "add_contribution") { writes.push(req.postDataJSON()); data = "99999999-9999-4999-8999-999999999999"; }
      await route.fulfill({ json: data, headers: { "access-control-allow-origin": "*" } });
    });
    if (st.post) await page.addInitScript(() => { window.__post = true; });
    await page.goto("http://localhost/codes/sample");
    await page.addStyleTag({ content: bundle.outputFiles.find(f => f.path.endsWith(".css")).text });
    await page.addScriptTag({ content: bundle.outputFiles.find(f => f.path.endsWith(".js")).text });
    const text = label => page.getByText(label, { exact: true });
    if (st.post) {
      await page.locator("textarea").fill("תגובה לפוסט");
      await text("שלח תגובה").click();
      await page.waitForFunction(() => true);
      for (let i = 0; i < 40 && !writes.length; i++) await page.waitForTimeout(100);
      assert.deepEqual([writes[0].p_origin, writes[0].p_target_type, writes[0].p_target_id, writes[0].p_intent], ["community_2029", "post", "5147", "תגובה"], "a post comment is written exactly as before");
      console.log("PASS", st.name); await page.close(); continue;
    }
    if (st.name === "hidden cipher") {
      await page.waitForTimeout(1200);
      assert.equal(await page.locator(".shared-discussion").count(), 0, "a cipher that is not public shows no discussion");
      assert.equal(await page.locator("#app").innerText(), "");
    } else {
      await page.locator(".shared-discussion").waitFor();
      if (st.auth === "guest") {
        await page.getByRole("link", { name: "התחברות כדי להגיב" }).waitFor();
        assert.equal(await page.getByRole("button", { name: "תגובה חדשה" }).count(), 0);
        assert.match(await page.getByRole("link", { name: "התחברות כדי להגיב" }).getAttribute("href"), /^\/login\?returnTo=%2Fcodes%2Fsample$/);
      } else if (!st.open) {
        await text("התגובות בצופן ייפתחו בקרוב.").waitFor();
        assert.equal(await page.getByRole("button", { name: "תגובה חדשה" }).count(), 0);
        assert.equal(await page.getByRole("link", { name: "התחברות כדי להגיב" }).count(), 0);
      } else {
        await page.getByRole("button", { name: "תגובה חדשה" }).click();
        await page.locator("textarea").fill("תגובה לצופן");
        await text("שלח תגובה").click();
        await page.locator("textarea").waitFor({ state: "detached" });
        assert.equal(writes.length, 1);
        assert.deepEqual([writes[0].p_origin, writes[0].p_target_type, writes[0].p_target_id, writes[0].p_intent, writes[0].p_parent_id], ["community_2029", "els", CIPHER, "תגובה", null]);
      }
      assert.equal(await page.getByText("בתצוגה זו אפשר לקרוא בלבד.").count(), st.auth === "guest" ? 0 : 0);
    }
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/cipher-room-" + states.indexOf(st) + ".png" });
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, width + "px overflow");
    }
    if (st.name !== "member, writing open") assert.equal(writes.length, 0, "nothing is written in this state");
    assert.deepEqual(errors, [], st.name);
    console.log("PASS", st.name);
    await page.close();
  }
} finally { await browser.close(); }
