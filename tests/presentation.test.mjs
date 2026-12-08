import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const src=await readFile(new URL('../src/config/Presentation.js',import.meta.url),'utf8');
const {skillSlotState,canUnlockSkill}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const skills=JSON.parse(await readFile(new URL('../assets/data/skills.json',import.meta.url),'utf8'));
test('every basic class has a level one skill',()=>{for(const c of ['warrior','mage','archer','rogue'])assert.ok(canUnlockSkill(skills[c+'_skill_1'],1))});
test('locked slots retain their icon and required level',()=>{const s=skillSlotState(skills.warrior_skill_2,null,1);assert.equal(s.id,'warrior_skill_2');assert.equal(s.locked,true);assert.equal(s.required,15)});
test('an equipped skill is ready and does not show a lock',()=>{assert.equal(skillSlotState(skills.warrior_skill_1,{id:'warrior_skill_1'},1).ready,true);assert.equal(skillSlotState(skills.warrior_skill_1,{id:'warrior_skill_1'},1).locked,false)});
