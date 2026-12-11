import {fitPanel} from './ChronicleLayout.js';
export const ROYAL_PARTS=['corner','edge','surface','button','slot','plaque','close','inset','divider','crystal'];
export function part(scene,parent,key,x,y,w,h){
 const img=scene.add.image(x,y,'royal_'+key).setDisplaySize(w,h);parent.add(img);return img;
}
export function panelSkin(scene,parent,x,y,w,h,origin=.5,decorated=true,variant=null){
 const cx=x+(.5-origin)*w,cy=y+(.5-origin)*h,l=cx-w/2,t=cy-h/2,r=l+w,b=t+h;
 const art=scene.textures.exists('royal_surface');
 if(variant&&scene.textures.exists('royal_'+variant)){
  part(scene,parent,variant,cx,cy,w,h);
 }else if(art){
  part(scene,parent,'surface',cx,cy,w,h);
  const k=Math.min(62,w*.14,h*.14),e=Math.min(13,k*.24);
  for(const [px,py,ww,hh,angle] of [[cx,t+e/2,w-2*k,e,180],[cx,b-e/2,w-2*k,e,0],[l+e/2,cy,h-2*k,e,90],[r-e/2,cy,h-2*k,e,-90]])part(scene,parent,'edge',px,py,ww,hh).setAngle(angle);
  for(const [px,py,a] of [[l+k/2,t+k/2,0],[r-k/2,t+k/2,90],[r-k/2,b-k/2,180],[l+k/2,b-k/2,270]])part(scene,parent,'corner',px,py,k,k).setAngle(a);
  if(decorated){part(scene,parent,'plaque',cx,t+26,Math.min(w*.74,350),54);part(scene,parent,'crystal',cx,b-3,Math.min(w*.46,200),25);}
 }
 const bg=scene.add.rectangle(x,y,w,h,0x111a30,art?0:.97).setOrigin(origin);
 if(!art)bg.setStrokeStyle(2,0xc5a36b);
 parent.add(bg);return bg;
}
// Transparent interaction target keeps existing drag/drop and hover handlers intact.
export function skinRect(scene,parent,x,y,w,h,key='slot'){
 const art=part(scene,parent,key,x,y,w,h);
 const hit=scene.add.rectangle(x,y,w,h,0x111a30,0);
 hit.royalArt=art;hit.royalState=false;
 hit.setRoyalState=(selected=false,hover=false)=>{
  hit.royalState=selected;
  const variant=({button:'button_selected',dark_button:'sapphire_button',slot:'slot_hover',inventory_slot:'inventory_slot_hover',quest_row:'quest_row_selected'})[key];
  const texture='royal_'+((selected||hover)&&variant&&scene.textures.exists('royal_'+variant)?variant:key);
  if(art.texture.key!==texture)art.setTexture(texture).setDisplaySize(w,h);
 };
 hit.on('pointerover',()=>hit.setRoyalState(hit.royalState,true));
 hit.on('pointerout',()=>hit.setRoyalState(hit.royalState,false));
 return hit;
}
export function closeSkin(scene,parent,x,y,size=32){const img=part(scene,parent,'close',x,y,size,size);img.on('pointerover',()=>{if(scene.textures.exists('royal_close_hover'))img.setTexture('royal_close_hover').setDisplaySize(size,size);});img.on('pointerout',()=>img.setTexture('royal_close').setDisplaySize(size,size));return img;}
export function panelDrag(ui,bg,centered=false,pw=ui.width,ph=ui.height,offsetX=0,offsetY=0){
 const s=ui.scene,c=ui.container;let drag=null;
 const place=(x,y)=>{const l=fitPanel(s.cameras.main.width,s.cameras.main.height,pw,ph,x+offsetX,y+offsetY,centered);c.setScale(offsetX||offsetY?1:l.scale);c.setPosition(l.x-offsetX,l.y-offsetY);};
 const move=p=>{if(drag&&c.visible&&p.id===drag.id)place(p.x-drag.x,p.y-drag.y);};
 const up=()=>{drag=null;};
 const resize=()=>{drag=null;if(!offsetX&&!offsetY)place(c.x,c.y);};
 bg.on('pointerdown',(p,_x,_y,e)=>{e?.stopPropagation();drag={id:p.id,x:p.x-c.x,y:p.y-c.y};});
 s.input.on('pointermove',move);s.input.on('pointerup',up);s.input.on('pointerupoutside',up);s.scale.on('resize',resize);
 c.once('destroy',()=>{s.input.off('pointermove',move);s.input.off('pointerup',up);s.input.off('pointerupoutside',up);s.scale.off('resize',resize);});
 if(!offsetX&&!offsetY)place(c.x,c.y);
}
