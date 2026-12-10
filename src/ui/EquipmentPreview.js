// Mirror the actual player sprite and equipment appearance textures.
const ORDER=['armor','boots','gloves','belt','helmet'];
export function previewSources(player){
 const base=player?.sprite;
 if(!base?.texture?.key||!base.frame)return [];
 const animKey=player.visualAnimationKey?.('idle','down');
 const idle=animKey?player.scene?.anims?.get(animKey):null;
 const frame=idle?.frames?.[0]?.textureFrame??base.frame.name;
 const result=[{slot:'base',key:base.texture.key,frame}];
 for(const slot of ORDER){
  const entry=player.appearance?.layers?.get(slot);
  const item=player.equipment?.getEquipment(slot);
  if(entry?.key&&entry.id===item?.id&&entry.image?.scene)result.push({slot,key:entry.key,frame});
 }
 return result;
}
export class EquipmentPreview{
 constructor(scene,container,player,x,y){
  this.scene=scene;this.player=player;this.images=new Map();this.root=scene.add.container(x,y);container.add(this.root);
  this.signature='';
  this.sync=()=>{if(container.visible)this.refresh();};
  this.events=player.scene.events;this.events.on('postupdate',this.sync);
  this.root.once('destroy',()=>{this.events.off('postupdate',this.sync);this.images.clear();});
 }
 refresh(){
  if(!this.root.scene)return;
  const sources=previewSources(this.player).filter(({key,frame})=>this.scene.textures.exists(key)&&this.scene.textures.get(key).has(frame));
  const signature=sources.map(({slot,key,frame})=>slot+':'+key+':'+frame).join('|');
  if(signature===this.signature&&sources.every(({slot,key})=>this.images.get(slot)?.texture===this.scene.textures.get(key)))return;
  this.signature=signature;
  this.root.removeAll(true);this.images.clear();
  for(const {slot,key,frame} of sources){
   const img=this.scene.add.image(0,0,key,frame).setOrigin(.5).setScale(2.9);
   this.root.add(img);this.images.set(slot,img);
  }
 }
}
