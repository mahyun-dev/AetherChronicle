import Phaser from 'phaser';
import {panelSkin,panelDrag,skinRect,closeSkin,part} from './ChronicleTheme.js';
import {frameTitleY} from './ChronicleLayout.js';

/**
 * StatsUI - 플레이어 스탯 창 UI
 */
export class StatsUI {
  constructor(scene, player, x, y) {
    this.scene = scene;
    this.player = player;

    // 화면 사이즈에 맞춰 동적 설정
    const screenWidth = scene.cameras.main.width;
    const screenHeight = scene.cameras.main.height;

    this.x = x || screenWidth * 0.7;
    this.y = y || screenHeight * 0.1;

    // 화면 크기의 20~25% 범위로 동적 조정
    this.width=760;
    this.height=640;

    // UI 컨테이너
    this.container = scene.add.container(this.x, this.y);
    this.container.setDepth(1000);
    this.container.setVisible(false);

    this.createUI();
    this.setupEvents();
  }

  /**
   * UI 생성
   */
  createUI() {
    // 배경
    const bg=panelSkin(this.scene,this.container,0,0,this.width,this.height,0,true,'equipment_frame');
    bg.setInteractive({useHandCursor:true});
    this.setupMenuDrag(bg);

    // 제목
    const fontSize = Math.max(16, Math.min(22, this.width / 15));
    const title = this.scene.add.text(this.width / 2, frameTitleY(0,this.height,'equipment_frame'), '캐릭터 스탯', {
      font: `bold ${fontSize}px Arial`,
      fill: '#efd5a0'
    });
    title.setOrigin(0.5);
    this.container.add(title);

    // 닫기 버튼
    const closeBtn=closeSkin(this.scene,this.container,this.width-37,66,40);
    closeBtn.setInteractive({useHandCursor:true});
    closeBtn.on('pointerover',()=>closeBtn.setTint(0xffdfaa));
    closeBtn.on('pointerout',()=>closeBtn.clearTint());
    closeBtn.on('pointerup',()=>this.hide());


    part(this.scene,this.container,'inset',this.width/4,375,this.width/2-44,444);
    part(this.scene,this.container,'inset',this.width*3/4,375,this.width/2-44,444);
    part(this.scene,this.container,'stats_emblem',84,119,46,46);
    this.profileText=this.scene.add.text(125,119,'',{font:'bold 19px Arial',color:'#ffe3a5'}).setOrigin(0,.5);this.container.add(this.profileText);
    // 스탯 표시 영역
    this.createStatsDisplay();
  }

  /**
   * 스탯 표시 생성
   */
  createStatsDisplay() {
    const startY=174;
    const lineHeight=23;
    const leftX=42;
    const rightX=this.width/2+42;
    this.container.add(this.scene.add.text(this.width/4,171,'기본 능력치',{font:'bold 19px Arial',color:'#ffe3a5'}).setOrigin(.5));

    // 기본 스탯
    const basicStats = [
      { label: '레벨', key: 'level' },
      { label: '경험치', key: 'exp' },
      { label: 'HP', key: 'hp', maxKey: 'maxHp' },
      { label: 'MP', key: 'mp', maxKey: 'maxMp' },
      { label: '공격력', key: 'attack' },
      { label: '방어력', key: 'defense' },
      { label: '이동속도', key: 'speed' },
      { label: '치명타 확률', key: 'critRate', suffix: '%' },
      { label: '치명타 피해', key: 'critDamage', suffix: '%' },
      { label: '회피율', key: 'evasion', suffix: '%' }
    ];

    // 확장 스탯
    const extendedStats = [
      { label: 'STR', key: 'str' },
      { label: 'DEX', key: 'dex' },
      { label: 'INT', key: 'int' },
      { label: 'VIT', key: 'vit' },
      { label: '공격속도', key: 'attackSpeed' },
      { label: '이동속도 보너스', key: 'moveSpeed' }
    ];

    // 스탯 포인트
    const statPointY = startY + 23;
    this.statPointText = this.scene.add.text(leftX, statPointY, '⭐ 스탯 포인트: 0', {
      font: '16px Arial',
      fill: '#f7d892'
    });
    this.container.add(this.statPointText);

    // 기본 스탯
    let y = statPointY + lineHeight;
    // 기본 스탯 간격 추가
    y += 10;
    basicStats.forEach(stat => {
      const text = this.scene.add.text(leftX, y, `${stat.label}: 0`, {
        font: '17px Arial',
        fill: '#FFFFFF'
      });
      this.container.add(text);
      stat.text = text;
      y += lineHeight;
    });

    // 확장 스탯 간격 추가
    y += 10;

    // 확장 스탯 (STR, DEX, INT, VIT)
    const extendedKeys = ['str', 'dex', 'int', 'vit'];
    extendedKeys.forEach(key => {
      const stat = extendedStats.find(s => s.key === key);
      if (stat) {
        const text = this.scene.add.text(leftX, y, `${stat.label}: 0`, {
          font: '17px Arial',
          fill: '#FFFFFF'
        });
        this.container.add(text);
        stat.text = text;
        
        // 증가 버튼
        const plus=skinRect(this.scene,this.container,leftX+264,y+10,32,24,'button');this.container.add(plus);plus.setInteractive({useHandCursor:true}).on('pointerup',()=>this.increaseStat(stat.key));
        const button = this.scene.add.text(leftX+264,y+10,'+', {
          font: 'bold 14px Arial',
          fill: '#00FF00'
        });
        button.setOrigin(.5);
        // The button image owns the hit area.
        button.on('pointerover', () => button.setColor('#FFFF00'));
        button.on('pointerout', () => button.setColor('#00FF00'));
        this.container.add(button);
        stat.button = button;
        
        y += lineHeight;
      }
    });

    // 구분선
    part(this.scene,this.container,'divider',this.width/2,146,this.width-90,9);
    const separatorY = 375;
    const separator = this.scene.add.rectangle(this.width / 2, separatorY, 2, 420, 0x586681);
    this.container.add(separator);

    // 장비 보너스 제목
    const bonusTitleY = 160;
    const bonusTitle = this.scene.add.text(this.width*3/4, bonusTitleY, '장비 보너스', {
      font: 'bold 16px Arial',
      fill: '#efd5a0'
    });
    bonusTitle.setOrigin(.5,0);this.container.add(bonusTitle);

    // 장비 보너스 스탯
    let bonusY=196;
    [...basicStats, ...extendedStats].forEach(stat => {
      const text = this.scene.add.text(rightX, bonusY, `${stat.label}: 0`, {
        font: '16px Arial',
        fill: '#91eab0'
      });
      this.container.add(text);
      stat.bonusText = text;
      bonusY += lineHeight;
    });

    this.basicStats = basicStats;
    this.extendedStats = extendedStats;

    // 초기 업데이트
    this.updateStats();
  }

  /**
   * 스탯 증가
   */
  increaseStat(statKey) {
    if (this.player.spendStatPoint(statKey, 1)) {
      this.updateStats();
    }
  }

  /**
   * 스탯 업데이트
   */
  updateStats() {
    if (!this.player) return;

    // 스탯 포인트
    this.statPointText.setText(`스탯 포인트: ${this.player.statPoints || 0}`);
    this.profileText.setText('Lv. '+this.player.level+'  '+this.player.getClassName()+'   ·   EXP '+this.player.exp.toLocaleString()+' / '+this.player.getRequiredExp().toLocaleString());

    // 기본 스탯
    this.basicStats.forEach(stat => {
      let value = stat.key==='level'?this.player.level:stat.key==='exp'?this.player.exp:(this.player.stats[stat.key]||0);
      if (stat.maxKey) {
        const maxValue = this.player.stats[stat.maxKey] || 0;
        value = `${value} / ${maxValue}`;
      } else if (stat.suffix) {
        value = `${value}${stat.suffix}`;
      }
      stat.text.setText(`${stat.label}: ${value}`);
    });

    // 확장 스탯 (STR, DEX, INT, VIT)
    this.extendedStats.forEach(stat => {
      if (stat.text) {
        const value = this.player.stats[stat.key] || 0;
        stat.text.setText(`${stat.label}: ${value}`);
      }
    });

    // 장비 보너스
    const bonus = this.player.equipment ? this.player.equipment.getTotalStatBonus() : {};

    [...this.basicStats, ...this.extendedStats].forEach(stat => {
      let value = bonus[stat.key] || 0;
      if (value > 0) {
        if (stat.suffix) {
          value = `+${value}${stat.suffix}`;
        } else {
          value = `+${value}`;
        }
        stat.bonusText.setText(`${stat.label}: ${value}`);
        stat.bonusText.setColor('#91eab0');
      } else {
        stat.bonusText.setText(`${stat.label}: 0`);
        stat.bonusText.setColor('#a1afc9');
      }
    });
  }

  /**
   * 이벤트 설정
   */
  setupEvents() {
    // 스탯 변경 이벤트
    this.statEmitter=this.player.scene.events;
    this.statListener=()=>{if(this.container?.scene)this.updateStats();};
    this.statEmitter.on('player:hp_changed',this.statListener);
    this.statEmitter.on('player:mp_changed',this.statListener);
    this.statEmitter.on('player:level_up',this.statListener);
    this.statEmitter.on('player:gold_changed',this.statListener);
    this.statEmitter.on('equipment:changed',this.statListener);
    this.statEmitter.on('player:stats_changed',this.statListener);
  }

  /**
   * 표시
   */
  show() {
    this.container.setVisible(true);
    this.updateStats();
  }

  /**
   * 숨김
   */
  hide() {
    this.container.setVisible(false);
  }

  /**
   * 토글
   */
  toggle() {
    if (this.container.visible) {
      this.hide();
    } else {
      this.show();
    }
  }

  /**
   * 표시 여부
   */
  isVisible() {
    return this.container.visible;
  }

  /**
   * 파괴
   */
  destroy() {
    // 이벤트 리스너 제거
    this.statEmitter?.off('player:hp_changed',this.statListener);
    this.statEmitter?.off('player:mp_changed',this.statListener);
    this.statEmitter?.off('player:level_up',this.statListener);
    this.statEmitter?.off('player:gold_changed',this.statListener);
    this.statEmitter?.off('equipment:changed',this.statListener);
    this.statEmitter?.off('player:stats_changed',this.statListener);

    if (this.container) {
      this.container.destroy();
      this.container = null;
    }
  }

  /**
   * 메뉴 드래그 기능 설정
   */
  setupMenuDrag(menuBg){panelDrag(this,menuBg);}
}
