import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig.js';
import { SaveManager } from '../managers/SaveManager.js';
import {makeFrontBackdrop,frontButton,frontPanel,bindFrontResize,fullFrontArt} from '../ui/FrontTheme.js';

/**
 * MainMenuScene - 메인 메뉴 씬
 * 새 게임, 이어하기, 설정 등
 */
export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
  }

  create(){
    const {width:w,height:h}=this.cameras.main;
    const art=fullFrontArt(this,'art4_title');
    if(!art)makeFrontBackdrop(this,'art3_title');
    bindFrontResize(this);
    const save=SaveManager.read(),center=w/2;
    const bw=art?art.width*.315:Math.min(360,w*.78);
    const step=art?art.height*.075:Math.max(32,Math.min(58,h*.085));
    const bh=art?step*.78:Math.min(46,step-6);
    const top=art?art.y+art.height*.514:h*.56;
    if(!art)frontPanel(this,center,top+step*1.25,bw+Math.min(64,w*.10),step*3.75);
    frontButton(this,center,top,bw,bh,'새 게임',()=>this.startNewGame(),true,true);
    frontButton(this,center,top+step,bw,bh,'이어하기',()=>this.continueGame(),!!save);
    frontButton(this,center,top+step*2,bw,bh,GameConfig.TEST_MODE?'Lv.30 테스트 모드 · 전환':'일반 모드 · 전환',()=>{GameConfig.TEST_MODE=!GameConfig.TEST_MODE;this.scene.restart();});
    const label=save?'저장 기록 · Lv.'+(save.player.level||1)+' · '+(save.currentMap==='town'?'마을':'필드'):'저장된 기록 없음';
    this.add.text(center,top+step*2.86,label,{font:'13px Arial',color:'#d2c6ae'}).setOrigin(.5);
    const error=this.registry.get('entryError');
    if(error)this.add.text(center,Math.max(26,h*.08),'게임 진입 오류: '+error,{font:'14px Arial',color:'#ffb9a8',backgroundColor:'#281a20',padding:{x:8,y:5},wordWrap:{width:w*.88}}).setOrigin(.5).setDepth(100);
    const report=this.registry.get('artReport')||{};
    this.add.text(center,h-24,`v${GameConfig.VERSION} · ${typeof __BUILD_SHA__==='string'?__BUILD_SHA__:'local'} · CLASS ${report.classes||0}/4 · MOB ${report.monsters||0}/7 · VFX ${report.vfx||0}/16 · NEW ICON ${report.newIcons||0}/16`,{font:Math.max(9,Math.min(12,w/58))+'px Arial',color:'#b2becf'}).setOrigin(.5);
  }

  startNewGame() {
    if (SaveManager.read() && !window.confirm('새 게임을 시작하면 다음 저장 시 기존 진행 상황이 교체됩니다. 계속할까요?')) return;
    this.registry.remove('resumeSave');
    console.log('[MainMenuScene] 새 게임 시작');
    
    // 캐릭터 선택 씬으로 이동
    this.scene.start('CharacterSelectScene');
  }

  continueGame() {
    const save = SaveManager.read();
    if (!save) {
      const msg = this.add.text(this.cameras.main.width / 2, this.cameras.main.height - 55,
        '저장된 게임이 없습니다.', {font: '18px Arial', color: '#FFD700'}).setOrigin(0.5);
      this.time.delayedCall(2000, () => msg.destroy());
      return;
    }
    this.registry.set('resumeSave', save);
    this.registry.set('selectedClass', save.player.characterClass);
    this.scene.start('GameScene');
  }
}
