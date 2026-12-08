import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const code=await readFile(new URL('../src/config/ArtRevision.js',import.meta.url),'utf8');
const {startingStats,animationLayout}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
test('level 30 uses earned stats',()=>assert.deepEqual(startingStats(30),{level:30,maxHp:390,maxMp:195,attack:73,defense:34,statPoints:145}));
test('normal start remains level 1',()=>assert.equal(startingStats(1).level,1));
test('v3 motion counts',()=>assert.deepEqual(animationLayout(true).map(a=>a.slice(0,2)),[['idle',4],['walk',8],['run',8],['attack1',6]]));
