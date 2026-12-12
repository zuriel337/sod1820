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

import {elsSearchHistoryEntry} from '../src/lib/research/elsSavedDiscovery.js';
import {recordReviewSearch} from '../src/components/experience2029/elsReliabilityFixture.js';

test('only completed matching searches have negative evidence, never an unlocated word',()=>{
  const request={id:'q1',terms:['פנדרוס'],term:'פנדרוס',scope:'torah',corpusId:'abc',kind:'findings',searchKind:'window',axis:'12369_-1_278555',seq:1};
  const receipt={kind:'window',scope:'torah',corpusId:'abc',axis:request.axis,complete:true,count:0};
  const op={kind:'findings',status:'done',requestId:1,searchReceipt:receipt};
  const result=(proof,change={})=>elsSearchHistoryEntry(request,{...op,searchReceipt:proof,...change},101)?.metadata.outcome;
  assert.equal(result(receipt),'empty');
  assert.equal(result(undefined),'partial');
  assert.equal(result(receipt,{requestId:2}),undefined);
  for (const change of [{complete:false},{axis:'other'},{corpusId:'def'},{discoveryComplete:false}])
    assert.equal(result({...receipt,...change}),'partial');
  assert.equal(result({...receipt,outside:1}),'outside');
  assert.equal(result({...receipt,count:1}),'candidate');
  assert.equal(result({...receipt,count:1,verified:1}),'verified');
  for(const [status,expected] of [['cancelled','stopped'],['error','failed'],['searching','running']])
    assert.equal(result(receipt,{status}),expected);
  const running=recordReviewSearch([],elsSearchHistoryEntry(request,{...op,status:'searching'}));
  const completed=recordReviewSearch(running,elsSearchHistoryEntry(request,op));
  assert.equal(completed.length,1);
  assert.equal(completed[0].metadata.outcome,'empty');
});

import {reviewOccurrences, reviewCandidate, stageReviewContribution} from '../src/components/experience2029/elsReliabilityFixture.js';
import {captureElsResearchReturn, elsResearchReturnLoad} from '../src/lib/research/elsResearchReturnSnapshot.js';
import {buildJourneyPromotion} from '../src/lib/elsJourney.js';

test('verified axis round trips preserve the source and proposals are local, scoped and idempotent',()=>{
  const letters=readFileSync(new URL('../tools/els/data/tk-letters.txt',import.meta.url),'utf8');
  const corpus_id='0b022e8eef6f9c16';
  for (const [term,step,start,t,delta,offset] of [
    ['אזנקוט',-12369,278555,'ורעחטאו',12371,229078],
    ['עלהבידי',-4287,60843,'ובותגנב',-4286,73698],
  ]) {
    function hit(text,i,d){
      assert.equal([...text].map((_,k)=>letters[i+k*d]).join(''),text);
      return {hitId:[Math.abs(d),Math.sign(d),i].join('_'),selected:true,shown:true,verified:true};
    }
    const axis=hit(term,start,step), other=hit(t,offset,delta);
    const finding={t,shown:[other.hitId],hits:[other]};
    const state={axis,term,scope:'torah',status:'ok',verification:{state:'MATCH',corpus_id},
      findings:[finding,{t:'פנדרוס',noCoordinates:true},{t:'מועמד',hits:[{...other,verified:false}]}]};
    const matrix={id:'example',reviewSlug:'example',scope:'torah',corpus_id,search_term:term,
      skip_distance:Math.abs(step),direction:'back',start_index:start,positions:{findings:[]}};
    const items=reviewOccurrences(state);
    assert.equal(items.length,2);
    const {occurrenceId}=items[1];
    const before=captureElsResearchReturn(state);
    const promoted=buildJourneyPromotion(state,finding);
    assert.equal(promoted.loadItem.hitId,other.hitId);
    const restored=elsResearchReturnLoad({origin:{...before.axis,term,corpus:state.scope,corpusId:corpus_id},returnSnapshot:before});
    assert.equal(restored.hitId,axis.hitId);
    assert.deepEqual(restored.words[0].sh,[other.hitId]);
    assert.deepEqual(restored.words[1].sh,[]);
    const props=stageReviewContribution([],matrix,state,occurrenceId,matrix.id);
    assert.equal(props[0].status,'pending');
    assert.equal(props[0].positions.variantOf,matrix.id);
    assert.equal(props[0].parent_id,matrix.id);
    assert.equal(stageReviewContribution(props,matrix,state,occurrenceId,matrix.id),props);
    assert.deepEqual(stageReviewContribution([],matrix,state,occurrenceId,'unrelated'),[]);
    assert.equal(reviewCandidate({...matrix,corpus_id:'other'},state,occurrenceId,[]),null);
    assert.equal(reviewCandidate(matrix,state,items[0].occurrenceId,[]),null);
    assert.equal(reviewCandidate({...matrix,positions:props[0].positions},state,occurrenceId,[]),null);
    assert.deepEqual(matrix.positions.findings,[]);
    assert.deepEqual(reviewOccurrences({...state,verification:{state:'CANDIDATE'}}),[]);
  }
});
