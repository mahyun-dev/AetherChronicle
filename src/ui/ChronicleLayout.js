export const clamp=(n,lo,hi)=>Math.min(Math.max(lo,hi),Math.max(lo,n));
export function inventoryLayout(w,h){
 const columns=w<480?5:w<760?6:9,rows=h<420?3:4,gap=7;
 const header=h<420?112:146,footer=h<420?88:110,padding=w<480?42:64;
 const slot=Math.max(14,Math.min(76,Math.floor((w*.94-padding)/columns-gap),Math.floor((h*.94-header-footer)/rows-gap)));
 return {columns,rows,slot,gap,header,footer,width:columns*(slot+gap)+padding,height:rows*(slot+gap)+header+footer};
}
export function fitPanel(w,h,pw,ph,x,y,centered=false){
 const scale=Math.min(1,Math.max(1,w-16)/pw,Math.max(1,h-16)/ph),ww=pw*scale,hh=ph*scale;
 return {scale,x:centered?clamp(x,ww/2+8,w-ww/2-8):clamp(x,8,w-ww-8),y:centered?clamp(y,hh/2+8,h-hh/2-8):clamp(y,8,h-hh-8)};
}
export function pageItems(items,page,size=4){const pages=Math.max(1,Math.ceil(items.length/size));const index=clamp(page,0,pages-1);return {items:items.slice(index*size,(index+1)*size),index,pages};}
export function safeRatio(current,max){return Number.isFinite(current)&&Number.isFinite(max)&&max>0?clamp(current/max,0,1):0;}

// Measured from the transparent, label-free v38 source art, not from canvas edges.
export const FRAME_TITLE_Y=Object.freeze({inventory_frame:44/460,quest_frame:50/337,equipment_frame:50/476});
export const frameTitleY=(top,height,key)=>top+height*(FRAME_TITLE_Y[key]??.10);
export function inventoryIndices(slots,category){
 const gear=new Set(['weapon','helmet','armor','gloves','boots','belt','necklace','ring']);
 return slots.map((item,index)=>({item,index})).filter(({item})=>category==='all'||(item&&(category==='gear'?gear.has(item.type):category==='other'?!gear.has(item.type)&&!['consumable','material','quest'].includes(item.type):item.type===category))).map(({index})=>index);
}

export function hudLayout(w,h){
 const compact=w<1250;
 const mapScale=Math.min(1,Math.max(.48,w/760),Math.max(.48,h/560));
 const hudScale=Math.min(1,Math.max(.20,(w-200*mapScale-24)/510),Math.max(.26,h/520));
 const menuScale=Math.min(1,Math.max(.25,(w-20)/400),Math.max(.40,h/480));
 const skillScale=Math.min(1,Math.max(.25,(w-24)/390),Math.max(.42,h/540));
 return {compact,mapScale,hudScale,menuScale,skillScale,mapX:w-100*mapScale-5,mapY:100*mapScale+5,skillY:h-(compact?116*menuScale+54*skillScale:66*skillScale),menuY:h-60*menuScale,goldY:compact?8+166*hudScale+8:h-42};
}
