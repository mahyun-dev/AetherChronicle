import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const src=await readFile(new URL('../src/config/AssetURL.js',import.meta.url),'utf8');
const {assetURL}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
test('production revision invalidates asset cache and preserves query/hash',()=>{
 assert.equal(assetURL('assets/a.png','abc1234'),'assets/a.png?v=abc1234');
 assert.equal(assetURL('assets/a.png?x=1#foo','abc1234'),'assets/a.png?x=1&v=abc1234#foo');
 assert.equal(assetURL('assets/a.png','local'),'assets/a.png');
});
