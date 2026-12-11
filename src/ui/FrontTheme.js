import Phaser from 'phaser';
import { artBounds } from './Art4Layout.js';
export function makeFrontBackdrop(scene,key,{hero=true}={}){
 const {width:w,height:h}=scene.cameras.main;
 scene.cameras.main.setBackgroundColor('#0d1524');
 const g=scene.add.graphics().setDepth(-90);
 if(scene.textures.exists(key)){
  const tex=scene.textures.get(key),source=tex.getSourceImage();
  // The approved art is a wide banner, not a full-height source. Reuse its
  // landscape edge as an atmospheric background without stretching the logo.
  const frame='front_landscape';
  if(!tex.has(frame))tex.add(frame,0,Math.floor(source.width*.74),0,Math.floor(source.width*.26),source.height);
  const bg=scene.add.image(w*.5,h*.5,key,frame).setDepth(-100);
  bg.setScale(Math.max(w/bg.width,h/bg.height)).setTint(0x394659);
  if(hero){
   const art=scene.add.image(w/2,Math.max(12,h*.035),key,'__BASE').setOrigin(.5,0).setDepth(-80);
   art.setScale(Math.min(w*.97/art.width,h*.44/art.height));
   art.setAlpha(1);
   const bottom=art.y+art.displayHeight;
   for(let i=0;i<16;i++){
    const t=i/15;
    g.fillStyle(0x0c1420,.15+.5*t).fillRect(0,bottom+(h-bottom)*t,w,(h-bottom)/15+1);
   }
   const line=scene.add.graphics().setDepth(-79);
   line.lineStyle(1,0xbba275,.6).lineBetween(w*.06,bottom+5,w*.94,bottom+5);
  }else{
   g.fillStyle(0x0b1320,.77).fillRect(0,0,w,h);
  }
 }else{
  g.fillStyle(0x17253a,1).fillRect(0,0,w,h);
  if(hero)scene.add.text(w/2,h*.21,'Aether Chronicle',{font:'bold '+Math.min(58,w*.08)+'px Georgia',color:'#f4d5a1',stroke:'#111321',strokeThickness:5}).setOrigin(.5);
 }
 const border=scene.add.graphics().setDepth(90),m=Math.min(14,w*.025,h*.025),s=Math.min(27,w*.05,h*.05);
 border.lineStyle(1,0xb39a6b,.65).strokeRect(m,m,w-2*m,h-2*m);
 border.lineStyle(2,0xd6b77c,.9);
 for(const [x,y,dx,dy] of [[m,m,1,1],[w-m,m,-1,1],[m,h-m,1,-1],[w-m,h-m,-1,-1]]){
  border.beginPath().moveTo(x+dx*s,y).lineTo(x,y).lineTo(x,y+dy*s).strokePath();
 }
}
export function frontPanel(scene,x,y,w,h){
 const g=scene.add.graphics();
 g.fillStyle(0x070c14,.42).fillRoundedRect(x-w/2+3,y-h/2+5,w,h,10);
 g.fillStyle(0x111c2b,.92).fillRoundedRect(x-w/2,y-h/2,w,h,10);
 g.lineStyle(1,0xb49b6c,.94).strokeRoundedRect(x-w/2,y-h/2,w,h,10);
 g.lineStyle(1,0x415268,.7).strokeRoundedRect(x-w/2+5,y-h/2+5,w-10,h-10,7);
 return g;
}
export function frontButton(scene,x,y,w,h,label,callback,enabled=true,primary=false){
 const g=scene.add.graphics(),text=scene.add.text(x,y,label,{font:'bold '+Math.min(21,Math.max(13,h*.42))+'px Arial',color:enabled?'#f6e4bd':'#7f8994',stroke:'#10151d',strokeThickness:2}).setOrigin(.5);
 const draw=(active=false)=>{
  g.clear();const l=x-w/2,r=x+w/2,t=y-h/2,b=y+h/2,k=Math.min(12,h*.24);
  g.fillStyle(active?0x705032:primary?0x443423:0x172333,.96);
  g.lineStyle(active?2:1,enabled?0xd3b67e:0x5d6570,1);
  g.beginPath().moveTo(l+k,t).lineTo(r-k,t).lineTo(r,y).lineTo(r-k,b).lineTo(l+k,b).lineTo(l,y).closePath().fillPath().strokePath();
  g.lineStyle(1,0xe0c18a,enabled?.5:.1).lineBetween(l+k+4,t+5,r-k-4,t+5);
  g.lineStyle(1,0x081421,.85).lineBetween(l+k+4,b-4,r-k-4,b-4);
  if(enabled){
   g.lineStyle(1,active?0xfff2ba:0xb9a279,.85);
   g.strokeTriangle(l+k+7,y,l+k+12,y-4,l+k+12,y+4);
   g.strokeTriangle(r-k-7,y,r-k-12,y-4,r-k-12,y+4);
  }
 };
 draw();const hit=scene.add.zone(x,y,w,h);
 if(enabled){hit.setInteractive({useHandCursor:true});hit.on('pointerover',()=>draw(true));hit.on('pointerout',()=>draw(false));hit.on('pointerup',callback);}
 return {g,text,hit};
}
export function bindFrontResize(scene){
 let pending=null;
 const resize=()=>{
  if(pending)pending.remove(false);
  pending=scene.time.delayedCall(100,()=>{if(scene.sys.isActive()&&!scene.identityForm)scene.scene.restart();});
 };
 scene.scale.on('resize',resize);
 scene.events.once('shutdown',()=>{scene.scale.off('resize',resize);if(pending)pending.remove(false);});
}

/** Full authored screen; fit without stretching or cropping the interactive panel. */
export function fullFrontArt(scene,key){
 if(!scene.textures.exists(key))return null;
 const {width:w,height:h}=scene.cameras.main;
 const src=scene.textures.get(key).getSourceImage();
 const b=artBounds(w,h,src.width,src.height);
 if(!b.usable)return null;
 scene.cameras.main.setBackgroundColor('#0a1328');
 scene.add.image(b.x+b.width/2,b.y+b.height/2,key,'__BASE').setDisplaySize(b.width,b.height).setDepth(-100);
 return b;
}
