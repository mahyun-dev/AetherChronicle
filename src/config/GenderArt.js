// The four class rows match the authored female direction and portrait sheets.
// Female action frames are composed once at preload, not drawn in the game loop.
export const FEMALE_CLASSES=['warrior','archer','mage','rogue'];
export const visualBaseClass=cls=>cls==='fusionist'?'mage':FEMALE_CLASSES.includes(cls)?cls:'warrior';
export const MALE_REPLACEMENTS=['archer','mage'];
const suffix=(cls,gender)=>gender==='female'?'_female':MALE_REPLACEMENTS.includes(visualBaseClass(cls))?'_male':'';
export const genderTextureKey=(cls,gender)=>'class_'+visualBaseClass(cls)+suffix(cls,gender);
export const genderPortraitKey=(cls,gender)=>'royal_hero_'+visualBaseClass(cls)+suffix(cls,gender);
export function buildFemaleArt(scene){
 const tm=scene.textures;
 if(!tm.exists('female_direction_source')||!tm.exists('female_portrait_source'))throw Error('Missing female character art');
 const source=tm.get('female_direction_source').getSourceImage(),faces=tm.get('female_portrait_source').getSourceImage();
 if(source.width!==128||source.height!==160||faces.width!==192||faces.height!==192)throw Error('Invalid female art dimensions');
 for(const [row,cls] of FEMALE_CLASSES.entries())buildClassArt(tm,cls,'female',source,faces,row,0);
}
export function buildMaleArt(scene){
 const tm=scene.textures,source=tm.get('male_replacement_source').getSourceImage();
 if(source.width!==192||source.height!==176)throw Error('Invalid male art dimensions');
 for(const [row,cls] of MALE_REPLACEMENTS.entries())buildClassArt(tm,cls,'male',source,source,row,96);
}
function buildClassArt(tm,cls,gender,source,faces,row,sourceY){
   const pk=genderPortraitKey(cls,gender),key=genderTextureKey(cls,gender);
   if(!tm.exists(pk)){
     const portrait=tm.createCanvas(pk,96,96),ctx=portrait.getContext();
     ctx.drawImage(faces,(row%2)*96,Math.floor(row/2)*96,96,96,0,0,96,96);portrait.refresh();
   }
   if(tm.exists(key))return;
   const tex=tm.createCanvas(key,768,1280),ctx=tex.getContext();
   ctx.imageSmoothingEnabled=false;
   for(let action=0;action<4;action++)for(let dir=0;dir<4;dir++)for(let col=0;col<8;col++){
      const index=(action*4+dir)*8+col,fx=col*96,fy=(action*4+dir)*80;
      const frame=action===0?col%4:action===3?Math.min(col,5):col;
      const t=frame/(action===0?4:8)*Math.PI*2,side=dir===1?-1:dir===2?1:0;
      const stride=action===1?1.6:action===2?3:0;
      const swing=Math.sin(t),bob=action===0?Math.round((1-Math.cos(t))*.5):Math.round(Math.abs(swing)*(action===2?3:2));
      const attack=[0,-1,2,5,2,0][frame]||0,dx=action===3?attack*side:Math.round(side*stride*swing*.35);
      const lean=action===3?(attack*.024*side):action===2?.07*side:action===1?.025*side:0;
      ctx.save();ctx.beginPath();ctx.rect(fx,fy,96,80);ctx.clip();
      ctx.translate(fx+48+dx,fy+58-bob);ctx.rotate(lean);
      // Upper body and feet use separately timed movement. Feet stay on the same baseline.
      const sx=dir*32,sy=sourceY+row*40,w=36,h=45,split=33;
      ctx.drawImage(source,sx,sy,32,split,-w/2,-h,w,h*split/40);
      const footY=-h+h*split/40,footH=h*(40-split)/40;
      if(stride){
        const foot=Math.round(swing*stride);
        ctx.drawImage(source,sx,sy+split,16,40-split,-w/2+(side?foot:0),footY+Math.max(0,foot),w/2,footH);
        ctx.drawImage(source,sx+16,sy+split,16,40-split,(side?-foot:0),footY+Math.max(0,-foot),w/2,footH);
      }else ctx.drawImage(source,sx,sy+split,32,40-split,-w/2,footY,w,footH);
      ctx.restore();
      tex.add(index,0,fx,fy,96,80);
   }
   tex.refresh();
}
