import {assetURL} from './AssetURL.js';
export const MOTION_KEYS=['warrior_female','archer_female','mage_female','rogue_female','archer_male','mage_male'];
const dir='assets/images/characters/motion_v53/';
export function motionEntries(manifest){
 if(manifest?.version!==1)return [];
 return MOTION_KEYS.filter(k=>manifest.sprites?.[k]?.file===k+'.webp'&&manifest.sprites[k].frames===128&&manifest.sprites[k].width===768&&manifest.sprites[k].height===1280&&(!manifest.portraits?.[k]||manifest.portraits[k].file==='portrait_'+k+'.webp'));
}
export async function loadMotionArt(scene){
 const manifest=scene.cache.json.get('motion_v53_manifest'),keys=motionEntries(manifest);
 if(!keys.length)return [];
 for(const key of keys){
   scene.load.spritesheet('class_'+key,assetURL(dir+key+'.webp'),{frameWidth:96,frameHeight:80,endFrame:127});
   if(manifest.portraits?.[key])scene.load.image('royal_hero_'+key,assetURL(dir+'portrait_'+key+'.webp'));
 }
 await new Promise(resolve=>{scene.load.once('complete',resolve);scene.load.start();});
 return keys.filter(key=>{
   const name='class_'+key,tm=scene.textures,t=tm.exists(name)?tm.get(name):null;
   const ok=t&&t.getSourceImage().width===768&&t.getSourceImage().height===1280&&Array.from({length:128},(_,i)=>i).every(i=>t.has(i));
   if(!ok&&t)tm.remove(name);
   if(!ok)console.warn('[Motion atlas invalid; fallback used]',key);
   return !!ok&&(!manifest.portraits?.[key]||tm.exists('royal_hero_'+key));
 });
}
// A single precomputed circle per portrait. No mask object or canvas allocation in the game loop.
// Keep the original texture keys so saved data and all existing UI components stay compatible.
export function normalizePortraits(scene){
 const tm=scene.textures;
 for(const suffix of ['warrior','archer','mage','rogue',...MOTION_KEYS]){
  const key='royal_hero_'+suffix;if(!tm.exists(key))continue;
  const src=tm.get(key).getSourceImage();
  const w=src.width,h=src.height;if(!w||!h)continue;
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.save();ctx.beginPath();ctx.arc(128,128,120,0,Math.PI*2);ctx.clip();
  const scale=Math.min(256/w,256/h);
  ctx.drawImage(src,128-w*scale/2,128-h*scale/2,w*scale,h*scale);ctx.restore();
  tm.remove(key);const t=tm.createCanvas(key,256,256);t.getContext().drawImage(canvas,0,0);t.refresh();
 }
}
