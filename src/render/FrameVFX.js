export const FRAME_VFX={
  "warrior_skill_1": {
    "path": "assets/images/vfx/art_v5/warrior_skill_1.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 440,
    "size": 270,
    "offset": 78,
    "directional": true,
    "loop": false,
    "follow": false
  },
  "warrior_skill_2": {
    "path": "assets/images/vfx/art_v5/warrior_skill_2.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 3000,
    "size": 150,
    "offset": 0,
    "directional": false,
    "loop": true,
    "follow": true
  },
  "warrior_skill_3": {
    "path": "assets/images/vfx/art_v5/warrior_skill_3.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 650,
    "size": 500,
    "offset": 0,
    "directional": false,
    "loop": false,
    "follow": false
  },
  "warrior_skill_ultimate": {
    "path": "assets/images/vfx/art_v5/warrior_skill_ultimate.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 850,
    "size": 430,
    "offset": 135,
    "directional": true,
    "loop": false,
    "follow": false
  },
  "mage_skill_1": {
    "path": "assets/images/vfx/art_v5/mage_skill_1.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 500,
    "size": 180,
    "offset": 65,
    "directional": true,
    "loop": false,
    "follow": false
  },
  "mage_skill_2": {
    "path": "assets/images/vfx/art_v5/mage_skill_2.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 800,
    "size": 400,
    "offset": 0,
    "directional": false,
    "loop": false,
    "follow": false
  },
  "mage_skill_3": {
    "path": "assets/images/vfx/art_v5/mage_skill_3.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 850,
    "size": 600,
    "offset": 0,
    "directional": false,
    "loop": false,
    "follow": false
  },
  "mage_skill_ultimate": {
    "path": "assets/images/vfx/art_v5/mage_skill_ultimate.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 1100,
    "size": 600,
    "offset": 0,
    "directional": false,
    "loop": false,
    "follow": false
  },
  "archer_skill_1": {
    "path": "assets/images/vfx/art_v5/archer_skill_1.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 480,
    "size": 240,
    "offset": 85,
    "directional": true,
    "loop": false,
    "follow": false
  },
  "archer_skill_2": {
    "path": "assets/images/vfx/art_v5/archer_skill_2.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 560,
    "size": 230,
    "offset": 30,
    "directional": true,
    "loop": false,
    "follow": false
  },
  "archer_skill_3": {
    "path": "assets/images/vfx/art_v5/archer_skill_3.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 580,
    "size": 210,
    "offset": 70,
    "directional": true,
    "loop": false,
    "follow": false
  },
  "archer_skill_ultimate": {
    "path": "assets/images/vfx/art_v5/archer_skill_ultimate.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 8000,
    "size": 800,
    "offset": 0,
    "directional": false,
    "loop": true,
    "follow": false
  },
  "rogue_skill_1": {
    "path": "assets/images/vfx/art_v5/rogue_skill_1.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 480,
    "size": 230,
    "offset": 65,
    "directional": true,
    "loop": false,
    "follow": false
  },
  "rogue_skill_2": {
    "path": "assets/images/vfx/art_v5/rogue_skill_2.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 5000,
    "size": 115,
    "offset": 0,
    "directional": false,
    "loop": true,
    "follow": true
  },
  "rogue_skill_3": {
    "path": "assets/images/vfx/art_v5/rogue_skill_3.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 560,
    "size": 300,
    "offset": 0,
    "directional": true,
    "loop": false,
    "follow": false
  },
  "rogue_skill_ultimate": {
    "path": "assets/images/vfx/art_v5/rogue_skill_ultimate.svg",
    "frameSize": 192,
    "frameCount": 16,
    "duration": 950,
    "size": 500,
    "offset": 0,
    "directional": false,
    "loop": false,
    "follow": false
  }
};
export function frameAt(age, duration, count, loop=false){
 const t=loop?(age%800)/800:Math.min(1,Math.max(0,age/duration));return Math.min(count-1,Math.floor(t*count));
}
export function registerFrameVFX(scene){
 for(const [id,p] of Object.entries(FRAME_VFX)){
  const key='vfx5_'+id;if(!scene.textures.exists(key))continue;const tex=scene.textures.get(key),s=tex.getSourceImage();
  if(s.width!==p.frameSize*4||s.height!==p.frameSize*4)continue;
  for(let i=0;i<p.frameCount;i++)if(!tex.has(i))tex.add(i,0,(i%4)*p.frameSize,Math.floor(i/4)*p.frameSize,p.frameSize,p.frameSize);
 }
}
export function hasFrameVFX(scene,id){const p=FRAME_VFX[id],key='vfx5_'+id;return Boolean(p&&scene?.textures?.exists(key)&&scene.textures.get(key).has(p.frameCount-1));}
