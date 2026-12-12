import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plan} from '../scripts/els-browser-shards.mjs';
import {isolatedElsReview} from '../scripts/lib/els-reliability-preview.mjs';
import {getSavedMatrices,saveMatrix,supabase} from '../src/components/experience2029/elsReliabilityFixture.js';

test('review fixture has no public publication or live RPC fallback',async()=>{
  assert.deepEqual(await getSavedMatrices(),[]);
  await assert.rejects(saveMatrix({isPublic:true}),/private_review_only/);
  assert.ok((await supabase.rpc('publish_els_matrix',{})).error);
  assert.equal(supabase.storage,undefined);
  const plugin=isolatedElsReview(process.cwd());
  for (const id of ['elsMatrices.js','supabase.js','AuthContext.jsx','tracking.js']) {
    assert.match(plugin.resolveId('../lib/'+id,'/src/components/TzofenEmbed.jsx'),/elsReliabilityFixture\.js$/);
    assert.equal(plugin.resolveId('../lib/'+id,'/src/App2029.jsx'),undefined);
  }
});
test('two different bet intersections use the supplied occurrence and the canonical zero-based text',()=>{
  const data=readFileSync(new URL('../tools/els/data/tk-letters.txt',import.meta.url),'utf8');
  function positions(term,start,step){
    const result=Array.from(term,(_,i)=>start+i*step);
    assert.equal(result.map(i=>data[i]).join(''),term);
    return result;
  }
  const a=positions('ובותגנב',73698,-4286);
  const b=positions('בנימינ',69412,1),c=positions('עלהבידי',60843,-4287);
  assert.deepEqual(a.filter(i=>b.includes(i)),[69412]);
  assert.deepEqual(a.filter(i=>c.includes(i)),[47982]);
  assert.equal(data[69412]+data[47982],'בב');
});
test('native acceptance registrations remain shardable',()=>{
  plan(readFileSync(new URL('./els-native-ui-browser.test.mjs',import.meta.url),'utf8'));
});
