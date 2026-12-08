import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const code=await readFile(new URL('../src/render/CastFeedback.js',import.meta.url),'utf8');
const {CAST_PROFILES,cooldownDuration,settleCast,allocateEffect}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));

function fixture(result=true){
 const events=[]; const caster={stats:{mp:40,maxMp:50},scene:{events:{emit:(...v)=>events.push(v)}},canAct:()=>true,equipmentEffects:{getCooldownReduction:()=>.25}};
 const skill={id:'test',mpCost:10,cooldown:1000,currentCooldown:0,canUse(c){return this.currentCooldown===0&&c.stats.mp>=this.mpCost},execute(){return result}};
 return {caster,skill,events};
}
test('all 16 basic skills have valid profiles',()=>{assert.equal(Object.keys(CAST_PROFILES).length,16);for(const p of Object.values(CAST_PROFILES)){assert.equal(p.length,6);assert.ok(p[3]>0&&p[4]>0&&p[5]>1)}});
test('failed casts retain MP and cooldown',()=>{const {caster,skill}=fixture(false);assert.equal(settleCast(skill,caster),false);assert.equal(caster.stats.mp,40);assert.equal(skill.currentCooldown,0)});
test('successful casts charge MP and respect cooldown',()=>{const {caster,skill}=fixture();assert.equal(settleCast(skill,caster),true);assert.equal(caster.stats.mp,30);assert.equal(skill.currentCooldown,750);assert.equal(settleCast(skill,caster),false);assert.equal(caster.stats.mp,30)});
test('disabled and dead casters cannot cast',()=>{const {caster,skill}=fixture();caster.canAct=()=>false;assert.equal(settleCast(skill,caster),false);caster.canAct=()=>true;caster.isDead=true;assert.equal(settleCast(skill,caster),false);assert.equal(caster.stats.mp,40)});
test('cooldown and pool bounds',()=>{assert.equal(cooldownDuration(1000,2),200);assert.equal(cooldownDuration(1000,-1),1000);const p=[{active:true,age:2,duration:10},{active:false,age:0,duration:10}];assert.equal(allocateEffect(p),p[1]);p[1].active=true;p[1].age=9;assert.equal(allocateEffect(p),p[1]);});
