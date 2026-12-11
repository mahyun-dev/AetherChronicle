import DialogueUI from '../ui/DialogueUI.js';
import {NoticeUI} from '../ui/NoticeUI.js';
import {ClassSkillUI} from '../ui/ClassSkillUI.js';
import Phaser from 'phaser';
import {portraitArt} from '../ui/PortraitArt.js';
import {safeRatio,hudLayout} from '../ui/ChronicleLayout.js';
import { BossHUD } from '../ui/BossHUD.js';
import { skillSlotState } from '../config/Presentation.js';
import { FIELD_ZONES, projectMinimap } from '../world/FieldZones.js';
import { InventoryUI } from '../ui/InventoryUI.js';
import { EquipmentUI } from '../ui/EquipmentUI.js';
import { EnhancementUI } from '../ui/EnhancementUI.js';
import { QuestUI } from '../ui/QuestUI.js';
import { StatsUI } from '../ui/StatsUI.js';
import { FusionSkillUI } from '../ui/FusionSkillUI.js';
import { FusionUI } from '../ui/FusionUI.js';
import { DataManager } from '../managers/DataManager.js';

/**
 * UIScene - UI 오버레이 씬
 * HUD, 인벤토리, 스킬창 등 모든 UI 관리
 */
export class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene' });
    this.inventoryUI = null;
    this.equipmentUI = null;
    this.enhancementUI = null;
    this.questUI = null;
    this.statsUI = null;
    this.fusionSkillUI = null;
    this.fusionUI = null;
  }

  create() {
    this.uiReady=false;
    try {
      this.initializeHUD();
      this.uiReady=true;
    } catch(error) {
      console.error('[HUD entry failed]',error);
      this.registry.set('entryError','HUD: '+(error?.message||String(error)));
      this.scene.stop('GameScene');
      this.scene.start('MainMenuScene');
    }
  }

  initializeHUD() {
    console.log('[UIScene] UI 초기화');

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // HUD 생성
    this.createHUD();
    this.bossHUD=new BossHUD(this);

    // 키 입력 설정
    this.setupInput();

    // GameScene 이벤트 리스너
    const gameScene = this.scene.get('GameScene');
    this.player=null;this.inventoryUI=null;
    this.gameListeners=[];
    this.dialogueUI=new DialogueUI(this);this.noticeUI=new NoticeUI(this);
    const listen=(event,fn)=>{gameScene.events.on(event,fn);this.gameListeners.push([gameScene.events,event,fn]);};
    this.events.once('shutdown',()=>{for(const [emitter,event,fn] of this.gameListeners)emitter.off(event,fn);this.gameListeners=[];this.inventoryUI?.destroy?.();this.equipmentUI?.destroy?.();this.statsUI?.destroy?.();this.classSkillUI?.destroy();this.player=null;this.inventoryUI=null;});
    listen('npc:dialogue',data=>this.dialogueUI.showDialogue(data));
    listen('npc:shop',data=>this.dialogueUI.showShop(data.npc,data.items));
    listen('npc:quests',()=>this.dialogueUI.showQuests());
    listen('ui:notice',({message,color})=>this.noticeUI.show(message,color));
    this.events.once('shutdown',()=>this.noticeUI.clear());
    // GameScene의 플레이어가 이미 생성되었다면 즉시 설정
    if (gameScene && gameScene.player) {
      this.setPlayer(gameScene.player);
    }
    
    listen('player:hp_changed', (hp, maxHp) => {
      this.updateHP(hp, maxHp);
    });

    listen('player:mp_changed', (mp, maxMp) => {
      this.updateMP(mp, maxMp);
    });

    listen('player:exp_changed', (exp, requiredExp) => {
      this.updateEXP(exp, requiredExp);
    });

    listen('player:level_up', (level) => {
      this.playerNameText.setText(`Lv. ${level} ${this.player.nickname||'모험가'} · ${this.player.getClassName()}`);
      this.playerNameText.setFontSize(16);while(this.playerNameText.width>264&&this.playerNameText.style.fontSize!=='10px')this.playerNameText.setFontSize(Math.max(10,parseInt(this.playerNameText.style.fontSize)-1));
    });

    listen('player:gold_changed', (gold) => {
      this.goldText.setText(`💰 골드: ${gold.toLocaleString('ko-KR')}`);
    });
    
    listen('player:combo_changed', (combo) => {
      this.updateCombo(combo);
    });
    
    // 융합술사 전직 이벤트 리스너
    listen('player:fusionist_class_change_available', () => {
      this.showFusionistClassChangeDialog();
    });
    
    // 퀘스트 이벤트 리스너
    listen('quest:accepted', (quest) => {
      this.updateQuestTracker();
    });
    
    listen('quest:progress', (quest, objective) => {
      this.updateQuestTracker();
    });
    
    listen('quest:completed', (quest) => {
      this.updateQuestTracker();
      this.noticeUI.show('퀘스트 완료 · '+quest.name+'\nEXP '+(quest.rewards?.exp||0)+'  ·  골드 '+(quest.rewards?.gold||0),0xffe1a1,'reward');
    });
    
    // 플레이어 설정 이벤트 (GameScene에서 발생)
    listen('player:ready', (player) => {
      this.setPlayer(player);
    });
  }

  /**
   * 플레이어 설정 (인벤토리 UI 생성)
   */
  setPlayer(player) {
    if (this.player === player && this.inventoryUI) return;
    this.renderedPortalMap = null;
    console.log('[UIScene] setPlayer 호출됨, player:', player);
    this.player = player;
    this.heroPortrait?.setPlayer(player);
    
    // 플레이어 레벨과 스탯 초기화 (UI가 생성된 경우에만)
    if (this.playerNameText) {
      this.playerNameText.setText(`Lv. ${player.level} ${player.nickname||'모험가'} · ${player.getClassName()}`);
      this.playerNameText.setFontSize(16);while(this.playerNameText.width>264&&this.playerNameText.style.fontSize!=='10px')this.playerNameText.setFontSize(Math.max(10,parseInt(this.playerNameText.style.fontSize)-1));
    }
    if (this.updateHP) {
      this.updateHP(player.stats.hp, player.stats.maxHp);
    }
    if (this.updateMP) {
      this.updateMP(player.stats.mp, player.stats.maxMp);
    }
    if (this.updateEXP) {
      const requiredExp = player.getRequiredExp();
      this.updateEXP(player.exp, requiredExp);
    }
    if (this.goldText) {
      this.goldText.setText(`💰 골드: ${player.gold.toLocaleString('ko-KR')}`);
    }
    
    // 인벤토리 UI 생성
    this.inventoryUI = new InventoryUI(this, player);
    console.log('[UIScene] inventoryUI 생성 완료:', this.inventoryUI);
    
    // 장비 UI 생성
    this.equipmentUI = new EquipmentUI(this, player, 50, 100);
    console.log('[UIScene] equipmentUI 생성 완료:', this.equipmentUI);
    
    // 강화 UI 생성
    this.enhancementUI = new EnhancementUI(this, player, this.cameras.main.width / 2, this.cameras.main.height / 2);
    console.log('[UIScene] enhancementUI 생성 완료:', this.enhancementUI);
    
    // 퀘스트 UI 생성
    this.questUI = new QuestUI(this);
    console.log('[UIScene] questUI 생성 완료:', this.questUI);
    
    // 스탯 UI 생성
    this.classSkillUI=new ClassSkillUI(this,player);
    this.statsUI = new StatsUI(this, player, this.cameras.main.width * 0.7, this.cameras.main.height * 0.1);
    console.log('[UIScene] statsUI 생성 완료:', this.statsUI);
    
    // 융합 스킬 UI 생성 (융합술사 전용)
    this.fusionSkillUI = player.characterClass==='fusionist'?new FusionSkillUI(this, player):null;
    console.log('[UIScene] fusionSkillUI 생성 완료:', this.fusionSkillUI);
    
    // 융합 UI 생성 (융합술사 전용)
    if (player.characterClass === 'fusionist') {
      this.fusionUI = new FusionUI(this.scene.get('GameScene'), player);
      console.log('[UIScene] fusionUI 생성 완료:', this.fusionUI);
    }
    
    // 스킬 변경 이벤트 리스너
    const skillChanged=(slotKey,skill)=>this.updateSkillSlot(slotKey,skill);
    player.scene.events.on('player:skill_changed',skillChanged);
    this.gameListeners?.push([player.scene.events,'player:skill_changed',skillChanged]);
    
    // 초기 스킬 슬롯 업데이트
    this.updateAllSkillSlots();
    this.updateQuestTracker();
    
    console.log('[UIScene] 플레이어 설정 완료 - 인벤토리 UI 준비됨');
  }
  
  update() {
    if(!this.uiReady)return;
    if (this.player && this.skillSlots) {
      for (const slot of this.skillSlots) {
        const skill = this.player.skills?.[slot.key];
        const state=skillSlotState(this.player.skillData?.[slot.key],skill,this.player.level);
        const key=state.id+':'+state.locked+':'+state.ready;
        if(slot.renderedSkillId!==key)this.updateSkillSlot(slot.key,skill);
        const remaining = skill?.currentCooldown || 0;
        slot.cooldownOverlay.setVisible(remaining > 0);
        const label = remaining > 0 ? String(Math.ceil(remaining / 1000)) : '';
        if (slot.cooldownText.text !== label) slot.cooldownText.setText(label);
        if (remaining > 0) slot.cooldownOverlay.setScale(1, skill.getCooldownRatio?.() || 0);
      }
    }
    this.updateMinimap();
    this.bossHUD?.update(this.scene.get('GameScene')?.fieldBoss);
  }

  createHUD() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Dynamic status HUD: portrait and all numbers are independent from artwork.
    const hud=this.statusHUD=this.add.container(8,8);
    hud.add(this.add.image(292,83,'royal_status_panel').setDisplaySize(426,148));
    this.heroPortrait=portraitArt(this,hud,78,82,146,this.player);
    hud.add(this.add.image(284,29,'royal_dark_button').setDisplaySize(286,40));
    this.playerNameText=this.add.text(284,29,'Lv. 1 플레이어',{font:'bold 16px Arial',color:'#ffe4a1',stroke:'#110e19',strokeThickness:3}).setOrigin(.5);
    hud.add(this.playerNameText);
    for(const [i,label] of ['HP','MP','EXP'].entries()){
      const yy=49+i*31;
      hud.add(this.add.text(156,yy+10,label,{font:'bold 15px Arial',color:['#ffb1b5','#7adfff','#ffe1a0'][i],stroke:'#10121e',strokeThickness:2}).setOrigin(0,.5));
      this.createBar(197,yy,274,22,0,label,hud);
    }
    const initialLayout=hudLayout(width,height);hud.setScale(initialLayout.hudScale);
    // 우측 상단 - 원형 미니맵
    this.createMinimap(initialLayout.mapX,initialLayout.mapY,initialLayout.mapScale);
    
    // 미니맵 아래 - 퀘스트 트래커
    this.createQuestTracker(width - 60, 260);

    // 하단 중앙 - 스킬바
    const {compact,skillScale}=initialLayout;
    const skillBarY=initialLayout.skillY;
    this.hotbarRoot=this.add.container(width/2,skillBarY).setDepth(10).setScale(skillScale);
    this.hotbarRoot.add(this.add.image(0,0,'royal_hotbar').setDisplaySize(390,96));
    this.skillSlots = [];
    
    for (let i = 0; i < 4; i++) {
      const x=(i-1.5)*76;
      const skillKey = ['1', '2', '3', 'R'][i];
      
      const root=this.hotbarRoot;
      const slotArt=this.add.image(x,0,'royal_slot').setDisplaySize(72,72);
      const skillSlot=this.add.rectangle(x,0,62,62,0x182129,0).setStrokeStyle(1,0x9b8a61);
      const keycap=this.add.image(x,-42,'royal_keycap').setDisplaySize(28,21);
      const keyText=this.add.text(x,-42,skillKey,{font:'bold 13px Arial',color:'#ffffff'}).setOrigin(.5);
      const skillIcon=this.add.rectangle(x,0,60,60,0x666666,.5).setVisible(false);
      const cooldownOverlay=this.add.rectangle(x,0,60,60,0x070b17,.78).setVisible(false);
      const cooldownText=this.add.text(x,0,'',{font:'bold 17px Arial',color:'#fff',stroke:'#000',strokeThickness:3}).setOrigin(.5);
      const lockText=this.add.text(x,15,'',{font:'bold 11px Arial',color:'#f0dab4',stroke:'#13191e',strokeThickness:3}).setOrigin(.5);
      root.add([slotArt,skillSlot,skillIcon,cooldownOverlay,cooldownText,keycap,keyText,lockText]);
      const hit=this.add.zone(x,0,72,72).setInteractive({useHandCursor:true});root.add(hit);
      hit.on('pointerover',()=>slotArt.setTint(0xffe5ad));
      hit.on('pointerout',()=>slotArt.clearTint());
      hit.on('pointerdown',(_p,_x,_y,event)=>{event?.stopPropagation();});
      hit.on('pointerup',(_p,_x,_y,event)=>{event?.stopPropagation();if(!this.dialogueUI?.isOpen&&!(skillKey==='R'&&this.player?.characterClass==='fusionist'))this.player?.useSkill(skillKey);});
      
      this.skillSlots.push({
        key: skillKey,
        slot: skillSlot,
        keyText: keyText,
        cooldownOverlay: cooldownOverlay,
        cooldownText: cooldownText,
        icon: skillIcon,
        lockText,
        size:60,
        x:x,
        y:0,
        hit
      });
    }

    // 좌측 하단 - 골드
    this.goldRoot=this.add.container(12,initialLayout.goldY).setDepth(10);
    this.goldRoot.add(this.add.image(0,0,'royal_dark_button').setOrigin(0).setDisplaySize(252,36));
    this.goldText = this.add.text(126,18, '💰 골드: 0', {
      font: '16px Arial',
      fill: '#FFD700',
      stroke:'#14121b',strokeThickness:2
    }).setOrigin(.5);this.goldRoot.add(this.goldText);

    // 중앙 상단 - 콤보 UI
    this.createComboUI();

    // 우측 하단 - 메뉴 아이콘
    const menuIcons = ['I', 'E', 'K', 'L', 'N', 'H'];
    const iconLabels = ['인벤토리', '장비', '스킬', '퀘스트', '스탯', '강화'];
    
    const menuNames=['inventory','equipment','skills','quests','stats','enhance'];
    const menuScale=1,step=63;
    this.menuRoot=this.add.container(0,0).setDepth(10);
    for(let i=0;i<menuIcons.length;i++){
      const x=(i-2.5)*step;
      const y=0;
      
      const plate=this.add.image(x,y,'royal_menu_button').setDisplaySize(61*menuScale,76*menuScale);
      const artwork=this.add.image(x,y-7*menuScale,'royal_icon_'+menuNames[i]).setDisplaySize(52*menuScale,52*menuScale);
      const keycap=this.add.image(x,y+24*menuScale,'royal_keycap').setDisplaySize(24*menuScale,15*menuScale);
      const icon=this.add.zone(x,y,61*menuScale,76*menuScale).setInteractive({useHandCursor:true});
      const iconText=this.add.text(x,y+24*menuScale,menuIcons[i],{
        font: 'bold 10px Arial',
        fill: '#FFFFFF',stroke:'#0b1020',strokeThickness:2
      }).setOrigin(0.5);
      
      const caption=this.add.text(x,y+44*menuScale,iconLabels[i],{font:'bold 13px Arial',color:'#f5e3ba',stroke:'#121625',strokeThickness:3}).setOrigin(.5);
      this.menuRoot.add([plate,artwork,keycap,iconText,caption,icon]);
      // 호버 효과
      icon.on('pointerover', () => {
        plate.setTint(0xffdfa2);artwork.setDisplaySize(55*menuScale,55*menuScale);
        // 툴팁 표시 (간단히)
        icon.tooltip?.destroy();
        const tooltip = this.add.text(x,y-62*menuScale,iconLabels[i], {
          font: '14px Arial',
          fill: '#FFFFFF',
          backgroundColor: '#000000',
          padding: { x: 6, y: 3 }
        }).setOrigin(0.5);
        
        this.menuRoot.add(tooltip);icon.tooltip = tooltip;
      });
      
      icon.on('pointerout', () => {
        plate.clearTint();artwork.setDisplaySize(52*menuScale,52*menuScale);
        if (icon.tooltip) {
          icon.tooltip.destroy();
          icon.tooltip = null;
        }
      });
      
      icon.on('pointerdown', (_p,_x,_y,event) => {
        event?.stopPropagation();
        if (menuIcons[i] === 'I' && this.inventoryUI) {
          this.inventoryUI.toggle();
        }else if (menuIcons[i] === 'E' && this.equipmentUI) {
          this.equipmentUI.toggle();
        }else if (menuIcons[i] === 'K') {
          if(this.player?.characterClass==='fusionist')this.fusionSkillUI?.toggle();else this.classSkillUI?.toggle();
        }else if (menuIcons[i] === 'H' && this.enhancementUI) { 
          this.enhancementUI.toggle();
        }else if (menuIcons[i] === 'L' && this.questUI) {
          this.questUI.toggle();
        }else if (menuIcons[i] === 'N' && this.statsUI) {
          this.statsUI.toggle();
        }else if (menuIcons[i] === 'R') {
          if (this.player && this.player.characterClass === 'fusionist' && this.fusionUI) {
            this.fusionUI.toggle();
          }
          // 융합술사가 아니면 아무 동작 없음
        }
      });
    }
    const fit=()=>this.layoutGameplayHUD();fit();this.scale.on('resize',fit);this.events.once('shutdown',()=>this.scale.off('resize',fit));
  }

  layoutGameplayHUD(){
    const {width:w,height:h}=this.cameras.main,l=hudLayout(w,h);
    this.statusHUD.setScale(l.hudScale);
    this.hotbarRoot.setPosition(w/2,l.skillY).setScale(l.skillScale);
    this.menuRoot.setPosition(l.compact?w/2:w-196*l.menuScale,l.menuY).setScale(l.menuScale);
    this.goldRoot.setPosition(12,l.goldY).setScale(Math.min(1,(w-24)/252,l.compact?Math.max(.48,l.hudScale):1));
    this.minimapRoot.setPosition(l.mapX,l.mapY).setScale(l.mapScale);
    this.minimapContainer.setPosition(l.mapX,l.mapY).setScale(l.mapScale);
    this.minimapMaskShape.clear().fillStyle(0xffffff).fillCircle(l.mapX,l.mapY,80*l.mapScale);
    this.minimapText.setPosition(l.mapX,l.mapY+99*l.mapScale).setScale(l.mapScale);
    for(const [i,item] of this.questTrackerItems.entries()){
      const y=l.mapY+128*l.mapScale+i*45*l.mapScale,x=w-150*l.mapScale;
      item.nameText.setPosition(x,y).setScale(l.mapScale);item.objective1Text.setPosition(x,y+15*l.mapScale).setScale(l.mapScale);item.objective2Text.setPosition(x,y+28*l.mapScale).setScale(l.mapScale);
    }
    this.comboContainer?.setX(w/2);
  }

  createBar(x, y, width, height, color, label, parent=null) {
    // 바 배경
    const track=this.add.image(x,y,'royal_bar_track').setOrigin(0).setDisplaySize(width,height);
    const bar=this.add.image(x+4,y+3,'royal_bar_'+label.toLowerCase()).setOrigin(0).setDisplaySize(width-8,height-6);bar.baseScaleX=bar.scaleX;

    // 텍스트
    const text = this.add.text(x+width/2,y+height/2,`${label}: 0/0`, {
      font: '11px Arial',
      fill: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 2
    });

    text.setOrigin(.5).setFontSize(15);if(parent)parent.add([track,bar,text]);
    // 나중에 업데이트할 수 있도록 저장
    if (label === 'HP') {
      this.hpBar = bar;
      this.hpText = text;
    } else if (label === 'MP') {
      this.mpBar = bar;
      this.mpText = text;
    } else if (label === 'EXP') {
      this.expBar = bar;
      this.expText = text;
    }
  }

  /**
   * 원형 미니맵 생성
   */
  createMinimap(x, y, scale=1) {
    const radius=80;
    this.minimapRoot=this.add.container(x,y).setScale(scale);
    this.minimapRoot.add(this.add.image(0,7,'royal_map_ring').setDisplaySize(196,196));
    
    // 원형 마스크 생성
    const maskShape = this.minimapMaskShape=this.make.graphics({add:false});
    maskShape.fillStyle(0xffffff);
    maskShape.fillCircle(x,y,radius*scale);
    
    const mask = maskShape.createGeometryMask();
    
    // 미니맵 배경 (반투명)
    this.minimapBg=this.add.circle(0,0,radius,0x101a2a,.95).setStrokeStyle(1,0x9d8153);
    this.minimapRoot.add(this.minimapBg);
    
    // 미니맵 컨테이너
    this.minimapContainer = this.add.container(x,y).setScale(scale);
    this.minimapContainer.setMask(mask);
    
    // 맵 그래픽 (실제 맵을 축소하여 표시)
    this.minimapMapGraphics = this.add.graphics();
    this.minimapContainer.add(this.minimapMapGraphics);
    this.minimapBoss=this.add.rectangle(0,0,9,9,0xffd365).setAngle(45).setStrokeStyle(1,0x23172a).setVisible(false);
    this.minimapContainer.add(this.minimapBoss);
    
    // 플레이어 위치 표시 (빨간 점) - 크기 키워서 가시성 향상
    this.minimapPlayer=this.add.triangle(0,0,0,12,6,0,12,12,0x5ceaff,1).setStrokeStyle(1,0xe5ffff);
    this.minimapContainer.add(this.minimapPlayer);
    
    // 포탈 표시를 위한 컨테이너
    this.minimapPortals = [];
    
    // 미니맵 텍스트 (현재 맵 이름 표시)
    this.minimapText = this.add.text(x, y + radius + 19, '마을', {
      font: 'bold 12px Arial',
      fill: '#FFD700'
    }).setOrigin(0.5);
    
    // Illustrated map frame is behind the live, masked map.
    console.log('[UIScene] 원형 미니맵 생성 완료');
  }

  /**
   * 퀘스트 트래커 생성
   */
  createQuestTracker(x, y) {
    // 퀘스트 항목들 (최대 3개) - 제목 텍스트 제거
    this.questTrackerItems = [];
    
    for (let i = 0; i < 3; i++) {
      const itemY = y - 30 + (i * 45);
      
      // 퀘스트 이름
      const nameText = this.add.text(x - 90, itemY, '', {
        font: 'bold 12px Arial',
        fill: '#FFFFFF',
        wordWrap: { width: 180 }
      });
      
      // 목표 1
      const objective1Text = this.add.text(x - 90, itemY + 15, '', {
        font: '10px Arial',
        fill: '#AAAAAA'
      });
      
      // 목표 2
      const objective2Text = this.add.text(x - 90, itemY + 28, '', {
        font: '10px Arial',
        fill: '#AAAAAA'
      });
      
      this.questTrackerItems.push({
        nameText,
        objective1Text,
        objective2Text,
        quest: null
      });
      
      nameText.setVisible(false);
      objective1Text.setVisible(false);
      objective2Text.setVisible(false);
    }
    
    console.log('[UIScene] 퀘스트 트래커 생성 완료');
  }

  setupInput() {
    // I 키 - 인벤토리
    this.input.keyboard.on('keydown-I', () => {
      if(this.dialogueUI?.isOpen)return;
      console.log('[UIScene] I키 입력 감지, inventoryUI:', this.inventoryUI);
      if (this.inventoryUI) {
        this.inventoryUI.toggle();
      } else {
        console.warn('[UIScene] inventoryUI가 아직 초기화되지 않았습니다!');
      }
    });

    // E 키 - 장비창
    this.input.keyboard.on('keydown-E', () => {
      if(this.dialogueUI?.isOpen)return;
      console.log('[UIScene] E키 입력 감지, equipmentUI:', this.equipmentUI);
      if (this.equipmentUI) {
        this.equipmentUI.toggle();
      } else {
        console.warn('[UIScene] equipmentUI가 아직 초기화되지 않았습니다!');
      }
    });

    // K 키 - 스킬창 (GameScene에서 처리)
    this.input.keyboard.on('keydown-K', () => {
      if(this.dialogueUI?.isOpen)return;
      // GameScene의 fusionUI가 열려있으면 GameScene에서 처리하도록 하고 여기서는 아무것도 하지 않음
      const gameScene = this.scene.get('GameScene');
      if (gameScene && gameScene.fusionUI && gameScene.fusionUI.isOpen) {
        console.log('[UIScene] K키 - FusionUI가 열려있어 GameScene에서 처리');
        return;
      }

      // FusionSkillUI의 스킬 선택기가 열려있으면 스킬 선택기만 닫기
      if (this.fusionSkillUI && this.fusionSkillUI.hasSkillSelectorOpen()) {
        this.fusionSkillUI.closeSkillSelector();
        console.log('[UIScene] K키 - FusionSkillUI 스킬 선택기 닫기');
        return;
      }

      console.log('[UIScene] K키 입력 감지, fusionSkillUI:', this.fusionSkillUI);
      if (this.fusionSkillUI && this.player && this.player.characterClass === 'fusionist') {
        this.fusionSkillUI.toggle();
      } else if (this.player && this.player.characterClass !== 'fusionist') {
        this.classSkillUI?.toggle();
      } else {
        console.warn('[UIScene] fusionSkillUI가 아직 초기화되지 않았습니다!');
      }
    });

    // H 키 - 강화창
    this.input.keyboard.on('keydown-H', () => {
      if(this.dialogueUI?.isOpen)return;
      console.log('[UIScene] H키 입력 감지, enhancementUI:', this.enhancementUI);
      if (this.enhancementUI) {
        this.enhancementUI.toggle();
      } else {
        console.warn('[UIScene] enhancementUI가 아직 초기화되지 않았습니다!');
      }
    });

    // L 키 - 퀘스트 로그
    this.input.keyboard.on('keydown-L', () => {
      if(this.dialogueUI?.isOpen)return;
      console.log('[UIScene] L키 입력 감지, questUI:', this.questUI);
      if (this.questUI) {
        this.questUI.toggle();
      } else {
        console.warn('[UIScene] questUI가 아직 초기화되지 않았습니다!');
      }
    });

    // M 키 - 월드맵
    this.input.keyboard.on('keydown-M', () => {
      console.log('월드맵 열기 (구현 예정)');
    });

    // N 키 - 스탯창
    this.input.keyboard.on('keydown-N', () => {
      if(this.dialogueUI?.isOpen)return;
      console.log('[UIScene] N키 입력 감지, statsUI:', this.statsUI);
      if (this.statsUI) {
        this.statsUI.toggle();
      } else {
        console.warn('[UIScene] statsUI가 아직 초기화되지 않았습니다!');
      }
    });

    // R 키 - 융합창 (융합술사 전용)
    this.input.keyboard.on('keydown-R', () => {
      if (this.player && this.player.characterClass === 'fusionist' && this.fusionUI) {
        this.fusionUI.toggle();
      }
      // 융합술사가 아니면 아무 동작 없음
    });
  }

  // HP/MP 업데이트 메서드
  updateHP(current, max) {
    if (this.hpBar && this.hpText) {
      const percent=safeRatio(current,max);
      this.hpBar.scaleX=this.hpBar.baseScaleX*percent;
      this.hpText.setText(`${Number(current).toLocaleString('ko-KR')} / ${Number(max).toLocaleString('ko-KR')}`);
    }
  }

  updateMP(current, max) {
    if (this.mpBar && this.mpText) {
      const percent=safeRatio(current,max);
      this.mpBar.scaleX=this.mpBar.baseScaleX*percent;
      this.mpText.setText(`${Number(current).toLocaleString('ko-KR')} / ${Number(max).toLocaleString('ko-KR')}`);
    }
  }

  updateEXP(current, max) {
    if (this.expBar && this.expText) {
      const percent=safeRatio(current,max);
      this.expBar.scaleX=this.expBar.baseScaleX*percent;
      this.expText.setText(`${Number(current).toLocaleString('ko-KR')} / ${Number(max).toLocaleString('ko-KR')} (${(percent*100).toFixed(1)}%)`);
    }
  }

  createComboUI() {
    const width = this.cameras.main.width;
    
    // 콤보 컨테이너 (중앙 상단)
    this.comboContainer = this.add.container(width / 2, 100);
    this.comboContainer.setAlpha(0); // 초기에는 숨김
    
    // 배경
    const comboBg=this.add.image(0,0,'royal_inset').setDisplaySize(220,88);
    
    // 콤보 카운트 텍스트
    this.comboCountText = this.add.text(0, -15, '0 HIT', {
      font: 'bold 36px Arial',
      fill: '#FFD700',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5);
    
    // 콤보 배율 텍스트
    this.comboMultiplierText = this.add.text(0, 20, 'x1.0', {
      font: 'bold 20px Arial',
      fill: '#FF6B00',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5);
    
    this.comboContainer.add([comboBg, this.comboCountText, this.comboMultiplierText]);
  }

  updateCombo(combo) {
    if (!this.comboContainer) return;
    
    if (combo.count > 0) {
      // 콤보 활성화
      this.comboCountText.setText(`${combo.count} HIT`);
      
      const multiplier = this.getMultiplierForCombo(combo.count);
      this.comboMultiplierText.setText(`x${multiplier.toFixed(2)}`);
      
      // 페이드 인
      if (this.comboContainer.alpha === 0) {
        this.tweens.add({
          targets: this.comboContainer,
          alpha: 1,
          duration: 200,
          ease: 'Power2'
        });
      }
      
      // 펄스 효과
      this.tweens.add({
        targets: this.comboCountText,
        scale: { from: 1.2, to: 1.0 },
        duration: 150,
        ease: 'Back.out'
      });
      
      // 마일스톤 효과
      if (combo.count === 3 || combo.count === 5 || combo.count === 10) {
        this.showComboMilestone(combo.count, multiplier);
      }
    } else {
      // 콤보 리셋 - 페이드 아웃
      this.tweens.add({
        targets: this.comboContainer,
        alpha: 0,
        duration: 300,
        ease: 'Power2'
      });
    }
  }

  showComboMilestone(count, multiplier) {
    const width = this.cameras.main.width;
    
    // 화면 중앙에 큰 텍스트
    const milestoneText = this.add.text(width / 2, 250, `${count} HIT COMBO!`, {
      font: 'bold 48px Arial',
      fill: '#FFD700',
      stroke: '#FF6B00',
      strokeThickness: 6
    }).setOrigin(0.5);
    
    const multiplierText = this.add.text(width / 2, 310, `DAMAGE x${multiplier.toFixed(2)}`, {
      font: 'bold 32px Arial',
      fill: '#FF6B00',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5);
    
    // 애니메이션
    this.tweens.add({
      targets: [milestoneText, multiplierText],
      scale: { from: 0.5, to: 1.5 },
      alpha: { from: 1, to: 0 },
      duration: 1000,
      ease: 'Power2',
      onComplete: () => {
        milestoneText.destroy();
        multiplierText.destroy();
      }
    });
    
    // 배경 플래시
    const flash = this.add.rectangle(width / 2, 280, width, 200, 0xFF6B00, 0.3);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 500,
      ease: 'Power2',
      onComplete: () => flash.destroy()
    });
  }

  getMultiplierForCombo(count) {
    // Player.js의 damageMultipliers 로직과 동일
    const multipliers = {
      1: 1.0,
      2: 1.05,
      3: 1.10,
      5: 1.20,
      7: 1.30,
      10: 1.50
    };
    
    let currentMultiplier = 1.0;
    for (const [threshold, multiplier] of Object.entries(multipliers)) {
      if (count >= parseInt(threshold)) {
        currentMultiplier = multiplier;
      }
    }
    
    return currentMultiplier;
  }

  /**
   * 미니맵 업데이트
   */
  updateMinimap() {
    if (!this.player || !this.minimapMapGraphics || !this.minimapPlayer) {
      console.warn('[Minimap] Required objects not found');
      return;
    }

    const gameScene = this.scene.get('GameScene');
    if (!gameScene || !gameScene.currentMap) {
      console.warn('[Minimap] GameScene or currentMap not found');
      return;
    }

    // 맵 크기 (스케일링 적용된 실제 크기 사용)
    const mapWidth = gameScene.actualMapWidth || gameScene.map?.widthInPixels * 2;
    const mapHeight = gameScene.actualMapHeight || gameScene.map?.heightInPixels * 2;
    if (!mapWidth || !mapHeight) return;

    // 미니맵 스케일 (맵을 미니맵 크기에 맞춤)
    const minimapRadius = 80;
    const scale = (minimapRadius * 2) / Math.max(mapWidth, mapHeight);

    // 플레이어 위치를 미니맵 좌표로 변환
    // 맵의 중심을 기준으로 상대 위치 계산
    const playerMapX = (this.player.x - mapWidth / 2) * scale;
    const playerMapY = (this.player.y - mapHeight / 2) * scale;

    // 미니맵 반지름 내로 제한
    const distance = Math.sqrt(playerMapX * playerMapX + playerMapY * playerMapY);
    const maxRadius = minimapRadius - 10; // 여유 공간 더 확보

    let finalX = playerMapX;
    let finalY = playerMapY;

    if (distance > maxRadius) {
      const ratio = maxRadius / distance;
      finalX *= ratio;
      finalY *= ratio;
    }

    this.minimapPlayer.setPosition(finalX,finalY).setAngle(({up:0,right:90,down:180,left:270})[this.player.lastMoveDirection]??0);
    
    // 포탈 표시 업데이트
    if (this.renderedPortalMap !== gameScene.map || this.renderedPortalScale !== scale) {
      this.updateMinimapPortals(gameScene, scale, minimapRadius);
      this.minimapMapGraphics.clear();
      const layer=gameScene.groundLayer?.layer?.data;
      if(layer?.length){const rows=layer.length,cols=layer[0].length,tw=mapWidth*scale/cols,th=mapHeight*scale/rows;
        const palette={2:0x4b8250,3:0x4b8250,4:0x4b8250,5:0x4b8250,14:0x8899a0,15:0x8899a0,16:0x8899a0,17:0x8899a0,18:0x4f8957,19:0x4f8957,20:0x4f8957,29:0xb49965,30:0xb49965,31:0xb49965,32:0xb49965};
        for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){const tile=layer[row][col];if(tile?.index>0)this.minimapMapGraphics.fillStyle(palette[tile.index]??0x49684d,.82).fillRect(-mapWidth*scale/2+col*tw,-mapHeight*scale/2+row*th,tw+.05,th+.05);}
      }
      if(gameScene.currentMap==='field'){
        let y=-80;
        for(const zone of FIELD_ZONES){const h=zone.end/64*160-80-y;this.minimapMapGraphics.fillStyle(zone.color,.24);this.minimapMapGraphics.fillRect(-80,y,160,h);y+=h;}
      }
      this.renderedPortalMap = gameScene.map;
      this.renderedPortalScale = scale;
    }
    
    const boss=gameScene.fieldBoss;
    this.minimapBoss?.setVisible(Boolean(boss?.scene&&!boss.isDead&&gameScene.currentMap==='field'));
    if(this.minimapBoss?.visible){const p=projectMinimap(boss.x,boss.y,mapWidth,mapHeight);this.minimapBoss.setPosition(p.x,p.y);}
    // 미니맵 텍스트 업데이트 (현재 맵 이름)
    if (this.minimapText) {
      let mapName = gameScene.currentMapName;
      if (mapName === 'town') mapName = '마을';
      else if (mapName === 'field') mapName = gameScene.activeFieldZone?.name || '필드';
      if(this.minimapText.text!==mapName)this.minimapText.setText(mapName);
    }
  }

  /**
   * 미니맵 포탈 표시 업데이트
   */
  updateMinimapPortals(gameScene, scale, minimapRadius) {
    // 기존 포탈 표시 제거
    this.minimapPortals.forEach(portal => portal.destroy());
    this.minimapPortals = [];

    // GameScene에서 포탈 찾기
    const portals = gameScene.children.list.filter(child => child.portalData);
    
    portals.forEach(portal => {
      // 포탈 위치를 미니맵 좌표로 변환
      const portalMapX = (portal.x - gameScene.actualMapWidth / 2) * scale;
      const portalMapY = (portal.y - gameScene.actualMapHeight / 2) * scale;
      
      // 미니맵 반지름 내로 제한
      const distance = Math.sqrt(portalMapX * portalMapX + portalMapY * portalMapY);
      const maxRadius = minimapRadius - 5;
      
      let finalX = portalMapX;
      let finalY = portalMapY;
      
      if (distance > maxRadius) {
        const ratio = maxRadius / distance;
        finalX *= ratio;
        finalY *= ratio;
      }
      
      // 포탈 표시 (파란색 작은 원)
      const portalDot = this.add.circle(finalX, finalY, 3, 0x00FFFF, 0.8);
      portalDot.setStrokeStyle(1, 0xFFFFFF);
      this.minimapContainer.add(portalDot);
      this.minimapPortals.push(portalDot);
    });
  }

  /**
   * 융합술사 전직 수락/거절 창 표시
   */
  showFusionistClassChangeDialog() {
    console.log('[UIScene] 융합술사 전직 창 표시');
    
    // 게임 일시 정지
    this.scene.pause('GameScene');
    
    // 배경 오버레이
    const overlay = this.add.rectangle(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2,
      this.cameras.main.width,
      this.cameras.main.height,
      0x000000,
      0.7
    );
    overlay.setDepth(900);
    
    // 메인 창
    const dialogWidth = 600;
    const dialogHeight = 500;
    const dialogX = this.cameras.main.width / 2;
    const dialogY = this.cameras.main.height / 2;
    
    const dialogBg = this.add.rectangle(dialogX, dialogY, dialogWidth, dialogHeight, 0x1a1a2e, 0.95);
    dialogBg.setStrokeStyle(3, 0xFFD700);
    dialogBg.setDepth(1000);
    
    // 제목
    const title = this.add.text(dialogX, dialogY - 220, '🔮 히든 직업 전직', {
      font: 'bold 28px Arial',
      fill: '#FFD700'
    });
    title.setOrigin(0.5);
    title.setDepth(1001);
    
    // 융합술사 설명
    const fusionistDesc = this.add.text(dialogX, dialogY - 150, 
      '마법사의 지능이 100에 도달하여 히든 직업 "융합술사"로 전직할 수 있습니다!\n\n' +
      '융합술사는 마법의 근본 원리를 이해하고, 서로 다른 속성을 융합하여\n' +
      '강력한 새로운 마법을 창조하는 존재입니다.',
      {
        font: '16px Arial',
        fill: '#FFFFFF',
        align: 'center',
        wordWrap: { width: dialogWidth - 40 }
      }
    );
    fusionistDesc.setOrigin(0.5);
    fusionistDesc.setDepth(1001);
    
    // 스킬 설명 제목
    const skillsTitle = this.add.text(dialogX, dialogY - 85, '습득 가능한 스킬:', {
      font: 'bold 18px Arial',
      fill: '#FFD700'
    });
    skillsTitle.setOrigin(0.5);
    skillsTitle.setDepth(1001);
    
    // 스킬 목록
    const skillsText = this.add.text(dialogX, dialogY - 20,
      '• 마력 공명(패시브): 스킬 위력 증가 및 마나 회수\n' +
      '• 속성 탄환: 선택한 속성 탄환 발사 (110% 피해)\n' +
      '• 마력 장벽: 전방 투사체 방어 및 피해 흡수\n' +
      '• 불안정한 파동: 주변 적 밀쳐내기 (130% 피해)\n' +
      '• 원소 융합: 두 스킬을 융합하여 새로운 스킬 생성',
      {
        font: '14px Arial',
        fill: '#AAAAAA',
        align: 'left',
        wordWrap: { width: dialogWidth - 40 }
      }
    );
    skillsText.setOrigin(0.5);
    skillsText.setDepth(1001);
    
    // 질문
    const question = this.add.text(dialogX, dialogY + 60, '융합술사로 전직하시겠습니까?', {
      font: 'bold 20px Arial',
      fill: '#FFFFFF'
    });
    question.setOrigin(0.5);
    question.setDepth(1001);
    
    // 수락 버튼
    const acceptBtn = this.add.rectangle(dialogX - 100, dialogY + 120, 120, 40, 0x4CAF50, 0.8);
    acceptBtn.setStrokeStyle(2, 0xFFFFFF);
    acceptBtn.setInteractive({ useHandCursor: true });
    acceptBtn.setDepth(1001);
    
    const acceptText = this.add.text(dialogX - 100, dialogY + 120, '수락', {
      font: 'bold 16px Arial',
      fill: '#FFFFFF'
    });
    acceptText.setOrigin(0.5);
    acceptText.setDepth(1002);
    
    // 거절 버튼
    const rejectBtn = this.add.rectangle(dialogX + 100, dialogY + 120, 120, 40, 0xF44336, 0.8);
    rejectBtn.setStrokeStyle(2, 0xFFFFFF);
    rejectBtn.setInteractive({ useHandCursor: true });
    rejectBtn.setDepth(1001);
    
    const rejectText = this.add.text(dialogX + 100, dialogY + 120, '거절', {
      font: 'bold 16px Arial',
      fill: '#FFFFFF'
    });
    rejectText.setOrigin(0.5);
    rejectText.setDepth(1002);
    
    // 버튼 이벤트
    acceptBtn.on('pointerdown', () => {
      this.acceptFusionistClassChange();
      this.closeFusionistDialog(overlay, dialogBg, title, fusionistDesc, skillsTitle, skillsText, question, acceptBtn, acceptText, rejectBtn, rejectText);
    });
    
    rejectBtn.on('pointerdown', () => {
      this.rejectFusionistClassChange();
      this.closeFusionistDialog(overlay, dialogBg, title, fusionistDesc, skillsTitle, skillsText, question, acceptBtn, acceptText, rejectBtn, rejectText);
    });
    
    // 버튼 호버 효과
    acceptBtn.on('pointerover', () => acceptBtn.setFillStyle(0x66BB6A, 0.9));
    acceptBtn.on('pointerout', () => acceptBtn.setFillStyle(0x4CAF50, 0.8));
    rejectBtn.on('pointerover', () => rejectBtn.setFillStyle(0xEF5350, 0.9));
    rejectBtn.on('pointerout', () => rejectBtn.setFillStyle(0xF44336, 0.8));
  }
  
  /**
   * 융합술사 전직 수락
   */
  acceptFusionistClassChange() {
    console.log('[UIScene] 융합술사 전직 수락');
    
    if (this.player) {
      // 기존 스킬 보존 (전직 전 스킬들)
      const currentSkills = Object.values(this.player.skills).filter(skill => skill);
      this.player.retainedSkills = [...currentSkills];
      console.log('[UIScene] 기존 스킬 보존:', this.player.retainedSkills);
      
      // 직업 변경
      this.player.characterClass = 'fusionist';
      
      // 기존 스킬 슬롯 초기화
      this.player.skills = {};
      
      // 융합술사 스킬 직접 할당
      const { createSkill } = require('../entities/Skill.js');
      const dataManager = DataManager.getInstance();
      
      try {
        this.player.skills['1'] = createSkill(dataManager.getSkill('fusionist_base_1'), 'fusionist');
        this.player.skills['2'] = createSkill(dataManager.getSkill('fusionist_barrier'), 'fusionist');
        this.player.skills['3'] = createSkill(dataManager.getSkill('fusionist_wave'), 'fusionist');
        this.player.skills['R'] = createSkill(dataManager.getSkill('fusionist_ultimate'), 'fusionist');
        console.log('[UIScene] 융합술사 스킬 직접 할당 완료');
      } catch (error) {
        console.error('[UIScene] 융합술사 스킬 할당 중 오류:', error);
      }
      
      // 전직 후 바로 모든 융합술사 스킬 사용 가능하도록 강제 설정
      this.player.updateAvailableSkills();
      
      // 스킬슬롯을 융합술사 기본 스킬로 설정
      if (this.fusionSkillUI) {
        this.fusionSkillUI.selectedSlots = {
          '1': { id: 'fusionist_base_1', name: '속성 탄환', description: '선택한 기본 속성(화염, 냉기, 전격) 탄환 발사, 110% 피해', type: 'projectile' },
          '2': { id: 'fusionist_barrier', name: '마력 장벽', description: '2초간 전방의 투사체를 막고 100% 피해 흡수', type: 'barrier' },
          '3': { id: 'fusionist_wave', name: '불안정한 파동', description: '주변 적을 밀쳐내며 130% 피해, 융합 재료로 사용 시 효율 증가', type: 'aoe' }
        };
        console.log('[UIScene] 스킬슬롯을 융합술사 기본 스킬로 설정');
      }
      
      // UI 업데이트
      this.playerNameText.setText(`Lv. ${this.player.level} ${this.player.nickname||'모험가'} · ${this.player.getClassName()}`);
      this.playerNameText.setFontSize(16);while(this.playerNameText.width>264&&this.playerNameText.style.fontSize!=='10px')this.playerNameText.setFontSize(Math.max(10,parseInt(this.playerNameText.style.fontSize)-1));
      
      console.log('[UIScene] 융합술사로 전직 완료');
    }
  }
  
  /**
   * 융합술사 전직 거절
   */
  rejectFusionistClassChange() {
    console.log('[UIScene] 융합술사 전직 거절');
    // 다음 레벨업 시 다시 제안 (현재는 단순히 거절만 처리)
  }
  
  /**
   * 융합술사 전직 창 닫기
   */
  closeFusionistDialog(...elements) {
    elements.forEach(element => {
      if (element && element.destroy) {
        element.destroy();
      }
    });
    
    // 게임 재개
    this.scene.resume('GameScene');
  }

  /**
   * 퀘스트 트래커 업데이트
   */
  updateQuestTracker() {
    if (!this.player || !this.player.questManager || !this.questTrackerItems) return;
    
    // 진행 중인 퀘스트 가져오기 (최대 3개)
    const activeQuests = this.player.questManager.getActiveQuests().slice(0, 3);
    
    // 각 트래커 항목 업데이트
    this.questTrackerItems.forEach((item, index) => {
      if (index < activeQuests.length) {
        const quest = activeQuests[index];
        item.quest = quest;
        
        // 퀘스트 이름 표시
        item.nameText.setText(quest.name);
        item.nameText.setVisible(true);
        
        // 완료 가능 시 금색 표시
        if (quest.isAllObjectivesComplete()) {
          item.nameText.setColor('#FFD700');
        } else {
          item.nameText.setColor('#FFFFFF');
        }
        
        // 목표 표시 (최대 2개)
        const objectives = quest.objectives.slice(0, 2);
        
        if (objectives[0]) {
          const obj = objectives[0];
          const isDone = obj.current >= obj.required;
          const icon = isDone ? '✓' : '○';
          const color = isDone ? '#4CAF50' : '#AAAAAA';
          
          item.objective1Text.setText(`${icon} ${obj.description.substring(0, 20)} (${obj.current}/${obj.required})`);
          item.objective1Text.setColor(color);
          item.objective1Text.setVisible(true);
        } else {
          item.objective1Text.setVisible(false);
        }
        
        if (objectives[1]) {
          const obj = objectives[1];
          const isDone = obj.current >= obj.required;
          const icon = isDone ? '✓' : '○';
          const color = isDone ? '#4CAF50' : '#AAAAAA';
          
          item.objective2Text.setText(`${icon} ${obj.description.substring(0, 20)} (${obj.current}/${obj.required})`);
          item.objective2Text.setColor(color);
          item.objective2Text.setVisible(true);
        } else {
          item.objective2Text.setVisible(false);
        }
      } else {
        // 빈 슬롯
        item.quest = null;
        item.nameText.setVisible(false);
        item.objective1Text.setVisible(false);
        item.objective2Text.setVisible(false);
      }
    });
  }

  /**
   * 모든 스킬 슬롯 업데이트
   */
  updateAllSkillSlots() {
    if (!this.player) return;
    
    ['1', '2', '3', 'R'].forEach((slotKey, index) => {
      const skill = this.player.skills[slotKey];
      this.updateSkillSlot(slotKey, skill);
    });
  }

  /**
   * 특정 스킬 슬롯 업데이트
   * @param {string} slotKey - 슬롯 키 ('1', '2', '3', 'R')
   * @param {Object} skill - 스킬 인스턴스
   */
  updateSkillSlot(slotKey, skill) {
    const slotUI=this.skillSlots?.find(s=>s.key===slotKey);
    if(!slotUI||!this.player)return;
    const data=this.player.skillData?.[slotKey];
    const state=skillSlotState(data,skill,this.player.level);
    slotUI.renderedSkillId=state.id+':'+state.locked+':'+state.ready;
    slotUI.icon?.destroy();
    slotUI.icon=state.id&&this.textures.exists(state.id)
      ?this.add.image(slotUI.x,slotUI.y,state.id).setDisplaySize(slotUI.size,slotUI.size)
      :this.add.rectangle(slotUI.x,slotUI.y,slotUI.size,slotUI.size,0x28323d);
    slotUI.icon.setAlpha(state.ready?1:.4).setVisible(!!state.id);
    this.hotbarRoot.add(slotUI.icon);for(const object of [slotUI.cooldownOverlay,slotUI.cooldownText,slotUI.keyText,slotUI.lockText,slotUI.hit])this.hotbarRoot.bringToTop(object);
    slotUI.keyText.setDepth(12);
    slotUI.slot.setStrokeStyle(2,state.ready?0xcbb279:0x555e64);
    slotUI.lockText.setText(state.locked?'Lv.'+state.required:state.ready?'':'미장착');
    slotUI.lockText.setVisible(!!state.id&&!state.ready);
    slotUI.cooldownOverlay.setVisible(!!skill&&skill.currentCooldown>0);
    slotUI.cooldownText.setDepth(10);
  }

}


