import { PATTERNS, nextPattern, phaseForHp, insidePattern } from './GryphonPatterns.js';

const dist=(ax,ay,bx,by)=>Math.hypot(ax-bx,ay-by);
export class GryphonEncounter {
  constructor(boss){
    this.boss=boss;this.scene=boss.scene;
    this.state='idle';this.timer=0;this.index=0;this.pattern=null;
    this.x=0;this.y=0;this.engaged=false;this.leash=950;
    this.g=this.scene.add.graphics().setDepth(9);
    this.scene.events.once('shutdown',this.destroy,this);
  }
  cancel(){
    this.pattern=null;this.timer=0;
    if(this.g?.scene)this.g.clear();
  }
  beginReturn(){
    const b=this.boss;
    this.cancel();this.engaged=false;this.state='return';
    b.target=null;b.isInvincible=true;
  }
  update(delta){
    const b=this.boss,s=this.scene,p=s.player;
    if(b.isDead){this.cancel();this.engaged=false;return;}
    const dt=Math.max(0,Math.min(100,delta||0));
    if(this.state==='return'){
      b.state='return';
      if(dist(b.x,b.y,b.spawnX,b.spawnY)<20){
        b.body.reset(b.spawnX,b.spawnY);b.body.setVelocity(0);
        b.stats.hp=b.stats.maxHp;b.currentPhase=0;
        b.stats.speed=b.baseSpeed;b.stats.attack=b.baseAttack;
        b.isInvincible=false;this.index=0;this.state='idle';
      }else b.moveTowards(b.spawnX,b.spawnY);
      return;
    }
    if(!p||p.isDead||dist(p.x,p.y,b.spawnX,b.spawnY)>this.leash+180||dist(b.x,b.y,b.spawnX,b.spawnY)>this.leash){
      if(this.engaged||this.state!=='idle')this.beginReturn();else b.idle();
      return;
    }
    const distance=dist(b.x,b.y,p.x,p.y);
    if(!this.engaged){
      if(distance>b.aggroRange&&b.target!==p){b.idle();return;}
      this.engaged=true;b.target=p;this.state='chase';
      s.showNotification('필드 보스 · 황금 그리폰',0xffd67a);
    }
    const phase=phaseForHp(b.stats.hp,b.stats.maxHp);
    if(phase>b.currentPhase){
      this.cancel();b.enterPhase(phase);this.index=0;
      this.state='transition';this.timer=900;b.body.setVelocity(0);
    }
    if(!b.canAct()){
      if(this.state==='windup'){this.cancel();this.state='recover';this.timer=650;}
      b.body.setVelocity(0);return;
    }
    if(this.state==='transition'||this.state==='recover'){
      b.body.setVelocity(0);b.state='idle';this.timer-=dt;
      if(this.timer<=0)this.state='chase';
      return;
    }
    if(this.state==='windup'){
      b.body.setVelocity(0);b.state='attack';
      this.timer-=dt;
      if(this.timer<=0)this.resolve(p);
      else this.drawWarning(1-this.timer/this.pattern.windup);
      return;
    }
    const pattern=PATTERNS[nextPattern(b.currentPhase,this.index)];
    if(distance>pattern.range){b.chaseTarget();return;}
    b.body.setVelocity(0);b.state='attack';
    this.pattern=pattern;this.index++;this.state='windup';
    this.timer=pattern.windup;
    this.x=pattern===PATTERNS.star?p.x:b.x;
    this.y=pattern===PATTERNS.star?p.y:b.y;
    this.drawWarning(0);
  }
  drawWarning(progress){
    const g=this.g,p=this.pattern;
    g.clear();
    const color=0xff984d,alpha=.13+.25*progress;
    if(p.inner){
      // Fill only the dangerous annulus, leaving its center clear.
      g.lineStyle(p.radius-p.inner,color,alpha);
      g.strokeCircle(this.x,this.y,(p.radius+p.inner)/2);
    }else{g.fillStyle(color,alpha);g.fillCircle(this.x,this.y,p.radius);}
    g.lineStyle(3,0xffd68c,.95);g.strokeCircle(this.x,this.y,p.radius);
    if(p.inner)g.strokeCircle(this.x,this.y,p.inner);
    g.lineStyle(3,0xffffff,.85);
    g.beginPath();g.arc(this.x,this.y,p.radius+5,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);g.strokePath();
  }
  resolve(player){
    const b=this.boss,p=this.pattern,s=this.scene;
    const x=this.x,y=this.y;
    this.cancel();this.state='recover';this.timer=p.recovery;
    if(!player.isDead&&insidePattern(p,x,y,player.x,player.y)){
      player.takeDamage(Math.round(b.stats.attack*p.multiplier),b);
    }
    s.skillCastVFX?.play(p===PATTERNS.halo?'warrior_skill_3':p===PATTERNS.star?'mage_skill_2':'warrior_skill_ultimate',x,y,0);
    if(dist(player.x,player.y,x,y)<p.radius+180)s.cameras.main.shake(130,.003);
  }
  destroy(){
    if(!this.scene)return;
    this.scene.events.off('shutdown',this.destroy,this);
    if(this.g?.scene)this.g.destroy();
    this.g=null;this.scene=null;this.boss=null;
  }
}
