export const FIELD_ZONES=[
  {
    "id": "forest",
    "name": "초보자의 숲",
    "level": "1–7",
    "end": 24,
    "color": 7911293
  },
  {
    "id": "border",
    "name": "고블린 경계지",
    "level": "8–12",
    "end": 43,
    "color": 13084268
  },
  {
    "id": "plains",
    "name": "황금 평원",
    "level": "13–20",
    "end": 64,
    "color": 14926440
  }
];
export const FIELD_SPAWNS=[
  [
    "slime",
    1,
    12,
    8
  ],
  [
    "slime",
    1,
    20,
    8
  ],
  [
    "slime",
    2,
    26,
    12
  ],
  [
    "slime",
    3,
    13,
    17
  ],
  [
    "slime",
    3,
    21,
    18
  ],
  [
    "slime",
    3,
    35,
    15
  ],
  [
    "wolf",
    5,
    41,
    11
  ],
  [
    "wolf",
    5,
    48,
    16
  ],
  [
    "wolf",
    5,
    34,
    20
  ],
  [
    "wolf",
    5,
    54,
    20
  ],
  [
    "goblin",
    8,
    12,
    28
  ],
  [
    "goblin",
    8,
    24,
    29
  ],
  [
    "goblin",
    8,
    38,
    28
  ],
  [
    "goblin",
    8,
    50,
    30
  ],
  [
    "goblin_warrior",
    10,
    16,
    37
  ],
  [
    "goblin_warrior",
    10,
    32,
    36
  ],
  [
    "goblin_warrior",
    10,
    49,
    38
  ],
  [
    "harpy",
    13,
    13,
    47
  ],
  [
    "harpy",
    13,
    24,
    49
  ],
  [
    "harpy",
    13,
    44,
    47
  ],
  [
    "ogre",
    17,
    14,
    55
  ],
  [
    "ogre",
    17,
    48,
    55
  ],
  [
    "golden_gryphon",
    20,
    32,
    54
  ]
];
export const RANKS={
  "normal": {
    "hp": 1,
    "attack": 1,
    "defense": 1,
    "reward": 1
  },
  "elite": {
    "hp": 1.65,
    "attack": 1.2,
    "defense": 1.15,
    "reward": 2.1
  },
  "rare": {
    "hp": 2.2,
    "attack": 1.35,
    "defense": 1.3,
    "reward": 3.5
  }
};
export function zoneAt(y,tileSize=64){return FIELD_ZONES.find(z=>y/tileSize<z.end)||FIELD_ZONES[FIELD_ZONES.length-1]}
export function rankForRoll(roll,isBoss=false){return isBoss?'normal':roll<.025?'rare':roll<.12?'elite':'normal'}
export function projectMinimap(x,y,w,h,radius=73){const s=160/Math.max(w,h);let px=(x-w/2)*s,py=(y-h/2)*s;const d=Math.hypot(px,py);if(d>radius){px*=radius/d;py*=radius/d}return {x:px,y:py}}
export function applyRankStats(monster,rank){const p=RANKS[rank];if(!p||rank==='normal'||monster.rankApplied||monster.isBoss)return false;monster.rankApplied=true;monster.rank=rank;const s=monster.stats;s.maxHp=Math.round(s.maxHp*p.hp);s.hp=s.maxHp;s.attack=Math.round(s.attack*p.attack);s.defense=Math.round(s.defense*p.defense);monster.expReward=Math.round(monster.expReward*p.reward);monster.goldReward=monster.goldReward.map(v=>Math.round(v*p.reward));return true}
