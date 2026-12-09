import {Skill} from '../Skill.js';
import * as C from './CombatLogic.js';
export class DashSkill extends Skill{execute(c,t){if(this.id.startsWith('fusion_'))return require('./FusionistSkills.js').executeFusionSkill(this.id,c,t);return C.dash(this,c,t);}}
export class BuffSkill extends Skill{execute(c){return C.buff(this,c);}}
export class AOESkill extends Skill{execute(c){return C.area(this,c,c.x,c.y,{delay:this.id==='warrior_skill_3'?200:0});}}
export class RangedSkill extends Skill{execute(c,t){return C.beam(this,c,t);}}

export function createProjectileSkill(data){return new RangedSkill(data);}
export function createBarrierSkill(data){return new Skill({...data,execute(caster){const q=caster.scene.add.zone(caster.x,caster.y-20,100,8);caster.scene.physics.add.existing(q,true);caster.scene.time.delayedCall(data.duration||3000,()=>{if(q.active)q.destroy();});return true;}});}
