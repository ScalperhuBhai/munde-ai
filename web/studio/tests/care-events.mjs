// OpenAI voice shows one checked demo reply as a single beat; emergencies pass through alone.
import assert from 'node:assert/strict';
import {careEvents} from '../src/lib/care-events.mjs';

const reply={topic:'disease:dengue',readings:{},events:[{type:'scene',beat_compat:true,regions:['whole_body']},{type:'remember',note:{complaint:'Dengue'}}],
  beats:[{say:'a',show:[{t:'body',region:'whole_body',effect:'fever',camera:'focus'}]},
    {say:'b',show:[{t:'arrow',from:'region:whole_body',to:'cards'},{t:'cards',mode:'cause',items:['cause.mosquito']}]},
    {say:'c',show:[{t:'arrow',from:'region:whole_body',to:'cards'},{t:'cards',mode:'do',items:['obj.mosquito_net','drink.water']}]},
    {say:'d',show:[{t:'arrow',from:'region:whole_body',to:'cards'},{t:'cards',mode:'do',items:['obj.doctor','drink.water']}]}]};
const events=careEvents(reply,3);
assert.deepEqual(events.map(e=>e.type),['clear','candidates','beat','scene','remember']);
const beat=events[2];
assert.equal(beat.v,2);assert.equal(beat.turn,3);assert.equal(beat.beat,1);
assert.deepEqual(beat.show.map(s=>s.t),['body','arrow','cards','cards']);
assert.deepEqual(beat.show.filter(s=>s.t==='cards').map(s=>[s.mode,s.items]),[['cause',['cause.mosquito']],['do',['obj.mosquito_net','drink.water','obj.doctor']]]);
const urgent={type:'red_flag',message:'Call 112 now or go to the nearest hospital immediately.'};
assert.deepEqual(careEvents({events:[urgent],beats:[]},1),[urgent]);
assert.deepEqual(careEvents({events:[{type:'clear'}],beats:[]},1),[{type:'clear'},{type:'clear'}]);
assert.deepEqual(careEvents(null,1),[{type:'clear'}]);
console.log('care events passed');
