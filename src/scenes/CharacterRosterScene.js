import {genderPortraitKey,genderTextureKey} from '../config/GenderArt.js';
import Phaser from 'phaser';
import {SaveManager} from '../managers/SaveManager.js';
import {MAX_CHARACTERS} from '../managers/CharacterRoster.js';
import {GameConfig} from '../config/GameConfig.js';
import {makeFrontBackdrop,bindFrontResize,frontButton} from '../ui/FrontTheme.js';
const classNames={warrior:'전사',archer:'궁수',mage:'마법사',rogue:'도적',fusionist:'융합술사'};
export class CharacterRosterScene extends Phaser.Scene{
 constructor(){super({key:'CharacterRosterScene'});}
 create(){
  const {width:w,height:h}=this.cameras.main,entries=SaveManager.list(),cols=w<650?2:3,rows=Math.ceil(MAX_CHARACTERS/cols);
  makeFrontBackdrop(this,'art3_title',{hero:false});bindFrontResize(this);
  this.events.once('shutdown',()=>this.closeDeleteForm());
  this.entries=entries;this.selectedId=entries.find(e=>e.id===this.registry.get('rosterSelection'))?.id||entries[0]?.id||null;
  this.add.text(w/2,Math.max(23,h*.055),'캐릭터 선택',{font:'bold '+Math.min(32,w*.07)+'px Arial',color:'#f8dfab'}).setOrigin(.5);
  this.add.text(w/2,Math.max(46,h*.102),entries.length+' / '+MAX_CHARACTERS+'  ·  '+(GameConfig.TEST_MODE?'Lv.30 테스트 모드':'일반 모드'),{font:'14px Arial',color:'#c5d6e9'}).setOrigin(.5);
  const gap=10,top=Math.max(70,h*.15),cw=Math.min(280,(w-34-gap*(cols-1))/cols),ch=Math.max(32,Math.min(220,(h-top-78-gap*(rows-1))/rows));
  const left=w/2-(cols*cw+(cols-1)*gap)/2;
  for(let i=0;i<MAX_CHARACTERS;i++){
   const e=entries[i],x=left+cw/2+(i%cols)*(cw+gap),y=top+ch/2+Math.floor(i/cols)*(ch+gap),selected=e&&e.id===this.selectedId;
   this.add.image(x,y,'royal_inset').setDisplaySize(cw,ch).setAlpha(selected?1:.87);
   if(selected){const g=this.add.graphics();g.lineStyle(2,0x61d6ff,.95).strokeRoundedRect(x-cw/2+9,y-ch/2+9,cw-18,ch-18,8);g.lineStyle(1,0xf6d18c,.85).strokeRoundedRect(x-cw/2+6,y-ch/2+6,cw-12,ch-12,10);}
   if(e){
    const p=e.save.player,key=genderPortraitKey(p.characterClass,p.gender),size=Math.max(12,Math.min(cw*.44,ch*.49));
    this.add.image(x,y-ch*.15,'royal_hero_ring').setDisplaySize(size*1.10,size*1.21);
    this.add.image(x,y-ch*.15,this.textures.exists(key)?key:genderTextureKey(p.characterClass,p.gender),this.textures.exists(key)?undefined:0).setDisplaySize(size*.81,size*.81);
    const name=this.add.text(x,y+ch*.20,p.nickname||'모험가',{font:'bold '+Math.max(10,Math.min(20,cw*.075,ch*.13))+'px Arial',color:'#ffebbd',stroke:'#111827',strokeThickness:2}).setOrigin(.5);if(name.width>cw-24)name.setScale((cw-24)/name.width);
    this.add.text(x,y+ch*.34,'Lv.'+(p.level||1)+' '+(classNames[p.characterClass]||p.characterClass)+' · '+(p.gender==='female'?'여성':'남성'),{font:Math.max(9,Math.min(13,ch*.09))+'px Arial',color:'#d8e5f7'}).setOrigin(.5);
   }else this.add.text(x,y,'＋\n캐릭터 생성',{font:'bold '+Math.max(12,Math.min(20,ch*.16))+'px Arial',color:'#e3c68c',align:'center'}).setOrigin(.5);
   this.add.zone(x,y,cw,ch).setInteractive({useHandCursor:true}).on('pointerup',()=>{if(e){this.registry.set('rosterSelection',e.id);this.scene.restart();}else this.createCharacter();});
  }
  const bw=Math.min(205,(w-48)/4),step=bw+6,bh=w<480?34:42;
  frontButton(this,w/2-step*1.5,h-35,bw,bh,'뒤로',()=>this.scene.start('MainMenuScene'));
  frontButton(this,w/2-step*.5,h-35,bw,bh,w<480?'생성':'캐릭터 생성',()=>this.createCharacter(),entries.length<MAX_CHARACTERS);
  const remove=frontButton(this,w/2+step*.5,h-35,bw,bh,w<480?'삭제':'캐릭터 삭제',()=>this.openDeleteForm(),!!this.selectedId);
  if(this.selectedId)remove.text.setColor('#ff9e9e');
  frontButton(this,w/2+step*1.5,h-35,bw,bh,w<480?'시작':'게임 시작',()=>this.enter(this.selectedId),!!this.selectedId,true);
 }
 closeDeleteForm(){
  if(this.identityForm){this.identityForm.remove();this.identityForm=null;}
  if(this.input){this.input.enabled=true;if(this.input.keyboard)this.input.keyboard.enabled=true;}
 }
 openDeleteForm(){
  if(this.identityForm||!this.selectedId)return;
  const id=this.selectedId,entry=SaveManager.list().find(e=>e.id===id);
  if(!entry)return;
  const nickname=entry.save.player.nickname||'모험가';
  const shade=document.createElement('div');this.identityForm=shade;
  shade.style.cssText='position:fixed;inset:0;z-index:1000;background:#040810d9;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box';
  const form=document.createElement('form');
  form.setAttribute('role','dialog');form.setAttribute('aria-modal','true');form.setAttribute('aria-labelledby','delete-title');
  form.style.cssText='width:min(420px,100%);max-height:90dvh;overflow:auto;box-sizing:border-box;background:linear-gradient(#192840,#0c1525);border:2px solid #b89a64;border-radius:12px;padding:24px;color:#f5dfb9;font:16px Arial,sans-serif;box-shadow:0 12px 48px #000b';
  form.innerHTML='<h2 id="delete-title" style="margin:0 0 16px;text-align:center;color:#ffb0a5">캐릭터 삭제</h2><p data-character style="font-weight:bold;text-align:center"></p><p style="color:#e5c5bf;line-height:1.55;font-size:14px">캐릭터의 장비, 아이템, 골드 및 진행 기록이 삭제됩니다. 삭제 후 복구할 수 없습니다.</p><label for="delete-nickname" style="font-size:14px">삭제할 캐릭터의 닉네임을 입력하세요.</label><input id="delete-nickname" autocomplete="off" required maxlength="40" style="width:100%;box-sizing:border-box;margin:10px 0;padding:12px;background:#080f1e;color:white;border:1px solid #ad9165;border-radius:6px;font-size:16px"><p role="alert" style="min-height:18px;color:#ffb4a5;font-size:13px;margin:4px 0 12px"></p><div style="display:flex;gap:10px"><button data-cancel type="button" style="flex:1;padding:12px;background:#17283f;color:#f6dfb9;border:1px solid #b49a6d;border-radius:6px;font-size:15px">취소</button><button data-delete type="submit" disabled style="flex:1;padding:12px;background:#713537;color:white;border:1px solid #bb7370;border-radius:6px;font-size:15px;opacity:.45">영구 삭제</button></div>';
  form.querySelector('[data-character]').textContent='Lv.'+(entry.save.player.level||1)+'  '+nickname;
  const input=form.querySelector('#delete-nickname'),button=form.querySelector('[data-delete]');
  input.addEventListener('input',()=>{button.disabled=input.value.trim().normalize('NFC')!==nickname.trim().normalize('NFC');button.style.opacity=button.disabled?'.45':'1';});
  form.querySelector('[data-cancel]').onclick=()=>this.closeDeleteForm();
  shade.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();this.closeDeleteForm();}});
  for(const type of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','keydown','keyup'])shade.addEventListener(type,e=>e.stopPropagation());
  form.addEventListener('submit',e=>{
    e.preventDefault();if(button.disabled)return;
    const result=SaveManager.delete(id,input.value);
    if(!result.ok){form.querySelector('[role=alert]').textContent=result.error;return;}
    if(this.registry.get('activeCharacterId')===id){
      for(const key of ['activeCharacterId','resumeSave','characterIdentity','selectedClass','characterSaveScope'])this.registry.remove(key);
    }
    if(result.activeId)this.registry.set('rosterSelection',result.activeId);else this.registry.remove('rosterSelection');
    this.closeDeleteForm();this.scene.restart();
  });
  shade.append(form);document.body.append(shade);this.input.enabled=false;if(this.input.keyboard)this.input.keyboard.enabled=false;input.focus();
 }
 createCharacter(){if(SaveManager.list().length<MAX_CHARACTERS){this.registry.remove('resumeSave');this.scene.start('CharacterSelectScene');}}
 enter(id){
  if(!id)return;const save=SaveManager.read(localStorage,id);if(!save)return;
  this.registry.set('activeCharacterId',id);this.registry.set('characterSaveScope',SaveManager.scope());
  this.registry.set('characterIdentity',{nickname:save.player.nickname,gender:save.player.gender});
  this.registry.set('resumeSave',save);this.registry.set('selectedClass',save.player.characterClass);this.scene.start('GameScene');
 }
}
