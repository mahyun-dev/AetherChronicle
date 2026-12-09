import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const load=async p=>import('data:text/javascript;base64,'+Buffer.from(await read(p)).toString('base64'));
const {paintLayer,APPEARANCE_PROFILES}=await load('src/render/AppearanceMaterials.js');
test('starter cloth cannot recolor face or exposed warm skin',()=>{
 const w=96,h=80,data=new Uint8ClampedArray(w*h*4);
 const at=(x,y)=>(y*w+x)*4;
 data.set([248,220,205,255],at(48,30));
 data.set([200,165,145,255],at(48,49));
 data.set([110,105,125,255],at(48,50));
 const result=paintLayer(data,w,h,APPEARANCE_PROFILES.armor_cloth,{top:10,bottom:69,cx:48,height:60});
 assert.equal(result[at(48,30)+3],0);
 assert.equal(result[at(48,49)+3],0);
 assert.equal(result[at(48,50)+3],255);
});
test('hero always uses the full texture frame rather than the registered crop',async()=>{
 const src=await read('src/ui/FrontTheme.js');
 assert.match(src,/key,'__BASE'\)\.setOrigin/);
});
test('valid atlas path suppresses legacy shapes while missing atlas falls back',async()=>{
 const atlas=await read('src/render/VFXAtlases.js');
 const helper=(await read('src/render/LegacySkillVisuals.js')).replace("import { VFX_ATLASES } from './VFXAtlases.js';",atlas.replace('export const VFX_ATLASES','const VFX_ATLASES'));
 const {legacyVisual,hasSkillAtlas}=await import('data:text/javascript;base64,'+Buffer.from(helper).toString('base64'));
 const scene={textures:{exists:()=>true,get:()=>({has:()=>true})},add:{circle:()=>({visible:true,setVisible(v){this.visible=v;return this;}})}};
 assert.equal(hasSkillAtlas(scene,'warrior_skill_1'),true);
 assert.equal(legacyVisual(scene,'warrior_skill_1','circle').visible,false);
 assert.equal(legacyVisual(scene,'unknown','circle').visible,true);
 scene.textures.exists=()=>false;
 assert.equal(legacyVisual(scene,'warrior_skill_1','circle').visible,true);
});
