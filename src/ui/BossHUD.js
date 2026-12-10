import {part} from './ChronicleTheme.js';
import {safeRatio} from './ChronicleLayout.js';
export class BossHUD{
 constructor(scene){
  this.scene=scene;this.container=scene.add.container(0,0).setDepth(40).setVisible(false);
  this.bg=part(scene,this.container,'inset',0,8,480,86);
  this.track=part(scene,this.container,'bar_track',0,4,440,20);
  this.fill=part(scene,this.container,'bar_hp',-215,4,430,12).setOrigin(0,.5);
  this.left=part(scene,this.container,'crystal',-240,4,44,30);this.right=part(scene,this.container,'crystal',240,4,44,30);
  const style={fontFamily:'Arial',fontSize:'16px',color:'#ffe4ab',stroke:'#21190e',strokeThickness:2};
  this.title=scene.add.text(0,-22,'',style).setOrigin(.5);
  this.status=scene.add.text(0,31,'',{...style,fontSize:'13px',color:'#fff4db'}).setOrigin(.5);
  this.container.add([this.title,this.status]);this.key='';
 }
 update(boss){
  if(!boss?.scene||boss.isDead||!boss.encounter?.engaged){this.container.setVisible(false);this.key='';return;}
  const cam=this.scene.cameras.main,w=Math.max(120,Math.min(460,cam.width*.56));
  this.container.setPosition(cam.width/2,cam.width<850?150:42).setVisible(true);
  const hp=Math.max(0,Math.ceil(boss.stats.hp)),max=boss.stats.maxHp,phase=boss.currentPhase,enc=boss.encounter;
  const state=enc.state==='windup'?enc.pattern?.label+' · 시전 중':enc.state==='transition'?'페이즈 전환':'전투 중';
  const key=[w,hp,max,phase,state,boss.monsterType,boss.level].join(':');if(key===this.key)return;this.key=key;
  this.bg.setDisplaySize(w+24,86);this.track.setDisplaySize(w,20);
  this.fill.setPosition(-w/2+5,4).setDisplaySize(Math.max(.01,(w-10)*safeRatio(hp,max)),12).setVisible(hp>0).setTint([0xffffff,0xffce88,0xe5a2ff][phase]||0xffffff);
  this.left.setX(-w/2);this.right.setX(w/2);
  this.title.setText('Lv.'+boss.level+'  '+boss.monsterType+'  ·  '+(phase+1)+'/3');
  this.status.setText(hp.toLocaleString()+' / '+max.toLocaleString()+'  ·  '+state);
 }
}
