import { CAST_PROFILES, allocateEffect } from './CastFeedback.js';
import { VFX_ATLASES } from './VFXAtlases.js';

const CAPACITY = 24;
const TAU = Math.PI * 2;
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));

/** Decorative casting signatures only. Existing skill hit logic is untouched. */
export class SkillCastVFX {
  constructor(scene) {
    this.scene = scene;
    this.pool = Array.from({length:CAPACITY}, () => ({
      active:false, age:0, duration:1, x:0,y:0,angle:0, radius:0,
      mode:'',color:0,highlight:0,count:0, atlas:null, image:null
    }));
    this.g = scene.add.graphics().setDepth(19);
    this.g.setVisible(false);
    for (const e of this.pool) {
      e.image = scene.add.image(0,0,'__DEFAULT').setVisible(false).setDepth(180).setBlendMode(0);
    }
    scene.events.once('shutdown', this.destroy, this);
  }

  play(id,x,y,angle=0) {
    const p = CAST_PROFILES[id];
    if (!p || !this.scene || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const e = allocateEffect(this.pool);
    e.active=true; e.age=0; e.x=x; e.y=y;
    e.angle=Number.isFinite(angle)?angle:0;
    e.mode=p[0];e.color=p[1];e.highlight=p[2];e.duration=p[3];e.radius=p[4];e.count=p[5];
    const key='vfx_'+id, atlas=VFX_ATLASES[id];
    e.atlas=atlas && this.scene.textures.exists(key) && this.scene.textures.get(key).has(atlas.frameCount-1) ? atlas : null;
    e.image.setVisible(Boolean(e.atlas));
    if(e.atlas)e.duration=Math.max(520,e.duration);
    this.scene.events.emit('skill:vfx_played',{id,asset:Boolean(e.atlas)});
    if(e.atlas){
      e.image.setTexture(key,0).setPosition(x,y-6).setRotation(atlas.directional?e.angle:0)
        .setDisplaySize(e.radius*2.6,e.radius*2.6).setAlpha(.9);
    }
  }

  clear() {
    for (const e of this.pool) {e.active=false;if(e.image?.scene)e.image.setVisible(false);}
    if(this.g?.scene) this.g.clear().setVisible(false);
  }

  update(delta) {
    if(!this.g?.scene) return;
    const g=this.g;
    g.clear();
    let visible=false;
    for(const e of this.pool) {
      if(!e.active) continue;
      e.age+=clamp(Number.isFinite(delta)?delta:0,0,100);
      if(e.age>=e.duration){e.active=false;e.image.setVisible(false);continue;}
      visible=true;
      if(e.atlas){
        const t=e.age/e.duration;
        const frame=Math.min(e.atlas.frameCount-1,Math.floor(t*e.atlas.frameCount));
        if(Number(e.image.frame.name)!==frame)e.image.setFrame(frame);
        e.image.setAlpha(.9*Math.min(1,(1-t)*5));
        g.lineStyle(1,e.color,.28*(1-t));
        g.strokeEllipse(e.x,e.y,e.radius*2*t,e.radius*.9*t);
      }else this.draw(g,e);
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
    for(const e of this.pool){if(e.image?.scene)e.image.destroy();e.image=null;}
    if(this.g?.scene)this.g.destroy();
    this.g=null;this.scene=null;
  }
}
