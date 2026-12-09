export const PREF_KEY='aether_chronicle_preferences_v1';
export const DEFAULT_PREFS=Object.freeze({volume:.8,muted:false,zoom:1.25,damageText:true});
export function normalizePreferences(value){
 const v=value&&typeof value==='object'?value:{};
 return {volume:Number.isFinite(v.volume)?Math.round(Math.max(0,Math.min(1,v.volume))*10)/10:DEFAULT_PREFS.volume,
 muted:typeof v.muted==='boolean'?v.muted:DEFAULT_PREFS.muted,
 zoom:[1,1.25,1.5].includes(v.zoom)?v.zoom:DEFAULT_PREFS.zoom,
 damageText:typeof v.damageText==='boolean'?v.damageText:DEFAULT_PREFS.damageText};
}
export function readPreferences(storage){try{return normalizePreferences(JSON.parse((storage??localStorage).getItem(PREF_KEY)));}catch{return {...DEFAULT_PREFS};}}
export function writePreferences(value,storage){try{(storage??localStorage).setItem(PREF_KEY,JSON.stringify(normalizePreferences(value)));return true;}catch{return false;}}
export function applyPreferences(scene,p){if(scene?.cameras?.main)scene.cameras.main.setZoom(p.zoom);if(scene?.sound){scene.sound.volume=p.volume;scene.sound.mute=p.muted;}}
