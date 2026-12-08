import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const code = await readFile(new URL('../src/managers/EnhancementTransaction.js', import.meta.url), 'utf8');
const { findOwnedEquipment, enhancementCheck, enhanceOwnedEquipment, statDelta, enhancementVisualLevel } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));

function fixture({destroy=false,equipped=false}={}){
 const item={enhanceLevel:0,getEnhancedStats(){return {attack:10+this.enhanceLevel*2}},getMaxEnhanceLevel(){return 3},getEnhanceMaterialCost(){return {materialId:'stone',materialName:'강화석',amount:2}},getEnhanceCost(){return 10},attemptEnhance(){if(!destroy)this.enhanceLevel++;return {destroyed:destroy,success:!destroy}}};
 const events=[],player={gold:100,scene:{events:{emit:(...v)=>events.push(v)}},inventory:{slots:equipped?[null]:[item],count:3,getItemCount(id){return id==='stone'?this.count:0},removeItem(id,n){if(typeof id==='number'){this.slots[id]=null;return true}if(this.count<n)return false;this.count-=n;return true}},equipment:{slots:{armor:equipped?item:null},delta:null,applyEnhancementDelta(slot,before){this.delta=statDelta(before,this.slots[slot].getEnhancedStats())},unequip(slot){this.slots[slot]=null}}};
 return {player,item,events};
}
test('wrong material, insufficient quantity and stale references cost nothing',()=>{
 const {player,item}=fixture();assert.equal(enhanceOwnedEquipment(player,item,'wrong').ok,false);player.inventory.count=1;assert.equal(enhanceOwnedEquipment(player,item,'stone').ok,false);player.inventory.count=3;player.inventory.slots[0]=null;assert.equal(enhanceOwnedEquipment(player,item,'stone').ok,false);assert.equal(player.gold,100);assert.equal(player.inventory.count,3);
});
test('owned inventory item consumes exact material and gold',()=>{
 const {player,item}=fixture();assert.equal(enhanceOwnedEquipment(player,item,'stone').ok,true);assert.equal(player.gold,90);assert.equal(player.inventory.count,1);assert.equal(item.enhanceLevel,1);
});
test('equipped enhancement uses the difference of old and new stats',()=>{
 const {player,item}=fixture({equipped:true});assert.equal(enhanceOwnedEquipment(player,item,'stone').ok,true);assert.deepEqual(player.equipment.delta,{attack:2});assert.deepEqual(statDelta({attack:12},{attack:10}),{attack:-2});
});
test('destruction removes the exact item in inventory and equipped slots',()=>{
 for(const equipped of [false,true]){const {player,item}=fixture({destroy:true,equipped});assert.equal(enhanceOwnedEquipment(player,item,'stone').result.destroyed,true);assert.equal(player.equipment.slots.armor,null);assert.equal(player.inventory.slots[0],null);}
});
test('visual level derives only from equipped items',()=>{assert.equal(enhancementVisualLevel({a:null,b:{enhanceLevel:6},c:{enhanceLevel:12}}),12);assert.equal(enhancementVisualLevel({a:null}),0);});
