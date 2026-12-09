import Phaser from 'phaser';
import { DataManager } from '../managers/DataManager.js';
import { VFX_ATLASES } from '../render/VFXAtlases.js';
import { PROP_KEYS } from '../world/WorldVisualData.js';
import { ART_CONFIG_KEY, assetMode,BASIC_CLASSES } from '../config/ArtRevision.js';
import { makeFrontBackdrop,frontPanel } from '../ui/FrontTheme.js';

/**
 * PreloadScene - 에셋 프리로드 씬
 * 게임에 필요한 모든 에셋을 로드
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  preload() {
    this.loadingStage=0;
    this.createLoadingScreen();
    this.loadAssets();
    this.loadGameData();
  }

  async create() {
    console.log('[PreloadScene] 에셋 로딩 완료');

    // 게임 데이터 로딩 대기
    this.loadingStage=1;
    this.loadingStatus?.setText('게임 데이터 불러오는 중…');
    this.drawLoadingProgress?.(0);
    await this.dataManager.loadAllData();

    // 아이템 아이콘 로드
    this.loadItemIcons();
    
    // 스킬 아이콘 로드
    this.loadSkillIcons();
    
    // 로더를 시작하고 완료 대기 (아이템 아이콘이 큐에 있을 경우에만 동작)
    if(this.load.list.size>0)await new Promise(resolve=>{this.load.once('complete',resolve);this.load.start();});
    this.drawLoadingProgress?.(1);
    this.game.events.emit('icons:loaded');
    const vfx=Object.entries(VFX_ATLASES).filter(([id,a])=>this.textures.exists('vfx_'+id)&&this.textures.get('vfx_'+id).has(a.frameCount-1)).length;
    const icons=this.dataManager.getAllSkills().filter(s=>BASIC_CLASSES.some(k=>s.id.startsWith(k+'_'))&&this.textures.exists(s.id)).length;
    this.registry.set('artReport',{vfx,icons,revision:assetMode(this)?3:2});

    // MainMenuScene으로 전환
    this.scene.start('MainMenuScene');
  }

  createLoadingScreen(){
    const {width:w,height:h}=this.cameras.main;
    makeFrontBackdrop(this,'art3_loading');
    const y=h*.65,bw=Math.min(650,w*.72);
    frontPanel(this,w/2,y+54,bw+60,146);
    this.loadingStatus=this.add.text(w/2,y-8,'월드 리소스 불러오는 중…',{font:'bold 20px Arial',color:'#f3deb4'}).setOrigin(.5);
    const bar=this.add.graphics(),percent=this.add.text(w/2,y+55,'0%',{font:'bold 17px Arial',color:'#dcf6ff'}).setOrigin(.5);
    let last=0;
    const draw=value=>{
      last=Math.max(last,Math.min(1,this.loadingStage? .82+.18*value:.82*value));
      bar.clear().fillStyle(0x111e31,1).fillRoundedRect(w/2-bw/2,y+24,bw,20,8);
      bar.lineStyle(1,0xb89a67,1).strokeRoundedRect(w/2-bw/2,y+24,bw,20,8);
      if(last>0)bar.fillStyle(0x48bbdc,1).fillRoundedRect(w/2-bw/2+3,y+27,(bw-6)*last,14,6);
      percent.setText(Math.floor(last*100)+'%');
    };
    this.drawLoadingProgress=draw;
    draw(0);this.load.on('progress',draw);
    this.events.once('shutdown',()=>this.load.off('progress',draw));
  }

  loadAssets() {
    // 타일맵 및 타일셋 로드
    this.load.image('grassland_tileset', 'assets/tilesets/grassland_tileset.png');
    this.load.svg('world_tileset_v2','assets/tilesets/world_v2.svg');
    for(const key of PROP_KEYS)this.load.svg('world_'+key,'assets/images/environment/'+key+'.svg');
    this.load.tilemapTiledJSON('town', 'assets/tilemaps/town.json');
    this.load.tilemapTiledJSON('field', 'assets/tilemaps/field.json');

    // 화살 이미지 로드
    this.load.image('arrow', 'assets/images/projectiles/arrow.png');

    // 캐릭터 스프라이트 로드
    this.loadCharacterSprites();
    for(const [id,atlas] of Object.entries(VFX_ATLASES)){
      this.load.spritesheet('vfx_'+id,atlas.path,{frameWidth:atlas.frameSize,frameHeight:atlas.frameSize,endFrame:atlas.frameCount-1});
    }

    // 아이템 아이콘 로드 (DataManager가 초기화되기 전에 로드할 수 없으므로 create에서 처리)
  }

  loadGameData() {
    // DataManager 초기화
    this.dataManager = DataManager.getInstance();
  }

  loadItemIcons() {
    const items = this.dataManager.getAllItems();
    const equipments = this.dataManager.getAllEquipments();

    console.log('[PreloadScene] 아이콘 로드 시작');

    // 아이템 아이콘 로드
    items.forEach(item => {
      if (item.icon) {
        console.log(`[PreloadScene] 아이템 아이콘 로드: ${item.icon}`);
        this.load.image(item.icon, `assets/images/items/${item.icon}.png`);
      }
    });

    // 장비 아이콘 로드
    equipments.forEach(equipment => {
      if (equipment.icon) {
        console.log(`[PreloadScene] 장비 아이콘 로드: ${equipment.icon}`);
        this.load.image(equipment.icon, `assets/images/items/${equipment.icon}.png`);
      }
      // Optional authored per-class overlay atlases (same 96-frame layout as the base).
      for (const [visualClass, path] of Object.entries(equipment.appearanceAtlases || {})) {
        if (!['warrior','archer','mage','rogue'].includes(visualClass)) continue;
        if (typeof path !== 'string' || !path.startsWith('assets/images/equipment/')) continue;
        this.load.spritesheet(`equipment_visual_${visualClass}_${equipment.id}`, path, {
          frameWidth: 96, frameHeight: 80, endFrame: 95
        });
      }
    });

    console.log('[PreloadScene] 아이콘 로드 완료');
  }

  /**
   * 스킬 아이콘 로드
   */
  loadSkillIcons() {
    const skills = this.dataManager.getAllSkills();

    console.log('[PreloadScene] 스킬 아이콘 로드 시작');

    // 스킬 아이콘 로드
    skills.forEach(skill => {
      const iconKey = skill.id;
      console.log(`[PreloadScene] 스킬 아이콘 로드: ${iconKey}`);
      const newArt=assetMode(this)&&this.cache.json.get(ART_CONFIG_KEY)?.icons?.includes(iconKey);
      this.load.image(iconKey,newArt?`assets/images/ui/art_v3/skills/${iconKey}.png`:`assets/images/skills/${iconKey}.png`);
    });

    console.log('[PreloadScene] 스킬 아이콘 로드 완료');
  }

  /**
   * 캐릭터 스프라이트 로드
   */
  loadCharacterSprites() {
    // One atlas per playable class. Hidden classes may reuse a base-class atlas.
    const revision=assetMode(this);
    for(const key of BASIC_CLASSES)this.load.spritesheet('class_'+key,`assets/images/characters/${revision?'classes_v3':'classes'}/${key}.png`,{frameWidth:96,frameHeight:80,endFrame:revision?127:95});

    // Original concept-derived monster atlas strips, 10 frames each.
    const monsters = { slime: 32, wolf: 32, goblin: 32, goblin_warrior: 32, harpy: 48, ogre: 48, golden_gryphon: 48 };
    Object.entries(monsters).forEach(([key, size]) => {
      const file = key === 'golden_gryphon' ? 'golden_griffon' : key;
      this.load.spritesheet(key, `assets/images/characters/monsters/${file}.png`, {
        frameWidth: size, frameHeight: size, endFrame: 9
      });
    });

    // 마법사 공격 효과
    this.load.image('mage_attack', 'assets/images/characters/MageAttack.png');

    console.log('[PreloadScene] 캐릭터 스프라이트 로드 완료');
  }
}
