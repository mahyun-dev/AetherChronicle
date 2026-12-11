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
  const bw=Math.min(205,(w-44)/3);
  frontButton(this,w/2-bw-6,h-35,bw,42,'뒤로',()=>this.scene.start('MainMenuScene'));
  frontButton(this,w/2,h-35,bw,42,'캐릭터 생성',()=>this.createCharacter(),entries.length<MAX_CHARACTERS);
  frontButton(this,w/2+bw+6,h-35,bw,42,'게임 시작',()=>this.enter(this.selectedId),!!this.selectedId,true);
 }
 createCharacter(){if(SaveManager.list().length<MAX_CHARACTERS){this.registry.remove('resumeSave');this.scene.start('CharacterSelectScene');}}
 enter(id){
  if(!id)return;const save=SaveManager.read(localStorage,id);if(!save)return;
  this.registry.set('activeCharacterId',id);this.registry.set('characterSaveScope',SaveManager.scope());
  this.registry.set('characterIdentity',{nickname:save.player.nickname,gender:save.player.gender});
  this.registry.set('resumeSave',save);this.registry.set('selectedClass',save.player.characterClass);this.scene.start('GameScene');
 }
}
