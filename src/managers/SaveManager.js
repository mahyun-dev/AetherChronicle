import {readRoster,storeCharacter,deleteCharacter} from './CharacterRoster.js';
import { GameConfig } from '../config/GameConfig.js';
import { Item } from '../entities/Item.js';
import { Equipment } from '../entities/Equipment.js';
import { SET_STAT_KEYS } from './EquipmentSets.js';

const CLASSES = ['warrior', 'archer', 'mage', 'rogue', 'fusionist'];
const MAPS = ['town', 'field'];
const LEGACY_KEY = 'aetherChronicle_save';
const currentKey=()=>GameConfig.SAVE_KEY+(GameConfig.TEST_MODE?'_test30':'');
const finite = (value, fallback) => Number.isFinite(value) ? value : fallback;
const integer = (value, fallback, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(value) ? Math.max(min, Math.min(max, value)) : fallback;
const pack = item => item ? { id: item.id, quantity: item.quantity || 1, enhanceLevel: item.enhanceLevel || 0 } : null;

export class SaveManager {
  static parse(raw) {
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (!data || !data.player || !MAPS.includes(data.currentMap)) return null;
      if (!Number.isFinite(data.player.x) || !Number.isFinite(data.player.y)) return null;
      if (data.version === 2) {
        if (!CLASSES.includes(data.player.characterClass) || !data.player.stats ||
          !Array.isArray(data.player.inventory) || !data.player.equipment) return null;
        return data;
      }
      if (data.version === 1) return CLASSES.includes(data.player.characterClass)?data:null;
      if (data.version == null) return {
        version: 1, currentMap: data.currentMap, timestamp: data.timestamp,
        player: { x: data.player.x, y: data.player.y, exp: data.player.exp,
          hp: data.player.hp, mp: data.player.mp, characterClass: 'warrior' }
      };
      return null;
    } catch (_) { return null; }
  }

  static roster(storage=localStorage,baseKey=currentKey()){
    const legacy=this.parse(storage.getItem(baseKey))||this.parse(storage.getItem(baseKey+'_backup'))||(!baseKey.endsWith('_test30')?this.parse(storage.getItem(LEGACY_KEY)):null);
    return readRoster(storage,baseKey+'_characters_v1',raw=>this.parse(raw),legacy);
  }
  static list(storage=localStorage){try{return this.roster(storage).entries;}catch{return [];}}
  static read(storage=localStorage,id=null,baseKey=currentKey()){
    try{const roster=this.roster(storage,baseKey);return (roster.entries.find(e=>e.id===(id??roster.activeId))||(!id?roster.entries[0]:null))?.save||null;}catch{return null;}
  }
  static scope(){return currentKey();}
  static delete(id,nickname,storage=localStorage,baseKey=currentKey()){
    try{
      // Materialize legacy migration before removing its slot.
      this.roster(storage,baseKey);
      return deleteCharacter(storage,baseKey+'_characters_v1',id,nickname,raw=>this.parse(raw));
    }catch{return {ok:false,error:'저장 데이터를 읽을 수 없습니다.'};}
  }

  static write(scene, storage = localStorage) {
    const p = scene.player;
    if (!p || p.isDead) return false;
    const equipped = Object.fromEntries(Object.entries(p.equipment.slots).map(([key, value]) => [key, pack(value)]));
    const quests = [...p.questManager.activeQuests, ...p.questManager.completedQuests].map(q => ({
      id: q.id, status: p.questManager.completedQuests.includes(q) ? 'completed' : 'active',
      objectives: q.objectives.map(o => ({ type: o.type, target: o.target, current: o.current })),
      startTime: q.startTime, completeTime: q.completeTime
    }));
    const snapshot = {
      version: 2, timestamp: Date.now(), currentMap: scene.currentMap,
      player: {
        x: p.x, y: p.y, characterClass: p.characterClass, level: p.level, exp: p.exp,
        nickname:p.nickname||'모험가',gender:p.gender||'male',
        gold: p.gold, statPoints: p.statPoints, stats: { ...p.stats },
        appliedSetStats: { ...p.equipment.appliedSetStats },
        lastMoveDirection: p.lastMoveDirection,
        inventory: p.inventory.slots.map(pack), equipment: equipped,
        quickSlots: [...p.inventory.quickSlots], quests,
        retainedSkills: p.retainedSkills || [], fusionSkills: p.fusionSkills || [],
        skillSlots: Object.fromEntries(Object.entries(p.skills).map(([key, s]) => [key, s?.id]).filter(([,id]) => id)),
        hasFusionistClassChange: p.hasFusionistClassChange
      }
    };
    try {
      const raw = JSON.stringify(snapshot);
      if (!this.parse(raw)) return false;
      const base=scene.characterSaveScope||currentKey(),roster=this.roster(storage,base);
      const id=scene.characterId;
      return storeCharacter(storage,base+'_characters_v1',roster,id,snapshot,v=>this.parse(v));
    } catch (_) { return false; }
  }

  static restore(scene, data) {
    if (!data) return;
    const p = scene.player, s = data.player, dm = scene.dataManager;
    const width = scene.actualMapWidth || scene.cameras.main.width;
    const height = scene.actualMapHeight || scene.cameras.main.height;
    p.setPosition(Math.max(16, Math.min(width - 16, s.x)), Math.max(16, Math.min(height - 16, s.y)));
    if (p.body) p.body.reset(p.x, p.y);
    if (data.version !== 2) {
      p.exp = integer(s.exp, 0, 0, Math.max(0, p.getRequiredExp() - 1));
      p.stats.hp = Math.max(1, Math.min(p.stats.maxHp, finite(s.hp, p.stats.hp)));
      p.stats.mp = Math.max(0, Math.min(p.stats.maxMp, finite(s.mp, p.stats.mp)));
      return;
    }
    const unpack = entry => {
      if (!entry || typeof entry.id !== 'string') return null;
      const eq = dm.getEquipment(entry.id);
      const item = eq ? new Equipment(eq) : dm.getItem(entry.id) ? new Item(dm.getItem(entry.id)) : null;
      if (!item) return null;
      item.quantity = integer(entry.quantity, 1, 1, item.maxStack || 1);
      if (eq) item.enhanceLevel = integer(entry.enhanceLevel, 0, 0, item.getMaxEnhanceLevel());
      return item;
    };
    p.level = integer(s.level, p.level, 1, 10000);
    p.exp = integer(s.exp, 0, 0, p.getRequiredExp() - 1);
    p.gold = integer(s.gold, 0);
    p.statPoints = integer(s.statPoints, 0);
    p.lastMoveDirection = ['down','up','left','right'].includes(s.lastMoveDirection) ? s.lastMoveDirection : 'down';
    // Restore serialized current permanent stats once; do not add gear stats twice.
    for (const k of Object.keys(p.stats)) if (Number.isFinite(s.stats[k])) p.stats[k] = s.stats[k];
    // Upgrade only existing QA saves below the requested test floor; normal saves are untouched.
    if(GameConfig.TEST_MODE && p.level<GameConfig.TEST_START_LEVEL){
      const levels=GameConfig.TEST_START_LEVEL-p.level;
      p.level+=levels;p.statPoints+=5*levels;p.exp=0;
      p.stats.maxHp+=10*levels;p.stats.maxMp+=5*levels;
      p.stats.attack+=2*levels;p.stats.defense+=levels;
      p.stats.hp=p.stats.maxHp;p.stats.mp=p.stats.maxMp;
    }
    p.stats.level = p.level;
    p.stats.maxHp = Math.max(1, p.stats.maxHp);
    p.stats.maxMp = Math.max(1, p.stats.maxMp);
    p.stats.hp = Math.max(1, Math.min(p.stats.maxHp, p.stats.hp));
    p.stats.mp = Math.max(0, Math.min(p.stats.maxMp, p.stats.mp));
    p.inventory.slots = Array.from({length:p.inventory.maxSlots}, (_, i) => unpack(s.inventory[i]));
    for (const key of Object.keys(p.equipment.slots)) {
      const eq = unpack(s.equipment[key]);
      const type = key.startsWith('ring_') ? 'ring' : key;
      p.equipment.slots[key] = eq instanceof Equipment && eq.type === type ? eq : null;
      if (p.equipment.slots[key]) p.equipmentEffects.applyEquipmentEffects(eq);
    }
    // Existing v2 saves lack this field and therefore receive set bonuses exactly once.
    p.equipment.appliedSetStats = Object.fromEntries(SET_STAT_KEYS.map(key => [key, integer(s.appliedSetStats?.[key], 0, 0, 10000)]));
    p.inventory.quickSlots = Array.from({length:3}, (_,i) => {
      const index = s.quickSlots?.[i];
      return Number.isInteger(index) && p.inventory.slots[index]?.type === 'consumable' ? index : null;
    });
    const manager = p.questManager;
    for (const saved of Array.isArray(s.quests) ? s.quests : []) {
      if (!saved || typeof saved.id !== 'string') continue;
      const q = manager.availableQuests.find(q => q.id === saved.id);
      if (!q || !['active','completed'].includes(saved.status)) continue;
      q.status = saved.status;
      q.startTime = saved.startTime || null;
      q.completeTime = saved.completeTime || null;
      for (const o of q.objectives) {
        const old = Array.isArray(saved.objectives) ? saved.objectives.find(x => x && x.type === o.type && x.target === o.target) : null;
        o.current = integer(old?.current, 0, 0, o.required);
      }
      manager.availableQuests = manager.availableQuests.filter(x => x !== q);
      (q.status === 'completed' ? manager.completedQuests : manager.activeQuests).push(q);
    }
    p.retainedSkills = Array.isArray(s.retainedSkills) ? s.retainedSkills : [];
    p.fusionSkills = Array.isArray(s.fusionSkills) ? s.fusionSkills : [];
    p.hasFusionistClassChange = Boolean(s.hasFusionistClassChange);
    p.skills = {};
    p.loadSkills();
    for (const [slot,id] of Object.entries(s.skillSlots || {})) {
      const skill = dm.getSkill(id);
      const retained = p.retainedSkills.some(x => (typeof x === 'string' ? x : x?.id) === id);
      if (skill && (p.skills[slot]?.id === id || retained)) p.skills[slot] = p.createSkillInstance(skill);
    }
    p.calculateStats();
  }
}
