import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const source=await readFile(new URL('src/render/VFXAtlases.js',root),'utf8');
const {VFX_ATLASES}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('16 independent PNG atlases have exact frame geometry and git hashes',async()=>{
 assert.equal(Object.keys(VFX_ATLASES).length,16);
 for(const atlas of Object.values(VFX_ATLASES)){
  const b=await readFile(new URL(atlas.path,root));
  assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(b.readUInt32BE(16),atlas.frameSize*4);
  assert.equal(b.readUInt32BE(20),atlas.frameSize*Math.ceil(atlas.frameCount/4));
  assert.equal(createHash('sha1').update('blob '+b.length).update(Buffer.from([0])).update(b).digest('hex'),atlas.sha);
 }
});
