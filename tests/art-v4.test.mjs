import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const read=p=>readFile(new URL('../'+p,import.meta.url));
const load=async p=>import('data:text/javascript;base64,'+(await read(p)).toString('base64'));
const {artBounds,artPoint}=await load('src/ui/Art4Layout.js');
const {MOTIFS}=await load('src/render/Art4Effects.js');
test('authored art fits the screen without stretching and keeps interactive panel inside',()=>{for(const [w,h] of [[1280,720],[1392,900],[1920,1080],[390,844]]){const b=artBounds(w,h);assert.ok(b.width<=w+.001&&b.height<=h+.001);assert.ok(Math.abs(b.width/b.height-16/9)<.001);const p=artPoint(b,.5,.66);assert.ok(p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h)}assert.equal(artBounds(390,844).usable,false)});
test('new artwork has the expected blob integrity',async()=>{for(const [p,sha] of Object.entries(JSON.parse(await read('assets/config/art-v4.json')))){const b=await read(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);if(p.endsWith('basic_slash.png')){assert.equal(b.readUInt32BE(16),768);assert.equal(b.readUInt32BE(20),384)}}});
test('skill motif frames are independent and valid',()=>{assert.equal(Object.keys(MOTIFS).length,10);assert.equal(new Set(Object.values(MOTIFS).map(m=>m.frame)).size,10);for(const m of Object.values(MOTIFS)){assert.ok(m.frame>=0&&m.frame<12&&m.duration>0)}});
test('legacy basic melee shapes are removed',async()=>{const p=(await read('src/entities/Player.js')).toString();assert.ok(!p.includes('createSlashParticles'));assert.match(p,/createMeleeAttackEffect\(angle\)\s*\{\s*this.scene.skillCastVFX\?\.playBasic/);assert.match(p,/attachProjectile\(projectile,this.characterClass,angle\)/)});
