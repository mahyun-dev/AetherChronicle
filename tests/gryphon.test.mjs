import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../src/boss/GryphonPatterns.js',import.meta.url),'utf8');
const {PATTERNS,phaseForHp,insidePattern,nextPattern,selectReward}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));

test('phase boundaries',()=>{assert.equal(phaseForHp(100,100),0);assert.equal(phaseForHp(60,100),1);assert.equal(phaseForHp(30,100),2);assert.equal(phaseForHp(61,100),0)});
test('telegraph circle matches effect area',()=>{assert.equal(insidePattern(PATTERNS.star,0,0,85,0),true);assert.equal(insidePattern(PATTERNS.star,0,0,86,0),false)});
test('ring has safe center and exterior',()=>{assert.equal(insidePattern(PATTERNS.halo,0,0,0,0),false);assert.equal(insidePattern(PATTERNS.halo,0,0,110,0),true);assert.equal(insidePattern(PATTERNS.halo,0,0,246,0),false)});
test('pattern sequence cycles',()=>{assert.equal(nextPattern(0,2),'pulse');assert.equal(nextPattern(2,0),'halo');assert.equal(nextPattern(2,4),'halo')});
test('guaranteed reward picks exactly one valid entry',()=>{assert.equal(selectReward(['a','b'],0),'a');assert.equal(selectReward(['a','b'],.99),'b');assert.equal(selectReward([],0),null)});
