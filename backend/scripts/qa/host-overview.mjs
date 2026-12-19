import assert from 'node:assert/strict';
import test from 'node:test';
import {overviewCounts} from '../../web/v47/host-overview.mjs';

const rounds=[{id:'cv',submission_kind:'none'},{id:'proposal',submission_kind:'link'}];
test('Empty competition has no phantom organizer team',()=>{
 const result=overviewCounts({teams:[],marks:[]},rounds,true,1);
 assert.equal(result.total,0);
 assert.equal(result.people,0);
 assert.equal(result.percentage,'0%');
 assert.equal(result.matching,'0%');
 for(const count of result.stages.values())assert.deepEqual(count,{entered:0,submitted:0});
});
test('Count real people separately from teams and restrict receipts to each round',()=>{
 const teams=[{people:2},{people:1}];
 const marks=[
  {round_id:'proposal',entry_id:'a',receipt_id:null},
  {round_id:'cv',entry_id:'b',receipt_id:'b-cv'},
  {round_id:'cv',entry_id:'a',receipt_id:'a-cv'}
 ];
 const result=overviewCounts({teams,marks},rounds,true,2);
 assert.deepEqual([result.total,result.people,result.filled,result.solo],[2,3,1,1]);
 assert.deepEqual([result.percentage,result.matching],['50%','67%']);
 assert.deepEqual(result.stages.get('reg'),{entered:2,submitted:2});
 assert.deepEqual(result.stages.get('build'),{entered:2,submitted:2});
 assert.deepEqual(result.stages.get('round-3'),{entered:1,submitted:0});
 marks[0].receipt_id='a-proposal';
 assert.deepEqual(overviewCounts({teams,marks},rounds,true,2).stages.get('round-3'),{entered:1,submitted:1});
});
test('Legacy submission belongs only to the configured submission stage',()=>{
 const teams=[{people:1,status:'registered'},{people:1,status:'reviewed',submitted:1},{people:2,status:'advanced'}];
 const result=overviewCounts({teams,marks:[]},rounds,false,1);
 assert.deepEqual(result.stages.get('reg'),{entered:3,submitted:3});
 assert.deepEqual(result.stages.get('build'),{entered:2,submitted:0});
 assert.deepEqual(result.stages.get('round-3'),{entered:2,submitted:1});
});
