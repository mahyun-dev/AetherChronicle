import { APPEARANCE_PROFILES, measureFrame, paintLayer } from './AppearanceMaterials.js';
import { enhancementVisualLevel } from '../managers/EnhancementTransaction.js';

const WIDTH=96,HEIGHT=80,COLUMNS=8;
const SLOTS = ['armor', 'boots', 'gloves', 'belt', 'helmet'];
let nextId = 0;

/**
 * Independent per-slot material layers for the current baked class atlas.
 * A loaded equipment_visual_<class>_<id> atlas takes precedence over the material fallback.
 * Textures are rebuilt only on equipment/class change and released on removal.
 */
export class EquipmentAppearance {
  constructor(player) {
    this.player = player;
    this.scene = player.scene;
    this.layers = new Map();
    this.uid = ++nextId;
    this.dirty = true;
    this.baseKey = null;
    this.sourceFrames = null;
    this.glow = null;
    this.glowLevel = 0;
    this.scene.events.on('equipment:changed', this.invalidate, this);
    this.scene.events.on('player:class_changed', this.invalidate, this);
    this.scene.events.on('postupdate', this.sync, this);
    this.scene.events.once('shutdown', this.destroy, this);
  }

  invalidate() { this.dirty = true; }

  readSource(baseKey) {
    const source = this.scene.textures.get(baseKey).getSourceImage();
    if(!source||source.width!==WIDTH*COLUMNS||![HEIGHT*12,HEIGHT*16].includes(source.height))return null;
    const count=source.height/HEIGHT*COLUMNS;
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH; canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    const frames = [];
    for(let i=0;i<count;i++) {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.drawImage(source, (i%COLUMNS)*WIDTH, Math.floor(i/COLUMNS)*HEIGHT,
        WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT);
      const data = ctx.getImageData(0, 0, WIDTH, HEIGHT).data;
      frames.push({data, bounds: measureFrame(data, WIDTH, HEIGHT)});
    }
    return frames;
  }

  release(slot) {
    const entry = this.layers.get(slot);
    if (!entry) return;
    if (entry.image.scene) entry.image.destroy();
    if (entry.owned && this.scene.textures.exists(entry.key)) this.scene.textures.remove(entry.key);
    this.layers.delete(slot);
  }

  build(slot, item, baseKey, frameName) {
    const manager = this.scene.textures;
    const visualClass = baseKey.slice(6);
    const authored = 'equipment_visual_' + visualClass + '_' + item.id;
    let key = authored, owned = false;
    const sourceCount=manager.get(baseKey).has(127)?128:96;
    if(!manager.exists(authored)||!manager.get(authored).has(sourceCount-1)){
      const profile = APPEARANCE_PROFILES[item.id];
      if (!profile || profile.slot !== slot) return;
      if (!this.sourceFrames) this.sourceFrames = this.readSource(baseKey);
      if (!this.sourceFrames) return;
      key = '__equipment_material_' + this.uid + '_' + slot;
      const count=this.sourceFrames.length;
      const texture=manager.createCanvas(key,WIDTH*COLUMNS,HEIGHT*(count/COLUMNS));
      if (!texture) return;
      owned = true;
      try {
        const ctx = texture.getContext();
        const pixels = ctx.createImageData(WIDTH, HEIGHT);
        for(let i=0;i<count;i++) {
          const x = (i%COLUMNS)*WIDTH, y = Math.floor(i/COLUMNS)*HEIGHT;
          const f = this.sourceFrames[i];
          pixels.data.set(paintLayer(f.data, WIDTH, HEIGHT, profile, f.bounds));
          ctx.putImageData(pixels, x, y);
          texture.add(i, 0, x, y, WIDTH, HEIGHT);
        }
        texture.refresh();
      } catch (err) {
        manager.remove(key);
        throw err;
      }
    }
    try {
      const image = this.scene.add.image(0, 0, key, frameName);
      this.layers.set(slot, { id: item.id, key, owned, image });
    } catch (err) {
      if (owned) manager.remove(key);
      throw err;
    }
  }

  sync() {
    if (!this.scene || !this.player.sprite?.scene) return;
    const base = this.player.sprite;
    const key = base.texture.key, frame = base.frame.name;
    if (!key.startsWith('class_') || !Number.isInteger(Number(frame))) return;
    if (key !== this.baseKey) {
      for (const slot of SLOTS) this.release(slot);
      this.baseKey = key;
      this.sourceFrames = null;
      this.dirty = true;
    }
    if (this.dirty) {
      this.dirty = false;
      this.glowLevel = enhancementVisualLevel(this.player.equipment.slots);
      for (const slot of SLOTS) {
        const item = this.player.equipment.getEquipment(slot);
        const existing = this.layers.get(slot);
        if (existing && existing.id === item?.id) continue;
        this.release(slot);
        if (item) {
          try { this.build(slot, item, key, frame); }
          catch (err) { console.warn('[EquipmentAppearance]', item.id, err); }
        }
      }
    }
    this.syncGlow(base, frame);
    for (let i = 0; i < SLOTS.length; i++) {
      const entry = this.layers.get(SLOTS[i]);
      if (!entry) continue;
      const layer = entry.image;
      if (layer.frame.name !== frame) layer.setFrame(frame);
      layer.setPosition(base.x, base.y).setScale(base.scaleX, base.scaleY)
        .setRotation(base.rotation).setOrigin(base.originX, base.originY)
        .setFlip(base.flipX, base.flipY).setAlpha(base.alpha).setVisible(base.visible);
      const depth = base.depth + (i+1)*0.001;
      if (layer.depth !== depth) layer.setDepth(depth);
    }
  }

  syncGlow(base, frame) {
    const level = this.glowLevel;
    if (level < 3) {
      if (this.glow) this.glow.setVisible(false);
      return;
    }
    if (!this.glow) this.glow = this.scene.add.graphics();
    const g = this.glow;
    const bounds = this.sourceFrames?.[Number(frame)]?.bounds;
    const footY = bounds ? bounds.bottom - HEIGHT * base.originY : 18;
    const color = level >= 12 ? 0xffd37e : level >= 9 ? 0xc28aff : level >= 6 ? 0x63d8ff : 0x8fd5a5;
    const t = this.scene.time.now * 0.001;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    g.clear();
    g.setPosition(base.x, base.y + footY * base.scaleY);
    g.setScale(base.scaleX, base.scaleY);
    if (g.depth !== base.depth - 0.01) g.setDepth(base.depth - 0.01);
    g.setAlpha(base.alpha).setVisible(base.visible);
    g.fillStyle(color, 0.06 + pulse * 0.08);
    g.fillEllipse(0, 0, 34, 13);
    g.lineStyle(1, color, 0.25 + pulse * 0.35);
    g.strokeEllipse(0, 0, 34, 13);
    if (level >= 6) {
      for (let i = 0; i < (level >= 9 ? 4 : 2); i++) {
        const angle = t * 1.5 + i * Math.PI * 0.5;
        const rise = ((t * 0.8 + i * 0.27) % 1);
        g.fillStyle(color, (1-rise) * 0.65);
        g.fillCircle(Math.cos(angle)*16, Math.sin(angle)*6-rise*20, level >= 12 ? 1.5 : 1);
      }
    }
  }

  destroy() {
    if (!this.scene) return;
    if (this.glow?.scene) this.glow.destroy();
    this.glow = null;
    this.scene.events.off('equipment:changed', this.invalidate, this);
    this.scene.events.off('player:class_changed', this.invalidate, this);
    this.scene.events.off('postupdate', this.sync, this);
    this.scene.events.off('shutdown', this.destroy, this);
    for (const slot of SLOTS) this.release(slot);
    this.sourceFrames = null;
    this.scene = null;
    this.player = null;
  }
}
