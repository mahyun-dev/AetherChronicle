import {Skill} from '../Skill.js';
import * as C from './CombatLogic.js';
export class MeleeSkill extends Skill{execute(c){return C.area({...this,radius:this.range},c,c.x,c.y,{delay:150});}}
export class RangedSkill extends Skill{execute(c,t){const a=C.aim(c,t);C.projectile(this,c,a,'rogue',{poison:true});return true;}}
export class DashSkill extends Skill{execute(c){let m=null,d=this.range;for(const q of c.scene.monsters.getChildren()){const dist=Math.hypot(q.x-c.x,q.y-c.y);if(!q.isDead&&dist<=d){m=q;d=dist;}}if(!m)return false;const a=Math.atan2(m.y-c.y,m.x-c.x);c.setPosition(m.x-Math.cos(a)*70,m.y-Math.sin(a)*70);c.body?.reset(c.x,c.y);C.after(c,200,()=>C.hit(this,c,m,C.damageOf(this,c,false,1.5),c,1.5,0,400));return true;}}
export class BuffSkill extends Skill{execute(c){if(this.id!=='rogue_skill_2')return C.buff(this,c);c.hasPoisonCoat=true;c.poisonCoatEffects=this.effects;const token={};c.poisonCoatToken=token;c.scene.time.delayedCall(this.duration,()=>{if(c.poisonCoatToken===token){c.hasPoisonCoat=false;c.poisonCoatEffects=null;}});return true;}}
export class AOESkill extends Skill{execute(c){const ultimate=this.id==='rogue_skill_ultimate';return C.area(this,c,c.x,c.y,{delay:ultimate?800:350,stun:ultimate?this.stunDuration||0:0});}}

export function createProjectileSkill(data){return new RangedSkill(data);}
export function createBarrierSkill(data){return new Skill({...data,execute(caster){const q=caster.scene.add.zone(caster.x,caster.y-20,100,8);caster.scene.physics.add.existing(q,true);caster.scene.time.delayedCall(data.duration||3000,()=>{if(q.active)q.destroy();});return true;}});}
