import Phaser from 'phaser';
import {panelSkin,skinRect,closeSkin,part} from './ChronicleTheme.js';
import {frameTitleY,pageItems} from './ChronicleLayout.js';
/**
 * QuestUI - 퀘스트 목록 UI
 */
export class QuestUI extends Phaser.GameObjects.Container {
  constructor(scene) {
    super(scene, 0, 0);
    
    this.scene = scene;
    this.player = scene.player;
    this.isOpen = false;
    
    // UI 생성
    this.createUI();
    
    // 이벤트 리스너
    this.setupEventListeners();
    
    // 초기에는 숨김
    this.setVisible(false);
    
    scene.add.existing(this);this.setDepth(1050);
  }

  /**
   * UI 생성
   */
  createUI() {
    const screenWidth = this.scene.cameras.main.width;
    const screenHeight = this.scene.cameras.main.height;
    const centerX = screenWidth / 2;
    const centerY = screenHeight / 2;
    
    // 화면 크기에 맞춰 동적 조정 (최대 1100x700, 최소 700x500)
    const uiWidth=1000,uiHeight=650;
    const resize=()=>{
      const cam=this.scene.cameras.main;
      const scale=Math.min(1,Math.max(1,cam.width-16)/uiWidth,Math.max(1,cam.height-16)/uiHeight);
      this.setScale(scale).setPosition(cam.width/2-centerX*scale,cam.height/2-centerY*scale);
    };
    this.scene.scale.on('resize',resize);this.once('destroy',()=>this.scene?.scale.off('resize',resize));resize();
    const listWidth = uiWidth * 0.35; // 너비 증가
    const detailWidth = uiWidth * 0.55; // 너비 증가
    
    // 배경
    this.bg=panelSkin(this.scene,this,centerX,centerY,uiWidth,uiHeight,.5,true,'quest_frame');this.bg.setInteractive();
    
    // 제목
    const titleFontSize=28;
    this.titleText = this.scene.add.text(centerX, frameTitleY(centerY-uiHeight/2,uiHeight,'quest_frame'), '퀘스트 목록 (L)', {
      font: `bold ${titleFontSize}px Arial`,
      fill: '#FFD700'
    });
    this.titleText.setOrigin(0.5);

    this.add(this.titleText);
    
    // 탭 (진행 중 / 완료 가능 / 가능 / 완료)
    this.questPage=0;this.currentTab = 'active'; // active, completable, available, completed
    this.createTabs(centerX, centerY, uiWidth, uiHeight);
    
    // 퀘스트 리스트 영역
    const listX = centerX-uiWidth/2+listWidth/2+42; // 오른쪽으로 이동
    const listY = centerY + 65; // 탭 아래에 적절한 간격으로 배치
    const listHeight = uiHeight * 0.64; // 높이 증가
    this.questListBg = skinRect(this.scene,this,listX,listY,listWidth,listHeight,'inset');
    this.add(this.questListBg);
    
    // 퀘스트 상세 영역
    const detailX = centerX+uiWidth/2-detailWidth/2-42; // 오른쪽으로 이동
    this.questDetailBg = skinRect(this.scene,this,detailX,listY,detailWidth-10,listHeight,'inset');
    this.add(this.questDetailBg);
    
    // 퀘스트 리스트 항목들
    this.questItems = [];
    this.listHeading=this.scene.add.text(listX,listY-listHeight/2+25,'퀘스트 목록',{font:'bold 19px Arial',color:'#f6d99a'}).setOrigin(.5);this.add(this.listHeading);
    this.createQuestList(listX, centerY, uiWidth, uiHeight);
    const navY=listY+listHeight/2-23;
    this.pageLabel=this.scene.add.text(listX,navY,'1 / 1',{font:'bold 15px Arial',color:'#ffe1a4'}).setOrigin(.5);this.add(this.pageLabel);
    this.pageNav=[-1,1].map(dir=>{const x=listX+dir*65,bg=skinRect(this.scene,this,x,navY,40,28,'dark_button');this.add(bg);this.add(this.scene.add.text(x,navY,dir<0?'‹':'›',{font:'bold 22px Arial',color:'#fff'}).setOrigin(.5));bg.setInteractive({useHandCursor:true}).on('pointerup',()=>{this.questPage+=dir;this.updateQuestList();});return {dir,bg};});
    
    // 퀘스트 상세 텍스트
    const detailFontSize=18;
    this.detailTitle=this.scene.add.text(detailX,listY-listHeight/2+30,'',{font:'bold 23px Arial',color:'#ffe3a0'}).setOrigin(.5);this.add(this.detailTitle);
    part(this.scene,this,'divider',detailX,listY-listHeight/2+53,detailWidth-70,9);
    this.questDetailText = this.scene.add.text(detailX-detailWidth/2+30, listY-listHeight/2+67, '', {
      font: `${detailFontSize}px Arial`,
      fill: '#FFFFFF',
      align: 'left',
      wordWrap: { width: detailWidth - 60 }, lineSpacing:3
    });
    this.questDetailText.setOrigin(0, 0);
    this.add(this.questDetailText);
    this.detailMaxHeight=82;
    const section=(heading,y,h)=>{part(this.scene,this,'inset',detailX,y+h/2,detailWidth-52,h);const title=this.scene.add.text(detailX-detailWidth/2+38,y+10,heading,{font:'bold 18px Arial',color:'#ffe0a0'});this.add(title);const body=this.scene.add.text(detailX-detailWidth/2+38,y+35,'',{font:'16px Arial',color:'#f4f5ff',wordWrap:{width:detailWidth-80},lineSpacing:2});this.add(body);return body;};
    this.objectiveText=section('목표',listY-listHeight/2+153,79);
    this.rewardText=section('보상',listY-listHeight/2+240,125);
    
    // 버튼 영역
    const buttonSpacing = detailWidth / 3;
    const buttonY = listY + listHeight / 2 - 30;
    this.acceptButton = this.createButton(detailX + detailWidth / 2 - 70, buttonY, '수락', () => this.acceptSelectedQuest());
    this.add(this.acceptButton);
    
    this.completeButton = this.createButton(detailX, buttonY, '완료', () => this.completeSelectedQuest());
    this.add(this.completeButton);
    
    this.abandonButton = this.createButton(detailX + detailWidth / 2 - 70, buttonY, '포기', () => this.abandonSelectedQuest());
    this.add(this.abandonButton);
    
    // 닫기 버튼
    this.closeButton=closeSkin(this.scene,this,centerX+uiWidth/2-42,centerY-uiHeight/2+uiHeight*.15,40).setInteractive({useHandCursor:true}).on('pointerup',()=>this.close());
    this.add(this.closeButton);
    
    // 선택된 퀘스트
    this.selectedQuest = null;
    this.selectedQuestIndex = -1;
  }

  /**
   * 탭 생성
   */
  createTabs(centerX, centerY, uiWidth, uiHeight) {
    const tabSpacing=uiWidth*.18; // 4개 탭을 균등하게 배치
    const tabs = [
      {key:'all',label:'전체',x:-tabSpacing*2},
      { key: 'active', label: '진행 중', x: -tabSpacing },
      { key: 'completable', label: '완료 가능', x: 0 },
      { key: 'available', label: '수락 가능', x: tabSpacing },
      { key: 'completed', label: '완료', x: tabSpacing*2 }
    ];
    
    this.tabButtons = [];
    
    tabs.forEach(tab => {
      const x = centerX + tab.x + 5;
      const y = centerY - uiHeight / 2 + 146; // 탭 좌표 동적 조정
      
      const tabWidth = uiWidth * 0.165;
      const tabHeight = 40;
      const bg = skinRect(this.scene,this,x,y,tabWidth,tabHeight,'dark_button');
      bg.setInteractive({ useHandCursor: true });
      
      const tabFontSize = Math.max(12, Math.min(16, tabWidth / 10));
      const text = this.scene.add.text(x, y, tab.label, {
        font: `bold ${tabFontSize}px Arial`,
        fill: '#FFFFFF'
      });
      text.setOrigin(0.5);
      
      bg.on('pointerover', () => {
        if (this.currentTab !== tab.key) {
          bg.setRoyalState(false,true);
        }
      });
      
      bg.on('pointerout', () => {
        if (this.currentTab !== tab.key) {
          bg.setRoyalState(false,false);
        }
      });
      
      bg.on('pointerdown', () => {
        this.switchTab(tab.key);
      });
      
      this.add(bg);
      this.add(text);
      
      this.tabButtons.push({ key: tab.key, bg, text });
    });
    
    // 초기 탭 선택
    this.updateTabStyle();
  }

  /**
   * 탭 전환
   */
  switchTab(tabKey) {
    this.currentTab=tabKey;this.questPage=0;this.selectedQuest=null;this.selectedQuestIndex=-1;
    this.updateTabStyle();
    this.updateQuestList();
  }

  /**
   * 탭 스타일 업데이트
   */
  updateTabStyle() {
    this.tabButtons.forEach(tab => {
      if (tab.key === this.currentTab) {
        tab.bg.setRoyalState(true);
        tab.text.setColor('#ffe9b4');
      } else {
        tab.bg.setRoyalState(false);
        tab.text.setColor('#FFFFFF');
      }
    });
  }

  /**
   * 퀘스트 리스트 생성
   */
  createQuestList(listX, centerY, uiWidth, uiHeight) {
    const listHeight = uiHeight * 0.64; // 실제 배경 높이와 맞춤
    const startY = centerY+65-listHeight/2+65; // 리스트 시작 위치
    const itemHeight = 62; // 항목 높이 증가
    const maxItems = Math.max(1,Math.floor((listHeight-78)/itemHeight));
    
    for (let i = 0; i < maxItems; i++) {
      const itemY = startY + i * itemHeight;
      
      // 리스트 아이템 너비를 동적으로 계산
      const listWidth = uiWidth * 0.35; // 실제 배경 너비와 맞춤
      const itemYOffset = 0; // 세트 전체를 더 아래로 이동
      const bg=skinRect(this.scene,this,listX,itemY+itemYOffset+8,listWidth-36,itemHeight-8,'quest_row');
      bg.setInteractive({ useHandCursor: true });
      
      // 폰트 크기 동적 조정
      const itemFontSize=17;
      const nameText = this.scene.add.text(listX-listWidth/2+30, itemY - 6 + itemYOffset, '', {
        font: `bold ${itemFontSize}px Arial`,
        fill: '#FFFFFF'
      });
      nameText.setOrigin(0, 0.5);
      
      const infoFontSize=13;
      const infoText = this.scene.add.text(listX-listWidth/2+30, itemY+17+itemYOffset, '', {
        font: `${infoFontSize}px Arial`,
        fill: '#AAAAAA'
      });
      infoText.setOrigin(0, 0.5);
      
      bg.on('pointerover', () => {
        bg.setRoyalState(this.selectedQuestIndex===i,true);
      });
      
      bg.on('pointerout', () => {
        if (this.selectedQuestIndex !== i) {
          bg.setRoyalState(false);
        }
      });
      
      bg.on('pointerdown', () => {
        this.selectQuest(i);
      });
      
      this.add(bg);
      this.add(nameText);
      this.add(infoText);
      
      this.questItems.push({ bg, nameText, infoText, quest: null });
    }
  }

  /**
   * 버튼 생성
   */
  createButton(x, y, text, callback) {
    const container = this.scene.add.container(x, y);
    
    const bg = skinRect(this.scene,container,0,0,100,40,'dark_button');
    if(text==='수락'||text==='완료')bg.setRoyalState(true);
    bg.setInteractive({ useHandCursor: true });
    
    const buttonText = this.scene.add.text(0, 0, text, {
      font: 'bold 16px Arial',
      fill: '#FFFFFF'
    });
    buttonText.setOrigin(0.5);
    
    bg.on('pointerover', () => {
      bg.setFillStyle(0xe8bc72,.18);
    });
    
    bg.on('pointerout', () => {
      bg.setFillStyle(0x111a30,0);
    });
    
    bg.on('pointerdown', () => {
      callback();
    });
    
    container.add(bg);
    container.add(buttonText);
    
    return container;
  }

  /**
   * 이벤트 리스너 설정
   */
  setupEventListeners() {
    this.questListeners=[];const listen=(name,fn)=>{this.player.scene.events.on(name,fn);this.questListeners.push([name,fn]);};
    // 퀘스트 수락
    listen('quest:accepted', (quest) => {
      console.log('[QuestUI] 퀘스트 수락:', quest.name);
      this.updateQuestList();
      this.showNotification(`퀘스트 수락: ${quest.name}`, 0x4CAF50);
    });
    
    // 퀘스트 진행도
    listen('quest:progress', (quest, objective) => {
      console.log('[QuestUI] 퀘스트 진행:', quest.name, objective);
      if (this.isOpen) {
        this.updateQuestList();
        this.updateQuestDetail();
      }
    });
    
    // 퀘스트 완료
    listen('quest:completed', (quest) => {
      console.log('[QuestUI] 퀘스트 완료:', quest.name);
      this.updateQuestList();
      this.showNotification(`퀘스트 완료: ${quest.name}`, 0xFFD700);
    });
    
    // 퀘스트 해금
    listen('quest:unlocked', (quests) => {
      console.log('[QuestUI] 새 퀘스트 해금:', quests.length);
      this.updateQuestList();
    });
  }

  /**
   * 열기
   */
  open() {
    this.isOpen = true;
    this.setVisible(true);
    this.updateQuestList();
  }

  /**
   * 닫기
   */
  close() {
    this.isOpen = false;
    this.setVisible(false);
  }

  /**
   * 토글
   */
  toggle() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  /**
   * 퀘스트 리스트 업데이트
   */
  updateQuestList() {
    if (!this.player || !this.player.questManager) return;
    
    let quests = [];
    
    switch (this.currentTab) {
      case 'all': quests=[...this.player.questManager.getActiveQuests(),...this.player.questManager.getAvailableQuests(),...this.player.questManager.completedQuests];break;
      case 'active':
        quests = this.player.questManager.getActiveQuests().filter(q => !q.isAllObjectivesComplete());
        break;
      case 'completable':
        quests = this.player.questManager.getActiveQuests().filter(q => q.isAllObjectivesComplete());
        break;
      case 'available':
        quests = this.player.questManager.getAvailableQuests();
        break;
      case 'completed':
        quests = this.player.questManager.completedQuests;
        break;
    }
    
    const previousId=this.selectedQuest?.id;
    this.listHeading.setText('퀘스트 목록  ('+quests.length+')');
    const result=pageItems(quests,this.questPage,this.questItems.length);this.questPage=result.index;quests=result.items;
    this.pageLabel.setText((result.index+1)+' / '+result.pages);
    for(const {dir,bg} of this.pageNav){const enabled=result.index+dir>=0&&result.index+dir<result.pages;bg.royalArt.setAlpha(enabled?1:.35);if(enabled)bg.setInteractive({useHandCursor:true});else bg.disableInteractive();}
    // 리스트 항목 업데이트
    this.questItems.forEach((item, index) => {
      if (index < quests.length) {
        const quest = quests[index];
        item.quest = quest;
        
        item.nameText.setText(quest.name);
        item.infoText.setText(`Lv.${quest.level} · ${{hunt:'사냥',collect:'수집',talk:'대화'}[quest.type]||quest.type}`);
        
        item.bg.setVisible(true);item.bg.royalArt.setVisible(true);item.bg.setRoyalState(false);
        item.nameText.setVisible(true);
        item.infoText.setVisible(true);
        
        // 완료 가능한 퀘스트는 금색 표시
        if (quest.isAllObjectivesComplete() && quest.status === 'active') {
          item.nameText.setColor('#FFD700');
        } else {
          item.nameText.setColor('#FFFFFF');
        }
      } else {
        item.quest = null;
        item.bg.setVisible(false);item.bg.royalArt.setVisible(false);
        item.nameText.setVisible(false);
        item.infoText.setVisible(false);
      }
    });
    
    // 첫 번째 퀘스트 선택
    if (quests.length > 0) {
      this.selectQuest(Math.max(0,quests.findIndex(q=>q.id===previousId)));
    } else {
      this.selectedQuest = null;
      this.selectedQuestIndex = -1;
      this.updateQuestDetail();
    }
  }

  /**
   * 퀘스트 선택
   */
  selectQuest(index) {
    // 이전 선택 해제
    if (this.selectedQuestIndex >= 0 && this.selectedQuestIndex < this.questItems.length) {
      this.questItems[this.selectedQuestIndex].bg.setRoyalState(false);
    }
    
    // 새 선택
    this.selectedQuestIndex = index;
    this.selectedQuest = this.questItems[index].quest;
    
    if (this.selectedQuest) {
      this.questItems[index].bg.setRoyalState(true);
      this.updateQuestDetail();
    }
  }

  /**
   * 퀘스트 상세 업데이트
   */
  updateQuestDetail() {
    if (!this.selectedQuest) {
      this.detailTitle.setText('퀘스트 정보');
      this.questDetailText.setFontSize(18).setText('선택된 퀘스트가 없습니다.\n다른 탭에서 퀘스트를 확인하세요.');this.objectiveText.setText('—');this.rewardText.setText('—');
      this.acceptButton.setVisible(false);
      this.completeButton.setVisible(false);
      this.abandonButton.setVisible(false);
      return;
    }
    
    const quest = this.selectedQuest;
    this.detailTitle.setText(quest.name);
    const giver=quest.giver==='village_chief'?'마을 촌장':quest.giver;
    this.questDetailText.setFontSize(17).setText('권장 Lv. '+quest.level+'  ·  의뢰인 '+giver+'\n'+quest.description);
    this.objectiveText.setFontSize(16).setText(quest.objectives.map(o=>(o.current>=o.required?'✓ ':'○ ')+o.description+'  ('+o.current+' / '+o.required+')').join('\n'));
    this.rewardText.setFontSize(16).setText(['경험치  '+quest.rewards.exp,'골드  '+quest.rewards.gold,...(quest.rewards.items||[]).map(i=>i.name+' × '+i.quantity)].join('\n'));
    for(const [t,max] of [[this.questDetailText,80],[this.objectiveText,40],[this.rewardText,84]])for(let n=17;n>12&&t.height>max;n--)t.setFontSize(n-1);

    // 버튼 표시 여부
    this.acceptButton.setVisible(quest.status === 'available');
    this.completeButton.setVisible(quest.status === 'active' && quest.isAllObjectivesComplete());
    this.abandonButton.setVisible(quest.status === 'active');
  }

  /**
   * 선택한 퀘스트 수락
   */
  acceptSelectedQuest() {
    if (!this.selectedQuest || !this.player.questManager) return;
    
    const success = this.player.questManager.acceptQuest(this.selectedQuest.id);
    if (success) {
      console.log('[QuestUI] 퀘스트 수락 성공:', this.selectedQuest.name);
      // UI 업데이트
      this.updateQuestList();
    } else {
      console.warn('[QuestUI] 퀘스트 수락 실패:', this.selectedQuest.name);
    }
  }

  /**
   * 선택한 퀘스트 완료
   */
  completeSelectedQuest() {
    if (!this.selectedQuest || !this.player.questManager) return;
    
    const success = this.player.questManager.completeQuest(this.selectedQuest.id);
    if (success) {
      console.log('[QuestUI] 퀘스트 완료 성공:', this.selectedQuest.name);
      // UI 업데이트
      this.updateQuestList();
    } else {
      console.warn('[QuestUI] 퀘스트 완료 실패:', this.selectedQuest.name);
    }
  }

  /**
   * 선택한 퀘스트 포기
   */
  abandonSelectedQuest() {
    if (!this.selectedQuest || !this.player.questManager) return;
    
    // 퀘스트 포기 기능 (추후 구현)
    console.log('[QuestUI] 퀘스트 포기:', this.selectedQuest.name);
    this.showNotification('퀘스트 포기 기능은 준비 중입니다.', 0xFF5555);
  }

  /**
   * 알림 표시
   */
  showNotification(message, color = 0xFFFFFF) {
    const centerX = this.scene.cameras.main.width / 2;
    const y = 100;
    
    const text = this.scene.add.text(centerX, y, message, {
      font: 'bold 18px Arial',
      fill: `#${color.toString(16).padStart(6, '0')}`,
      stroke: '#000000',
      strokeThickness: 3
    });
    text.setOrigin(0.5);
    text.setDepth(10000);
    
    this.scene.tweens.add({
      targets: text,
      y: y - 50,
      alpha: 0,
      duration: 2000,
      ease: 'Power2',
      onComplete: () => text.destroy()
    });
  }

  /**
   * 정리
   */
  destroy() {
    for(const [name,fn] of this.questListeners||[])this.player?.scene?.events.off(name,fn);
    super.destroy();
  }
}
