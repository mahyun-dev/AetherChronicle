import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const {FIELD_SPAWNS,zoneAt,rankForRoll,projectMinimap,applyRankStats}=await import('data:text/javascript;base64,'+Buffer.from(await read('src/world/FieldZones.js')).toString('base64'));
const field=JSON.parse(await read('assets/tilemaps/field.json')),town=JSON.parse(await read('assets/tilemaps/town.json'));

test('region boundaries',()=>{assert.equal(zoneAt(0).id,'forest');assert.equal(zoneAt(24*64).id,'border');assert.equal(zoneAt(43*64).id,'plains')});
test('spawn positions are valid and map dimensions agree',()=>{for(const map of [field,town])for(const l of map.layers.filter(l=>l.data)){assert.equal(l.width,map.width);assert.equal(l.height,map.height);assert.equal(l.data.length,map.width*map.height)}const layer=field.layers.find(l=>l.name==='Collision');for(const [, , x,y] of FIELD_SPAWNS){assert.ok(x>1&&x<62&&y>1&&y<62);assert.equal(layer.data[y*64+x],0)}});
test('rank odds and bosses',()=>{assert.equal(rankForRoll(.01),'rare');assert.equal(rankForRoll(.08),'elite');assert.equal(rankForRoll(.2),'normal');assert.equal(rankForRoll(0,true),'normal')});
test('rank stat scaling is not repeated',()=>{const m={stats:{maxHp:100,hp:100,attack:10,defense:10},expReward:10,goldReward:[2,4]};assert.equal(applyRankStats(m,'elite'),true);assert.equal(m.stats.maxHp,165);assert.equal(applyRankStats(m,'rare'),false);assert.equal(m.stats.maxHp,165)});
test('minimap projection clamps to circle',()=>{const p=projectMinimap(0,0,4096,4096);assert.ok(Math.hypot(p.x,p.y)<=73.000001);assert.equal(projectMinimap(2048,2048,4096,4096).x,0)});
