import {panelSkin,part,closeSkin} from './ChronicleTheme.js';
export class ClassSkillUI{
 constructor(scene,player){this.scene=scene;this.player=player;this.isOpen=false;this.root=null;}
 close(){this.isOpen=false;this.root?.destroy();this.root=null;}
 destroy(){this.close();}
 toggle(){if(this.isOpen)this.close();else this.open();}
 open(){
  this.close();this.isOpen=true;const s=this.scene,w=680,h=470,cam=s.cameras.main;
  const root=this.root=s.add.container(cam.width/2,cam.height/2).setDepth(1350).setScale(Math.min(1,(cam.width-20)/w,(cam.height-20)/h));
  panelSkin(s,root,0,0,w,h).setInteractive();
  const text=(x,y,label,size=16,color='#e4d9c3',origin=0)=>{const t=s.add.text(x,y,label,{font:size+'px Arial',color,wordWrap:{width:490}}).setOrigin(origin,.5);root.add(t);return t;};
  text(0,-h/2+26,this.player.getClassName()+' · 스킬',24,'#f5dca9',.5);
  const close=closeSkin(s,root,w/2-26,-h/2+26,34);close.setInteractive({useHandCursor:true}).on('pointerup',()=>this.close());
  ['1','2','3','R'].forEach((key,i)=>{
   const d=this.player.skillData?.[key],y=-130+i*91;
   part(s,root,'inset',0,y,620,84);part(s,root,'slot',-265,y,66,66);
   if(d&&s.textures.exists(d.id))root.add(s.add.image(-265,y,d.id).setDisplaySize(52,52));
   const locked=!d||this.player.level<(d.unlockLevel||1);
   text(-218,y-24,key+'  '+(d?.name||'미등록'),19,locked?'#9ca7b9':'#f3d59e');
   text(-218,y,d?.description||'',14);
   text(-218,y+25,d?'Lv.'+(d.unlockLevel||1)+'  ·  MP '+(d.mpCost||0)+'  ·  재사용 '+((d.cooldown||0)/1000)+'초'+(locked?'  ·  잠김':''):'',13,'#a8c5ec');
  });
  const resize=()=>{if(this.isOpen)this.open();};s.scale.on('resize',resize);root.once('destroy',()=>s.scale.off('resize',resize));
 }
}
