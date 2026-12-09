import Phaser from 'phaser';
import {SaveManager} from '../managers/SaveManager.js';
import {GameConfig} from '../config/GameConfig.js';
import {DEFAULT_PREFS,readPreferences,writePreferences,normalizePreferences,applyPreferences} from '../config/GamePreferences.js';
import {MENU_WIDTH,MENU_HEIGHT,MENU_TABS,menuLayout} from '../ui/PauseMenuLayout.js';

export class PauseMenuScene extends Phaser.Scene{
 constructor(){super({key:'PauseMenuScene'});}
 create(){
  this.gameScene=this.scene.get('GameScene');
  this.leaving=false;this.closed=false;this.page='settings';
  this.prefs=readPreferences();
  this.wasGameActive=this.scene.isActive('GameScene');this.wasUIActive=this.scene.isActive('UIScene');
  this.gameScene.player?.body?.setVelocity(0,0);
  this.gameScene.input.keyboard?.resetKeys();
  if(this.wasGameActive)this.scene.pause('GameScene');
  if(this.wasUIActive)this.scene.pause('UIScene');
  this.shade=this.add.rectangle(0,0,1,1,0x070a12,.73).setOrigin(0).setInteractive();
  this.shade.on('pointerdown',(_p,_x,_y,e)=>e.stopPropagation());
  this.root=this.add.container(0,0);
  const hasArt=this.textures.exists('pause_menu');
  if(hasArt)this.root.add(this.add.image(0,0,'pause_menu').setOrigin(0).setDisplaySize(MENU_WIDTH,MENU_HEIGHT));
  else{
   this.root.add(this.add.rectangle(560,420,1100,800,0x151b30,.98).setStrokeStyle(4,0xd7b67d));
   this.root.add(this.add.rectangle(715,460,680,530,0x101629,.97).setStrokeStyle(2,0xd7b67d));
   this.text(this.root,560,110,'게임 메뉴',44,'#f4dfaf');
  }
  this.activeMarker=this.add.graphics();
  this.root.add(this.activeMarker);
  const labels={settings:'설정',save:'저장',load:'불러오기',quit:'게임 종료'};
  for(const tab of MENU_TABS){
   if(!hasArt)this.button(this.root,tab.x,tab.y,tab.w,tab.h,labels[tab.id],()=>this.select(tab.id));
   else{
    const hit=this.add.zone(tab.x,tab.y,tab.w,tab.h).setInteractive({useHandCursor:true});
    const hover=this.add.rectangle(tab.x,tab.y,tab.w,tab.h,0xffdc99,.09).setVisible(false);
    this.root.add([hover,hit]);
    hit.on('pointerover',()=>hover.setVisible(true));hit.on('pointerout',()=>hover.setVisible(false));
    hit.on('pointerup',(_p,_x,_y,e)=>{e.stopPropagation();this.select(tab.id);});
   }
  }
  // Marker is drawn above every tab, but is never interactive.
  this.root.bringToTop(this.activeMarker);
  this.content=this.add.container(0,0);this.root.add(this.content);
  this.button(this.root,1052,112,65,54,'×',()=>this.close(),34);
  this.resize();this.draw();
  this.scale.on('resize',this.resize,this);
  this.input.keyboard.on('keydown-ESC',this.onEscape,this);
  this.events.once('shutdown',()=>{
   this.scale.off('resize',this.resize,this);
   this.input.keyboard.off('keydown-ESC',this.onEscape,this);
   if(!this.leaving&&!this.closed)this.resumeWorld();
  });
 }
 onEscape(e){if(!e.repeat)this.close();}
 resize(){
  const {width,height}=this.scale.gameSize,l=menuLayout(width,height);
  this.shade.setSize(width,height).setDisplaySize(width,height);
  this.root.setPosition(l.x,l.y).setScale(l.scale);
 }
 text(parent,x,y,label,size=27,color='#f5e7cf',origin=.5){
  const t=this.add.text(x,y,label,{font:'bold '+size+'px Arial, sans-serif',color,align:'center',stroke:'#0b1020',strokeThickness:2}).setOrigin(origin,.5);parent.add(t);return t;
 }
 button(parent,x,y,w,h,label,callback,font=26,enabled=true){
  const bg=this.textures.exists('pause_control')?this.add.image(x,y,'pause_control').setDisplaySize(w,h):this.add.rectangle(x,y,w,h,0x28334a).setStrokeStyle(2,0xd3b580);
  parent.add(bg);this.text(parent,x,y,label,font,enabled?'#f4dfb7':'#888e99');
  if(!enabled){bg.setAlpha(.45);return;}
  const hit=this.add.zone(x,y,w,h).setInteractive({useHandCursor:true});parent.add(hit);
  hit.on('pointerover',()=>bg.setAlpha(.78));hit.on('pointerout',()=>bg.setAlpha(1));
  hit.on('pointerup',(_p,_x,_y,e)=>{e.stopPropagation();callback();});
 }
 line(y){const g=this.add.graphics();g.lineStyle(1,0xc4a16a,.28).lineBetween(422,y,1009,y);this.content.add(g);}
 heading(title,sub){this.text(this.content,715,243,title,35,'#ffe5b0');this.text(this.content,715,285,sub,19,'#c6cee1');this.line(307);}
 select(id){if(this.closed||this.leaving)return;this.page=id;this.notice='';if(id==='save')this.saveNow();else this.draw();}
 draw(){
  this.content.removeAll(true);
  const tab=MENU_TABS.find(t=>t.id===this.page);
  this.drawActiveTab(tab);
  if(this.page==='settings')this.drawSettings();
  else if(this.page==='save')this.drawSave();
  else if(this.page==='load')this.drawLoad();
  else this.drawQuit();
 }
 drawActiveTab(tab){
  const g=this.activeMarker;g.clear();
  if(!tab)return;
  g.setPosition(tab.x,tab.y);
  // Trace the beveled silhouette without tinting the baked text or icon.
  const w=tab.w/2,h=tab.h/2+3,k=14;
  for(const [width,color,alpha] of [[11,0xffae42,.12],[6,0xffbe59,.30],[2.5,0xffe4a4,1]]){
   g.lineStyle(width,color,alpha);
   g.beginPath().moveTo(-w+k,-h).lineTo(w-k,-h).lineTo(w,-h+k)
    .lineTo(w,h-k).lineTo(w-k,h).lineTo(-w+k,h)
    .lineTo(-w,h-k).lineTo(-w,-h+k).closePath().strokePath();
  }
 }
 updatePreference(patch){
  this.prefs=normalizePreferences({...this.prefs,...patch});
  applyPreferences(this.gameScene,this.prefs);
  this.gameScene.preferences=this.prefs;
  this.notice=writePreferences(this.prefs)?'설정이 자동 저장되었습니다.':'설정 적용 완료 · 저장 공간을 확인하세요.';
  this.draw();
 }
 drawSettings(){
  this.heading('환경 설정','화면 및 전투 표시 옵션');
  const row=(y,label)=>{this.text(this.content,424,y,label,26,'#e8d6b6',0);this.line(y+37);};
  row(351,'전체 음량');this.button(this.content,817,351,68,54,'−',()=>this.updatePreference({volume:this.prefs.volume-.1}),30);
  this.text(this.content,900,351,Math.round(this.prefs.volume*100)+'%',26);
  this.button(this.content,983,351,68,54,'+',()=>this.updatePreference({volume:this.prefs.volume+.1}),30);
  row(428,'음소거');this.button(this.content,900,428,210,54,this.prefs.muted?'켜짐':'꺼짐',()=>this.updatePreference({muted:!this.prefs.muted}));
  row(505,'카메라 확대');this.button(this.content,817,505,68,54,'−',()=>this.updatePreference({zoom:Math.max(1,this.prefs.zoom-.25)}),30);
  this.text(this.content,900,505,Math.round(this.prefs.zoom*100)+'%',26);
  this.button(this.content,983,505,68,54,'+',()=>this.updatePreference({zoom:Math.min(1.5,this.prefs.zoom+.25)}),30);
  row(582,'피해량 표시');this.button(this.content,900,582,210,54,this.prefs.damageText?'켜짐':'꺼짐',()=>this.updatePreference({damageText:!this.prefs.damageText}));
  this.button(this.content,715,655,240,55,'기본값 복원',()=>this.updatePreference(DEFAULT_PREFS));
  this.text(this.content,715,700,this.notice||'설정은 자동으로 저장됩니다.',19,'#bdc9df');
 }
 saveNow(){this.notice=this.gameScene.saveGame(true)?'저장 완료':'저장 실패 · 캐릭터 상태 또는 저장 공간을 확인하세요.';this.draw();}
 saveDetails(save){return save?'Lv. '+(save.player.level||1)+' · '+(save.currentMap==='town'?'마을':'필드')+' · '+(GameConfig.TEST_MODE?'테스트 모드':'일반 모드'):'저장된 기록 없음';}
 drawSave(){this.heading('게임 저장','현재 진행 상황을 저장합니다.');this.text(this.content,715,400,this.notice||'저장 준비 완료',29,'#f3dca8');this.text(this.content,715,465,this.saveDetails(SaveManager.read()),23);this.button(this.content,715,575,270,65,'다시 저장',()=>this.saveNow());}
 drawLoad(){
  const save=SaveManager.read();this.heading('게임 불러오기','현재 저장되지 않은 진행 상황은 사라집니다.');
  this.text(this.content,715,403,this.saveDetails(save),26);
  this.text(this.content,715,459,save?'마지막 저장부터 다시 시작할까요?':'불러올 수 있는 저장 기록이 없습니다.',22,'#c6cee1');
  this.button(this.content,575,585,230,64,'취소',()=>this.select('settings'));
  this.button(this.content,855,585,230,64,'불러오기',()=>{const latest=SaveManager.read();if(latest)this.leave(latest);else this.draw();},25,!!save);
 }
 drawQuit(){
  this.heading('게임 종료','메인 메뉴로 돌아갑니다.');
  this.text(this.content,715,398,this.notice||'현재 게임을 저장하고 종료할까요?',25,'#f1ddba');
  this.button(this.content,575,570,220,64,'취소',()=>this.select('settings'));
  this.button(this.content,855,570,240,64,this.notice?'저장 없이 종료':'저장 후 종료',()=>{
   if(this.notice||this.gameScene.player?.isDead||this.gameScene.saveGame(true))this.leave();
   else{this.notice='저장에 실패했습니다. 저장 없이 종료할까요?';this.draw();}
  });
 }
 resumeWorld(){
  this.gameScene?.input.keyboard?.resetKeys();
  if(this.wasGameActive)this.scene.resume('GameScene');
  if(this.wasUIActive)this.scene.resume('UIScene');
 }
 close(){if(this.closed||this.leaving)return;this.closed=true;this.resumeWorld();this.scene.stop();}
 leave(save=null){
  if(this.leaving||this.closed)return;this.leaving=true;
  this.scene.stop('UIScene');this.scene.stop('GameScene');
  if(save){this.registry.set('resumeSave',save);this.registry.set('selectedClass',save.player.characterClass);this.scene.start('GameScene');this.scene.launch('UIScene');}
  else{this.registry.remove('resumeSave');this.scene.start('MainMenuScene');}
 }
}
