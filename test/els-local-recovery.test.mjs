import test from "node:test";
import assert from "node:assert/strict";
import { clearElsDraft, readElsDraft, writeElsDraft } from "../src/lib/research/elsLocalRecovery.js";

test("recovery respects tab, account, source record and expiry", () => {
  const records = new Map();
  const storage = () => ({ getItem: key => records.get(key), setItem: (key, value) => records.set(key, value), removeItem: key => records.delete(key) });
  const input = { query: "בדיקה" };
  assert.equal(writeElsDraft(storage, { owner: "owner-A", record: "record-A" }, null, input, {}, null, 0), true);
  assert.equal(readElsDraft(storage, "owner-A", "record-A", false, 100)?.input.query, input.query);
  assert.equal(readElsDraft(storage, "owner-B", "record-A", false, 100), null);
  assert.equal(readElsDraft(storage, null, "record-A", false, 100), null);
  assert.equal(readElsDraft(storage, "owner-A", "record-B", false, 100), null);
  assert.equal(readElsDraft(storage, "owner-A", "record-A", false, 86400001), null);
  assert.equal(records.size, 0);
  assert.equal(writeElsDraft(storage, { owner: null, record: null }, { verification: { state: "CANDIDATE" } }, input, {}, null), true);
  assert.equal(readElsDraft(storage, "owner-B", null)?.item, null);
  clearElsDraft(storage, "owner-B", null);
  assert.equal(records.size, 0);
});

test("draft replays selected occurrences outside the radius, source sequences and an unlocated query", () => {
  let raw;
  const storage = () => ({setItem(_,value){raw=value;}, getItem(){return raw;}});
  const matrixProjection={kind:'row-spacing',rowGap:2,width:1515,r0:160,r1:185,c0:240,c1:350};
  const state={status:"ok",scope:"torah",term:"קולומביה",axis:{hitId:"4545_1_248765",length:8},
    verification:{state:"MATCH",corpus_id:"test-corpus"},ui:{zoom:1.4,fit:true},findings:[
      {t:"חללנהל",hits:[{selected:true,withinRadius:false,verified:true,hitId:"1514_1_254827"}],shown:[]},
      {t:"אשר",sourceHits:[{selected:true,hitId:"1_1_266196"}]},
      {t:"פנדרוס",hits:[{selected:true,verified:false}]},
    ]};
  assert.equal(writeElsDraft(storage,{owner:"test",record:null},state,{}, {matrixProjection},null),true);
  const {item}=readElsDraft(storage,"test",null);
  assert.deepEqual(item.words.map(w=>[w.sh,w.sourceShown]),[[["1514_1_254827"],[]],[[],["1_1_266196"]],[[],[]]]);
  assert.deepEqual(item.matrixProjection,matrixProjection);
  assert.equal(item.view.zoom,1.4);
});
