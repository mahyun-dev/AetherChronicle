// Game mechanics only. No decorative GameObjects or particle timers.
export function aim(c,target){const s=c.scene,p=s.input.activePointer,q=target||s.cameras.main.getWorldPoint(p.x,p.y);return Math.atan2(q.y-c.y,q.x-c.x);}
const alive=c=>c?.scene&&c.active&&!c.isDead;
export function after(c,delay,fn){const scene=c.scene,map=scene.currentMap;return scene.time.delayedCall(delay,()=>{if(alive(c)&&scene.currentMap===map)fn();});}
export function damageOf(k,c,magic=false,mult=1){return Math.floor(Math.floor((magic?c.stats.magicAttack:c.stats.attack)*k.damageMultiplier+k.damage)*(c.getComboMultiplier?.()??1)*mult);}
export function hit(k,c,m,damage,source=c,knock=1,stun=0,ms=300){if(!m?.scene||m.isDead)return;const r=m.takeDamage(damage,c);c.scene.showDamageText(m.x,m.y-30,r.damage,r.isCrit,r.isEvaded);if(!r.isEvaded){c.increaseCombo?.();if(k.knockbackPower>0&&knock)m.applyKnockback(k.knockbackPower*knock,ms,source);if(stun)m.applyStun(stun);}return r;}
export function area(k,c,x,y,{magic=false,delay=0,stun=0,knock=1,filter=null}={}){
 const fn=()=>{const d=damageOf(k,c,magic);for(const m of c.scene.monsters.getChildren())if(!m.isDead&&Math.hypot(m.x-x,m.y-y)<=k.radius&&(!filter||filter(m)))hit(k,c,m,d,{x,y},knock,stun);};
 if(delay)after(c,delay,fn);else fn();return true;
}
export function projectile(k,c,a,cls,{poison=false,pierce=false}={}){
 const s=c.scene,speed=cls==='mage'?500:cls==='rogue'?700:600;
 // A Zone has no renderable graphic. Its only role is position and collision.
 const q=s.add.zone(c.x,c.y,16,16);s.physics.add.existing(q);q.body.setAllowGravity(false);q.body.setVelocity(Math.cos(a)*speed,Math.sin(a)*speed);
 q.damage=Math.floor((cls==='mage'?c.stats.magicAttack:c.stats.attack)*k.damageMultiplier+k.damage);q.owner=c;q.isSkillProjectile=true;q.knockbackPower=k.knockbackPower;q.stunDuration=k.stunDuration;q.isPiercing=pierce;if(pierce)q.hitMonsters=new Set();
 if(poison){q.poisonDamage=k.poisonDamage||Math.floor(c.stats.attack*.25);q.poisonDuration=k.poisonDuration||6000;}
 if(s.skillCastVFX?.attachSkillProjectile(q,k.id,a))k.hasFlightVisual=true;
 const life=s.time.delayedCall(k.range/speed*1000,()=>{if(q.active)q.destroy();});
 q.once('destroy',()=>life.remove(false));return q;
}
export function buff(k,c){
 const saved=new Map();
 for(const e of k.effects||[]){if(!['buff','debuff'].includes(e.type))continue;const dest=e.stat==='damageReduction'?c:c.stats;if(e.stat!=='damageReduction'&&dest[e.stat]===undefined)continue;if(!saved.has(e.stat))saved.set(e.stat,[dest,dest[e.stat]??0]);dest[e.stat]=e.stat==='damageReduction'?e.value:Math.floor(dest[e.stat]*e.value);}
 c.scene.time.delayedCall(k.duration,()=>{if(c.scene)for(const [stat,[dest,value]] of saved)dest[stat]=value;});return true;
}
export function dash(k,c,target){
 const s=c.scene,a=aim(c,target),map=s.currentMap,prior=c.isInvincible,seen=new Set(),d=damageOf(k,c);
 c.isInvincible=true;s.tweens.add({targets:c,x:c.x+Math.cos(a)*k.range,y:c.y+Math.sin(a)*k.range,duration:200,
 onUpdate:()=>{if(!alive(c)||s.currentMap!==map)return;for(const m of s.monsters.getChildren())if(!seen.has(m)&&!m.isDead&&Math.hypot(m.x-c.x,m.y-c.y)<=60){seen.add(m);hit(k,c,m,d);}},
 onComplete:()=>{c.isInvincible=prior;},onStop:()=>{c.isInvincible=prior;}});return true;
}
export function beam(k,c,target){
 const x=c.x,y=c.y,a=aim(c,target),dx=Math.cos(a),dy=Math.sin(a);
 after(c,100,()=>{const d=damageOf(k,c);for(const m of c.scene.monsters.getChildren()){const vx=m.x-x,vy=m.y-y,along=vx*dx+vy*dy;if(along>=0&&along<=k.range&&Math.abs(vx*dy-vy*dx)<=40)hit(k,c,m,d,c,1,k.stunDuration||0,400);}});return true;
}
