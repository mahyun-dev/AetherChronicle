export const MENU_WIDTH=1120,MENU_HEIGHT=840;
export const MENU_TABS=Object.freeze([
 {id:'settings',x:200,y:265,w:288,h:78},
 {id:'save',x:200,y:370,w:288,h:78},
 {id:'load',x:200,y:477,w:288,h:78},
 {id:'quit',x:200,y:584,w:288,h:78}
]);
export function menuLayout(width,height){
 const w=Math.max(1,width),h=Math.max(1,height);
 const scale=Math.min(1,w*.96/MENU_WIDTH,h*.94/MENU_HEIGHT);
 return {scale,x:(w-MENU_WIDTH*scale)/2,y:(h-MENU_HEIGHT*scale)/2,width:MENU_WIDTH*scale,height:MENU_HEIGHT*scale};
}
