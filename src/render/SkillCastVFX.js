import { CAST_PROFILES, allocateEffect } from './CastFeedback.js';
import { VFX_ATLASES } from './VFXAtlases.js';
import { hasSkillAtlas } from './LegacySkillVisuals.js';
import { FRAME_VFX,frameAt,hasFrameVFX,ILLUSTRATED_VFX,hasIllustratedVFX,illustratedFrame } from './FrameVFX.js';

import { FLIGHT_SKILLS,flightFrame } from './SkillFlightVisuals.js';

const CAPACITY = 24;
const FLIGHT_CAPACITY=64;
const TAU = Math.PI * 2;
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));

/** Decorative casting signatures only. Existing skill hit logic is untouched. */
export class SkillCastVFX {
  constructor(scene) {
    this.scene = scene;
    this.pool = Array.from({length:CAPACITY}, () => ({
      active:false, age:0, duration:1, x:0,y:0,angle:0, radius:0,
      mode:'',color:0,highlight:0,count:0, atlas:null, image:null, kind:'skill', follow:null, motif:null, size:0
    }));
    this.flights=Array.from({length:FLIGHT_CAPACITY},()=>({target:null,image:scene.add.image(0,0,'__DEFAULT').setVisible(false).setDepth(179),profile:null,age:0,onDestroy:null}));
    this.g = scene.add.graphics().setDepth(19);
    this.g.setVisible(false);
    for (const e of this.pool) {
      e.image = scene.add.image(0,0,'__DEFAULT').setVisible(false).setDepth(180).setBlendMode(0);
    }
    scene.events.once('shutdown', this.destroy, this);
  }

  release(e) {
    if(e.kind==='projectile'&&e.follow?.scene&&e.follow.active)e.follow.setVisible(true);
    e.active=false;e.follow=null;e.motif=null;
    e.image?.setVisible(false);
  }
  acquire(kind,duration,x,y,angle){
    const e=allocateEffect(this.pool);
    this.release(e);
    e.active=true;e.age=0;e.kind=kind;e.duration=duration;e.x=x;e.y=y;e.angle=Number.isFinite(angle)?angle:0;e.atlas=null;
    e.image.clearTint().setBlendMode(0).setOrigin(.5).setAlpha(1);
    return e;
  }
  playBasic(x,y,angle){
    const key='art4_basic';
    if(!this.scene?.textures.exists(key)||!this.scene.textures.get(key).has(7))return false;
    const e=this.acquire('basic',310,x+Math.cos(angle)*26,y+Math.sin(angle)*26-16,angle);
    e.image.setTexture(key,0).setPosition(e.x,e.y).setRotation(angle).setDisplaySize(250,250).setVisible(true);
    return true;
  }
  attachProjectile(projectile,characterClass,angle){
    const key=characterClass==='rogue'?'art4_basic':'art4_motifs';
    const frame=characterClass==='mage'?4:characterClass==='rogue'?3:7;
    if(!['archer','mage','rogue'].includes(characterClass)||!this.scene?.textures.exists(key)||!this.scene.textures.get(key).has(frame))return false;
    const e=this.acquire('projectile',900,projectile.x,projectile.y,angle);
    e.follow=projectile;
    e.image.setTexture(key,frame).setRotation(angle).setPosition(projectile.x,projectile.y-8).setDisplaySize(characterClass==='rogue'?56:88,characterClass==='rogue'?56:88).setVisible(true);
    if(characterClass==='rogue')e.image.setTint(0xdc92ff);
    projectile.setVisible(false);
    return true;
  }
  attachSkillProjectile(projectile,id,angle){
    const profile=FLIGHT_SKILLS[id];
    if(!profile||!projectile?.active||!hasIllustratedVFX(this.scene,id))return false;
    const entry=this.flights.find(e=>!e.target);
    if(!entry)return false; // preserve readable original projectile if pool is exhausted
    entry.target=projectile;entry.profile=profile;entry.age=0;
    entry.image.setTexture('vfx6_'+id,profile.first).setOrigin(profile.originX,.5)
      .setDisplaySize(profile.size,profile.size).setRotation(Number.isFinite(angle)?angle:0)
      .setPosition(projectile.x,projectile.y).setAlpha(1).setVisible(true);
    projectile.setVisible(false);
    entry.onDestroy=()=>this.releaseFlight(entry,false);
    projectile.once('destroy',entry.onDestroy);
    return true;
  }

  releaseFlight(entry,restore=true){
    const target=entry.target;
    if(target&&entry.onDestroy)target.off('destroy',entry.onDestroy);
    if(restore&&target?.scene&&target.active)target.setVisible(true);
    entry.target=null;entry.profile=null;entry.onDestroy=null;
    entry.image.setVisible(false);
  }

  updateFlights(delta){
    for(const entry of this.flights){
      const target=entry.target;if(!target)continue;
      if(!target.scene||!target.active){this.releaseFlight(entry,false);continue;}
      entry.age+=clamp(Number.isFinite(delta)?delta:0,0,100);
      entry.image.setPosition(target.x,target.y);
      const frame=flightFrame(entry.age,entry.profile);
      if(Number(entry.image.frame.name)!==frame)entry.image.setFrame(frame);
    }
  }

  play(id,x,y,angle=0,caster=null) {
    const p=CAST_PROFILES[id];
    if(!p||!this.scene||!Number.isFinite(x)||!Number.isFinite(y))return;
    const illustrated=hasIllustratedVFX(this.scene,id);
    const atlas=VFX_ATLASES[id],hasAtlas=hasSkillAtlas(this.scene,id),profile=illustrated?ILLUSTRATED_VFX[id]:FRAME_VFX[id];
    const newFrames=illustrated||hasFrameVFX(this.scene,id);
    const e=this.acquire(newFrames?'frames':'skill',newFrames?profile.duration:hasAtlas?Math.max(520,p[3]):p[3],x,y,angle);
    e.mode=p[0];e.color=p[1];e.highlight=p[2];e.radius=p[4];e.count=p[5];
    e.atlas=hasAtlas&&atlas?atlas:null;
    this.scene.events.emit('skill:vfx_played',{id,asset:hasAtlas||newFrames,revision:illustrated?6:newFrames?5:3});
    if(newFrames){
      e.motif=profile;e.follow=profile.follow?caster:null;
      e.image.setTexture((illustrated?'vfx6_':'vfx5_')+id,0).setOrigin(.5,profile.originY??.5).setDisplaySize(profile.size,profile.size).setPosition(x+Math.cos(e.angle)*profile.offset,y+Math.sin(e.angle)*profile.offset-18).setRotation(profile.directional?e.angle:0).setVisible(true);
    }else if(e.atlas){
      const size=Math.max(130,e.radius*3.3);
      e.image.setTexture('vfx_'+id,0).setPosition(x,y-22).setRotation(atlas.directional?e.angle:0).setDisplaySize(size,size).setVisible(true);
    }
  }

  clear() {
    for(const e of this.flights)this.releaseFlight(e);
    for(const e of this.pool)this.release(e);
    if(this.g?.scene)this.g.clear().setVisible(false);
  }

  update(delta) {
    if(!this.g?.scene)return;
    this.updateFlights(delta);
    const g=this.g;g.clear();let visible=false;
    for(const e of this.pool){
      if(!e.active)continue;
      e.age+=clamp(Number.isFinite(delta)?delta:0,0,100);
      if(e.age>=e.duration){this.release(e);continue;}
      const t=e.age/e.duration;
      if(e.kind==='projectile'){
        if(!e.follow?.scene||!e.follow.active){this.release(e);continue;}
        e.image.setPosition(e.follow.x,e.follow.y-8);
        continue;
      }
      if(e.kind==='basic'){
        e.image.setFrame(Math.min(7,Math.floor(t*8)));
        e.image.setAlpha(Math.min(1,(1-t)*6));
        continue;
      }
      if(e.kind==='frames'){
        const p=e.motif;
        if(e.follow&&(!e.follow.scene||e.follow.isDead)){this.release(e);continue;}
        if(e.follow)e.image.setPosition(e.follow.x,e.follow.y-18);
        const frame=p.frameCount===8?illustratedFrame(e.age,e.duration,p.loop):frameAt(e.age,e.duration,p.frameCount,p.loop);
        if(Number(e.image.frame.name)!==frame)e.image.setFrame(frame);
        e.image.setAlpha(Math.min(1,(1-t)*8));
        continue;
      }
      if(e.atlas){
        const frame=Math.min(e.atlas.frameCount-1,Math.floor(t*e.atlas.frameCount));
        if(Number(e.image.frame.name)!==frame)e.image.setFrame(frame);
        e.image.setAlpha(Math.min(1,(1-t)*5));
      }else {visible=true;this.draw(g,e);}
    }
    g.setVisible(visible);
  }

  draw(g,e) {
    const {x,y,color,highlight,mode,count,angle}=e;
    const t=e.age/e.duration, fade=(1-t)*(1-t);
    const radius=e.radius*(.26+.74*(1-Math.pow(1-t,3)));
    const ry=radius*.48;
    g.fillStyle(color,.12*fade);
    g.fillEllipse(x,y,radius*2,ry*2);
    g.lineStyle(2,color,.8*fade);
    g.strokeEllipse(x,y,radius*2,ry*2);
    g.lineStyle(1,highlight,.8*fade);
    g.strokeEllipse(x,y,radius*1.55,ry*1.55);

    if(mode==='fan'||mode==='spiral'){
      const spread=mode==='fan'?Math.PI*.95:TAU;
      for(let i=0;i<count;i++){
        const a=angle+(i/(count-1)-.5)*spread+(mode==='spiral'?t*3:0);
        const ox=Math.cos(a),oy=Math.sin(a);
        g.lineStyle(2,color,fade*.65);
        g.lineBetween(x+ox*radius*.4,y+oy*radius*.4,x+ox*radius,y+oy*radius);
        g.lineStyle(1,highlight,fade);
        g.lineBetween(x+ox*radius*.73,y+oy*radius*.73,x+ox*radius*1.1,y+oy*radius*1.1);
      }
    }else if(mode==='shield'||mode==='rune'||mode==='clock'){
      const n=mode==='shield'?6:count;
      for(let i=0;i<n;i++){
        const a=i*TAU/n+t*(mode==='clock'?1.2:.4);
        const b=(i+1)*TAU/n+t*(mode==='clock'?1.2:.4);
        const ax=x+Math.cos(a)*radius,ay=y+Math.sin(a)*ry;
        const bx=x+Math.cos(b)*radius,by=y+Math.sin(b)*ry;
        g.lineStyle(1,highlight,fade);
        g.lineBetween(ax,ay,bx,by);
        g.fillStyle(highlight,fade);
        g.fillRect(ax-1,ay-1,3,3);
        if(mode==='clock')g.lineBetween(x+Math.cos(a)*radius*.76,y+Math.sin(a)*ry*.76,ax,ay);
      }
    }else if(mode==='crystal'){
      for(let i=0;i<count;i++){
        const a=i*TAU/count,px=x+Math.cos(a)*radius*.82,py=y+Math.sin(a)*ry;
        const h=8+12*(1-t),w=3;
        g.fillStyle(color,fade*.65);
        g.fillTriangle(px-w,py,px+w,py,px,py-h);
        g.lineStyle(1,highlight,fade);
        g.lineBetween(px,py-h,px,py);
      }
    }else{
      for(let i=0;i<count;i++){
        const a=i*2.399963, k=(i%4+2)/5;
        const px=x+Math.cos(a)*radius*k, py=y+Math.sin(a)*ry*k;
        const rise=mode==='rain'?(1-t)*44:mode==='echo'?Math.sin(t*Math.PI)*18:20*t;
        g.lineStyle(mode==='rain'?2:1,color,fade*.8);
        g.lineBetween(px,py-rise-7,px+2,py-rise+3);
        g.fillStyle(highlight,fade);
        g.fillRect(px,py-rise,2,2);
      }
    }
  }

  destroy() {
    if(!this.scene)return;
    this.scene.events.off('shutdown',this.destroy,this);
    this.clear();
    for(const e of this.flights)e.image.destroy();
    this.flights.length=0;
    for(const e of this.pool){if(e.image?.scene)e.image.destroy();e.image=null;}
    if(this.g?.scene)this.g.destroy();
    this.g=null;this.scene=null;
  }
}
