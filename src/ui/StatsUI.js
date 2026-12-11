import Phaser from 'phaser';
import {panelSkin,panelDrag,skinRect,closeSkin,part} from './ChronicleTheme.js';
import {portraitArt} from './PortraitArt.js';
import {frameTitleY,safeRatio} from './ChronicleLayout.js';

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

    this.x=Math.max(8,(screenWidth-1040)/2);
    this.y=Math.max(8,(screenHeight-650)/2);

    // 화면 크기의 20~25% 범위로 동적 조정
    this.width=1040;
    this.height=650;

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


    part(this.scene,this.container,'inset',520,151,930,110);
    this.hero=portraitArt(this.scene,this.container,124,153,100,this.player);
    part(this.scene,this.container,'stats_emblem',206,128,32,32);
    this.profileText=this.scene.add.text(235,124,'',{font:'bold 22px Arial',color:'#ffe3a5'}).setOrigin(0,.5);this.container.add(this.profileText);
    part(this.scene,this.container,'bar_track',625,173,650,24);
    this.profileBar=this.scene.add.image(305,164,'royal_bar_exp').setOrigin(0).setDisplaySize(640,18);
    this.profileBar.baseScaleX=this.profileBar.scaleX;this.container.add(this.profileBar);
    this.expLabel=this.scene.add.text(625,173,'',{font:'bold 15px Arial',color:'#fff',stroke:'#080d19',strokeThickness:3}).setOrigin(.5);this.container.add(this.expLabel);
    this.statPointText=this.scene.add.text(950,124,'',{font:'bold 18px Arial',color:'#fbe1a1'}).setOrigin(1,.5);this.container.add(this.statPointText);
    this.rows=[];
    const groups=[
      ['기본 능력치',[['레벨','level'],['경험치','exp'],['HP','hp','maxHp'],['MP','mp','maxMp'],['STR','str',null,true],['DEX','dex',null,true],['INT','int',null,true],['VIT','vit',null,true]]],
      ['전투 능력치',[['공격력','attack'],['방어력','defense'],['이동속도','speed'],['치명타 확률','critRate','%'],['치명타 피해','critDamage','%'],['회피율','evasion','%'],['공격속도','attackSpeed'],['이동속도 보너스','moveSpeed']]],
      ['장비 보너스',[['최대 HP','maxHp'],['최대 MP','maxMp'],['공격력','attack'],['방어력','defense'],['STR','str'],['DEX','dex'],['INT','int'],['VIT','vit'],['이동속도','moveSpeed']]]
    ];
    for(const [i,[heading,rows]] of groups.entries()){
      const cx=210+i*310,left=cx-144,right=cx+144;
      part(this.scene,this.container,'inset',cx,416,300,362);
      part(this.scene,this.container,i===0?'sapphire_button':'dark_button',cx,248,292,42);
      this.container.add(this.scene.add.text(cx,248,heading,{font:'bold 21px Arial',color:'#ffe3a5'}).setOrigin(.5));
      for(const [j,[label,key,extra,spend]] of rows.entries()){
        const y=286+j*35;
        this.container.add(this.scene.add.rectangle(cx,y+18,270,1,0x56719a,.45));
        this.container.add(this.scene.add.text(left+11,y,label,{font:'18px Arial',color:'#e9edf8'}).setOrigin(0,.5));
        const value=this.scene.add.text(right-(spend?49:11),y,'—',{font:'bold 18px Arial',color:'#fff'}).setOrigin(1,.5);this.container.add(value);
        this.rows.push({key,extra,bonus:i===2,value});
        if(spend){
          const plus=skinRect(this.scene,this.container,right-23,y,34,27,'dark_button');this.container.add(plus);
          plus.setInteractive({useHandCursor:true}).on('pointerup',()=>this.increaseStat(key));
          this.container.add(this.scene.add.text(right-23,y,'+',{font:'bold 20px Arial',color:'#92ffa5'}).setOrigin(.5));
        }
      }
    }
    this.updateStats();
  }

  increaseStat(key){if(this.player.spendStatPoint(key,1))this.updateStats();}

  updateStats(){
    const p=this.player;if(!p)return;
    const max=p.getRequiredExp(),ratio=safeRatio(p.exp,max);
    this.profileText.setText('Lv. '+p.level+'  '+(p.nickname||'모험가')+' · '+p.getClassName()+' · '+(p.gender==='female'?'여성':'남성')).setFontSize(19);
    this.statPointText.setText('스탯 포인트  '+(p.statPoints||0));
    this.expLabel.setText('EXP  '+p.exp.toLocaleString()+' / '+max.toLocaleString()+'  ('+(ratio*100).toFixed(1)+'%)');
    this.profileBar.scaleX=this.profileBar.baseScaleX*ratio;
    const bonus=p.equipment?.getTotalStatBonus()||{};
    for(const row of this.rows){
      let v=row.bonus?(bonus[row.key]??0):row.key==='level'?p.level:row.key==='exp'?p.exp:p.stats[row.key];
      let text=Number.isFinite(v)?v.toLocaleString('ko-KR'):'—';
      if(row.bonus&&v>0)text='+'+text;
      if(row.extra==='%'&&Number.isFinite(v))text+='%';
      else if(row.extra&&Number.isFinite(p.stats[row.extra]))text+=' / '+p.stats[row.extra].toLocaleString('ko-KR');
      row.value.setText(text).setColor(row.bonus&&v>0?'#94f6a9':row.bonus?'#a8b8d0':'#ffffff');
    }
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
    this.statEmitter.on('player:exp_changed',this.statListener);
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
    this.statEmitter?.off('player:exp_changed',this.statListener);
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
