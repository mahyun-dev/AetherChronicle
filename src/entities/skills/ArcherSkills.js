import {Skill} from '../Skill.js';
import * as C from './CombatLogic.js';
export class RangedSkill extends Skill{execute(c,t){const a=C.aim(c,t),s=c.scene;if(this.id==='archer_skill_2'){const map=s.currentMap;s.tweens.add({targets:c,x:c.x-Math.cos(a)*180,y:c.y-Math.sin(a)*180,duration:250,ease:'Power3',onComplete:()=>{if(!c.scene||c.isDead||s.currentMap!==map)return;for(let i=0;i<5;i++)C.after(c,i*80,()=>C.projectile(this,c,a+(i-2)*.3,'archer'));}});return true;}
 const n=this.projectileCount||1;for(let i=0;i<n;i++)C.projectile(this,c,a+(i-(n-1)/2)*.2,'archer',{pierce:this.id==='archer_skill_1',poison:this.id==='archer_skill_3'});return true;}}
export class AOESkill extends Skill{execute(c){const x=c.x,y=c.y;if(this.id!=='archer_skill_ultimate')return C.area(this,c,x,y,{delay:200});const s=c.scene,map=s.currentMap,r=this.radius||400;for(let at=600;at<=8000;at+=600)C.after(c,at,()=>{if(s.currentMap!==map)return;const d=Math.floor(c.stats.attack*.25);for(const m of s.monsters.getChildren())if(!m.isDead&&Math.hypot(m.x-x,m.y-y)<=r){const result=m.takeDamage(d,c);s.showDamageText(m.x,m.y-30,result.damage,result.isCrit,result.isEvaded);}});return true;}}

export function createProjectileSkill(data){return new RangedSkill(data);}
export function createBarrierSkill(data){return new Skill({...data,execute(caster){const q=caster.scene.add.zone(caster.x,caster.y-20,100,8);caster.scene.physics.add.existing(q,true);caster.scene.time.delayedCall(data.duration||3000,()=>{if(q.active)q.destroy();});return true;}});}
