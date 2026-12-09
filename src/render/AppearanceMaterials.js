// Material overlays for the existing baked class sprites. Author full geometry via an atlas override.
export const APPEARANCE_PROFILES = {
  "helmet_leather": {
    "slot": "helmet",
    "color": [
      150,
      91,
      50
    ],
    "shine": 0
  },
  "helmet_iron": {
    "slot": "helmet",
    "color": [
      142,
      159,
      181
    ],
    "shine": 0.3
  },
  "helmet_knight": {
    "slot": "helmet",
    "color": [
      204,
      181,
      114
    ],
    "shine": 0.45
  },
  "armor_cloth": {
    "slot": "armor",
    "color": [
      113,
      136,
      161
    ],
    "shine": 0
  },
  "armor_leather": {
    "slot": "armor",
    "color": [
      155,
      88,
      47
    ],
    "shine": 0.05
  },
  "armor_plate": {
    "slot": "armor",
    "color": [
      152,
      174,
      202
    ],
    "shine": 0.35
  },
  "armor_dragon": {
    "slot": "armor",
    "color": [
      174,
      52,
      60
    ],
    "shine": 0.4
  },
  "gloves_cloth": {
    "slot": "gloves",
    "color": [
      110,
      123,
      150
    ],
    "shine": 0
  },
  "gloves_leather": {
    "slot": "gloves",
    "color": [
      128,
      75,
      45
    ],
    "shine": 0
  },
  "gloves_berserker": {
    "slot": "gloves",
    "color": [
      174,
      76,
      49
    ],
    "shine": 0.35
  },
  "boots_leather": {
    "slot": "boots",
    "color": [
      115,
      75,
      49
    ],
    "shine": 0
  },
  "boots_swift": {
    "slot": "boots",
    "color": [
      73,
      166,
      137
    ],
    "shine": 0.2
  },
  "belt_leather": {
    "slot": "belt",
    "color": [
      134,
      80,
      42
    ],
    "shine": 0
  },
  "belt_reinforced": {
    "slot": "belt",
    "color": [
      166,
      151,
      117
    ],
    "shine": 0.25
  }
};
export function measureFrame(data,w,h){
 let top=h,bottom=-1;
 const left=Math.floor(w*0.37),right=Math.ceil(w*0.63);
 for(let y=0;y<h;y++)for(let x=left;x<right;x++)if(data[(y*w+x)*4+3]>128){top=Math.min(top,y);bottom=Math.max(bottom,y)}
 if(bottom-top<8)return null;
 let sum=0,count=0;
 const headEnd=top+Math.ceil((bottom-top)*0.24);
 for(let y=top;y<=headEnd;y++)for(let x=left;x<right;x++)if(data[(y*w+x)*4+3]>128){sum+=x;count++}
 return {top,bottom,cx:count?sum/count:w/2,height:bottom-top+1};
}
export function paintLayer(data,w,h,profile,bounds=measureFrame(data,w,h)){
 const out=new Uint8ClampedArray(data.length);
 if(!bounds||!profile)return out;
 const {top,bottom,cx,height}=bounds;
 for(let y=top;y<=bottom;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4, a=data[i+3];if(!a)continue;
  const t=(y-top)/height,dx=Math.abs(x-cx)/height;
  let selected=false;
  switch(profile.slot){
   case "helmet":selected=t<0.23&&dx<0.36;break;
   case "armor":selected=t>=0.54&&t<0.76&&dx<0.29;break;
   case "gloves":selected=t>=0.54&&t<0.76&&dx>=0.26&&dx<0.45;break;
   case "boots":selected=t>=0.82&&dx<0.38;break;
   case "belt":selected=t>=0.69&&t<0.76&&dx<0.27;break;
  }
  if(!selected)continue;
  const r=data[i],g=data[i+1],b=data[i+2],l=0.299*r+0.587*g+0.114*b;
  if(l<28)continue;
  // Preserve the warm skin palette, including pale highlights and shaded pixels.
  // Baked sprites have no separate skin mask: prefer leaving warm material alone
  // rather than recoloring exposed skin. The head is outside the torso mask.
  if(r>=g+3&&g>=b-3&&r-b>=10&&r>=65)continue;
  const shade=Math.max(0.25,Math.min(1.75,l/126));
  for(let c=0;c<3;c++)out[i+c]=Math.min(255,profile.color[c]*shade+Math.max(0,l-165)*profile.shine);
  out[i+3]=a;
 }
 return out;
}
export function advanceRegeneration(acc,delta,hp,mp,maxHp,maxMp){
 const total=acc+Math.max(0,Math.min(5000,Number.isFinite(delta)?delta:0));
 const seconds=Math.floor(total/1000);
 return {remainder:total-seconds*1000,hp:Math.min(maxHp,hp+seconds),mp:Math.min(maxMp,mp+seconds*2)};
}
