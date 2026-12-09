import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const read=p=>readFile(new URL('../'+p,import.meta.url));
const config=JSON.parse(await read('assets/config/art-v3.json'));
const vfxSrc=await read('src/render/VFXAtlases.js');
const {VFX_ATLASES}=await import('data:text/javascript;base64,'+vfxSrc.toString('base64'));
function pngSize(b){assert.equal(b.subarray(1,4).toString(),'PNG');return [b.readUInt32BE(16),b.readUInt32BE(20)]}
test('all enabled new artwork matches its original Git blob checksum',async()=>{assert.equal(config.enabled,true);assert.equal(Object.keys(config.files).length,16);for(const [path,sha] of Object.entries(config.files)){const b=await read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\\0'.replace('\\0','\0')).update(b).digest('hex'),sha,path);if(path.includes('classes_v3'))assert.deepEqual(pngSize(b),[768,1280],path);if(path.includes('/skills/'))assert.deepEqual(pngSize(b),[96,96],path)}});
test('all sixteen cast atlases contain the configured number of frames',async()=>{assert.equal(Object.keys(VFX_ATLASES).length,16);for(const [id,a] of Object.entries(VFX_ATLASES)){const b=await read(a.path);const [w,h]=pngSize(b);assert.equal(w%a.frameSize,0,id);assert.equal(h%a.frameSize,0,id);assert.ok(w/a.frameSize*h/a.frameSize>=a.frameCount,id)}});
test('every basic skill has either a new or legacy icon file',async()=>{for(const c of ['warrior','archer','mage','rogue'])for(const s of ['skill_1','skill_2','skill_3','skill_ultimate']){const id=c+'_'+s;const path=config.icons.includes(id)?'assets/images/ui/art_v3/skills/'+id+'.png':'assets/images/skills/'+id+'.png';pngSize(await read(path))}});
