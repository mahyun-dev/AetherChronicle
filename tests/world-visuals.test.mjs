import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const load=async p=>import('data:text/javascript;base64,'+Buffer.from(await read(p)).toString('base64'));
const {makePropLayout,worldDepth,findWalkableCell}=await load('src/world/WorldVisualData.js');
const {FIELD_SPAWNS}=await load('src/world/FieldZones.js');
const field=JSON.parse(await read('assets/tilemaps/field.json')),town=JSON.parse(await read('assets/tilemaps/town.json'));

test('all layers fit map and use valid tile indices',()=>{
 for(const map of [field,town])for(const l of map.layers.filter(l=>Array.isArray(l.data))){
  assert.equal(l.data.length,map.width*map.height);assert.ok(l.data.every(v=>Number.isInteger(v)&&v>=0&&v<=32));
 }
});
test('water is blocked and bridges are walkable',()=>{
 const g=field.layers.find(l=>l.name==='Ground').data,c=field.layers.find(l=>l.name==='Collision').data;
 let water=0,bridge=0;
 for(let i=0;i<g.length;i++){if(g[i]>=21&&g[i]<=24){assert.equal(c[i],1);water++}if(g[i]>=25&&g[i]<=28){assert.equal(c[i],0);bridge++}}
 assert.ok(water>0&&bridge>0);
});
test('all monster spawn cells can be reached from field portal',()=>{
 const c=field.layers.find(l=>l.name==='Collision').data,w=field.width,h=field.height;
 const visited=new Set([4*w+16]),queue=[4*w+16];
 for(let j=0;j<queue.length;j++){const i=queue[j],x=i%w,y=Math.floor(i/w);for(const [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){if(a<0||a>=w||b<0||b>=h)continue;const n=b*w+a;if(c[n]===0&&!visited.has(n)){visited.add(n);queue.push(n)}}}
 for(const [, ,x,y] of FIELD_SPAWNS)assert.ok(visited.has(y*w+x));
});
test('layout is deterministic, bounded and does not decorate walkable paths with large props',()=>{
 for(const [key,map] of [['field',field],['town',town]]){
  const g=map.layers.find(l=>l.name==='Ground').data,c=map.layers.find(l=>l.name==='Collision').data;
  const a=makePropLayout(key,g,c,map.width,map.height),b=makePropLayout(key,g,c,map.width,map.height);
  assert.deepEqual(a,b);assert.ok(a.length>0&&a.length<350);
  assert.ok(a.every(p=>p.x>=0&&p.x<map.width&&p.y>=0&&p.y<map.height));
  assert.ok(a.filter(p=>['oak','pine','boulder','house'].includes(p.key)).every(p=>c[Math.floor(p.y)*map.width+Math.floor(p.x)]===1));
 }
});
test('depth stays in world render band',()=>{assert.equal(worldDepth(-5,4096),10);assert.equal(worldDepth(4096,4096),14);assert.ok(worldDepth(200,4096)<worldDepth(500,4096));assert.ok(worldDepth(4096,4096)+.005<15)});
test('blocked spawn relocation finds nearby open cell',()=>{const cell=findWalkableCell(0,0,4,4,(x,y)=>x!==1||y!==1);assert.deepEqual(cell,{x:1,y:1});assert.equal(findWalkableCell(0,0,2,2,()=>true),null)});
