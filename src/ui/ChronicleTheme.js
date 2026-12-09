import {fitPanel} from './ChronicleLayout.js';
export function panelSkin(scene,parent,x,y,w,h,origin=.5){
 const art=scene.textures.exists('chronicle_panel');
 if(art)parent.add(scene.add.image(x,y,'chronicle_panel').setOrigin(origin).setDisplaySize(w,h));
 const bg=scene.add.rectangle(x,y,w,h,0x111a30,art?0:.97).setOrigin(origin);
 if(!art)bg.setStrokeStyle(2,0xc5a36b);
 parent.add(bg);return bg;
}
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
