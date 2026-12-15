import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchPublicLibrary2029, fetchPublicLibraryItem2029 } from "../src/lib/research/publicLibraryContinuity2029.js";

const row = {id:"a",title:"דוגמה",slug:"demo",status:"pending",visibility:"public",source:"community",self_published:true,auto_published:false};
const privateRow = {...row,id:"b",visibility:"private"};
const featured = {...row,status:"published",library_published_at:"2026-12-14T11:00:00Z"};
const list = (collection, records) => fetchPublicLibrary2029({
  kind:"codes",collection,sort:"date",readRows:async () => records
});

test("researcher feed requires explicit public consent and excludes other tiers",async () => {
  const page = await list("researchers",[row,row,privateRow,{...row,id:"c",self_published:false},
    {...featured,id:"d"},{...row,id:"e",status:"hidden"},{...row,id:"f",status:"archived"},
    {...row,id:"g",home_hidden:true},{...row,id:"h",source:"admin"}]);
  assert.deepEqual(page.items.map(x=>x.id),["a"]);
  assert.equal(page.items[0].requested,true);
  assert.equal(page.items[0].href,"/codes/demo");
  assert.equal((await list("published",[row])).items.length,0);
});

test("promotion and removal preserve the source identity and credit",async () => {
  const published = (await list("editorial",[featured])).items[0];
  const draft = (await list("researchers",[{...row,status:"draft"}])).items[0];
  assert.equal(published.sourceRef,draft.sourceRef);
  assert.equal(published.author,draft.author);
  assert.equal(draft.requested,false);
  assert.equal((await list("editorial",[{...featured,auto_published:true}])).items.length,0);
  assert.equal((await list("system",[featured])).items.length,0);
  assert.equal((await list("system",[{...featured,source:"admin"}])).items.length,1);
});

test("private and hidden detail links fail closed", async () => {
  for (const record of [privateRow,{...row,status:"hidden"},{...row,self_published:false}]) {
    assert.equal(await fetchPublicLibraryItem2029("codes","demo",{readRows:async()=>[record]}),null);
  }
  assert.equal((await fetchPublicLibraryItem2029("codes","demo",{readRows:async()=>[row]})).reviewState,"pending");
});

test("curated lists exclude hidden rows in the query and the projection; latest keeps its own scope", async () => {
  for (const collection of ["researchers", "system", "editorial", "latest"]) {
    let query;
    const page = await fetchPublicLibrary2029({ kind:"codes", collection, sort:"date", readRows:async spec => {
      query = spec;
      return collection === "latest" ? [] : [{...(collection === "researchers" ? row : featured),
        source:collection === "system" ? "admin" : "community", home_hidden:true}];
    }});
    assert.deepEqual(page.items, []);
    if (collection === "latest") assert.deepEqual(query.not, [["home_hidden","is",true]]);
    else {
      assert.ok(query.select.split(",").includes("home_hidden"));
      assert.ok(query.or.includes("home_hidden.is.false,home_hidden.is.null"));
    }
  }
});
