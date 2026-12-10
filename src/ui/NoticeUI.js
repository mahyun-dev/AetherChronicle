import {part} from './ChronicleTheme.js';
export class NoticeUI{
 constructor(scene){this.scene=scene;this.root=null;this.timer=null;}
 show(message,color=0xffffff,kind='notice'){
  const s=this.scene;this.clear();const cam=s.cameras.main,w=Math.min(520,cam.width-24);
  const root=this.root=s.add.container(cam.width/2,kind==='reward'?cam.height*.25:Math.min(cam.height-145,cam.height*.74)).setDepth(2400).setAlpha(0);
  part(s,root,'inset',0,0,w,kind==='reward'?104:66);
  root.add(s.add.image(-w/2+30,0,kind==='reward'?'royal_icon_quests':'royal_crystal').setDisplaySize(44,44));
  const t=s.add.text(15,0,String(message),{fontFamily:'Arial',fontSize:kind==='reward'?'18px':'16px',color:'#'+(color>>>0).toString(16).padStart(6,'0').slice(-6),align:'center',wordWrap:{width:w-100}}).setOrigin(.5);
  root.add(t);s.tweens.add({targets:root,alpha:1,duration:160});
  this.timer=s.time.delayedCall(kind==='reward'?4200:2800,()=>{if(this.root!==root)return;s.tweens.add({targets:root,alpha:0,duration:300,onComplete:()=>{if(this.root===root)this.clear();}});});
 }
 clear(){this.timer?.remove(false);this.timer=null;if(this.root){this.scene.tweens.killTweensOf(this.root);this.root.destroy();this.root=null;}}
}
