export function cooldownDuration(base,reduction){
 const r=Number.isFinite(reduction)?Math.max(0,Math.min(.8,reduction)):0;
 return Math.max(0,Math.round((Number.isFinite(base)?Math.max(0,base):0)*(1-r)));
}
export function settleCast(skill,caster,target){
 if(!caster||caster.isDead||(typeof caster.canAct==="function"&&!caster.canAct())||!skill.canUse(caster))return false;
 const mp=caster.stats.mp;
 caster.stats.mp=Math.max(0,mp-skill.mpCost);
 let result;
 try{result=skill.execute(caster,target?.x,target?.y);}
 catch(error){caster.stats.mp=mp;caster.scene?.events.emit("player:mp_changed",mp,caster.stats.maxMp);console.error("[Skill]",skill.id,error);return false;}
 if(result===false){
  caster.stats.mp=mp;
  caster.scene?.events.emit("player:mp_changed",mp,caster.stats.maxMp);
  return false;
 }
 skill.currentCooldown=cooldownDuration(skill.cooldown,caster.equipmentEffects?.getCooldownReduction());
 caster.scene?.events.emit("player:mp_changed",caster.stats.mp,caster.stats.maxMp);
 return true;
}
export function allocateEffect(pool){
 for(const e of pool)if(!e.active)return e;
 let oldest=pool[0];
 for(let i=1;i<pool.length;i++)if(pool[i].age/pool[i].duration>oldest.age/oldest.duration)oldest=pool[i];
 return oldest;
}
export const CAST_PROFILES = {
  "warrior_skill_1": [
    "fan",
    16758365,
    16773057,
    380,
    50,
    8
  ],
  "warrior_skill_2": [
    "shield",
    9153004,
    14216959,
    650,
    36,
    6
  ],
  "warrior_skill_3": [
    "spiral",
    16756815,
    16773549,
    550,
    67,
    12
  ],
  "warrior_skill_ultimate": [
    "fan",
    16742741,
    16770467,
    800,
    95,
    16
  ],
  "mage_skill_1": [
    "rune",
    7963903,
    13953791,
    440,
    36,
    8
  ],
  "mage_skill_2": [
    "burst",
    16741948,
    16767866,
    650,
    64,
    14
  ],
  "mage_skill_3": [
    "crystal",
    6938623,
    14942207,
    680,
    66,
    12
  ],
  "mage_skill_ultimate": [
    "clock",
    12223999,
    16244479,
    1100,
    78,
    12
  ],
  "archer_skill_1": [
    "fan",
    9427859,
    15204302,
    360,
    48,
    6
  ],
  "archer_skill_2": [
    "spiral",
    8635810,
    14745585,
    460,
    43,
    6
  ],
  "archer_skill_3": [
    "rune",
    11064644,
    15073177,
    520,
    40,
    8
  ],
  "archer_skill_ultimate": [
    "rain",
    7789213,
    16054708,
    850,
    82,
    16
  ],
  "rogue_skill_1": [
    "spiral",
    8409304,
    14992639,
    420,
    43,
    8
  ],
  "rogue_skill_2": [
    "rune",
    9815111,
    14219649,
    600,
    37,
    6
  ],
  "rogue_skill_3": [
    "fan",
    11890151,
    16106495,
    540,
    65,
    12
  ],
  "rogue_skill_ultimate": [
    "echo",
    8610260,
    15323135,
    950,
    70,
    12
  ]
};
