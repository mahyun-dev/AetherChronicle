export function artBounds(w,h,iw=1600,ih=900){
 const scale=Math.min(w/iw,h/ih),width=iw*scale,height=ih*scale;
 return {x:(w-width)/2,y:(h-height)/2,width,height,usable:width>=600&&height>=335};
}
export function artPoint(b,x,y){return {x:b.x+b.width*x,y:b.y+b.height*y}}
