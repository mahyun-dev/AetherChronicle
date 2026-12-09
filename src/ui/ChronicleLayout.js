export const clamp=(n,lo,hi)=>Math.min(Math.max(lo,hi),Math.max(lo,n));
export function inventoryLayout(w,h){
 const columns=w<480?6:8,rows=h<480?4:6,gap=5;
 const slot=Math.max(18,Math.min(50,Math.floor((w*.94-36)/columns-gap),Math.floor((h*.94-154)/rows-gap)));
 return {columns,rows,slot,width:columns*(slot+gap)+36,height:rows*(slot+gap)+154};
}
export function fitPanel(w,h,pw,ph,x,y,centered=false){
 const scale=Math.min(1,Math.max(1,w-16)/pw,Math.max(1,h-16)/ph),ww=pw*scale,hh=ph*scale;
 return {scale,x:centered?clamp(x,ww/2+8,w-ww/2-8):clamp(x,8,w-ww-8),y:centered?clamp(y,hh/2+8,h-hh/2-8):clamp(y,8,h-hh-8)};
}
export function pageItems(items,page,size=4){const pages=Math.max(1,Math.ceil(items.length/size));const index=clamp(page,0,pages-1);return {items:items.slice(index*size,(index+1)*size),index,pages};}
export function safeRatio(current,max){return Number.isFinite(current)&&Number.isFinite(max)&&max>0?clamp(current/max,0,1):0;}
