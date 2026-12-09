export const ILLUSTRATED_VFX={
  "warrior_skill_1": {
    "path": "assets/images/vfx/art_v6/warrior_skill_1.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 440,
    "size": 270,
    "offset": 78,
    "directional": true,
    "loop": false,
    "follow": false,
    "originY": 0.5
  },
  "warrior_skill_2": {
    "path": "assets/images/vfx/art_v6/warrior_skill_2.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 3000,
    "size": 150,
    "offset": 0,
    "directional": false,
    "loop": true,
    "follow": true,
    "originY": 0.67
  },
  "warrior_skill_3": {
    "path": "assets/images/vfx/art_v6/warrior_skill_3.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 650,
    "size": 500,
    "offset": 0,
    "directional": false,
    "loop": false,
    "follow": false,
    "originY": 0.5
  },
  "warrior_skill_ultimate": {
    "path": "assets/images/vfx/art_v6/warrior_skill_ultimate.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 850,
    "size": 430,
    "offset": 135,
    "directional": false,
    "loop": false,
    "follow": false,
    "originY": 0.67
  },
  "mage_skill_1": {
    "path": "assets/images/vfx/art_v6/mage_skill_1.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 500,
    "size": 180,
    "offset": 65,
    "directional": true,
    "loop": false,
    "follow": false,
    "originY": 0.5
  },
  "mage_skill_2": {
    "path": "assets/images/vfx/art_v6/mage_skill_2.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 800,
    "size": 400,
    "offset": 0,
    "directional": false,
    "loop": false,
    "follow": false,
    "originY": 0.67
  },
  "mage_skill_3": {
    "path": "assets/images/vfx/art_v6/mage_skill_3.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 850,
    "size": 600,
    "offset": 0,
    "directional": false,
    "loop": false,
    "follow": false,
    "originY": 0.67
  },
  "mage_skill_ultimate": {
    "path": "assets/images/vfx/art_v6/mage_skill_ultimate.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 5500,
    "size": 600,
    "offset": 0,
    "directional": false,
    "loop": true,
    "follow": false,
    "originY": 0.67
  },
  "archer_skill_1": {
    "path": "assets/images/vfx/art_v6/archer_skill_1.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 480,
    "size": 240,
    "offset": 85,
    "directional": true,
    "loop": false,
    "follow": false,
    "originY": 0.5
  },
  "archer_skill_2": {
    "path": "assets/images/vfx/art_v6/archer_skill_2.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 560,
    "size": 230,
    "offset": 30,
    "directional": true,
    "loop": false,
    "follow": false,
    "originY": 0.5
  },
  "archer_skill_3": {
    "path": "assets/images/vfx/art_v6/archer_skill_3.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 580,
    "size": 210,
    "offset": 70,
    "directional": true,
    "loop": false,
    "follow": false,
    "originY": 0.5
  },
  "archer_skill_ultimate": {
    "path": "assets/images/vfx/art_v6/archer_skill_ultimate.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 8000,
    "size": 800,
    "offset": 0,
    "directional": false,
    "loop": true,
    "follow": false,
    "originY": 0.67
  },
  "rogue_skill_1": {
    "path": "assets/images/vfx/art_v6/rogue_skill_1.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 480,
    "size": 230,
    "offset": 65,
    "directional": true,
    "loop": false,
    "follow": false,
    "originY": 0.5
  },
  "rogue_skill_2": {
    "path": "assets/images/vfx/art_v6/rogue_skill_2.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 5000,
    "size": 115,
    "offset": 0,
    "directional": false,
    "loop": true,
    "follow": true,
    "originY": 0.67
  },
  "rogue_skill_3": {
    "path": "assets/images/vfx/art_v6/rogue_skill_3.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 560,
    "size": 300,
    "offset": 0,
    "directional": true,
    "loop": false,
    "follow": false,
    "originY": 0.5
  },
  "rogue_skill_ultimate": {
    "path": "assets/images/vfx/art_v6/rogue_skill_ultimate.webp",
    "frameSize": 192,
    "frameCount": 8,
    "duration": 950,
    "size": 500,
    "offset": 0,
    "directional": false,
    "loop": false,
    "follow": false,
    "originY": 0.67
  }
};
export function hasIllustratedVFX(scene,id){const p=ILLUSTRATED_VFX[id];const key='vfx6_'+id;if(!p||!scene?.textures?.exists(key))return false;const t=scene.textures.get(key);for(let i=0;i<p.frameCount;i++)if(!t.has(i))return false;return true;}
export function illustratedFrame(age,duration,loop=false){
 const a=Math.max(0,age);
 if(!loop)return Math.min(7,Math.floor(a/Math.max(1,duration)*8));
 const intro=Math.min(320,duration*.2),outro=Math.min(240,duration*.15);
 if(a<intro)return Math.min(3,Math.floor(a/intro*4));
 if(a>=duration-outro)return Math.min(7,6+Math.floor((a-(duration-outro))/outro*2));
 return [4,5,4,5][Math.floor((a-intro)/130)%4];
}
