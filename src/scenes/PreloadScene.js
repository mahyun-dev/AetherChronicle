import {loadMotionArt,normalizePortraits} from '../config/MotionArt.js';
import {buildFemaleArt,buildMaleArt} from '../config/GenderArt.js';
import {assetURL} from '../config/AssetURL.js';
import Phaser from 'phaser';
import { DataManager } from '../managers/DataManager.js';
import { ILLUSTRATED_VFX,hasIllustratedVFX } from '../render/FrameVFX.js';
import { PROP_KEYS } from '../world/WorldVisualData.js';
import { ART_CONFIG_KEY, assetMode,BASIC_CLASSES } from '../config/ArtRevision.js';
import { makeFrontBackdrop,frontPanel,fullFrontArt } from '../ui/FrontTheme.js';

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
    this.load.on('loaderror',file=>console.error('[Asset load failed]',file.key,file.url));
    this.createLoadingScreen();
    this.loadAssets();
    this.loadGameData();
  }

  async create() {
    console.log('[PreloadScene] 에셋 로딩 완료');

    const authored=await loadMotionArt(this);
    buildFemaleArt(this);buildMaleArt(this);normalizePortraits(this);
    this.registry.set('authoredMotionClasses',authored);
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
    const icons=this.dataManager.getAllSkills().filter(s=>BASIC_CLASSES.some(k=>s.id.startsWith(k+'_'))&&this.textures.exists(s.id)).length;
    const illustrated=Object.keys(ILLUSTRATED_VFX).filter(id=>hasIllustratedVFX(this,id)).length;
    const classes=BASIC_CLASSES.filter(k=>this.textures.exists('class_'+k)&&this.textures.get('class_'+k).has(127)).length;
    const monsters=['slime','wolf','goblin','goblin_warrior','harpy','ogre','golden_gryphon'].filter(k=>this.textures.exists(k)&&this.textures.get(k).has(9)).length;
    const newIcons=this.dataManager.getAllSkills().filter(s=>this.cache.json.get(ART_CONFIG_KEY)?.icons?.includes(s.id)&&this.textures.exists(s.id)).length;
    this.registry.set('artReport',{vfx:illustrated,icons,illustrated,revision:6,classes,monsters,newIcons});
    console.info('[Art assets]',this.registry.get('artReport'));

    // MainMenuScene으로 전환
    this.scene.start('MainMenuScene');
  }

  createLoadingScreen(){
    const {width:w,height:h}=this.cameras.main;
    const art=fullFrontArt(this,'art4_loading');
    if(!art)makeFrontBackdrop(this,'art3_loading');
    const y=art?art.y+art.height*.698:h*.65;
    const bh=art?Math.max(11,art.height*.032):20;
    const bw=art?art.width*.47:Math.min(650,w*.72);
    const offset=art?art.height*.045:24;
    if(!art)frontPanel(this,w/2,y+54,bw+60,146);
    const font=Math.max(12,Math.min(23,(art?.height||h)*.032));
    this.loadingStatus=this.add.text(w/2,y,'월드 리소스 불러오는 중…',{font:'bold '+font+'px Arial',color:'#f7dfab',stroke:'#182236',strokeThickness:2}).setOrigin(.5);
    const bar=this.add.graphics(),percent=this.add.text(w/2,y+offset+bh/2,'0%',{font:'bold '+Math.max(11,Math.min(17,bh*.62))+'px Arial',color:'#ffffff',stroke:'#092542',strokeThickness:3}).setOrigin(.5).setDepth(2);
    if(art)this.add.text(w/2,art.y+art.height*.813,'WASD 이동 · Shift 달리기 · 1 / 2 / 3 / R 스킬',{font:Math.max(11,Math.min(16,art.height*.021))+'px Arial',color:'#d1dded'}).setOrigin(.5);
    let last=0;
    const draw=value=>{
      last=Math.max(last,Math.min(1,this.loadingStage? .82+.18*value:.82*value));
      const l=w/2-bw/2,top=y+offset,fill=(bw-6)*last;
      bar.clear().fillStyle(0x060e22,1).fillRoundedRect(l,top,bw,bh,bh/2);
      bar.lineStyle(2,0xc9a15d,1).strokeRoundedRect(l,top,bw,bh,bh/2);
      if(fill>0){
        bar.fillStyle(0x1766c5,1).fillRoundedRect(l+3,top+3,fill,bh-6,Math.min((bh-6)/2,fill/2));
        bar.fillStyle(0x63d7ff,.88).fillRect(l+4,top+4,Math.max(0,fill-2),Math.max(1,(bh-8)*.42));
        if(fill>8){bar.fillStyle(0xbaf8ff,.9).fillCircle(l+2+fill,top+bh/2,Math.min(4,bh*.2));}
      }
      percent.setText(Math.floor(last*100)+'%');
    };
    this.drawLoadingProgress=draw;
    draw(0);this.load.on('progress',draw);
    this.events.once('shutdown',()=>this.load.off('progress',draw));
  }

  loadAssets() {
    this.load.json('motion_v53_manifest',assetURL('assets/images/characters/motion_v53/manifest.json'));
    this.load.image('male_replacement_source',assetURL('assets/images/characters/male/archer_mage.webp'));
    this.load.image('female_direction_source',assetURL('assets/images/characters/female/directions.webp'));
    this.load.image('female_portrait_source',assetURL('assets/images/characters/female/portraits.webp'));
    for(const key of ['hero_warrior','hero_mage','hero_archer','hero_rogue','forge_glow'])this.load.image('royal_'+key,assetURL('assets/images/ui/royal/v40/'+key+'.webp'));
    for(const key of ['hero_ring','sapphire_button','dark_button','status_panel'])this.load.svg('royal_'+key,assetURL('assets/images/ui/royal/v40/'+key+'.svg'));
    for(const key of ["button","button_selected","close","close_hover","corner","crystal","divider","edge","hotbar","inset","keycap","menu_button","pedestal","plaque","portrait","slot","slot_hover","surface"])this.load.image('royal_'+key,assetURL('assets/images/ui/royal/illustrated/'+key+'.webp'));
    this.load.image('royal_crest',assetURL('assets/images/ui/royal/crest.webp'));
    this.load.svg('royal_minimap_ring',assetURL('assets/images/ui/royal/minimap_ring.svg'));
    for(const key of ["inventory_frame","equipment_frame","equipment_stage","quest_frame","quest_row","quest_row_selected","stats_emblem","forge_anvil","forge_panel","dialogue_frame","map_ring","inventory_slot","inventory_slot_hover"])this.load.image('royal_'+key,assetURL('assets/images/ui/royal/v38/'+key+'.webp'));
    for(const key of ['forge_link','bar_track','bar_hp','bar_mp','bar_exp'])this.load.svg('royal_'+key,assetURL('assets/images/ui/royal/'+key+'.svg'));
    for(const key of ['inventory','equipment','skills','quests','stats','enhance'])this.load.image('royal_icon_'+key,assetURL('assets/images/ui/royal/icons/'+key+'.webp'));
    this.load.svg('pause_control',assetURL('assets/images/ui/pause_control.svg'));
    for(const key of ['panel','slot',0,1,2,3,4,5])this.load.svg('chronicle_'+key,assetURL('assets/images/ui/chronicle_'+key+'.svg'));
    // 타일맵 및 타일셋 로드
    this.load.image('grassland_tileset', assetURL('assets/tilesets/grassland_tileset.png'));
    this.load.svg('world_tileset_v2',assetURL('assets/tilesets/world_v2.svg'));
    for(const key of PROP_KEYS)this.load.svg('world_'+key,assetURL('assets/images/environment/'+key+'.svg'));
    this.load.tilemapTiledJSON('town', assetURL('assets/tilemaps/town.json'));
    this.load.tilemapTiledJSON('field', assetURL('assets/tilemaps/field.json'));

    // 화살 이미지 로드
    this.load.spritesheet('art4_basic',assetURL('assets/images/vfx/art_v4/basic_slash.png'),{frameWidth:192,frameHeight:192,endFrame:7});

    // Actual temporal frames, independently rendered into sprite sheets.
    for(const [id,p] of Object.entries(ILLUSTRATED_VFX))this.load.spritesheet('vfx6_'+id,assetURL(p.path),{frameWidth:p.frameSize,frameHeight:p.frameSize,endFrame:p.frameCount-1});
    // 캐릭터 스프라이트 로드
    this.loadCharacterSprites();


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
        this.load.image(item.icon, assetURL(`assets/images/items/${item.icon}.png`));
      }
    });

    // 장비 아이콘 로드
    equipments.forEach(equipment => {
      if (equipment.icon) {
        console.log(`[PreloadScene] 장비 아이콘 로드: ${equipment.icon}`);
        this.load.image(equipment.icon, assetURL(`assets/images/items/${equipment.icon}.png`));
      }
      // Optional authored per-class overlay atlases (same 96-frame layout as the base).
      for (const [visualClass, path] of Object.entries(equipment.appearanceAtlases || {})) {
        if (!['warrior','archer','mage','rogue'].includes(visualClass)) continue;
        if (typeof path !== 'string' || !path.startsWith('assets/images/equipment/')) continue;
        this.load.spritesheet(`equipment_visual_${visualClass}_${equipment.id}`, assetURL(path), {
          frameWidth: 96, frameHeight: 80, endFrame: this.textures.get('class_'+visualClass).has(127)?127:95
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
      this.load.image(iconKey,assetURL(newArt?`assets/images/ui/art_v3/skills/${iconKey}.png`:`assets/images/skills/${iconKey}.png`));
    });

    console.log('[PreloadScene] 스킬 아이콘 로드 완료');
  }

  /**
   * 캐릭터 스프라이트 로드
   */
  loadCharacterSprites() {
    // One atlas per playable class. Hidden classes may reuse a base-class atlas.
    const revision=assetMode(this);
    for(const key of BASIC_CLASSES)this.load.spritesheet('class_'+key,assetURL(`assets/images/characters/${revision?'classes_v3':'classes'}/${key}.png`),{frameWidth:96,frameHeight:80,endFrame:revision?127:95});

    // Original concept-derived monster atlas strips, 10 frames each.
    const monsters = { slime: 32, wolf: 32, goblin: 32, goblin_warrior: 32, harpy: 48, ogre: 48, golden_gryphon: 48 };
    Object.entries(monsters).forEach(([key, size]) => {
      const file = key === 'golden_gryphon' ? 'golden_griffon' : key;
      this.load.spritesheet(key, assetURL(`assets/images/characters/monsters/${file}.png`), {
        frameWidth: size, frameHeight: size, endFrame: 9
      });
    });

    // 마법사 공격 효과

    console.log('[PreloadScene] 캐릭터 스프라이트 로드 완료');
  }
}
