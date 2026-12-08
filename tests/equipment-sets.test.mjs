import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=async p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const {EQUIPMENT_SETS,evaluateSets,applySetDelta}=await import('data:text/javascript;base64,'+Buffer.from(await read('src/managers/EquipmentSets.js')).toString('base64'));
const equipment=JSON.parse(await read('assets/data/equipments.json')),items=JSON.parse(await read('assets/data/items.json')),monsters=JSON.parse(await read('assets/data/monsters.json'));

const gear=(...ids)=>Object.fromEntries(ids.map((id,i)=>[i,{id}]));
test('thresholds stack and duplicated items count once',()=>{
 const result=evaluateSets(gear('helmet_leather','armor_leather','gloves_leather','boots_leather','belt_leather','helmet_leather'));
 assert.equal(result.progress[0].count,5);
 assert.deepEqual(result.stats,{defense:12,maxHp:85,attackSpeed:5,evasion:2,moveSpeed:10});
 assert.equal(evaluateSets(gear('ring_agility','ring_agility')).progress[2].count,1);
});
test('set replacement and restore are idempotent',()=>{
 const base={defense:5,maxHp:100,attackSpeed:1,evasion:0,moveSpeed:1,critRate:5,hp:100,mp:30,maxMp:50};
 const s={...base}, bonus=evaluateSets(gear('helmet_iron','armor_plate','belt_reinforced')).stats;
 applySetDelta(s,{},bonus);assert.equal(s.maxHp,250);assert.equal(s.defense,30);
 const snapshot={...s};applySetDelta(s,bonus,bonus);assert.deepEqual(s,snapshot);
 s.hp=200;applySetDelta(s,bonus,{});assert.deepEqual(s,base);
});
test('all set pieces and drop references exist',()=>{
 for(const set of EQUIPMENT_SETS)for(const id of set.members)assert.ok(equipment[id],id);
 for(const monster of Object.values(monsters))for(const drop of monster.drops){
  assert.ok(items[drop.itemId]||equipment[drop.itemId],drop.itemId);
  assert.ok(drop.chance>=0&&drop.chance<=1);
 }
});
