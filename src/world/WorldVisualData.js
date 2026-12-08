export const PROP_KEYS=["oak","pine","boulder","shrub","flowers","house","portal","reeds","lantern"];
const FIELD_BLOCKS=[[6,10,4,4],[29,8,4,4],[50,9,4,4],[7,31,4,4],[29,27,4,4],[43,33,4,4],[7,48,3,4],[53,48,4,4],[19,57,4,3],[43,57,4,3]];
const PONDS=[[29,8,4,4,9],[19,57,4,3,58]];
const TOWN_BLOCKS=[[6,6],[22,6],[6,22],[22,22]];
export function hash(x,y,seed=0){let v=Math.imul(x+17,374761393)^Math.imul(y+39,668265263)^Math.imul(seed+11,1442695041);v=Math.imul(v^(v>>>13),1274126177);return (v^(v>>>16))>>>0;}

export function worldDepth(y,height){return 10+4*Math.max(0,Math.min(1,y/Math.max(1,height)));}

export function findWalkableCell(x,y,width,height,blocked){
 x=Math.max(0,Math.min(width-1,Math.floor(x)));y=Math.max(0,Math.min(height-1,Math.floor(y)));
 for(let r=0;r<Math.max(width,height);r++){
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
   const a=x+dx,b=y+dy;
   if(a>=0&&b>=0&&a<width&&b<height&&!blocked(a,b))return {x:a,y:b};
  }
 }
 return null;
}

export function makePropLayout(mapKey,ground,collision,width,height){
 const out=[];
 const push=(key,x,y,scale=1)=>out.push({key,x,y,scale});
 if(mapKey==='field'){
  for(const [x,y,w,h] of FIELD_BLOCKS){
   if(PONDS.some(p=>p[0]===x&&p[1]===y)){
    push('reeds',x+.2,y+.2,.95);push('reeds',x+w-.2,y+h-.15,1);continue;
   }
   const type=y<24?'oak':y<43?'pine':'boulder';
   for(let dy=0;dy<h;dy+=2)for(let dx=0;dx<w;dx+=2){
    const tx=x+dx+.55,ty=y+dy+.9;
    push(type,tx,ty,.88+(hash(x+dx,y+dy,9)%27)/100);
   }
  }
 }else{
  for(const [x,y] of TOWN_BLOCKS){push('house',x+1.5,y+2.9,1.38);push('shrub',x+.1,y+3.4,.8);push('shrub',x+3.5,y+3.4,.8);}
  for(const [x,y] of [[4,5],[11,5],[20,5],[27,5],[4,19],[27,19],[12,25],[19,26]])push('oak',x,y,1.1);
  for(const [x,y] of [[10,12],[21,12],[10,18],[21,18],[5,13],[26,13]])push('shrub',x,y,.95);
  for(const [x,y] of [[12,12],[19,12],[12,19],[19,19]])push('lantern',x,y,.9);
 }
 // Ground details are non-blocking, deterministic, and avoid main paths, portals, and water.
 for(let y=2;y<height-2;y++)for(let x=2;x<width-2;x++){
  const id=ground[y*width+x],r=hash(x,y,41)%1000;
  if(collision[y*width+x]!==0||id<2||id>13)continue;
  if(r<30)push('flowers',x+.15,y+.22,.65+(r%20)/100);
  else if(r<44)push('shrub',x-.1,y+.25,.65);
 }
 return out;
}
