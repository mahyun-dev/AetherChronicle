import { VFX_ATLASES } from './VFXAtlases.js';

/** True only when a complete authored effect is available. */
export function hasSkillAtlas(scene,id){
 const atlas=VFX_ATLASES[id];
 if(atlas&&scene?.textures?.exists('vfx6_'+id)){const t=scene.textures.get('vfx6_'+id);let complete=true;for(let i=0;i<8;i++)if(!t.has(i)){complete=false;break;}if(complete)return true;}
 if(atlas&&scene?.textures?.exists('vfx5_'+id)&&scene.textures.get('vfx5_'+id).has(15))return true;
 const key='vfx_'+id;
 return Boolean(atlas&&scene?.textures?.exists(key)&&scene.textures.get(key).has(atlas.frameCount-1));
}

/**
 * Suppress obsolete decorative shapes for authored casts, including shapes
 * created from delayed callbacks. Keep actual game objects for existing
 * tweens, follow logic and cleanup; never hide physics projectiles here.
 * This transitional compatibility path avoids changing damage/buff logic.
 */
export function legacyVisual(scene,id,kind,...args){
 const object=scene.add[kind](...args);
 if(hasSkillAtlas(scene,id))object.setVisible(false);
 return object;
}
