import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../src/render/AppearanceMaterials.js', import.meta.url), 'utf8');
const { APPEARANCE_PROFILES, measureFrame, paintLayer, advanceRegeneration } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const fixture = () => {
  const data = new Uint8ClampedArray(96*80*4);
  for (let y=12;y<56;y++) for(let x=34;x<63;x++) data.set([100,110,130,255],(y*96+x)*4);
  return data;
};
test('all 14 equipment materials produce isolated pixels and preserve source', () => {
  const data = fixture(), original = data.slice(), bounds = measureFrame(data,96,80);
  assert.equal(bounds.top,12); assert.equal(bounds.bottom,55);
  for(const [id,p] of Object.entries(APPEARANCE_PROFILES)){
    const layer=paintLayer(data,96,80,p,bounds);
    assert.ok(layer.some((v,i)=>i%4===3&&v>0),id);
    assert.ok(layer.every((v,i)=>i%4!==3||v===0||data[i]>0),id);
  }
  assert.deepEqual(data,original);
});
test('empty frames and invalid profiles are transparent',()=>{
  const data=new Uint8ClampedArray(96*80*4);
  assert.equal(measureFrame(data,96,80),null);
  assert.ok(paintLayer(data,96,80,APPEARANCE_PROFILES.armor_leather).every(v=>v===0));
});
test('basic regeneration accumulates frame deltas and clamps max values',()=>{
  let state={remainder:0,hp:10,mp:10};
  for(let i=0;i<60;i++)state=advanceRegeneration(state.remainder,1000/60,state.hp,state.mp,100,100);
  state=advanceRegeneration(state.remainder,20,state.hp,state.mp,100,100);
  assert.equal(state.hp,11);assert.equal(state.mp,12);
  assert.deepEqual(advanceRegeneration(0,2000,99,99,100,100),{remainder:0,hp:100,mp:100});
});
