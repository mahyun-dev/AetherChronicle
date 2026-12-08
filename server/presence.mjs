export function normalizePresence(m){
 const size=m?.map==='town'?2048:m?.map==='field'?4096:0;
 if(!size||m.type!=='presence'||!Number.isFinite(m.x)||!Number.isFinite(m.y)||m.x<0||m.y<0||m.x>=size||m.y>=size)return null;
 if(!['warrior','archer','mage','rogue'].includes(m.visualClass)||!['down','up','left','right'].includes(m.direction))return null;
 return {map:m.map,x:Math.round(m.x*10)/10,y:Math.round(m.y*10)/10,visualClass:m.visualClass,direction:m.direction,moving:m.moving===true};
}

export function canAdvance(previous,next,dt){
 if(!previous)return true;
 // Map transfers are allowed in this presence-only sandbox, not a gameplay authority.
 if(previous.map!==next.map)return dt>=250;
 return Math.hypot(next.x-previous.x,next.y-previous.y)<=600*Math.max(.1,Math.min(3,dt/1000))+32;
}
