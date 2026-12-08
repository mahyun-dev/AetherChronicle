import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig.js';
import { SaveManager } from '../managers/SaveManager.js';
import {makeFrontBackdrop,frontButton} from '../ui/FrontTheme.js';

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
    makeFrontBackdrop(this,'art3_title');
    const save=SaveManager.read(),center=w/2,bw=Math.min(360,w*.72),top=h*.50,step=Math.min(62,h*.09);
    frontButton(this,center,top,bw,48,'새 게임',()=>this.startNewGame(),true,true);
    frontButton(this,center,top+step,bw,48,'이어하기',()=>this.continueGame(),!!save);
    frontButton(this,center,top+step*2,bw,48,GameConfig.TEST_MODE?'Lv.30 테스트 모드 · 전환':'일반 모드 · 전환',()=>{GameConfig.TEST_MODE=!GameConfig.TEST_MODE;this.scene.restart();});
    const label=save?'저장 기록 · Lv.'+(save.player.level||1)+' · '+(save.currentMap==='town'?'마을':'필드'):'저장된 기록 없음';
    this.add.text(center,top+step*3-5,label,{font:'15px Arial',color:'#cfbfa1'}).setOrigin(.5);
    const report=this.registry.get('artReport')||{};
    this.add.text(center,h-40,`v${GameConfig.VERSION} · ${typeof __BUILD_SHA__==='string'?__BUILD_SHA__:'local'} · VFX ${report.vfx||0}/16 · ICON ${report.icons||0}/16`,{font:'13px Arial',color:'#b2becf'}).setOrigin(.5);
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
    this.scene.launch('UIScene');
  }
}
