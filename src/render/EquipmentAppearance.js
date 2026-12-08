import { APPEARANCE_PROFILES, measureFrame, paintLayer } from './AppearanceMaterials.js';

const WIDTH = 96, HEIGHT = 80, COUNT = 96, COLUMNS = 8;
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
    this.scene.events.on('equipment:changed', this.invalidate, this);
    this.scene.events.on('player:class_changed', this.invalidate, this);
    this.scene.events.on('postupdate', this.sync, this);
    this.scene.events.once('shutdown', this.destroy, this);
  }

  invalidate() { this.dirty = true; }

  readSource(baseKey) {
    const source = this.scene.textures.get(baseKey).getSourceImage();
    if (!source || source.width !== WIDTH*COLUMNS || source.height !== HEIGHT*12) return null;
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH; canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    const frames = [];
    for (let i = 0; i < COUNT; i++) {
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
    if (!manager.exists(authored)) {
      const profile = APPEARANCE_PROFILES[item.id];
      if (!profile || profile.slot !== slot) return;
      if (!this.sourceFrames) this.sourceFrames = this.readSource(baseKey);
      if (!this.sourceFrames) return;
      key = '__equipment_material_' + this.uid + '_' + slot;
      const texture = manager.createCanvas(key, WIDTH*COLUMNS, HEIGHT*12);
      if (!texture) return;
      owned = true;
      try {
        const ctx = texture.getContext();
        const pixels = ctx.createImageData(WIDTH, HEIGHT);
        for (let i = 0; i < COUNT; i++) {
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

  destroy() {
    if (!this.scene) return;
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
