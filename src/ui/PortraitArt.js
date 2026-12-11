import {genderPortraitKey,genderTextureKey} from '../config/GenderArt.js';
// Approved illustrations for the four base classes; sprite fallback for other classes.
export function portraitSpec(scene,player){
 const cls=player?.characterClass;
 const artKey=genderPortraitKey(cls,player?.gender);
 if(['warrior','mage','archer','rogue','fusionist'].includes(cls)&&scene.textures.exists(artKey))return {key:artKey,frame:undefined,illustrated:true};
 const key=player?.sprite?.texture?.key||genderTextureKey(cls,player?.gender);
 if(!scene.textures.exists(key))return {key:'royal_crest',frame:undefined,illustrated:false};
 // Crop the actual class's idle sprite to a head-and-shoulders portrait once.
 const portraitKey='portrait_idle_'+key;
 if(!scene.textures.exists(portraitKey)){
   const frame=scene.textures.get(key).get(0),source=frame.source.image;
   const probe=document.createElement('canvas');probe.width=frame.cutWidth;probe.height=frame.cutHeight;
   const ctx=probe.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,frame.cutX,frame.cutY,frame.cutWidth,frame.cutHeight,0,0,probe.width,probe.height);
   const pixels=ctx.getImageData(0,0,probe.width,probe.height).data;
   let l=probe.width,t=probe.height,r=-1,b=-1;
   for(let y=0;y<probe.height;y++)for(let x=0;x<probe.width;x++)if(pixels[(y*probe.width+x)*4+3]>80){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
   if(r>=l&&b>=t){
     const side=Math.max(r-l+1,(b-t+1)*.72),sx=(l+r+1-side)/2,sy=t-side*.04;
     const tex=scene.textures.createCanvas(portraitKey,192,192),out=tex.context;
     const gradient=out.createRadialGradient(96,76,8,96,96,120);gradient.addColorStop(0,'#314f79');gradient.addColorStop(1,'#10192d');
     out.save();out.beginPath();out.ellipse(96,96,94,94,0,0,Math.PI*2);out.clip();out.fillStyle=gradient;out.fillRect(0,0,192,192);out.imageSmoothingEnabled=true;out.drawImage(probe,sx,sy,side,side,0,0,192,192);out.restore();tex.refresh();
   }
 }
 return scene.textures.exists(portraitKey)?{key:portraitKey,frame:undefined,illustrated:false}:{key,frame:0,illustrated:false};
}
export function portraitArt(scene,parent,x,y,size,player){
 const plate=scene.add.image(x,y,'royal_hero_ring').setDisplaySize(size,size*1.10);
 const p=portraitSpec(scene,player),portrait=scene.add.image(x,y,p.key,p.frame).setDisplaySize(size*.75,size*.83);
 parent.add([plate,portrait]);parent.bringToTop(plate);
 // The ring has an opaque center, so keep portrait above it with inset geometry.
 parent.bringToTop(portrait);
 return {portrait,plate,setPlayer(next){const p=portraitSpec(scene,next);portrait.setTexture(p.key,p.frame).setDisplaySize(size*.75,size*.83);}};
}
