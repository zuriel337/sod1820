import test from "node:test";
import assert from "node:assert/strict";
import {groupRowToWorldUpdate} from "../src/lib/research/worldGroupSource.js";
import {worldChannelOccurrenceHref} from "../src/lib/research/worldContributorSourceLocator.js";
import {groupRowEligible,groupCursor,groupFocus,selectGroupRows} from "../src/lib/community/communityGroupStream2029.js";
const id="00000000-0000-4000-8000-000000000001";
const next="00000000-0000-4000-8000-000000000002";
const at="2026-11-24T18:52:39.000Z";
const row=(fields={})=>groupRowToWorldUpdate({id,body:"מספר 776",created_at:at,group_channel:"torat-haremez",
  contributor_slug:"shimon-haimov",contributor_name:"כותב לדוגמה",group_proof:true,proof_basis:"verified_phone_unique",...fields});

test("Community uses public projections only, with the Torat HaRemez writer and send-time boundary",()=>{
  assert.equal(groupRowEligible(row()),true);
  for (const invalid of [null,row({group_proof:false}),row({proof_basis:"unknown"}),row({group_channel:"reality-code"}),
    row({created_at:"2026-11-24T18:52:38Z"}),row({contributor_slug:"tzvi-opoc"}),row({group_channel:null}),
    row({media_kind:"image",media_url:"https://example.org/private"}),{...row(),publicState:"private"}]) assert.equal(groupRowEligible(invalid),false);
  assert.equal(groupRowEligible(row({group_channel:"gilui-yomi",contributor_slug:"yaniv-levi"})),true);
  assert.equal(groupRowEligible(row({group_channel:"ki-la-hamelucha-gematria",contributor_slug:"tzvi-opoc"})),true);
});

test("same words do not collapse distinct sources, pagination overlap never duplicates messages",()=>{
  const a=row(), b=row({id:next,created_at:"2026-12-01T01:00:00Z",group_channel:"gilui-yomi"});
  assert.deepEqual(selectGroupRows([a,b,a]),[b,a]);
  assert.deepEqual(selectGroupRows([a,b],"","776",true),[a,b]);
  assert.deepEqual(selectGroupRows([b,a],"torat-haremez","כותב"),[a]);
  assert.deepEqual(selectGroupRows([b,a],"","חסר"),[]);
  assert.deepEqual(selectGroupRows([row({id:next}),a]).map(x=>x.sourceRef),[a.sourceRef,"channel_updates:"+next]);
});

test("the strict timestamp cursor repeats a boundary and stops on a saturated tie",()=>{
  const page=Array(40).fill({created_at:at});
  const cursor=groupCursor(page,null);
  assert.equal(Date.parse(cursor),Date.parse(at)+1);
  assert.equal(groupCursor(page,cursor),"blocked");
  assert.equal(groupCursor(page.slice(1),cursor),null);
});

test("existing public Now and World locators are unchanged outside the isolated preview",()=>{
  const sourceRef="channel_updates:"+id;
  assert.match(worldChannelOccurrenceHref(sourceRef,{at,via:"now"}),/^\/world\?/);
  assert.deepEqual(groupFocus("#groups/"+id+"/"+Date.parse(at)),{sourceRef,at});
  for (const bad of ["#groups","#groups/bad/123","#groups/"+id+"/0","#groups/"+id+"/1234567890123/extra"]) assert.equal(groupFocus(bad),null);
});
