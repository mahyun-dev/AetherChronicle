import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const src=await readFile(new URL('../src/ui/FrontLayout.js',import.meta.url),'utf8');
const {frontLayout}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
test('class selection cards fit desktop and small screens',()=>{for(const [w,h] of [[1280,720],[900,560],[390,844],[360,640]]){const l=frontLayout(w,h);assert.equal(l.cols*l.rows,4);assert.ok(l.startX>=0);assert.ok(l.top+l.cardH*l.rows+l.gap*(l.rows-1)<h-72);assert.ok(l.cardW>0&&l.cardH>0);}});
test('no stale compiled scripts in HTML template',async()=>{const html=await readFile(new URL('../index.html',import.meta.url),'utf8');assert.ok(!/bundle\.[a-f0-9]+\.js/.test(html));});
