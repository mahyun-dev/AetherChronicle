import {test} from 'node:test';import assert from 'node:assert/strict';import {readRoster,storeCharacter,validateIdentity,MAX_CHARACTERS,deleteCharacter} from '../src/managers/CharacterRoster.js';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
const parse=s=>{try{const x=JSON.parse(s);return x?.player?x:null;}catch{return null;}};
const save=(nickname,gender='male',gold=0)=>({version:2,currentMap:'town',player:{nickname,gender,gold}});
test('legacy migrates without destroying original and slots are isolated',()=>{const s=memory(),key='normal',old=save('기존캐릭터','male',88);s.setItem('legacy',JSON.stringify(old));let r=readRoster(s,key,parse,old);assert.equal(r.entries[0].id,'legacy-1');assert.ok(storeCharacter(s,key,r,'new',save('새캐릭터','female',12),parse));r=readRoster(s,key,parse);assert.equal(r.entries.length,2);assert.ok(storeCharacter(s,key,r,'new',save('새캐릭터','female',99),parse));r=readRoster(s,key,parse);assert.deepEqual(r.entries.map(e=>e.save.player.gold),[88,99]);assert.equal(r.entries[1].save.player.gender,'female');assert.equal(s.getItem('legacy'),JSON.stringify(old));assert.equal(readRoster(s,'test',parse).entries.length,0);});
test('nickname validation and capacity',()=>{const s=memory();let r=readRoster(s,'r',parse);assert.ok(validateIdentity('한 글','female'));assert.ok(validateIdentity('abc','unknown'));for(let i=0;i<MAX_CHARACTERS;i++){assert.ok(storeCharacter(s,'r',r,'id'+i,save('Hero'+i),parse));r=readRoster(s,'r',parse);}assert.ok(validateIdentity('hero0','male',r.entries));assert.equal(storeCharacter(s,'r',r,'overflow',save('Overflow'),parse),false);assert.equal(r.entries.length,6);});
test('backup recovery',()=>{const s=memory();let r=readRoster(s,'r',parse);storeCharacter(s,'r',r,'a',save('HeroA'),parse);r=readRoster(s,'r',parse);storeCharacter(s,'r',r,'b',save('HeroB'),parse);s.setItem('r','corrupt');assert.equal(readRoster(s,'r',parse).entries[0].id,'a');});

test('delete requires matching nickname and preserves other characters and modes',()=>{
 const s=memory(),key='normal',legacy=save('기존캐릭터','male',88);
 let r=readRoster(s,key,parse,legacy);
 assert.ok(storeCharacter(s,key,r,'new',save('새캐릭터','female',99),parse));
 assert.ok(storeCharacter(s,'test',readRoster(s,'test',parse),'test',save('테스트'),parse));
 assert.equal(deleteCharacter(s,key,'legacy-1','잘못된이름',parse).ok,false);
 assert.equal(readRoster(s,key,parse).entries.length,2);
 assert.equal(deleteCharacter(s,key,'legacy-1','기존캐릭터',parse).ok,true);
 assert.deepEqual(readRoster(s,key,parse,legacy).entries.map(e=>e.save.player.gold),[99]);
 assert.equal(readRoster(s,'test',parse).entries.length,1);
 assert.equal(storeCharacter(s,key,r,'legacy-1',legacy,parse),false);
 assert.equal(deleteCharacter(s,key,'new','새캐릭터',parse).ok,true);
 assert.equal(readRoster(s,key,parse,legacy).entries.length,0);
 s.setItem(key,'broken');assert.equal(readRoster(s,key,parse,legacy).entries.length,0);
 s.setItem(key+'_backup','broken');assert.equal(readRoster(s,key,parse,legacy).entries.length,0);
 assert.ok(storeCharacter(s,key,readRoster(s,key,parse,legacy),'fresh',save('기존캐릭터'),parse));
 assert.equal(readRoster(s,key,parse,legacy).entries[0].id,'fresh');
});
test('deletion marker also filters an older backup',()=>{
 const s=memory(),key='r';storeCharacter(s,key,readRoster(s,key,parse),'a',save('HeroA'),parse);
 const old=s.getItem(key);
 assert.ok(deleteCharacter(s,key,'a','HeroA',parse).ok);
 s.setItem(key,'broken');s.setItem(key+'_backup',old);
 assert.equal(readRoster(s,key,parse).entries.length,0);
});
