import test from 'node:test';
import assert from 'node:assert/strict';
import { projectVerseWords, projectPresentation, projectElsOpeningWords } from '../src/components/experience2029/elsPresentation2029.js';
import { projectElsAxisWords } from '../src/components/experience2029/elsAxisWords2029.js';

test('verse words use canonical inclusive positions, niqqud and maqaf without filling mismatches', () => {
 const verse=projectVerseWords({from:10,to:19,text:'בְּרֵאשִׁית־בָּרָא א',ref:'מקור'});
 assert.deepEqual([...verse.parity.values()],[0,0,0,0,0,0,1,1,1,0]);
 assert.deepEqual([...verse.parity.keys()],[10,11,12,13,14,15,16,17,18,19]);
 assert.equal(projectVerseWords({from:10,to:20,text:'בראשית ברא א'}),null);
 assert.equal(projectVerseWords({from:null,to:3,text:'ברא'}),null);
});

test('presenter preserves first reveal at overlapping cells and excludes hidden/unverified hits', () => {
 const state={status:'ok',verification:{state:'MATCH'},scope:'torah',term:'אב',axis:{hitId:'2_1_10'},matrix:{marks:[{i:10,type:'main'},{i:12,type:'main'}]},findings:[
  {t:'גד',hits:[{hitId:'1_1_12',shown:true,verified:true}]},
  {t:'הו',hits:[{hitId:'1_1_30',shown:false,verified:true},{hitId:'1_1_40',shown:true,verified:false}]},
 ]};
 const p=projectPresentation(state);
 assert.deepEqual(p.steps.map(s=>s.label),['אב','גד']);
 assert.equal(p.earliest.get(12),0);assert.equal(p.earliest.get(13),1);
 assert.equal(p.earliest.has(30),false);assert.equal(p.earliest.has(40),false);
 assert.equal(projectPresentation({...state,verification:{state:'PENDING'}}).steps.length,0);
});

test('axis words use explicit boundaries and the verified reading direction', () => {
 const state={status:'ok',scope:'torah',term:'מישחקרקודימזכה',termRaw:'מי שחקר קודים זכה',
  verification:{state:'MATCH',corpus_id:'0b022e8eef6f9c16'},axis:{hitId:'8_-1_120'}};
 const words=projectElsAxisWords(state);
 assert.deepEqual(words.map(word=>word.label),['מי','שחקר','קודים','זכה']);
 assert.deepEqual(words[1].indices,[104,96,88,80]);
 assert.deepEqual(projectElsAxisWords({...state,termRaw:state.term},'כותרת אחרת'),[]);
 assert.deepEqual(projectElsAxisWords({...state,verification:{state:'CANDIDATE'}}),[]);
 const full={steps:[{label:state.termRaw,indices:words.flatMap(word=>word.indices)},{label:'ממצא',indices:[5]}]};
 const first=projectElsOpeningWords(full,words,'axis',true), ready=projectElsOpeningWords(full,words,'axis',false);
 assert.equal(first.key,ready.key);
 assert.deepEqual(ready.steps.slice(0,-1),first.steps);
 assert.equal(ready.earliest.get(5),5);
 const repeated=projectElsOpeningWords(full,words,'axis',false,true);
 assert.deepEqual(repeated.steps,[full.steps[0],...words,...words,full.steps[0],full.steps[1]]);
 assert.equal(repeated.earliest.get(5),10);
});
