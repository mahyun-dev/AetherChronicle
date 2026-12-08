export function makeFrontBackdrop(scene,key){
 const {width:w,height:h}=scene.cameras.main;scene.cameras.main.setBackgroundColor('#101724');
 const g=scene.add.graphics();
 for(let i=0;i<40;i++){
  const t=i/39,color=(Math.round(21+8*t)<<16)|(Math.round(33+8*t)<<8)|Math.round(51+10*t);
  g.fillStyle(color,1).fillRect(0,i*h/40,w,h/40+1);
 }
 if(scene.textures.exists(key)){
  const art=scene.add.image(w/2,0,key).setOrigin(.5,0);
  art.setScale(Math.min(w/art.width,h*.48/art.height));
 }else{
  scene.add.text(w/2,h*.21,'Aether Chronicle',{font:'bold 58px Georgia',color:'#f4d5a1',stroke:'#111321',strokeThickness:5}).setOrigin(.5);
  scene.add.text(w/2,h*.32,'에테르 크로니클',{font:'19px Arial',color:'#b2c8db'}).setOrigin(.5);
 }
 g.lineStyle(2,0xa78d61,.8).strokeRect(14,14,w-28,h-28);
}
export function frontPanel(scene,x,y,w,h){
 const g=scene.add.graphics();g.fillStyle(0x101726,.94).fillRoundedRect(x-w/2,y-h/2,w,h,10);
 g.lineStyle(1,0xb49b6c,.95).strokeRoundedRect(x-w/2,y-h/2,w,h,10);return g;
}
export function frontButton(scene,x,y,w,h,label,callback,enabled=true,primary=false){
 const g=scene.add.graphics();
 const text=scene.add.text(x,y,label,{font:'bold 21px Arial',color:enabled?'#f2dfb9':'#889099'}).setOrigin(.5);
 const draw=(active=false)=>{
  g.clear();const l=x-w/2,r=x+w/2,t=y-h/2,b=y+h/2;
  g.fillStyle(active?0x57452a:primary?0x372d22:0x172130,1);
  g.lineStyle(active?2:1,enabled?0xc2a573:0x62666c,1);
  g.beginPath().moveTo(l+12,t).lineTo(r-12,t).lineTo(r,y).lineTo(r-12,b).lineTo(l+12,b).lineTo(l,y).closePath().fillPath().strokePath();
 };
 draw();const hit=scene.add.zone(x,y,w,h);
 if(enabled){hit.setInteractive({useHandCursor:true});hit.on('pointerover',()=>draw(true));hit.on('pointerout',()=>draw(false));hit.on('pointerup',callback);}
 return {g,text,hit};
}
