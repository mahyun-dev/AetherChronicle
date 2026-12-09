import {allocateEffect} from './CastFeedback.js';
import {ILLUSTRATED_VFX,hasIllustratedVFX,illustratedFrame} from './FrameVFX.js';
import {FLIGHT_SKILLS,BASIC_FLIGHT,flightFrame} from './SkillFlightVisuals.js';
const dt=n=>Math.max(0,Math.min(100,Number.isFinite(n)?n:0));
export class SkillCastVFX{
 constructor(scene){
  this.scene=scene;
  this.pool=Array.from({length:24},()=>({active:false,age:0,duration:1,image:scene.add.image(0,0,'__DEFAULT').setVisible(false).setDepth(180),follow:null,profile:null}));
  this.flights=Array.from({length:64},()=>({target:null,image:scene.add.image(0,0,'__DEFAULT').setVisible(false).setDepth(179),profile:null,age:0,onDestroy:null}));
  scene.events.once('shutdown',this.destroy,this);
 }
 release(e){e.active=false;e.follow=null;e.profile=null;e.image.setVisible(false);}
 start(key,p,x,y,angle,follow=null){
  const e=allocateEffect(this.pool);this.release(e);
  e.active=true;e.age=0;e.duration=p.duration;e.profile=p;e.follow=follow;
  e.image.setTexture(key,0).setOrigin(.5,p.originY??.5).setDisplaySize(p.size,p.size).setRotation(p.directional?angle:0).setPosition(x,y).setAlpha(1).setVisible(true);
  return true;
 }
 playBasic(x,y,angle){
  if(!this.scene?.textures.exists('art4_basic'))return false;
  const t=this.scene.textures.get('art4_basic');for(let i=0;i<8;i++)if(!t.has(i))return false;
  return this.start('art4_basic',{duration:310,size:220,directional:true},x+Math.cos(angle)*26,y+Math.sin(angle)*26-16,angle);
 }
 play(id,x,y,angle=0,caster=null){
  if(!this.scene||!Number.isFinite(x)||!Number.isFinite(y)||!hasIllustratedVFX(this.scene,id))return false;
  const p=ILLUSTRATED_VFX[id],a=Number.isFinite(angle)?angle:0;
  this.scene.events.emit('skill:vfx_played',{id,asset:true,revision:6});
  return this.start('vfx6_'+id,p,x+Math.cos(a)*p.offset,y+Math.sin(a)*p.offset-18,a,p.follow?caster:null);
 }
 attachProjectile(projectile,cls,angle){return this.attachSkillProjectile(projectile,BASIC_FLIGHT[cls],angle,true);}
 attachSkillProjectile(projectile,id,angle,basic=false){
  const p=FLIGHT_SKILLS[id];
  if(!p||!projectile?.active||!hasIllustratedVFX(this.scene,id))return false;
  const e=this.flights.find(e=>!e.target);if(!e)return false;
  e.target=projectile;e.profile=p;e.age=0;
  const size=basic?p.size*.62:p.size;
  e.image.setTexture('vfx6_'+id,p.first).setOrigin(p.originX,.5).setDisplaySize(size,size).setRotation(Number.isFinite(angle)?angle:0).setPosition(projectile.x,projectile.y).setAlpha(1).setVisible(true);
  e.onDestroy=()=>this.releaseFlight(e);
  projectile.once('destroy',e.onDestroy);return true;
 }
 releaseFlight(e){
  if(e.target&&e.onDestroy)e.target.off('destroy',e.onDestroy);
  e.target=null;e.profile=null;e.onDestroy=null;e.image.setVisible(false);
 }
 clear(){for(const e of this.flights)this.releaseFlight(e);for(const e of this.pool)this.release(e);}
 update(delta){
  if(!this.scene)return;
  for(const e of this.flights){const q=e.target;if(!q)continue;if(!q.scene||!q.active){this.releaseFlight(e);continue;}e.age+=dt(delta);e.image.setPosition(q.x,q.y);const frame=flightFrame(e.age,e.profile);if(Number(e.image.frame.name)!==frame)e.image.setFrame(frame);}
  for(const e of this.pool){if(!e.active)continue;e.age+=dt(delta);
   if(e.age>=e.duration||(e.follow&&(!e.follow.scene||e.follow.isDead))){this.release(e);continue;}
   if(e.follow)e.image.setPosition(e.follow.x,e.follow.y-18);
   const frame=illustratedFrame(e.age,e.duration,e.profile.loop);
   if(Number(e.image.frame.name)!==frame)e.image.setFrame(frame);
   e.image.setAlpha(Math.min(1,(1-e.age/e.duration)*8));
  }
 }
 destroy(){if(!this.scene)return;this.scene.events.off('shutdown',this.destroy,this);this.clear();for(const e of [...this.pool,...this.flights])if(e.image.scene)e.image.destroy();this.scene=null;}
}
