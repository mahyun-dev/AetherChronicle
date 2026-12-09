import {Skill} from '../Skill.js';
import * as C from './CombatLogic.js';
export class RangedSkill extends Skill{execute(c,t){const a=C.aim(c,t),n=this.projectileCount||1;for(let i=0;i<n;i++)C.projectile(this,c,a+(i-(n-1)/2)*.2,'mage');return true;}}
export class AOESkill extends Skill{execute(c,t){const x=c.x,y=c.y;
 if(this.id==='mage_skill_2'){const p=t||c.scene.cameras.main.getWorldPoint(c.scene.input.activePointer.x,c.scene.input.activePointer.y);return C.area(this,c,p.x,p.y,{magic:true,delay:300});}
 if(this.id==='mage_skill_3'){const a=C.aim(c,t),half=(this.angle||120)*Math.PI/360,d=C.damageOf(this,c,true);for(const m of c.scene.monsters.getChildren()){const delta=Math.atan2(m.y-y,m.x-x)-a;if(Math.hypot(m.x-x,m.y-y)<=this.radius&&Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<=half){const r=C.hit(this,c,m,d,c,0);if(r&&!r.isEvaded&&this.slowDuration&&this.slowAmount)m.applySlow(this.slowAmount*100,this.slowDuration);}}return true;}
 if(this.id==='mage_skill_ultimate'){const duration=this.stunDuration||5000;for(const m of c.scene.monsters.getChildren())if(!m.isDead&&Math.hypot(m.x-x,m.y-y)<=this.radius)m.applyStun(duration);return C.area(this,c,x,y,{magic:true,delay:duration,knock:0});}
 return C.area(this,c,x,y,{magic:true});}}

export function createProjectileSkill(data){return new RangedSkill(data);}
export function createBarrierSkill(data){return new Skill({...data,execute(caster){const q=caster.scene.add.zone(caster.x,caster.y-20,100,8);caster.scene.physics.add.existing(q,true);caster.scene.time.delayedCall(data.duration||3000,()=>{if(q.active)q.destroy();});return true;}});}
