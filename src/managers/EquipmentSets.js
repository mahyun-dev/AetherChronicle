// Cumulative bonuses; duplicate copies of the same item ID do not count.
export const EQUIPMENT_SETS = [
  {
    "id": "explorer",
    "name": "개척자의 가죽",
    "members": [
      "helmet_leather",
      "armor_leather",
      "gloves_leather",
      "boots_leather",
      "belt_leather"
    ],
    "thresholds": [
      {
        "count": 2,
        "stats": {
          "defense": 4,
          "maxHp": 25
        }
      },
      {
        "count": 3,
        "stats": {
          "attackSpeed": 5,
          "evasion": 2
        }
      },
      {
        "count": 5,
        "stats": {
          "defense": 8,
          "maxHp": 60,
          "moveSpeed": 10
        }
      }
    ]
  },
  {
    "id": "sentinel",
    "name": "철벽의 수호자",
    "members": [
      "helmet_iron",
      "helmet_knight",
      "armor_plate",
      "belt_reinforced"
    ],
    "thresholds": [
      {
        "count": 2,
        "stats": {
          "defense": 10,
          "maxHp": 50
        }
      },
      {
        "count": 3,
        "stats": {
          "defense": 15,
          "maxHp": 100
        }
      }
    ]
  },
  {
    "id": "wind",
    "name": "질풍의 추적자",
    "members": [
      "boots_swift",
      "ring_agility",
      "bow_composite"
    ],
    "thresholds": [
      {
        "count": 2,
        "stats": {
          "moveSpeed": 10,
          "critRate": 3
        }
      },
      {
        "count": 3,
        "stats": {
          "attackSpeed": 10,
          "evasion": 4
        }
      }
    ]
  }
];
export const SET_STAT_KEYS = ["defense","maxHp","attackSpeed","evasion","moveSpeed","critRate"];
const STAT_LABELS = {"defense":"방어력","maxHp":"최대 HP","attackSpeed":"공격속도","evasion":"회피","moveSpeed":"이동속도","critRate":"치명타"};
export function evaluateSets(slots){
 const ids=new Set(Object.values(slots||{}).filter(Boolean).map(x=>x.id));
 const stats={},progress=[];
 for(const set of EQUIPMENT_SETS){
  const count=set.members.filter(id=>ids.has(id)).length;
  const active=set.thresholds.filter(t=>count>=t.count);
  for(const t of active)for(const [k,v] of Object.entries(t.stats))stats[k]=(stats[k]||0)+v;
  progress.push({id:set.id,name:set.name,count,max:set.thresholds[set.thresholds.length-1].count,active,thresholds:set.thresholds});
 }
 return {stats,progress};
}

export function applySetDelta(stats,previous,next){
 for(const key of SET_STAT_KEYS)stats[key]+=(next[key]||0)-(previous[key]||0);
 stats.hp=Math.max(0,Math.min(stats.hp,stats.maxHp));
 stats.mp=Math.max(0,Math.min(stats.mp,stats.maxMp));
}

export function describeBonus(stats){return Object.entries(stats).map(([k,v])=>`${STAT_LABELS[k]||k} +${v}${['attackSpeed','critRate','evasion'].includes(k)?'%':''}`).join(', ')}
