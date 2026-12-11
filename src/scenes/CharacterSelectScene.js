import {genderPortraitKey,genderTextureKey} from '../config/GenderArt.js';
import {SaveManager} from '../managers/SaveManager.js';
import {MAX_CHARACTERS,validateIdentity,normalizeNickname} from '../managers/CharacterRoster.js';
import Phaser from 'phaser';
import {GameConfig} from '../config/GameConfig.js';
import {validV3} from '../config/ArtRevision.js';
import {DataManager} from '../managers/DataManager.js';
import {makeFrontBackdrop,frontPanel,frontButton,bindFrontResize} from '../ui/FrontTheme.js';
import {frontLayout} from '../ui/FrontLayout.js';

const CLASSES=[
 {key:'warrior',name:'검사',role:'근접 전투 · 방어',desc:'묵직한 검격과 방어 기술',color:0xc88172},
 {key:'archer',name:'아처',role:'원거리 · 기동',desc:'정밀한 사격과 빠른 이동',color:0x91ba81},
 {key:'mage',name:'마법사',role:'마법 · 광역 공격',desc:'원소 마법과 범위 제어',color:0xb09be2},
 {key:'rogue',name:'도적',role:'기동 · 연속 공격',desc:'민첩한 움직임과 그림자 기술',color:0x9d84c8}
];
const SUFFIXES=['skill_1','skill_2','skill_3','skill_ultimate'];
export class CharacterSelectScene extends Phaser.Scene{
 constructor(){super({key:'CharacterSelectScene'});}
 create(){
  const {width:w,height:h}=this.cameras.main,l=frontLayout(w,h);
  makeFrontBackdrop(this,'art3_title',{hero:false});bindFrontResize(this);
  this.cards=[];this.starting=false;this.events.once('shutdown',()=>this.closeIdentityForm());
  this.add.text(w/2,Math.max(22,h*.065),'모험가의 길을 선택하세요',{font:'bold '+Math.min(31,w*.055)+'px Georgia',color:'#f2d9a8',stroke:'#111823',strokeThickness:3}).setOrigin(.5);
  CLASSES.forEach((c,i)=>this.createCard(c,l.startX+l.cardW/2+(i%l.cols)*(l.cardW+l.gap),l.top+l.cardH/2+Math.floor(i/l.cols)*(l.cardH+l.gap),l));
  const bottom=l.top+l.rows*l.cardH+(l.rows-1)*l.gap;
  this.details=this.add.text(w/2,bottom+Math.min(19,(h-bottom)*.19),'',{font:'13px Arial',color:'#d8c7a4',align:'center',wordWrap:{width:w*.9}}).setOrigin(.5);
  const y=Math.min(h-36,bottom+75),bw=Math.min(220,(w-38)*.47);
  frontButton(this,w/2-bw/2-8,y,bw,40,'뒤로가기',()=>this.scene.start('CharacterRosterScene'));
  frontButton(this,w/2+bw/2+8,y,bw,40,'다음 · 캐릭터 설정',()=>this.startGame(),true,true);
  this.selectClass(CLASSES.find(c=>c.key===this.registry.get('draftClass'))||CLASSES[0]);
 }
 createCard(c,x,y,l){
  const cw=l.cardW,ch=l.cardH,top=y-ch/2,left=x-cw/2;
  const g=this.add.graphics(),spriteY=top+ch*.41;
  const key=genderTextureKey(c.key,'male');
  const sprite=this.add.sprite(x,spriteY,key,0).setDepth(2);
  sprite.setScale(Math.max(.6,Math.min(2.5,ch*.008,cw*.018)));
  if(this.textures.exists(key)){
   const anim='front_idle_'+key;
   if(!this.anims.exists(anim))this.anims.create({key:anim,frames:this.anims.generateFrameNumbers(key,{start:0,end:validV3(this.textures.get(key))?3:7}),frameRate:4,repeat:-1});
   sprite.play(anim);
  }
  this.add.text(x,top+16,c.name,{font:'bold '+Math.min(23,cw*.13)+'px Arial',color:'#f3dfb9'}).setOrigin(.5,0).setDepth(3);
  this.add.text(x,top+ch*.70,c.role,{font:Math.min(14,cw*.075)+'px Arial',color:'#c6d2e1'}).setOrigin(.5).setDepth(3);
  const size=Math.min(32,cw*.19,ch*.15),gap=size+4;
  SUFFIXES.forEach((suffix,j)=>{
   const icon=c.key+'_'+suffix,px=x+(j-1.5)*gap,py=top+ch*.85;
   this.add.rectangle(px,py,size+2,size+2,0x0d1521).setStrokeStyle(1,c.color,.8).setDepth(3);
   if(this.textures.exists(icon))this.add.image(px,py,icon).setDisplaySize(size,size).setDepth(4);
  });
  const hit=this.add.zone(x,y,cw,ch).setDepth(8).setInteractive({useHandCursor:true});
  const card={c,g,x,y,cw,ch};
  hit.on('pointerup',()=>this.selectClass(c));
  hit.on('pointerover',()=>{if(this.selectedClass?.key!==c.key)this.drawCard(card,false,true);});
  hit.on('pointerout',()=>this.drawCard(card,this.selectedClass?.key===c.key));
  this.cards.push(card);this.drawCard(card,false);
 }
 drawCard(card,active,hover=false){
  const {g,x,y,cw,ch,c}=card,l=x-cw/2,t=y-ch/2;
  g.clear().fillStyle(active?0x263548:hover?0x202d3e:0x101b2b,.96).fillRoundedRect(l,t,cw,ch,10);
  g.lineStyle(active?3:1,active?0xf2cf8b:c.color,active?1:.68).strokeRoundedRect(l,t,cw,ch,10);
  g.fillStyle(c.color,active?.15:.07).fillEllipse(x,t+ch*.43,cw*.77,ch*.47);
  g.lineStyle(1,c.color,.6).lineBetween(l+10,t+ch*.76,l+cw-10,t+ch*.76);
 }
 selectClass(c){
  this.selectedClass=c;this.registry.set('draftClass',c.key);
  for(const card of this.cards)this.drawCard(card,card.c.key===c.key);
  const dm=DataManager.getInstance();
  const names=SUFFIXES.map(s=>dm.getSkill(c.key+'_'+s)?.name).filter(Boolean);
  this.details.setText(c.desc+(names.length?'  ·  '+names.join(' / '):''));
 }
 closeIdentityForm(){
  if(this.identityForm){this.identityForm.remove();this.identityForm=null;}
  if(this.input){this.input.enabled=true;if(this.input.keyboard)this.input.keyboard.enabled=true;}
 }
 startGame(){
  if(!this.selectedClass||this.starting||this.identityForm)return;
  if(SaveManager.list().length>=MAX_CHARACTERS){this.scene.start('CharacterRosterScene');return;}
  const shade=document.createElement('div');this.identityForm=shade;
  shade.style.cssText='position:fixed;inset:0;z-index:1000;background:#050a13cc;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
  const form=document.createElement('form');form.style.cssText='width:min(440px,100%);max-height:90dvh;overflow:auto;box-sizing:border-box;background:linear-gradient(#182b48,#0c1629);border:2px solid #c9a15a;border-radius:16px;padding:24px;color:#f7dfb5;font:16px Arial,sans-serif;box-shadow:0 0 0 4px #30271c,0 12px 50px #000a;';
  form.innerHTML='<h2 style="text-align:center;margin:0 0 18px;font-size:24px">캐릭터 생성</h2><div id="class-title" style="text-align:center;margin-bottom:16px"></div><label for="character-nickname">닉네임</label><input id="character-nickname" name="nickname" maxlength="12" autocomplete="off" placeholder="한글·영문·숫자 2~12자" required style="width:100%;box-sizing:border-box;margin:8px 0 18px;padding:12px;border:1px solid #ac915f;border-radius:6px;background:#080f1e;color:white;font-size:16px"><fieldset style="border:1px solid #796847;border-radius:8px;padding:12px;margin:0 0 12px"><legend>성별</legend><input type="hidden" name="gender" value="male"><div role="group" aria-label="성별 선택" style="display:flex;gap:12px"><button type="button" data-gender="male" aria-pressed="true" style="flex:1;padding:10px;border:1px solid #c7a76c;border-radius:6px;color:#f6dfb3;background:#255b91;font-size:16px">남성</button><button type="button" data-gender="female" aria-pressed="false" style="flex:1;padding:10px;border:1px solid #c7a76c;border-radius:6px;color:#f6dfb3;background:#152237;font-size:16px">여성</button></div></fieldset><p role="alert" style="min-height:18px;color:#ffb4a5;font-size:13px;margin:10px 0"></p><div style="display:flex;gap:10px"><button type="button" data-cancel style="flex:1;padding:12px;background:#16253d;color:#e8d2a8;border:1px solid #ae905d;border-radius:6px;font-size:16px">취소</button><button type="submit" style="flex:1;padding:12px;background:#20579b;color:#fff0c9;border:1px solid #e5bb6b;border-radius:6px;font-weight:bold;font-size:16px">캐릭터 생성</button></div>';
  form.querySelector('#class-title').textContent=this.selectedClass.name+' · '+(GameConfig.TEST_MODE?'Lv.30 테스트':'Lv.1');
  const preview=document.createElement('div');preview.style.cssText='display:flex;align-items:center;justify-content:center;gap:24px;margin:0 auto 14px;';
  const face=document.createElement('canvas');face.dataset.preview='portrait';face.width=96;face.height=96;face.style.cssText='width:108px;height:108px;border:1px solid #b99a61;border-radius:50%;background:#121c30;';
  const sprite=document.createElement('canvas');sprite.dataset.preview='sprite';sprite.width=96;sprite.height=80;sprite.style.cssText='width:144px;height:120px;image-rendering:pixelated;';
  preview.append(face,sprite);form.querySelector('#class-title').after(preview);
  const update=()=>{
    const gender=form.querySelector('input[name=gender]').value,cls=this.selectedClass.key;
    const fc=face.getContext('2d'),sc=sprite.getContext('2d');
    const portrait=this.textures.get(genderPortraitKey(cls,gender)).getSourceImage();
    const frame=this.textures.get(genderTextureKey(cls,gender)).get(0);
    fc.clearRect(0,0,96,96);fc.drawImage(portrait,0,0,96,96);
    sc.clearRect(0,0,96,80);sc.imageSmoothingEnabled=false;
    sc.drawImage(frame.source.image,frame.cutX,frame.cutY,frame.cutWidth,frame.cutHeight,0,0,96,80);
  };
  const genderInput=form.querySelector('input[name=gender]'),buttons=[...form.querySelectorAll('[data-gender]')];
  for(const button of buttons)button.addEventListener('click',()=>{
    genderInput.value=button.dataset.gender;
    for(const b of buttons){const active=b===button;b.setAttribute('aria-pressed',String(active));b.style.background=active?'#255b91':'#152237';}
    update();
  });
  update();
  shade.append(form);document.body.append(shade);
  this.input.enabled=false;this.input.keyboard.enabled=false;
  for(const type of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','keydown','keyup'])shade.addEventListener(type,e=>e.stopPropagation());
  form.querySelector('[data-cancel]').onclick=()=>this.closeIdentityForm();
  form.addEventListener('submit',e=>{e.preventDefault();const data=new FormData(form),error=this.submitCharacter(data.get('nickname'),data.get('gender'));if(error)form.querySelector('[role=alert]').textContent=error;});
  form.querySelector('input[name=nickname]').focus();
 }
 submitCharacter(nickname,gender){
  if(this.starting||!this.selectedClass)return '직업을 선택해주세요.';
  const entries=SaveManager.list();if(entries.length>=MAX_CHARACTERS)return '캐릭터 슬롯이 가득 찼습니다.';
  const error=validateIdentity(nickname,gender,entries);if(error)return error;
  this.starting=true;this.closeIdentityForm();
  const id=globalThis.crypto?.randomUUID?.()||('char-'+Date.now()+'-'+Math.random().toString(36).slice(2));
  this.registry.remove('resumeSave');
  this.registry.set('activeCharacterId',id);this.registry.set('characterSaveScope',SaveManager.scope());
  this.registry.set('characterIdentity',{nickname:normalizeNickname(nickname),gender});
  this.registry.set('selectedClass',this.selectedClass.key);this.registry.set('rosterSelection',id);
  this.scene.start('GameScene');return '';
 }
}
