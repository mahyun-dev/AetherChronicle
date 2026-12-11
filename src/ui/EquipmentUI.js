import Phaser from 'phaser';
import {panelSkin,panelDrag,skinRect,closeSkin,part} from './ChronicleTheme.js';
import { EquipmentSlot } from '../entities/Equipment.js';
import {frameTitleY} from './ChronicleLayout.js';
import {EquipmentPreview} from './EquipmentPreview.js';

/**
 * EquipmentUI - 장비 창 UI
 * 플레이어의 장비 슬롯을 표시하고 관리
 */
export class EquipmentUI {
  constructor(scene, player, x, y) {
    this.scene = scene;
    this.player = player;
    
    // 화면 사이즈에 맞춰 동적 설정
    const screenWidth = scene.cameras.main.width;
    const screenHeight = scene.cameras.main.height;
    
    this.x = x || screenWidth * 0.1;
    this.y = y || screenHeight * 0.1;
    
    // 화면 크기의 25~30% 범위로 동적 조정 (최소 280, 최대 350)
    this.width=790;
    this.height=640;
    
    // UI 컨테이너
    this.container = scene.add.container(this.x, this.y);
    this.container.setDepth(1000);
    this.container.setVisible(false);
    
    // Compact 3×3 layout leaves room for the set progress footer.
    const keys = [['weapon','무기'],['helmet','투구'],['armor','갑옷'],
      ['gloves','장갑'],['boots','신발'],['belt','벨트'],
      ['necklace','목걸이'],['ring_1','반지1'],['ring_2','반지2']];
    this.slotPositions = Object.fromEntries(keys.map(([key,label],i)=>[key,{
      x:i<4?105:685,y:151+(i<4?i:i-4)*68,label
    }]));

    this.slotGraphics = {};
    this.slotTexts = {};
    this.slotIcons = {};
    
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
    // 제목 - 폰트 크기 동적 조정
    const fontSize = Math.max(16, Math.min(22, this.width / 15));
    const title = this.scene.add.text(this.width / 2, frameTitleY(0,this.height,'equipment_frame'), '장비', {
      font: `bold ${fontSize}px Arial`,
      fill: '#efd5a0'
    });
    title.setOrigin(0.5);
    this.container.add(title);
    
    part(this.scene,this.container,'equipment_stage',395,278,342,335);
    this.preview=new EquipmentPreview(this.scene,this.container,this.player,395,282);
    const label=this.scene.add.text(395,115,this.player.getClassName(),{font:'bold 20px Arial',color:'#f5dba5'}).setOrigin(.5);this.container.add(label);
    const divider=this.scene.add.rectangle(this.width/2,462,this.width-80,1,0x78668e);
    this.container.add(divider);
    this.setText = this.scene.add.text(12, 313, '', {font:'12px Arial', fill:'#ded2f3', lineSpacing:3, wordWrap:{width:this.width-24}});
    this.container.add(this.setText);
    
    part(this.scene,this.container,'inset',217,542,354,130);
    part(this.scene,this.container,'inset',578,542,338,130);
    this.setText.setPosition(55,490).setFontSize(15).setWordWrapWidth(320);this.container.bringToTop(this.setText);
    this.summaryText=this.scene.add.text(430,490,'',{font:'15px Arial',color:'#f5e5c4',lineSpacing:4});this.container.add(this.summaryText);
    // 장비 슬롯 생성
    Object.entries(this.slotPositions).forEach(([slotKey, pos]) => {
      this.createSlot(slotKey, pos);
    });
    
    // 닫기 버튼
    const closeBtn=closeSkin(this.scene,this.container,this.width-37,66,40);
    closeBtn.setInteractive({useHandCursor:true});
    closeBtn.on('pointerover',()=>closeBtn.setTint(0xffdfaa));
    closeBtn.on('pointerout',()=>closeBtn.clearTint());
    closeBtn.on('pointerup',()=>this.hide());

    
    // 총 스탯 표시 영역 (하단)
    // const statsText = this.scene.add.text(10, this.height - 80, '', {
    //   font: '12px Arial',
    //   fill: '#FFFFFF'
    // });
    // this.container.add(statsText);
    // this.totalStatsText = statsText;
    // this.updateTotalStats();
  }
  
  /**
   * 슬롯 생성
   */
  createSlot(slotKey, pos) {
    // 슬롯 배경
    const slot = skinRect(this.scene,this.container,pos.x,pos.y,66,66,'inventory_slot');
    slot.setStrokeStyle(2, 0x586681);
    slot.setInteractive({ useHandCursor: true });
    this.container.add(slot);
    
    // 슬롯 라벨
    const label = this.scene.add.text(pos.x+(pos.x<395?75:-75), pos.y, pos.label, {
      font: '13px Arial',
      fill: '#d6c6a7'
    });
    label.setOrigin(0.5);
    this.container.add(label);
    
    // 장비 아이콘 텍스트 (임시)
    const iconText = this.scene.add.text(pos.x, pos.y, '', {
      font: 'bold 12px Arial',
      fill: '#efd5a0'
    });
    iconText.setOrigin(0.5);
    this.container.add(iconText);
    
    this.slotGraphics[slotKey] = slot;
    this.slotTexts[slotKey] = iconText;
    
    // 클릭 이벤트
    slot.on('pointerdown', () => this.onSlotClick(slotKey));
    slot.on('pointerover', () => {
      slot.setStrokeStyle(2, 0xd9b77a);
      this.showTooltip(slotKey);
    });
    slot.on('pointerout', () => {
      slot.setStrokeStyle(2, 0x586681);
      this.hideTooltip();
    });
  }
  
  /**
   * 슬롯 클릭 처리
   */
  onSlotClick(slotKey) {
    const equipment = this.player.equipment.getEquipment(slotKey);
    
    if (equipment) {
      // Shift 클릭 시 강화 UI로 전송
      if (this.scene.input.keyboard.checkDown(this.scene.input.keyboard.addKey('SHIFT'), 0)) {
        if (this.scene.enhancementUI) {
          this.scene.enhancementUI.setSelectedEquipment(equipment);
          this.scene.enhancementUI.open();
          console.log('[EquipmentUI] 강화 UI로 장비 전송:', equipment.name);
          return;
        }
      }
      
      // 일반 클릭 시 장비 해제
      if (!this.player.inventory.canAddItem(equipment)) {
        this.player.scene.showNotification('인벤토리가 가득 찼습니다.', 0xF44336);
        return;
      }
      const unequipped = this.player.equipment.unequip(slotKey);
      if (unequipped) {
        this.player.inventory.addItem(unequipped, { countForQuest: false });
        
        // 인벤토리 UI 수동 업데이트 (이벤트가 작동하지 않을 경우를 대비)
        if (this.scene.inventoryUI && this.scene.inventoryUI.isOpen) {
          this.scene.inventoryUI.slotButtons.forEach(slotData => {
            this.scene.inventoryUI.updateSlot(slotData);
          });
        }
        
        this.scene.events.emit('log', `${unequipped.name}을(를) 해제했습니다.`);
      }
    }
    
    this.updateSlots();
  }
  
  /**
   * 슬롯 업데이트
   */
  updateSlots() {
    this.preview?.refresh();
    Object.keys(this.slotPositions).forEach(slotKey => {
      const equipment = this.player.equipment.getEquipment(slotKey);
      const text = this.slotTexts[slotKey];
      const icon = this.slotIcons[slotKey];
      
      if (equipment) {
        // 기존 아이콘 제거
        if (icon) {
          icon.destroy();
          this.slotIcons[slotKey] = null;
        }
        
        // 장비 아이콘 표시
        const pos = this.slotPositions[slotKey];
        if (equipment.icon && this.scene.textures.exists(equipment.icon)) {
          // 실제 아이콘 이미지 사용
          const newIcon = this.scene.add.image(pos.x, pos.y, equipment.icon);
          newIcon.setDisplaySize(49,49);
          this.container.add(newIcon);
          this.slotIcons[slotKey] = newIcon;
        }
        
        // 장비 이름 표시 제거 (아이콘이 없을 경우)
        text.setText('');
        text.setColor(equipment.getRarityColor());
      } else {
        // 장비가 없을 때 아이콘 제거
        if (icon) {
          icon.destroy();
          this.slotIcons[slotKey] = null;
        }
        text.setText('');
      }
    });
    
    const lines = (this.player.equipment.setProgress || []).map(set => `${set.name}  ${set.count}/${set.max}  ${set.active.length ? '◆ '+set.active.length+'단계' : '◇'}`);
    this.setText.setText(['세트 효과',...(lines.length?lines:['장착된 세트 효과 없음'])].join('\n'));
    const st=this.player.stats;this.summaryText.setText(['장비 요약','공격력  '+st.attack+'   ·   방어력  '+st.defense,'최대 HP  '+st.maxHp+'   ·   최대 MP  '+st.maxMp,'치명타  '+st.critRate+'%   ·   피해  '+st.critDamage+'%'].join('\n'));
  }
  
  /**
   * 드롭 처리
   */
  handleDrop(draggedItem, slotKey) {
    console.log(`[EquipmentUI] handleDrop 호출: slotKey=${slotKey}, item=`, draggedItem);
    if (!draggedItem || !draggedItem.item) return;
    
    const item = draggedItem.item;
    const sourceSlotIndex = draggedItem.slotIndex;
    
    // 장비 아이템인지 확인
    if (item.type !== 'weapon' && item.type !== 'helmet' && item.type !== 'armor' && 
        item.type !== 'gloves' && item.type !== 'boots' && item.type !== 'necklace' && 
        item.type !== 'ring' && item.type !== 'belt') {
      console.log('[EquipmentUI] 장비 아이템만 착용할 수 있습니다.');
      return;
    }
    
    // 슬롯 타입 확인
    const slotTypeMap = {
      weapon: 'weapon',
      helmet: 'helmet',
      armor: 'armor',
      gloves: 'gloves',
      boots: 'boots',
      necklace: 'necklace',
      ring_1: 'ring',
      ring_2: 'ring',
      belt: 'belt'
    };
    
    const requiredType = slotTypeMap[slotKey];
    if (item.type !== requiredType) {
      console.log(`[EquipmentUI] ${item.name}은(는) ${slotKey} 슬롯에 착용할 수 없습니다.`);
      return;
    }
    
    const inventory = this.player.inventory;
    if (inventory.slots[sourceSlotIndex] !== item || this.player.level < item.level) return;
    const oldEquipment = this.player.equipment.getEquipment(slotKey);
    if (!this.player.equipment.equipToSlot(slotKey, item)) return;
    inventory.slots[sourceSlotIndex] = oldEquipment || null;

    // UI 업데이트
    this.updateSlots();
    
    // 인벤토리 UI 업데이트
    if (this.scene.inventoryUI && this.scene.inventoryUI.isOpen) {
      this.scene.inventoryUI.slotButtons.forEach(slotData => {
        this.scene.inventoryUI.updateSlot(slotData);
      });
    }
  }
  
  /**
   * 툴팁 표시
   */
  getRarityStroke(equipment) { return parseInt(equipment.getRarityColor().slice(1), 16); }

  showTooltip(slotKey) {
    const equipment = this.player.equipment.getEquipment(slotKey);
    if (!equipment) return;
    
    if (this.tooltip) {
      this.tooltip.destroy();
    }
    
    const tooltipText = equipment.getTooltipText();
    const lines = tooltipText.split('\n');
    const maxWidth = 250;
    
    const bounds=this.container.getBounds();
    const tooltip = this.scene.add.container(bounds.right+10,bounds.top);
    
    // 배경
    const bg = this.scene.add.rectangle(0, 0, maxWidth, lines.length * 18 + 20, 0x1a1a2e, 0.95);
    bg.setOrigin(0);
    bg.setStrokeStyle(2, this.getRarityStroke(equipment));
    tooltip.add(bg);
    
    // 텍스트
    const text = this.scene.add.text(10, 10, tooltipText, {
      font: '12px Arial',
      fill: '#FFFFFF',
      wordWrap: { width: maxWidth - 20 }
    });
    tooltip.add(text);
    bg.height = text.height + 20;
    const cam = this.scene.cameras.main;
    tooltip.x = Math.max(0, Math.min(tooltip.x, cam.width-maxWidth));
    tooltip.y = Math.max(0, Math.min(tooltip.y, cam.height-bg.height));
    tooltip.setDepth(2000);
    this.tooltip = tooltip;
  }
  
  /**
   * 툴팁 숨김
   */
  hideTooltip() {
    if (this.tooltip) {
      this.tooltip.destroy();
      this.tooltip = null;
    }
  }
  
  /**
   * 이벤트 설정
   */
  setupEvents() {
    this.player.scene.events.on('equipment:changed', this.onEquipmentChanged, this);
    this.container.once('destroy', () => {
      this.player.scene.events.off('equipment:changed', this.onEquipmentChanged, this);
    });
  }

  onEquipmentChanged() {
    if (this.container?.visible) this.updateSlots();
  }

  show() {
    if (!this.container) return;
    this.container.setVisible(true);
    this.updateSlots();
  }

  hide() {
    if (!this.container) return;
    this.container.setVisible(false);
    this.hideTooltip();
  }

  toggle() {
    if (this.container?.visible) this.hide();
    else this.show();
  }

  isVisible() { return Boolean(this.container?.visible); }

  destroy() {
    this.player.scene.events.off('equipment:changed', this.onEquipmentChanged, this);
    this.hideTooltip();
    if (this.container) this.container.destroy();
    this.container = null;
  }

  /** 메뉴 드래그 기능 설정 */
  setupMenuDrag(menuBg){panelDrag(this,menuBg);}
}
