export const FLIGHT_SKILLS=Object.freeze({
 mage_skill_1:{size:116,first:1,last:5,originX:.70},
 archer_skill_1:{size:120,first:2,last:5,originX:.77},
 archer_skill_2:{size:108,first:2,last:5,originX:.77},
 archer_skill_3:{size:108,first:1,last:3,originX:.75},
 rogue_skill_1:{size:96,first:2,last:5,originX:.72}
});
export const BASIC_FLIGHT={mage:'mage_skill_1',archer:'archer_skill_1',rogue:'rogue_skill_1',fusionist:'mage_skill_1'};
export function flightFrame(age,p){return p.first+Math.floor(Math.max(0,age)/85)%(p.last-p.first+1)}
export function isFlightOnly(id){return ['mage_skill_1','archer_skill_1','archer_skill_3'].includes(id)}
