// Approved warrior illustration, other classes retain their actual sprite identity.
export function portraitSpec(scene,player){
 const cls=player?.characterClass;
 if(cls==='warrior'&&scene.textures.exists('royal_hero_warrior'))return {key:'royal_hero_warrior',frame:undefined,illustrated:true};
 const key=player?.sprite?.texture?.key||('class_'+(cls||'warrior'));
 return scene.textures.exists(key)?{key,frame:0,illustrated:false}:{key:'royal_crest',frame:undefined,illustrated:false};
}
export function portraitArt(scene,parent,x,y,size,player){
 const plate=scene.add.image(x,y,'royal_hero_ring').setDisplaySize(size,size*1.10);
 const p=portraitSpec(scene,player),portrait=scene.add.image(x,y,p.key,p.frame).setDisplaySize(size*.75,size*.83);
 parent.add([plate,portrait]);parent.bringToTop(plate);
 // The ring has an opaque center, so keep portrait above it with inset geometry.
 parent.bringToTop(portrait);
 return {portrait,plate,setPlayer(next){const p=portraitSpec(scene,next);portrait.setTexture(p.key,p.frame).setDisplaySize(size*.75,size*.83);}};
}
