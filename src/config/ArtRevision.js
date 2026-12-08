export const ART_CONFIG_KEY='art_v3_config';
export const BASIC_CLASSES=['warrior','archer','mage','rogue'];
export const DIRECTIONS=['down','left','right','up'];
export function startingStats(level){
 const n=Math.max(0,Math.min(29,Math.floor(level)-1));
 return {level:n+1,maxHp:100+n*10,maxMp:50+n*5,attack:15+n*2,defense:5+n,statPoints:n*5};
}
export function animationLayout(v3){return v3?[['idle',4,4],['walk',8,8],['run',8,12],['attack1',6,12]]:[['idle',8,4],['run',8,10],['attack1',8,12]];}
export function assetMode(scene){return scene.cache.json.get(ART_CONFIG_KEY)?.enabled===true;}
export function validV3(texture){return !!texture&&texture.has(127);}
export function artOrigin(scene,key){return validV3(scene.textures.get(key)) ? .725 : .68;}
