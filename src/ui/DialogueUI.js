import Phaser from 'phaser';
import {panelSkin,part,skinRect,closeSkin} from './ChronicleTheme.js';
import {Item} from '../entities/Item.js';
import {purchaseItem} from './ShopTransaction.js';
export default class DialogueUI extends Phaser.GameObjects.Container{
 constructor(scene){
  super(scene,0,0);scene.add.existing(this);this.setDepth(2500).setVisible(false);
  this.isOpen=false;this.mode=null;this.game=scene.scene.get('GameScene');this.pausedByUs=false;
  this.onAdvanceDialogue=()=>{if(this.isOpen&&this.mode==='dialogue')this.nextDialogue();};
  this.onDialogueEscape=e=>{if(this.isOpen&&!e.repeat){e.stopPropagation?.();this.closeDialogue();}};
  this.onDialogueResize=()=>{if(this.isOpen)this.render();};
  scene.input.keyboard.on('keydown-ENTER',this.onAdvanceDialogue);scene.input.keyboard.on('keydown-SPACE',this.onAdvanceDialogue);scene.input.keyboard.on('keydown-ESC',this.onDialogueEscape);
  scene.scale.on('resize',this.onDialogueResize);
 }
 begin(mode){if(!this.isOpen){this.pausedByUs=this.scene.scene.isActive('GameScene');if(this.pausedByUs)this.scene.scene.pause('GameScene');}
  this.mode=mode;this.isOpen=true;this.setVisible(true);this.render();}
 showDialogue({npc,dialogue,index=0}){if(!npc||!dialogue)return;this.currentNPC=npc;this.currentDialogue=dialogue;this.currentIndex=index;this.begin('dialogue');}
 nextDialogue(){const index=this.currentDialogue?.next;const next=index!=null?this.currentNPC?.dialogues?.[index]:null;if(next){this.currentIndex=index;this.currentDialogue=next;this.render();}else this.closeDialogue();}
 showShop(npc,items){this.currentNPC=npc;this.page=0;this.message='';this.catalog=items.map(x=>typeof x==='string'?this.game.dataManager.getItem(x):x).filter(x=>x&&Number.isSafeInteger(x.buyPrice)&&x.buyPrice>0);this.begin('shop');}
 showQuests(){this.closeDialogue();this.scene.questUI?.open();}
 label(root,x,y,value,size=18,color='#f4e2ba',origin=.5,wrap=0){
  const t=this.scene.add.text(x,y,String(value),{fontFamily:'Arial',fontSize:size+'px',color,wordWrap:wrap?{width:wrap}:undefined}).setOrigin(origin,.5);root.add(t);return t;
 }
 button(root,x,y,w,h,label,action){const b=skinRect(this.scene,root,x,y,w,h,'button');root.add(b);b.setInteractive({useHandCursor:true}).on('pointerup',(_p,_x,_y,e)=>{e?.stopPropagation();action();});this.label(root,x,y,label,17);return b;}
 render(){
  this.removeAll(true);const s=this.scene,cam=s.cameras.main,shop=this.mode==='shop',w=shop?740:860,h=shop?560:270;
  const blocker=s.add.rectangle(cam.width/2,cam.height/2,cam.width,cam.height,0x050915,.64).setInteractive();this.add(blocker);
  const scale=Math.min(1,Math.max(1,cam.width-20)/w,Math.max(1,cam.height-24)/h);
  const root=s.add.container(cam.width/2,shop?cam.height/2:cam.height-h*scale/2-12).setScale(scale);this.add(root);
  panelSkin(s,root,0,0,w,h,.5,true,shop?'inventory_frame':'dialogue_frame').setInteractive();
  this.label(root,0,-h/2+26,this.currentNPC?.name||'대화',23);
  closeSkin(s,root,w/2-30,-h/2+26,36).setInteractive({useHandCursor:true}).on('pointerup',()=>this.closeDialogue());
  if(!shop){
   part(s,root,'portrait',-w/2+100,-8,145,145);
   root.add(s.add.image(-w/2+100,-8,'royal_icon_quests').setDisplaySize(94,94));
   part(s,root,'inset',65,-9,w-225,130);
   this.label(root,-w/2+208,-8,this.currentDialogue?.text||'',20,'#f1e6d3',0,w-260);
   this.button(root,w/2-105,h/2-34,160,43,'계속  ↵',()=>this.nextDialogue());
   this.label(root,-w/2+30,h/2-33,'ENTER · SPACE',13,'#aab9d5',0);return;
  }
  const player=this.game.player,pages=Math.max(1,Math.ceil(this.catalog.length/4));this.page=Math.max(0,Math.min(this.page,pages-1));
  part(s,root,'inset',0,-h/2+85,w-56,48);
  this.label(root,-w/2+48,-h/2+85,'보유 골드',17,'#cbb792',0);this.label(root,w/2-56,-h/2+85,player.gold.toLocaleString('ko-KR')+' G',20,'#ffe3a2',1);
  for(const [i,d] of this.catalog.slice(this.page*4,this.page*4+4).entries()){
   const y=-122+i*79;part(s,root,'inset',0,y,w-56,73);part(s,root,'slot',-w/2+65,y,60,60);
   if(s.textures.exists(d.icon))root.add(s.add.image(-w/2+65,y,d.icon).setDisplaySize(48,48));
   this.label(root,-w/2+108,y-13,d.name,18,'#f6dfb0',0,365);
   this.label(root,-w/2+108,y+13,'보유 '+player.inventory.getItemCount(d.id)+'개 · '+d.buyPrice.toLocaleString('ko-KR')+' G',15,'#bdcbe4',0);
   this.button(root,w/2-100,y,130,44,'구매',()=>this.buy(d));
  }
  this.label(root,0,190,this.message||(!this.catalog.length?'판매 상품이 없습니다.':'상품을 선택해 1개씩 구매할 수 있습니다.'),16,'#cbd8f0');
  this.button(root,-105,238,82,39,'◀',()=>{if(this.page>0){this.page--;this.render();}});
  this.label(root,0,238,(this.page+1)+' / '+pages,16);
  this.button(root,105,238,82,39,'▶',()=>{if(this.page<pages-1){this.page++;this.render();}});
 }
 buy(data){if(!this.isOpen||this.mode!=='shop'||this.game.currentMap!=='town'||!this.catalog.includes(data))return;
  const p=this.game.player,result=purchaseItem(p,new Item(data));this.message=result.ok?data.name+' 구매 완료':result.reason;
  if(result.ok){this.game.events.emit('player:gold_changed',p.gold);const inv=this.scene.inventoryUI;if(inv?.isOpen)inv.slotButtons.forEach(slot=>inv.updateSlot(slot));}
  this.render();
 }
 closeDialogue(){if(!this.isOpen)return;this.isOpen=false;this.mode=null;this.setVisible(false);this.removeAll(true);if(this.pausedByUs&&this.scene.scene.isPaused('GameScene'))this.scene.scene.resume('GameScene');this.pausedByUs=false;}
 destroy(fromScene){if(!this.scene)return;const s=this.scene;s.input.keyboard.off('keydown-ENTER',this.onAdvanceDialogue);s.input.keyboard.off('keydown-SPACE',this.onAdvanceDialogue);s.input.keyboard.off('keydown-ESC',this.onDialogueEscape);s.scale.off('resize',this.onDialogueResize);super.destroy(fromScene);}
}
