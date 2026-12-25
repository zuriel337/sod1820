// Real thread, composer, SDK and ReactionBar, with a local member and intercepted responses only.
import { build } from "esbuild";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : "playwright");
const id = n => "11111111-1111-4111-8111-" + String(n).padStart(12,"0");
const fixture = `
  import React from "react";
  import {createRoot} from "react-dom/client";
  import {MemoryRouter,useLocation} from "react-router-dom";
  import {CipherConversation} from "./src/components/community2029/CommunityGroupStream2029.jsx";
  import Discussion from "./src/components/community2029/CommunityDiscussion2029.jsx";
  import CipherComments from "./src/components/experience2029/CipherComments2029.jsx";
  import Cards from "./src/components/research/ZviFindingCards2029.jsx";
  import {resolve2029Palette} from "./src/lib/paletteTokens2029.js";
  const palette=resolve2029Palette("dark");
  const app=document.getElementById("app");
  for (const [key,field] of Object.entries({page:"pageBg",panel:"card","panel-soft":"cardSoft",line:"border",
    "line-strong":"borderStrong",accent:"accent","accent-text":"accentText","brand-gold":"brandGold",
    "brand-sapphire":"brandSapphire",ink:"ink",muted:"inkSoft","focus-ring":"focusRing"}))
    app.style.setProperty("--s29-"+key,palette[field]);
  app.style.setProperty("--s29-font-ui","Arial,sans-serif");
  const root = createRoot(app);
  const sourceRef = "channel_updates:${id(2)}";
  const source = {sourceRef,creatorSlug:"shimon-haimov",arrivalAt:"2026-12-01T11:00:00Z",sourceKind:"group_message",publicState:"group_source_message_unverified",sourceGroup:{key:"torat-haremez"}};
  const catalog = {sourceRef,publicationState:"live",href:"/world?sourceRef="+encodeURIComponent(sourceRef)};
  const finding = {id:"${id(3)}",sourceRef,findingRef:"research:${id(3)}",findingHref:"/world?finding=${id(3)}",
    humanGateVerified:true,publicationState:"approved",title:"ממצא לדוגמה"};
  const cipher = {id:"${id(4)}",tier:"library",sourceRef:"els_records:${id(4)}",slug:"sample",sourceKind:"published_saved_cipher"};
  function Library() {
    const location=useLocation();
    return location.pathname==="/community/chat" && location.hash==="#groups"
      ? <CipherConversation {...location.state.communityCipher}/> : <CipherComments cipher={cipher} cipherId={cipher.id}/>;
  }
  window.show = view => root.render(<MemoryRouter key={view}><React.Suspense fallback={null}>
    {view==="world" ? <Cards rows={[finding]} returnTo="/world"/> :
     view==="writer" ? <Discussion catalog={catalog} expanded/> :
     view==="source" ? <Discussion source={source} expanded/> :
     view==="cipher" ? <Library/> :
     <Discussion finding={finding} expanded/>}
  </React.Suspense></MemoryRouter>);
  window.show("source");
`;
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]});
try {
  for (const readOnly of [true,false]) {
    const bundle = await build({
      stdin:{contents:fixture,resolveDir:process.cwd(),loader:"jsx"}, bundle:true,write:false,outdir:"out",
      format:"iife",platform:"browser",logLevel:"silent",loader:{".css":"css",".woff2":"empty",".svg":"empty",".png":"empty"},
      define:{"process.env.NODE_ENV":'"production"', "__SOD_2029_BUILD__":"true",
        "import.meta.env":JSON.stringify({ROYAL_GROUP_REVIEW:true,VITE_PUBLIC_READING_RELEASE:readOnly ? "public-reading-20261101" : ""})},
      plugins:[{name:"verified-local-viewer",setup(b){
        b.onLoad({filter:/\/AuthContext\.jsx$/},args=>({loader:"jsx",contents:readFileSync(args.path,"utf8")
          .replace("export const useAuth = () => useContext(AuthContext);",
            readOnly ? 'export const useAuth = () => ({verified:false,loading:false,isAdmin:false,user:null});' : 'export const useAuth = () => ({ verified:true,loading:false,isAdmin:false,user:{id:"'+id(1)+'"} });')}));
      }}],
    });
    const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:"block"});
    page.setDefaultTimeout(7000);
    const writes=[], errors=[], rows=[];
    const make = (n,type,key,body) => ({id:id(n),parent_id:null,target_type:type,target_id:id(key),status:"approved",
      origin:"community_2029",thread_hidden_at:null,deleted_at:null,is_deleted:false,body,author_name:"חבר הקהילה",
      author_user_id:id(1),created_at:"2026-12-01T11:00:00Z",reactions:{}});
    rows.push(make(11,"channel_update",2,"שיחה משותפת על המקור"));
    page.on("pageerror",e=>{errors.push(e.message);console.error(e.message.slice(0,160))});
    await page.route("**/*",async route=>{
      const req=route.request(), url=new URL(req.url()), api=url.pathname.split("/").at(-1);
      if (url.hostname==="localhost") return route.fulfill({contentType:"text/html",body:'<!doctype html><html dir="rtl" lang="he"><body style="background:#101622;color:white"><div id="app" class="sod29-root native-frame"></div></body></html>'});
      if (!url.pathname.startsWith("/rest/v1/")) return route.abort();
      const args=req.postDataJSON() || {}, query=url.searchParams;
      let data=[];
      if (api==="els_records") data=[{id:id(4),status:"published",visibility:"public",title:"צופן לדוגמה",slug:"sample"}];
      if (api==="research_contributions") data=rows.filter(r=>!r.parent_id && ["target_type","target_id","origin","id"].every(k=>!query.has(k)||query.get(k)==="eq."+r[k]));
      if (api==="community_message_context") {
        let row=rows.find(r=>r.id===args.p_id);
        while(row){ data.unshift(row);row=rows.find(r=>r.id===row.parent_id); }
      }
      if (api==="community_replies_page") {
        const list=rows.filter(r=>r.parent_id===args.p_parent);
        data=list.map(r=>({...r,total_count:list.length}));
      }
      if (api==="toggle_contribution_reaction") {
        writes.push(args);
        const r=rows.find(r=>r.id===args.p_id);
        data=r.reactions={"👍":[id(1)]};
      }
      if (api==="add_contribution") {
        writes.push(args);
        const row={...make(20+writes.length,args.p_target_type,1,args.p_body),target_id:args.p_target_id,parent_id:args.p_parent_id};
        rows.push(row); data=row.id;
      }
      await route.fulfill({json:data,headers:{"access-control-allow-origin":"*"}});
    });
    await page.goto("http://localhost/community/chat");
    await page.addStyleTag({content:bundle.outputFiles.find(f=>f.path.endsWith(".css")).text});
    await page.addScriptTag({content:bundle.outputFiles.find(f=>f.path.endsWith(".js")).text});
    const show = view => page.evaluate(v=>window.show(v),view);
    const main = page.locator(".sod29-community-thread").first();
    await main.waitFor();
    const byText=label=>page.getByText(label,{exact:true});
    if(readOnly){
      assert.equal(await page.locator(".sod29-community-reply-action,button.sod29-community-like").count(),0);
      await byText("בתצוגה זו אפשר לקרוא בלבד.").waitFor();
      assert.equal(writes.length,0);
    } else {
      await main.locator("button.sod29-community-like").first().click();
      await main.locator(".sod29-community-reply-action").click();
      async function send(body){
        await page.locator("textarea").fill(body);
        await byText("שלח תגובה").click();
        await page.locator("textarea").waitFor({state:"detached"});
        await main.getByText(body,{exact:true}).or(page.locator(".sod29-community-replies").getByText(body,{exact:true})).first().waitFor();
      }
      await send("תשובה אחת");
      await show("writer");
      await byText("תשובה אחת").waitFor();
      assert.equal(await main.locator("button.sod29-community-like").first().getAttribute("aria-pressed"),"true");
      assert.equal(writes[0].p_id,id(11));
      assert.equal(writes[1].p_parent_id,id(11));
      await page.locator(".sod29-community-replies .sod29-community-reply-action").first().click();
      await page.locator("textarea").fill("תגובה מקוננת");
      await byText("שלח תגובה").click();
      await byText("התגובה נשלחה. השיחה מציגה תגובות גלויות בלבד.").waitFor();
      await byText("תגובה מקוננת").first().waitFor();
      if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+"/thread.png",fullPage:true});
      assert.equal(writes[2].p_parent_id,rows[1].id);
      await show("finding");
      await byText("תגובה חדשה").click();
      await send("שיחת הממצא");
      await show("world");
      await byText("שיחה בקהילה").click();
      await byText("שיחת הממצא").waitFor();
      if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+"/world.png"});
      assert.equal(await byText("תשובה אחת").count(),0);
      await show("cipher");
      await byText("תגובה חדשה").click();
      await send("תגובה לצופן");
      await byText("לשיחה בקהילת הרמז ←").click();
      await byText("צופן לדוגמה").waitFor();
      await byText("תגובה לצופן").waitFor();
      assert.equal(await main.getAttribute("data-community-path"),rows.at(-1).id);
      assert.deepEqual(writes.slice(3).map(x=>[x.p_origin,x.p_target_type,x.p_target_id]),[
        ["community_2029","research_object",id(3)],["community_2029","els",id(4)]]);
    }
    for(const width of [320,390,1440]){
      await page.setViewportSize({width,height:844});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      if (process.env.SHOTS && width===390) await page.screenshot({path:process.env.SHOTS+"/"+(readOnly?"reader":"cipher")+".png"});
    }
    assert.deepEqual(errors,[]);
    console.log("PASS", readOnly?"guest read-only":"member cross-surface, nested reply, like and cipher", writes.length);
    await page.close();
  }
} finally {await browser.close()}
