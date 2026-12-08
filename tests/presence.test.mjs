import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizePresence,canAdvance} from '../server/presence.mjs';
const m={type:'presence',map:'town',x:12,y:25,visualClass:'mage',direction:'up',moving:true};
test('presence sanitization',()=>{assert.equal(normalizePresence(m).x,12);assert.equal(normalizePresence({...m,x:Infinity}),null);assert.equal(normalizePresence({...m,map:'invalid'}),null);assert.equal(normalizePresence({...m,visualClass:'invalid'}),null)});
test('movement bounds',()=>{assert.equal(canAdvance(m,{...m,x:1000},100),false);assert.equal(canAdvance(m,{...m,x:20},100),true)});
